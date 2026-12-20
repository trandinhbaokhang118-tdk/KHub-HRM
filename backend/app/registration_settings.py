"""Registration review is a weekly receipt, separate from validated schedule publication."""

import hashlib
import json
from datetime import datetime, time, timedelta
from calendar import monthrange
from typing import Literal
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, model_validator
from sqlalchemy import select
from . import models as m, services as svc
from .security import owner
from .domain import validate
from .db import get_db, SessionLocal
from .schemas import Schema

router = APIRouter(prefix="/api/v1/registration-settings")
ZONE = ZoneInfo("Asia/Ho_Chi_Minh")


class ShiftRule(Schema):
    day: int = Field(ge=0, le=6)
    template_id: str = Field(min_length=1, max_length=36)


class Settings(Schema):
    enabled: bool = True
    show_count: bool = True
    show_names: bool = True
    open_day: int = Field(default=0, ge=0, le=6)
    open_time: str = Field(default="00:00", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    close_day: int = Field(default=4, ge=0, le=6)
    close_time: str = Field(default="23:59", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    advance_weeks: int = Field(default=1, ge=1, le=12)
    auto_review: bool = False
    cadence: Literal["daily", "weekly", "monthly"] = "weekly"
    advance_days: int = Field(default=1, ge=1, le=90)
    open_month_day: int = Field(default=1, ge=1, le=31)
    close_month_day: int = Field(default=30, ge=1, le=31)
    allow_overlap: bool = True
    shift_rules: list[ShiftRule] | None = Field(default=None, max_length=700)
    version: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def interval(self):
        start, end = (self.open_day, self.open_time), (self.close_day, self.close_time)
        if self.cadence == "daily":
            start, end = (0, self.open_time), (0, self.close_time)
        elif self.cadence == "monthly":
            start, end = (
                (self.open_month_day, self.open_time),
                (self.close_month_day, self.close_time),
            )
        if start >= end:
            raise ValueError("Giờ đóng đăng ký phải sau giờ mở trong kỳ.")
        if self.shift_rules is not None:
            keys = [(rule.day, rule.template_id) for rule in self.shift_rules]
            if len(keys) != len(set(keys)):
                raise ValueError("Không lặp mẫu ca trong cùng ngày.")
        return self


def policy(db, branch_id):
    row = db.get(m.RegistrationPolicy, branch_id)
    return Settings(**row.settings, version=row.version) if row else Settings()


def window(period, config, target_at=None):
    target = (target_at or period.start_at).astimezone(ZONE).date()
    if config.cadence == "daily":
        base = target - timedelta(days=config.advance_days)
        start_date = end_date = base
    elif config.cadence == "monthly":
        first = target.replace(day=1) - timedelta(days=1)
        last = monthrange(first.year, first.month)[1]
        start_date = first.replace(day=min(config.open_month_day, last))
        end_date = first.replace(day=min(config.close_month_day, last))
    else:
        monday = target - timedelta(days=target.weekday(), weeks=config.advance_weeks)
        start_date = monday + timedelta(days=config.open_day)
        end_date = monday + timedelta(days=config.close_day)
    start = datetime.combine(start_date, time.fromisoformat(config.open_time), ZONE)
    end = datetime.combine(
        end_date, time.fromisoformat(config.close_time), ZONE
    ) + timedelta(minutes=1)
    # Retain the explicit period deadline; recurring settings never reopen a closed period.
    return start, min(end, period.deadline)


def review_window(db, period, config):
    shifts = db.scalars(select(m.Shift).where(m.Shift.period_id == period.id)).all()
    windows = [window(period, config, shift.start_at) for shift in shifts] or [
        window(period, config)
    ]
    return min(w[0] for w in windows), max(w[1] for w in windows)


def check_shift(db, shift, config, employee_id=None):
    if config.shift_rules is not None:
        local = shift.start_at.astimezone(ZONE)
        end = shift.end_at.astimezone(ZONE)
        ids = [
            rule.template_id
            for rule in config.shift_rules
            if rule.day == local.weekday()
        ]
        templates = (
            db.scalars(
                select(m.ShiftTemplate).where(
                    m.ShiftTemplate.branch_id
                    == db.get(m.Period, shift.period_id).branch_id,
                    m.ShiftTemplate.id.in_(ids),
                )
            ).all()
            if ids
            else []
        )
        if not any(
            t.name == shift.label
            and t.start_minute == local.hour * 60 + local.minute
            and t.end_minute == end.hour * 60 + end.minute
            for t in templates
        ):
            raise HTTPException(409, "Ca này không được mở đăng ký trong cấu hình.")
    if (
        employee_id
        and not config.allow_overlap
        and db.scalar(
            select(m.Registration.shift_id)
            .join(m.Shift, m.Shift.id == m.Registration.shift_id)
            .where(
                m.Registration.employee_id == employee_id,
                m.Shift.id != shift.id,
                m.Shift.start_at < shift.end_at,
                m.Shift.end_at > shift.start_at,
            )
            .limit(1)
        )
    ):
        raise HTTPException(
            409, "Bạn đã đăng ký ca trùng giờ. Hãy bỏ đăng ký ca cũ trước."
        )


def allowed(db, period, shift=None):
    if db.get(m.RegistrationReview, period.id):
        current = pending(db, period.id)
        now = m.now()
        if (
            not current
            or not period.registration_open
            or now >= current.deadline
            or not policy(db, period.branch_id).enabled
        ):
            raise HTTPException(409, "Đợt đăng ký bổ sung đã đóng.")
        if shift is None:
            raise HTTPException(409, "Đợt bổ sung chỉ cho phép thay đổi đăng ký ca.")
        if shift.start_at <= now:
            raise HTTPException(409, "Không thể thay đổi ca đã bắt đầu.")
        return
    if not db.get(m.RegistrationPolicy, period.branch_id):
        return
    config = policy(db, period.branch_id)
    start, end = window(period, config, shift.start_at if shift else None)
    if not config.enabled or not start <= m.now() < end:
        raise HTTPException(409, "Chưa đến giờ mở hoặc đã đóng đăng ký lịch tuần này.")


@router.get("")
def get(user=Depends(owner), db=Depends(get_db)):
    return policy(db, user.branch_id)


@router.put("")
def save(data: Settings, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    row = db.get(m.RegistrationPolicy, user.branch_id)
    svc.expected(row.version if row else 0, data.version)
    if data.shift_rules:
        ids = {rule.template_id for rule in data.shift_rules}
        found = set(
            db.scalars(
                select(m.ShiftTemplate.id).where(
                    m.ShiftTemplate.branch_id == user.branch_id,
                    m.ShiftTemplate.id.in_(ids),
                )
            )
        )
        if found != ids:
            raise HTTPException(422, "Mẫu ca không tồn tại hoặc không thuộc chi nhánh.")
    # Invalidate a stale owner form before it can restore an older preference.
    if (row.settings.get("enabled", True) if row else True) != data.enabled:
        owner_config = db.get(m.OwnerHrmSettings, (branch.id, "scheduling"))
        if owner_config is None:
            owner_config = m.OwnerHrmSettings(
                branch_id=branch.id, section="scheduling", values={}, version=0
            )
            db.add(owner_config)
        owner_config.values = {**owner_config.values, "allow_preferences": data.enabled}
        owner_config.version += 1
    if not row:
        row = m.RegistrationPolicy(branch_id=user.branch_id)
        db.add(row)
    row.settings = data.model_dump(exclude={"version"})
    row.version = data.version + 1
    branch.revision += 1
    svc.audit(db, user, "registration.policy.update", branch.id)
    return {**row.settings, "version": row.version}


def pending(db, pid):
    return db.scalar(
        select(m.RegistrationRound).where(
            m.RegistrationRound.period_id == pid,
            m.RegistrationRound.closed_at.is_(None),
        )
    )


def snapshot(db, period):
    return [
        dict(
            employee_id=e.id,
            employee_name=e.name,
            shift_id=s.id,
            label=s.label,
            start_at=s.start_at.isoformat(),
            end_at=s.end_at.isoformat(),
        )
        for e, s in db.execute(
            select(m.Employee, m.Shift)
            .select_from(m.Registration)
            .join(m.Employee, m.Employee.id == m.Registration.employee_id)
            .join(m.Shift, m.Shift.id == m.Registration.shift_id)
            .where(
                m.Shift.period_id == period.id, m.Employee.branch_id == period.branch_id
            )
            .order_by(m.Shift.start_at, m.Shift.id, m.Employee.id)
        )
    ]


def key(row):
    return row["employee_id"], row["shift_id"]


def changes(previous, current):
    old = {key(row): row for row in previous}
    new = {key(row): row for row in current}
    # Receipts created before 0088 only contain IDs.
    moved = {
        k
        for k in old.keys() & new.keys()
        if "start_at" in old[k]
        and any(
            old[k][field] != new[k][field] for field in ("start_at", "end_at", "label")
        )
    }
    return {
        "added": [r for k, r in new.items() if k not in old or k in moved],
        "removed": [r for k, r in old.items() if k not in new or k in moved],
    }


def warnings(db, period, rows):
    # Preferences can overlap when allowed. Check the hypothetical combined
    # hours without creating assignments or counting a published shift twice.
    if not rows:
        return []
    branch = db.get(m.Branch, period.branch_id)
    ids = {r["employee_id"] for r in rows}
    employees = {
        e.id: e
        for e in db.scalars(
            select(m.Employee).where(
                m.Employee.id.in_(ids), m.Employee.branch_id == branch.id
            )
        )
    }
    intervals = {key(r): r for r in rows}
    for assignment, sid in db.execute(
        select(m.ActiveAssignment, m.Assignment.shift_id)
        .join(m.Assignment, m.Assignment.id == m.ActiveAssignment.assignment_id)
        .where(
            m.ActiveAssignment.branch_id == branch.id,
            m.ActiveAssignment.employee_id.in_(ids),
            m.ActiveAssignment.start_at < period.end_at + timedelta(days=8),
            m.ActiveAssignment.end_at > period.start_at - timedelta(days=8),
        )
    ):
        intervals[(assignment.employee_id, sid)] = dict(
            employee_id=assignment.employee_id,
            start_at=assignment.start_at,
            end_at=assignment.end_at,
        )
    result = validate(
        dict(
            employees=[
                dict(id=e.id, weekly_minutes=e.weekly_minutes)
                for e in employees.values()
            ],
            daily_minutes=branch.daily_minutes,
            rest_minutes=branch.rest_minutes,
            shifts=[],
            base=list(intervals.values()),
        ),
        [],
    )
    return sorted(
        {
            f"{employees[v['employee_id']].name} · {v['message']}"
            for v in result["violations"]
        }
    )


def state(db, period):
    first = db.get(m.RegistrationReview, period.id)
    history = []
    previous = []
    current = None
    if first:
        previous = [dict(item) for item in first.snapshot]
        history.append(
            dict(
                number=1,
                warnings=first.warnings,
                actor_id=first.actor_id,
                created_at=first.created_at,
                count=len(previous),
                **changes([], previous),
            )
        )
        for row in db.scalars(
            select(m.RegistrationRound)
            .where(m.RegistrationRound.period_id == period.id)
            .order_by(m.RegistrationRound.number)
        ):
            if not row.closed_at:
                current = row
                break
            history.append(
                dict(
                    number=row.number,
                    warnings=row.warnings,
                    actor_id=row.actor_id,
                    created_at=row.closed_at,
                    count=len(row.snapshot),
                    **changes(previous, row.snapshot),
                )
            )
            previous = row.snapshot
    rows = snapshot(db, period)
    # Resolve old ID-only receipts from branch-scoped records, if still present.
    if first and any("label" not in r for r in first.snapshot):
        employees = {
            e.id: e.name
            for e in db.scalars(
                select(m.Employee).where(m.Employee.branch_id == period.branch_id)
            )
        }
        shifts = {
            s.id: s
            for s in db.scalars(select(m.Shift).where(m.Shift.period_id == period.id))
        }
        for item in history[0]["added"]:
            shift = shifts.get(item["shift_id"])
            item.update(
                employee_name=employees.get(item["employee_id"], "Nhân viên cũ"),
                label=shift.label if shift else "Ca đã xóa",
            )
    delta = changes(previous, rows)
    checks = warnings(db, period, rows) if not first or current else []
    version = len(history)
    token = hashlib.sha256(
        json.dumps(
            [period.id, version, bool(current), rows, checks], sort_keys=True
        ).encode()
    ).hexdigest()
    return (
        rows,
        current,
        dict(history=history, version=version, token=token, warnings=checks, **delta),
    )


@router.get("/{pid}/review")
def status(pid: str, user=Depends(owner), db=Depends(get_db)):
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    _, current, info = state(db, period)
    start, end = review_window(db, period, policy(db, period.branch_id))
    last = info["history"][-1] if info["history"] else None
    return dict(
        **info,
        reviewed=bool(last and not current),
        reopened=bool(current),
        created_at=last["created_at"] if last else None,
        count=last["count"] if last else 0,
        opens_at=current.opened_at if current else start,
        closes_at=current.deadline if current else end,
        can_reopen=bool(
            last
            and not current
            and period.end_at > m.now()
            and policy(db, period.branch_id).enabled
        ),
    )


class Reopen(Schema):
    version: int = Field(ge=1)
    deadline: datetime


@router.post("/{pid}/reopen")
def reopen(pid: str, data: Reopen, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    period = svc.scoped(db, m.Period, pid, branch.id)
    now = m.now()
    if not policy(db, branch.id).enabled:
        raise HTTPException(409, "Cơ sở đang tắt đăng ký ca.")
    if not db.get(m.RegistrationReview, pid) or pending(db, pid):
        raise HTTPException(409, "Cần duyệt xong đợt hiện tại trước khi mở đợt mới.")
    number = (
        db.scalar(
            select(m.RegistrationRound.number)
            .where(m.RegistrationRound.period_id == pid)
            .order_by(m.RegistrationRound.number.desc())
            .limit(1)
        )
        or 1
    )
    svc.expected(number, data.version)
    if not data.deadline.tzinfo or not now < data.deadline <= period.end_at:
        raise HTTPException(
            422, "Chọn hạn trong tương lai, không quá cuối tuần làm việc."
        )
    db.add(
        m.RegistrationRound(
            period_id=pid,
            number=number + 1,
            opened_by=user.id,
            opened_at=now,
            deadline=data.deadline,
        )
    )
    period.registration_open = True
    period.deadline = data.deadline
    branch.revision += 1
    svc.audit(db, user, "registration.week.reopen", pid)
    return {"round": number + 1, "deadline": data.deadline}


class Confirmation(Schema):
    token: str | None = None
    close_unchanged: bool = False


def record(db, period, rows, current, actor_id, checks):
    if current:
        current.snapshot = rows
        current.warnings = checks
        current.actor_id = actor_id
        current.closed_at = m.now()
    else:
        db.add(
            m.RegistrationReview(
                period_id=period.id, actor_id=actor_id, snapshot=rows, warnings=checks
            )
        )
    period.registration_open = False


@router.post("/{pid}/review")
def review(
    pid: str, data: Confirmation | None = None, user=Depends(owner), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    period = svc.scoped(db, m.Period, pid, branch.id)
    rows, current, info = state(db, period)
    if info["version"] and not current:
        raise HTTPException(
            409, "Đợt này đã được duyệt. Hãy mở lại đăng ký để bổ sung."
        )
    if not current and db.get(m.RegistrationPolicy, branch.id):
        _, end = review_window(db, period, policy(db, branch.id))
        if m.now() < end:
            raise HTTPException(409, "Đợt đăng ký đầu tiên vẫn đang mở.")
    if not current and not rows:
        raise HTTPException(422, "Tuần chưa có đăng ký để duyệt.")
    data = data or Confirmation()
    if (current or data.token is not None) and data.token != info["token"]:
        raise HTTPException(
            409, "Danh sách đã thay đổi. Đóng hộp thoại và tải lại trước khi duyệt."
        )
    unchanged = not info["added"] and not info["removed"]
    if unchanged != data.close_unchanged:
        raise HTTPException(409, "Kiểm tra lại thay đổi trước khi đóng đợt.")
    record(db, period, rows, current, user.id, info["warnings"])
    branch.revision += 1
    svc.audit(
        db,
        user,
        "registration.week.close" if unchanged else "registration.week.review",
        pid,
    )
    return {"reviewed": True, "count": len(rows)}


def run_registration_reviews():
    with SessionLocal.begin() as db:
        for row in db.scalars(
            select(m.RegistrationPolicy).order_by(m.RegistrationPolicy.branch_id)
        ).all():
            config = policy(db, row.branch_id)
            if not config.enabled or not config.auto_review:
                continue
            branch = db.scalar(
                select(m.Branch).where(m.Branch.id == row.branch_id).with_for_update()
            )
            db.refresh(row)
            config = policy(db, row.branch_id)
            if not branch.active or not config.enabled or not config.auto_review:
                continue
            for period in db.scalars(
                select(m.Period).where(
                    m.Period.branch_id == row.branch_id,
                    m.Period.registration_open.is_(True),
                )
            ):
                current = pending(db, period.id)
                if not current and (
                    period.end_at <= m.now() or db.get(m.RegistrationReview, period.id)
                ):
                    continue
                end = (
                    current.deadline
                    if current
                    else review_window(db, period, config)[1]
                )
                if m.now() < end:
                    continue
                rows = snapshot(db, period)
                if rows or current:
                    record(db, period, rows, current, None, warnings(db, period, rows))
                    branch.revision += 1
