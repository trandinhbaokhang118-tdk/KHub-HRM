"""Monthly salary preferences. A schedule can never manufacture a payment receipt."""

import calendar
import re
import unicodedata
from datetime import datetime, timedelta
from typing import Literal
from zoneinfo import ZoneInfo

from pydantic import Field, StrictBool, field_validator
from sqlalchemy import select
from fastapi import HTTPException

from . import models as m
from .schemas import Schema

HCM = ZoneInfo("Asia/Ho_Chi_Minh")
CLOCK = r"^([01][0-9]|2[0-3]):[0-5][0-9]$"


class RecoveryPercent(Schema):
    mode: Literal["percent"]
    value: int = Field(ge=1, le=100, strict=True)


class RecoveryFixed(Schema):
    mode: Literal["fixed"]
    value: int = Field(ge=1, le=1000000000000, strict=True)


class Salary(Schema):
    recovery_overrides: dict[str, RecoveryPercent | RecoveryFixed] = Field(
        default_factory=dict
    )
    paid_leave_allowance: StrictBool = True
    taxable_night: StrictBool = True
    recovery_mode: Literal["all", "percent", "fixed"] = "all"
    recovery_percent: int = Field(default=20, ge=1, le=100, strict=True)
    recovery_fixed_vnd: int = Field(default=500000, ge=1, le=1000000000000, strict=True)
    round_salary: StrictBool = False
    round_unit: Literal[100, 1000, 10000] = 1000
    start_day: int = Field(default=1, ge=1, le=31, strict=True)
    payment_note: str = Field(default="", max_length=200)
    advance_note: str = Field(default="", max_length=200)
    split: StrictBool = False
    advance_day: int = Field(default=15, ge=1, le=31, strict=True)
    auto_send: StrictBool = False
    send_day: int = Field(default=1, ge=1, le=31, strict=True)
    send_time: str = Field(default="09:00", pattern=CLOCK)
    auto_status: StrictBool = False
    status_day: int = Field(default=5, ge=1, le=31, strict=True)
    status_time: str = Field(default="09:00", pattern=CLOCK)

    @field_validator("payment_note", "advance_note")
    @classmethod
    def validate_template(cls, value):
        if re.search(r"[^ -~]|[{}]", re.sub(r"\{(?:cycle_date|emp_name)\}", "", value)):
            raise ValueError("Invalid transfer template")
        return value


def settings(db, branch_id):
    row = db.get(m.OwnerHrmSettings, (branch_id, "salary"))
    return Salary(**row.values) if row else Salary()


def transfer_note(template, month, name):
    clean = (
        unicodedata.normalize("NFKD", name.replace("Đ", "D").replace("đ", "d"))
        .encode("ascii", "ignore")
        .decode()
    )
    return template.replace(
        "{cycle_date}", f"thang {int(month[5:])} nam {month[:4]}"
    ).replace("{emp_name}", clean)


def on_day(month, day, clock="00:00"):
    return month.replace(
        day=min(day, calendar.monthrange(month.year, month.month)[1]),
        hour=int(clock[:2]),
        minute=int(clock[3:]),
        second=0,
        microsecond=0,
    )


def scheduled(start, day, clock):
    candidate = on_day(start, day, clock)
    if candidate < start:
        candidate = on_day(start.replace(day=1) + timedelta(days=32), day, clock)
    return candidate


def frozen_bounds(item, cycle=None):
    from .payroll import month_bounds

    if "period_start" not in item.snapshot:
        return month_bounds(cycle or item.month)
    return tuple(
        datetime.fromisoformat(item.snapshot[k]) for k in ("period_start", "period_end")
    )


def period(db, branch_id, month):
    from .payroll import month_bounds

    a, b = month_bounds(month)
    day = settings(db, branch_id).start_day
    first, end = on_day(a, day), on_day(b, day)
    previous = (a - timedelta(days=1)).strftime("%Y-%m")
    following = b.strftime("%Y-%m")
    # An archived close pins the same boundaries throughout a reopening.
    for archived, cycle in db.execute(
        select(m.PayrollRevision, m.Payroll.month)
        .join(m.Payroll, m.Payroll.id == m.PayrollRevision.payroll_id)
        .where(
            m.Payroll.branch_id == branch_id,
            m.Payroll.month.in_([previous, month, following]),
        )
    ):
        if cycle == month:
            return frozen_bounds(archived, cycle)
        if cycle == previous:
            first = frozen_bounds(archived, cycle)[1]
        else:
            end = frozen_bounds(archived, cycle)[0]
    # Keep both shared boundaries fixed when an adjacent month has closed.
    for row in db.scalars(
        select(m.Payroll).where(
            m.Payroll.branch_id == branch_id,
            m.Payroll.status == "approved",
            m.Payroll.month.in_([previous, month, following]),
        )
    ):
        if row.month == month:
            return frozen_bounds(row)
        if row.month == previous:
            first = frozen_bounds(row)[1]
        else:
            end = frozen_bounds(row)[0]
    return first, end


def finish(db, employee, month, base):
    config = settings(db, employee.branch_id)
    first, end = period(db, employee.branch_id, month)
    if first.day != 1 or end.day != 1:
        base.update(period_start=first.isoformat(), period_end=end.isoformat())
    if not config.taxable_night:
        base["night_tax_classification"] = "exclude_for_review"
    if config.round_salary:
        unit = config.round_unit
        total = base["total_vnd"]
        rounded = ((total + unit // 2) // unit) * unit
        if total and not rounded:
            raise HTTPException(
                422, "Mức làm tròn đưa lương về 0. Hãy chọn đơn vị nhỏ hơn."
            )
        base.update(rounding_vnd=rounded - total, round_unit=unit, total_vnd=rounded)
    return base


def save_schedule(db, user, old, new):
    state = db.get(m.OwnerHrmSettings, (user.branch_id, "salary_jobs"))
    if not state:
        state = m.OwnerHrmSettings(
            branch_id=user.branch_id, section="salary_jobs", version=0, values={}
        )
        db.add(state)
    data = {**state.values, "owner": user.id}
    for key in ("auto_send", "auto_status", "split"):
        if new[key] and not old[key]:
            data[key] = m.now().isoformat()
        if not new[key]:
            data.pop(key, None)
    state.values = data
    state.version += 1


def due(item, delivery, config, state):
    if (
        not config.auto_status
        or not delivery
        or delivery.status != "confirmed"
        or not state
        or not state.values.get("auto_status")
    ):
        return False
    if not item.approved_at or item.approved_at < datetime.fromisoformat(
        state.values["auto_status"]
    ):
        return False
    return m.now() >= scheduled(
        frozen_bounds(item)[1], config.status_day, config.status_time
    )


def run_salary_jobs():
    from .db import SessionLocal

    with SessionLocal() as db:
        ids = list(
            db.scalars(
                select(m.OwnerHrmSettings.branch_id).where(
                    m.OwnerHrmSettings.section == "salary_jobs"
                )
            )
        )
    for branch_id in ids:
        with SessionLocal.begin() as db:
            branch = db.scalar(
                select(m.Branch)
                .where(m.Branch.id == branch_id, m.Branch.active)
                .with_for_update(skip_locked=True)
            )
            if not branch:
                continue
            state = db.get(m.OwnerHrmSettings, (branch.id, "salary_jobs"))
            if not state or not (
                state.values.get("auto_send") or state.values.get("split")
            ):
                continue
            owner = db.get(m.User, state.values["owner"])
            access = db.get(m.PayrollAccess, branch.id)
            ownership = db.get(m.BranchOwnership, branch.id)
            if (
                not owner
                or not owner.active
                or owner.role != "owner"
                or (
                    ownership.user_id != owner.id
                    if ownership
                    else owner.branch_id != branch.id
                )
                or not access
                or access.expires_at <= m.now()
            ):
                continue
            config = settings(db, branch.id)
            now = m.now().astimezone(HCM)
            if config.auto_send:
                rows = db.scalars(
                    select(m.Payroll).where(
                        m.Payroll.branch_id == branch.id,
                        m.Payroll.status == "approved",
                        m.Payroll.approved_at
                        >= datetime.fromisoformat(state.values["auto_send"]),
                        ~select(m.PayrollDelivery.id)
                        .where(
                            m.PayrollDelivery.payroll_id == m.Payroll.id,
                            m.PayrollDelivery.created_at >= m.Payroll.approved_at,
                        )
                        .exists(),
                    )
                )
                for row in rows:
                    if now < scheduled(
                        frozen_bounds(row)[1], config.send_day, config.send_time
                    ):
                        continue
                    emp = db.get(m.Employee, row.employee_id)
                    account = db.get(m.User, emp.user_id) if emp.user_id else None
                    if (
                        not emp.active
                        or not account
                        or account.role != "employee"
                        or not account.active
                        or emp.branch_id != branch.id
                    ):
                        continue
                    notice = m.Notification(
                        user_id=account.id,
                        message=f"Phiếu lương tháng {row.month} đã được gửi. Mở Thông báo để kiểm tra và xác nhận.",
                    )
                    db.add(notice)
                    db.flush()
                    delivery = m.PayrollDelivery(
                        payroll_id=row.id,
                        notification_id=notice.id,
                        deadline=now + timedelta(days=7),
                        reminder_minutes=0,
                        note="",
                    )
                    db.add(delivery)
                    db.flush()
                    db.add(
                        m.Audit(
                            branch_id=branch.id,
                            actor_id=owner.id,
                            action="payroll.delivery.auto_send",
                            resource_id=delivery.id,
                        )
                    )
            if config.split:
                propose_advance(db, branch.id, owner.id, state, config, now)


def propose_advance(db, branch_id, owner_id, state, config, now):
    from .payroll import calculate_base

    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    for date in (today, today.replace(day=1) - timedelta(days=1)):
        month = date.strftime("%Y-%m")
        if state.values.get("last_advance") == month:
            continue
        first, end = period(db, branch_id, month)
        cutoff = scheduled(first, config.advance_day, "00:00") + timedelta(days=1)
        if not (datetime.fromisoformat(state.values["split"]) <= cutoff <= today < end):
            continue
        for emp in db.scalars(
            select(m.Employee).where(
                m.Employee.branch_id == branch_id, m.Employee.active
            )
        ):
            try:
                days = calculate_base(
                    db, emp.id, month, allow_empty=True, until=cutoff
                )["days"]
            except HTTPException:
                db.add(
                    m.Notification(
                        user_id=owner_id,
                        message=f"Kiểm tra đơn giá của {emp.name} trước khi ứng lương kỳ {month}.",
                    )
                )
                continue
            amount = sum(row["amount_vnd"] for row in days)
            if amount:
                note = transfer_note(config.advance_note, month, emp.name)
                db.add(
                    m.Notification(
                        user_id=owner_id,
                        message=f"Đề xuất ứng lương {month} cho {emp.name} theo công đã duyệt: {amount:,} VND. {note}"[
                            :300
                        ],
                    )
                )
        state.values = {**state.values, "last_advance": month}
        state.version += 1
        db.add(
            m.Audit(
                branch_id=branch_id,
                actor_id=owner_id,
                action="payroll.advance.propose",
                resource_id=branch_id,
            )
        )
