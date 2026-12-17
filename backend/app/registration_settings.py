"""Registration review is a weekly receipt, separate from validated schedule publication."""

from datetime import datetime, time, timedelta
from calendar import monthrange
from typing import Literal
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, model_validator
from sqlalchemy import select
from . import models as m, services as svc
from .security import owner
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
        raise HTTPException(
            409, "Tuần đăng ký đã được duyệt, không thể thay đổi đăng ký."
        )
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


def snapshot(db, period):
    return [
        {"employee_id": r.employee_id, "shift_id": r.shift_id}
        for r in db.scalars(
            select(m.Registration)
            .join(m.Shift, m.Shift.id == m.Registration.shift_id)
            .where(m.Shift.period_id == period.id)
            .order_by(m.Registration.employee_id, m.Registration.shift_id)
        )
    ]


@router.get("/{pid}/review")
def status(pid: str, user=Depends(owner), db=Depends(get_db)):
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    row = db.get(m.RegistrationReview, pid)
    config = policy(db, user.branch_id)
    start, end = review_window(db, period, config)
    return {
        "reviewed": bool(row),
        "created_at": row.created_at if row else None,
        "count": len(row.snapshot) if row else 0,
        "opens_at": start,
        "closes_at": end,
    }


@router.post("/{pid}/review")
def review(pid: str, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    if db.get(m.RegistrationReview, pid):
        raise HTTPException(409, "Tuần này đã được duyệt đăng ký một lần.")
    if db.get(m.RegistrationPolicy, user.branch_id):
        _, end = review_window(db, period, policy(db, user.branch_id))
        if m.now() < end:
            raise HTTPException(
                409, "Chưa đến thời gian duyệt; đợt đăng ký vẫn đang mở."
            )
    rows = snapshot(db, period)
    if not rows:
        raise HTTPException(422, "Tuần chưa có đăng ký để duyệt.")
    db.add(m.RegistrationReview(period_id=pid, actor_id=user.id, snapshot=rows))
    period.registration_open = False
    svc.audit(db, user, "registration.week.review", pid)
    return {"reviewed": True, "count": len(rows)}


def run_registration_reviews():
    with SessionLocal.begin() as db:
        policies = db.scalars(select(m.RegistrationPolicy)).all()
        for row in policies:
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
                    m.Period.end_at > m.now(),
                    m.Period.registration_open.is_(True),
                )
            ):
                _, end = review_window(db, period, config)
                if m.now() < end or db.get(m.RegistrationReview, period.id):
                    continue
                rows = snapshot(db, period)
                if rows:
                    db.add(
                        m.RegistrationReview(
                            period_id=period.id, actor_id=None, snapshot=rows
                        )
                    )
                    period.registration_open = False
