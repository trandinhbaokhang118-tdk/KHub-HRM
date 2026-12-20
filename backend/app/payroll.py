"""Basic hourly gross pay only; no inferred tax, OT or automatic deductions."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from hashlib import sha256
import json
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Header, Query
from pydantic import Field, model_validator
from sqlalchemy import select, func, BigInteger
from . import models as m, services as svc
from .attendance import HCM, Correction, daily_segments
from .db import get_db
from .schemas import Schema
from . import salary_settings as salary
from .security import actor, owner, own_employee

router = APIRouter(prefix="/api/v1")


def month_bounds(month):
    try:
        first = date.fromisoformat(month + "-01")
        next_day = date(first.year + (first.month == 12), first.month % 12 + 1, 1)
    except ValueError:
        raise HTTPException(422, "Tháng không hợp lệ.") from None
    return datetime.combine(first, datetime.min.time(), tzinfo=HCM), datetime.combine(
        next_day, datetime.min.time(), tzinfo=HCM
    )


def ensure_open(db, employee_id, start, end):
    # All callers hold the branch lock; immutable closed periods require a later adjustment workflow.
    for closed in db.scalars(
        select(m.Payroll).where(
            m.Payroll.employee_id == employee_id, m.Payroll.status == "approved"
        )
    ):
        first, following = salary.frozen_bounds(closed)
        if start < following and end > first:
            raise HTTPException(
                409,
                "Tháng lương đã chốt; không thêm công vào kỳ đã chốt. Cần quy trình điều chỉnh riêng.",
            )


class Rate(Schema):
    employee_id: str
    effective_day: date
    hourly_vnd: int | None = Field(default=None, strict=True, ge=1, le=100000000)
    monthly_vnd: int | None = Field(default=None, strict=True, ge=1, le=1000000000000)
    reason: str = Field(min_length=10, max_length=500)

    @model_validator(mode="after")
    def basis(self):
        if (self.hourly_vnd is None) == (self.monthly_vnd is None):
            raise ValueError("Chọn đúng một đơn giá giờ hoặc lương tháng.")
        return self


class Generate(Schema):
    employee_id: str
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    version: int = Field(default=0, ge=0)
    fingerprint: str | None = Field(default=None, pattern=r"^[a-f0-9]{64}$")


class Approve(Schema):
    version: int = Field(ge=1)


class Payment(Schema):
    amount_vnd: int = Field(strict=True, ge=1, le=1000000000000)
    method: Literal["cash", "bank_transfer"]
    reference: str = Field(min_length=3, max_length=120)
    reason: str = Field(min_length=10, max_length=500)
    paid_at: datetime

    @model_validator(mode="after")
    def time(self):
        if (
            self.paid_at.tzinfo is None
            or self.paid_at.utcoffset() is None
            or self.paid_at > m.now()
        ):
            raise ValueError("Ngày trả tiền phải có múi giờ và không ở tương lai.")
        self.paid_at = self.paid_at.astimezone(timezone.utc)
        return self


def owned_employee(db, user, eid):
    emp = svc.scoped(db, m.Employee, eid, user.branch_id)
    if not emp.user_id or db.get(m.User, emp.user_id).role != "employee":
        raise HTTPException(
            409,
            "Chỉ áp dụng cho hồ sơ có tài khoản nhân viên; vẫn đối soát công lịch sử khi ngừng hoạt động.",
        )
    if emp.user_id == user.id:
        raise HTTPException(403, "Không tự chốt lương hoặc thanh toán cho mình.")
    return emp


@router.get("/payroll/rates")
def rates(employee_id: str, user=Depends(owner), db=Depends(get_db)):
    svc.scoped(db, m.Employee, employee_id, user.branch_id)
    boundary = first_open_rate_day(db, employee_id)
    return [
        dict(
            id=x.id,
            effective_day=x.effective_day,
            locked=bool(boundary and x.effective_day < boundary),
            hourly_vnd=x.hourly_vnd,
            monthly_vnd=x.monthly_vnd,
            reason=x.reason,
        )
        for x in db.scalars(
            select(m.WageRate)
            .where(
                m.WageRate.retired_at.is_(None),
                m.WageRate.employee_id == employee_id,
                m.WageRate.branch_id == user.branch_id,
            )
            .order_by(m.WageRate.effective_day.desc())
        )
    ]


@router.post("/payroll/rates", status_code=201)
def rate_create(data: Rate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    owned_employee(db, user, data.employee_id)
    day = data.effective_day.isoformat()
    check_rate_period(db, data.employee_id, day)
    return insert_rate(db, user, data)


def insert_rate(db, user, data, previous=None):
    day = data.effective_day.isoformat()
    if db.scalar(
        select(m.WageRate.id).where(
            m.WageRate.employee_id == data.employee_id,
            m.WageRate.effective_day == day,
            m.WageRate.retired_at.is_(None),
        )
    ):
        raise HTTPException(409, "Ngày này đã có đơn giá. Hãy sửa đơn giá hiện có.")
    item = m.WageRate(
        branch_id=user.branch_id,
        employee_id=data.employee_id,
        effective_day=day,
        hourly_vnd=data.hourly_vnd,
        monthly_vnd=data.monthly_vnd,
        created_by=user.id,
        reason=data.reason,
    )
    db.add(item)
    db.flush()
    svc.audit(db, user, "payroll.rate.create", item.id)
    updated, incomplete = refresh_rate_drafts(db, user, item, previous)
    return dict(id=item.id, updated_drafts=updated, incomplete_drafts=incomplete)


class RemoveRate(Schema):
    reason: str = Field(min_length=10, max_length=500)


def retire_rate(db, user, rid, reason, replacement=None):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.WageRate, rid, user.branch_id)
    if row.retired_at is not None:
        raise HTTPException(409, "Đơn giá đã thay đổi. Tải lại danh sách.")
    if replacement and replacement.employee_id != row.employee_id:
        raise HTTPException(422, "Không thể chuyển đơn giá sang nhân viên khác.")
    owned_employee(db, user, row.employee_id)
    check_rate_period(db, row.employee_id, row.effective_day)
    if replacement:
        check_rate_period(db, row.employee_id, replacement.effective_day.isoformat())
    row.retired_at = m.now()
    row.retired_by = user.id
    row.retirement_reason = reason
    db.flush()
    svc.audit(
        db, user, "payroll.rate.replace" if replacement else "payroll.rate.remove", rid
    )
    if replacement:
        return insert_rate(db, user, replacement, row)
    updated, incomplete = refresh_rate_drafts(db, user, row)
    return dict(id=rid, updated_drafts=updated, incomplete_drafts=incomplete)


@router.post("/payroll/rates/{rid}/revise")
def revise_rate(rid: str, data: Rate, user=Depends(owner), db=Depends(get_db)):
    return retire_rate(db, user, rid, data.reason, data)


@router.post("/payroll/rates/{rid}/remove")
def remove_rate(rid: str, data: RemoveRate, user=Depends(owner), db=Depends(get_db)):
    return retire_rate(db, user, rid, data.reason)


def approved_days(db, employee_id, first, following):
    work = db.scalars(
        select(m.ApprovedWork)
        .where(
            m.ApprovedWork.replaced_by.is_(None),
            m.ApprovedWork.employee_id == employee_id,
            m.ApprovedWork.start_at < following,
            m.ApprovedWork.end_at > first,
        )
        .order_by(m.ApprovedWork.id)
    ).all()
    days = {}
    for row in work:
        for day, seconds in daily_segments(row):
            if first.date() <= day < following.date():
                group = days.setdefault(
                    day.isoformat(), dict(seconds=0, sources=[], overtime_segments=[])
                )
                group["seconds"] += seconds
                group["sources"].append(row.id)
                if row.overtime:
                    group["overtime_segments"].append(
                        {"work_id": row.id, "seconds": seconds, **row.overtime}
                    )
    return days


def calculate_base(db, employee_id, month, allow_empty=False, until=None):
    from .payroll_policy import effective_policy

    employee = db.get(m.Employee, employee_id)
    first, following = salary.period(db, employee.branch_id, month)
    if until:
        following = min(until, following)
    days = approved_days(db, employee_id, first, following)
    if not days and not allow_empty:
        raise HTTPException(409, "Chưa có công được duyệt trong tháng.")
    rates = db.scalars(
        select(m.WageRate)
        .where(m.WageRate.retired_at.is_(None), m.WageRate.employee_id == employee_id)
        .order_by(m.WageRate.effective_day)
    ).all()
    result = []
    for day, group in sorted(days.items()):
        if group["seconds"] == 0:
            continue
        rate = next((r for r in reversed(rates) if r.effective_day <= day), None)
        if not rate:
            raise HTTPException(409, f"Chưa có đơn giá hiệu lực ngày {day}.")
        standard = effective_policy(db, employee.branch_id, "standard", day)
        factor = effective_policy(db, employee.branch_id, "factor", day)
        multiplier = (
            Decimal(factor.config["multiplier"])
            if factor and factor.active and factor.config.get("apply_on_payroll", False)
            else Decimal(1)
        )
        formulas = {}
        if rate.monthly_vnd is not None:
            if not standard or not standard.active:
                raise HTTPException(
                    409, f"Chưa có công chuẩn hiệu lực ngày {day} cho lương tháng."
                )
            monthly_days = standard.config.get("monthly_days")
            month_days = monthly_days[int(day[5:7]) - 1] if monthly_days else None
            standard_days = Decimal(month_days or standard.config["days"])
            denominator = standard_days * Decimal(standard.config["hours"]) * 3600
            unit = Decimal(rate.monthly_vnd) * 3600 / denominator
            formulas["standard_policy"] = {
                "id": standard.id,
                "version": standard.version,
                "config": standard.config,
            }
            formulas["monthly_vnd"] = rate.monthly_vnd
        else:
            unit = Decimal(rate.hourly_vnd)
        if (
            multiplier != 1
            or factor
            and factor.active
            and factor.config.get("apply_on_payroll", False)
        ):
            formulas["factor_policy"] = {
                "id": factor.id,
                "version": factor.version,
                "config": factor.config,
            }
        overtime_seconds = sum(
            segment["seconds"] for segment in group["overtime_segments"]
        )
        normal_amount = (
            Decimal(group["seconds"] - overtime_seconds)
            * unit
            * multiplier
            / Decimal(3600)
        )
        overtime_amount = sum(
            (
                Decimal(segment["seconds"])
                * unit
                * Decimal(segment["percent"])
                / Decimal(100)
                / Decimal(3600)
                for segment in group["overtime_segments"]
            ),
            Decimal(0),
        )
        amount = int(
            (normal_amount + overtime_amount).quantize(
                Decimal(1), rounding=ROUND_HALF_UP
            )
        )
        for segment in group["overtime_segments"]:
            segment["amount_vnd"] = int(
                (
                    Decimal(segment["seconds"])
                    * unit
                    * Decimal(segment["percent"])
                    / Decimal(100)
                    / Decimal(3600)
                ).quantize(Decimal(1), rounding=ROUND_HALF_UP)
            )
        result.append(
            dict(
                day=day,
                **group,
                rate_id=rate.id,
                hourly_vnd=rate.hourly_vnd,
                amount_vnd=amount,
                **formulas,
            )
        )
    if not result and not allow_empty:
        raise HTTPException(409, "Tháng chưa có thời gian làm việc được tính.")
    base = dict(
        days=result,
        total_vnd=sum(x["amount_vnd"] for x in result),
        seconds=sum(x["seconds"] for x in result),
        formula="daily_seconds * hourly_vnd / 3600; ROUND_HALF_UP per employee/day",
        scope="basic_hourly_gross",
        source="independently_approved_actual_work",
    )
    if any("monthly_vnd" in row or "factor_policy" in row for row in result):
        base["formula"] = (
            "daily approved_seconds * (hourly_vnd OR monthly_vnd/(standard_days*standard_hours)) * explicit_factor / 3600; ROUND_HALF_UP per day; no scheduled hours"
        )
        base["scope"] = "configured_actual_work_gross"
    if any(row["overtime_segments"] for row in result):
        base["formula"] = (
            "normal approved seconds * rate * configured factor + overtime approved seconds * rate * explicit percent / 100; ROUND_HALF_UP per day; no factor stacking for overtime"
        )
        base["scope"] = "configured_actual_work_gross"
        base["overtime_tax_classification"] = (
            "explicit_review_metadata_only_not_tax_withholding"
        )
    union = effective_policy(db, employee.branch_id, "union", first.date().isoformat())
    if (
        result
        and union
        and union.active
        and union.config.get("apply_on_payroll", False)
        and employee_id in union.config.get("employee_ids", [])
    ):
        base["employer_union_vnd"] = union.config["amount_vnd"]
        base["union_policy"] = {
            "id": union.id,
            "version": union.version,
            "config": union.config,
        }
    return base


def open_adjustments(db, employee_id, month):
    """Reserve earlier drafts once, and respect every immutable close even after a reopen."""
    entries = db.scalars(
        select(m.PaidAdjustment)
        .join(m.Payroll)
        .where(
            m.Payroll.employee_id == employee_id,
            m.PaidAdjustment.target_month <= month,
            m.Payroll.month < m.PaidAdjustment.target_month,
        )
        .order_by(
            m.PaidAdjustment.target_month, m.Payroll.month, m.PaidAdjustment.sequence
        )
    ).all()
    if not entries:
        return []
    applied = {}
    for lines in db.scalars(
        select(m.Payroll.snapshot["carry"]).where(
            m.Payroll.employee_id == employee_id,
            m.Payroll.month != month,
            m.Payroll.month >= entries[0].target_month,
            (m.Payroll.status == "approved") | (m.Payroll.month < month),
            m.Payroll.snapshot.has_key("carry"),
        )
    ):
        for line in lines:
            key = line["id"]
            applied[key] = applied.get(key, 0) + line.get(
                "applied_vnd", line["delta_vnd"]
            )
    pending = []
    for entry in entries:
        delta = entry.details["delta_vnd"]
        if delta > 0 and entry.target_month != month:
            continue
        due = delta - applied.get(entry.id, 0)
        if due and (delta > 0 or due < 0):
            pending.append(dict(id=entry.id, **entry.details, due_vnd=due))
    return pending


def calculate(db, employee_id, month):
    from .payroll_finance import approved_sources, combine_snapshot

    carry = open_adjustments(db, employee_id, month)
    sources = approved_sources(db, employee_id, month)
    base = calculate_base(
        db,
        employee_id,
        month,
        allow_empty=bool(carry)
        or any(row.kind in ("credit", "performance", "insurance") for row in sources),
    )
    result = salary.finish(
        db, db.get(m.Employee, employee_id), month, combine_snapshot(base, sources)
    )
    if carry:
        # Apply credits before recovering the oldest overpayments. Never round a balance twice.
        available = result["total_vnd"] + sum(max(0, x["due_vnd"]) for x in carry)
        budget = available
        if any(x["due_vnd"] < 0 for x in carry):
            config = salary.settings(db, db.get(m.Employee, employee_id).branch_id)
            override = config.recovery_overrides.get(employee_id)
            mode = override.mode if override else config.recovery_mode
            if mode != "all":
                if mode == "percent":
                    value = override.value if override else config.recovery_percent
                    budget = available * value // 100
                else:
                    value = override.value if override else config.recovery_fixed_vnd
                    budget = min(available, value)
                result["recovery_limit"] = dict(
                    mode=mode,
                    value=value,
                    base_vnd=available,
                    limit_vnd=budget,
                )
                if override:
                    result["recovery_limit"]["personal"] = True
        for line in carry:
            due = line["due_vnd"]
            amount = max(due, -budget)
            if due < 0:
                available += amount
                budget += amount
            line.update(applied_vnd=amount, remaining_recovery_vnd=amount - due)
        if available > 1000000000000:
            raise HTTPException(409, "Tổng lương sau điều chỉnh vượt giới hạn.")
        result.update(
            carry=carry,
            carry_vnd=available - result["total_vnd"],
            recovery_vnd=sum(max(0, -x["applied_vnd"]) for x in carry),
            recovery_left_vnd=sum(x["remaining_recovery_vnd"] for x in carry),
            total_vnd=available,
        )
    return result


def refresh_work_drafts(db, user, employee, start, end):
    """Called under the branch lock after the final approval has flushed."""
    from .payroll_delivery import access_info

    if not access_info(db, user)["enabled"]:
        return
    # A late start day can place work in the previous calendar month's cycle.
    cursor = start.astimezone(HCM).date().replace(day=1)
    cursor = (cursor - timedelta(days=1)).replace(day=1)
    last = (end - timedelta(microseconds=1)).astimezone(HCM).date()
    while cursor <= last:
        month = cursor.strftime("%Y-%m")
        cursor = (cursor + timedelta(days=32)).replace(day=1)
        first, following = salary.period(db, employee.branch_id, month)
        if start >= following or end <= first:
            continue
        # The branch lock also serializes creation when there is no row to lock.
        draft = db.scalar(
            select(m.Payroll)
            .where(
                m.Payroll.branch_id == employee.branch_id,
                m.Payroll.employee_id == employee.id,
                m.Payroll.month == month,
            )
            .with_for_update()
        )
        if draft and draft.status != "draft":
            continue
        refresh_draft(db, user, employee.id, month, first, following, draft)
    db.flush()


def first_open_rate_day(db, employee_id):
    closed = db.scalars(
        select(m.Payroll)
        .where(m.Payroll.employee_id == employee_id, m.Payroll.status == "approved")
        .order_by(m.Payroll.month.desc())
        .limit(1)
    ).first()
    return (
        salary.frozen_bounds(closed)[1].astimezone(HCM).date().isoformat()
        if closed
        else None
    )


def check_rate_period(db, employee_id, day):
    boundary = first_open_rate_day(db, employee_id)
    if boundary and day < boundary:
        raise HTTPException(
            409, "Đơn giá ảnh hưởng kỳ đã chốt. Chọn ngày hiệu lực sau kỳ đó."
        )


def refresh_rate_drafts(db, user, rate, previous=None):
    """Reprice only existing drafts with approved work covered by this new rate."""
    from .payroll_delivery import access_info

    if not access_info(db, user)["enabled"]:
        return 0, 0
    updated = incomplete = 0
    windows = []
    for day in {rate.effective_day, (previous or rate).effective_day}:
        next_day = db.scalar(
            select(func.min(m.WageRate.effective_day)).where(
                m.WageRate.employee_id == rate.employee_id,
                m.WageRate.retired_at.is_(None),
                m.WageRate.effective_day > day,
            )
        )
        windows.append((day, next_day))
    drafts = db.scalars(
        select(m.Payroll)
        .where(
            m.Payroll.branch_id == user.branch_id,
            m.Payroll.employee_id == rate.employee_id,
            m.Payroll.status == "draft",
        )
        .order_by(m.Payroll.month)
        .with_for_update()
    ).all()
    cascade = False
    for draft in drafts:
        if not any(
            day <= d["day"] and (not next_day or d["day"] < next_day)
            for d in draft.snapshot.get("days", ())
            for day, next_day in windows
        ) and not (
            cascade
            and (
                draft.snapshot.get("carry")
                or open_adjustments(db, rate.employee_id, draft.month)
            )
        ):
            continue
        first, following = salary.period(db, user.branch_id, draft.month)
        version = draft.version
        had_carry = bool(draft.snapshot.get("carry"))
        refresh_draft(
            db,
            user,
            rate.employee_id,
            draft.month,
            first,
            following,
            draft,
            cascade=False,
        )
        cascade = cascade or had_carry or bool(draft.snapshot.get("carry"))
        if "work_sync_error" in draft.snapshot:
            incomplete += 1
        elif draft.version != version:
            updated += 1
    db.flush()
    return updated, incomplete


def refresh_draft(
    db, user, employee_id, month, first, following, draft, *, cascade=True
):
    had_recovery = bool(draft and draft.snapshot.get("carry"))
    try:
        snapshot = calculate(db, employee_id, month)
    except HTTPException as error:
        if error.status_code not in (409, 422):
            raise
        # Keep actual time visible. Never present a partial wage as final.
        days = [
            dict(day=day, **group, amount_vnd=0)
            for day, group in sorted(
                approved_days(db, employee_id, first, following).items()
            )
            if group["seconds"]
        ]
        snapshot = dict(
            days=days,
            seconds=sum(d["seconds"] for d in days),
            total_vnd=0,
            work_sync_error=str(error.detail),
        )
    if not snapshot["seconds"] and not draft and not snapshot.get("carry"):
        return
    if not draft:
        draft = m.Payroll(
            branch_id=user.branch_id,
            employee_id=employee_id,
            month=month,
            created_by=user.id,
            snapshot=snapshot,
            total_vnd=snapshot["total_vnd"],
        )
        db.add(draft)
        db.flush()
        svc.audit(db, user, "payroll.work_create", draft.id)
    elif snapshot != draft.snapshot:
        draft.snapshot = snapshot
        draft.total_vnd = snapshot["total_vnd"]
        draft.version += 1
        svc.audit(db, user, "payroll.work_refresh", draft.id)
    if "work_sync_error" in snapshot:
        svc.audit(db, user, "payroll.work_refresh_failed", draft.id)
    db.flush()
    if cascade and (had_recovery or snapshot.get("carry")):
        refresh_recoveries(db, user, employee_id, month)


def refresh_recovery_limits(db, user, changed, overrides, general):
    # Reprice in month order so later drafts see the new reservations once.
    affected = (
        select(m.Payroll.employee_id)
        .join(m.PaidAdjustment)
        .where(
            m.Payroll.branch_id == user.branch_id,
            m.PaidAdjustment.details["delta_vnd"].astext.cast(BigInteger) < 0,
        )
    )
    if general:
        affected = affected.where(
            m.Payroll.employee_id.not_in(overrides.keys() - changed)
        )
    else:
        affected = affected.where(m.Payroll.employee_id.in_(changed))
    drafts = db.scalars(
        select(m.Payroll)
        .where(
            m.Payroll.branch_id == user.branch_id,
            m.Payroll.status == "draft",
            m.Payroll.employee_id.in_(affected),
        )
        .order_by(m.Payroll.employee_id, m.Payroll.month)
    ).all()
    for draft in drafts:
        if not draft.snapshot.get("carry") and not open_adjustments(
            db, draft.employee_id, draft.month
        ):
            continue
        first, end = salary.period(db, user.branch_id, draft.month)
        refresh_draft(
            db, user, draft.employee_id, draft.month, first, end, draft, cascade=False
        )


def refresh_recoveries(db, user, eid, month, *, closing=False):
    # The branch lock serializes payment, attendance, rate and approval writers.
    drafts = db.scalars(
        select(m.Payroll)
        .where(
            m.Payroll.employee_id == eid,
            m.Payroll.status == "draft",
            m.Payroll.month != month,
            (m.Payroll.month > month) if not closing else True,
        )
        .order_by(m.Payroll.month)
    ).all()
    for draft in drafts:
        if not draft.snapshot.get("carry") and (
            draft.month < month or not open_adjustments(db, eid, draft.month)
        ):
            continue
        first, end = salary.period(db, user.branch_id, draft.month)
        refresh_draft(db, user, eid, draft.month, first, end, draft, cascade=False)


def dto(db, item):
    delivery = db.scalar(
        select(m.PayrollDelivery)
        .where(
            m.PayrollDelivery.payroll_id == item.id,
            m.PayrollDelivery.created_at >= item.approved_at
            if item.approved_at
            else False,
        )
        .order_by(m.PayrollDelivery.created_at.desc(), m.PayrollDelivery.id)
        .limit(1)
    )
    employee = db.get(m.Employee, item.employee_id)
    department = (
        db.get(m.Department, employee.department_id) if employee.department_id else None
    )
    level = db.get(m.CatalogEntry, employee.level_id) if employee.level_id else None
    paid = db.scalar(
        select(func.coalesce(func.sum(m.PayrollPayment.amount_vnd), 0)).where(
            m.PayrollPayment.payroll_id == item.id,
            ~select(m.PayrollPaymentReversal.id)
            .where(m.PayrollPaymentReversal.payment_id == m.PayrollPayment.id)
            .exists(),
        )
    )
    config = salary.settings(db, item.branch_id)
    return dict(
        reopened=item.status == "draft"
        and bool(
            db.scalar(
                select(m.PayrollRevision.id)
                .where(m.PayrollRevision.payroll_id == item.id)
                .limit(1)
            )
        ),
        paid_changes=[
            dict(target=x.target_month, **x.details)
            for x in db.scalars(
                select(m.PaidAdjustment)
                .where(m.PaidAdjustment.payroll_id == item.id)
                .order_by(m.PaidAdjustment.sequence)
            )
        ]
        if paid
        else [],
        payment_note=salary.transfer_note(
            config.payment_note, item.month, employee.name
        ),
        payment_due=paid < item.payable_vnd
        and salary.due(
            item,
            delivery,
            config,
            db.get(m.OwnerHrmSettings, (item.branch_id, "salary_jobs")),
        ),
        id=item.id,
        employee_id=item.employee_id,
        name=employee.name,
        department_name=department.name if department else None,
        level_name=level.name if level else None,
        employment_status=employee.employment_status,
        month=item.month,
        status=item.status,
        version=item.version,
        snapshot=item.snapshot,
        original_vnd=item.total_vnd,
        total_vnd=item.payable_vnd,
        paid_vnd=paid,
        remaining_vnd=item.payable_vnd - paid,
        approved_at=item.approved_at,
        delivery_status=delivery.status if delivery else None,
        confirmed_at=delivery.confirmed_at if delivery else None,
    )


def fingerprint(data, snapshot):
    return sha256(
        json.dumps(
            {
                "employee_id": data.employee_id,
                "month": data.month,
                "version": data.version,
                "snapshot": snapshot,
            },
            sort_keys=True,
            ensure_ascii=False,
            separators=(",", ":"),
        ).encode()
    ).hexdigest()


@router.post("/payroll/preview")
def preview(data: Generate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    owned_employee(db, user, data.employee_id)
    from .payroll_delivery import require_access

    require_access(db, user)
    snapshot = calculate(db, data.employee_id, data.month)
    return {"snapshot": snapshot, "fingerprint": fingerprint(data, snapshot)}


@router.post("/payroll/generate")
def generate(data: Generate, user=Depends(owner), db=Depends(get_db)):
    from .payroll_delivery import require_access

    svc.lock_branch(db, user)
    require_access(db, user)
    owned_employee(db, user, data.employee_id)
    item = db.scalar(
        select(m.Payroll).where(
            m.Payroll.employee_id == data.employee_id, m.Payroll.month == data.month
        )
    )
    if item:
        if item.status != "draft":
            raise HTTPException(409, "Kỳ đã chốt, không tạo lại hoặc ghi đè.")
        svc.expected(item.version, data.version)
    elif data.version != 0:
        raise HTTPException(409, "Kỳ lương chưa tồn tại; tải lại trước khi tạo.")
    snapshot = calculate(db, data.employee_id, data.month)
    requires_preview = (
        any("monthly_vnd" in row or "factor_policy" in row for row in snapshot["days"])
        or "rounding_vnd" in snapshot
        or "period_start" in snapshot
        or "union_policy" in snapshot
    )
    if requires_preview and not data.fingerprint:
        raise HTTPException(
            409, "Công thức cấu hình cần xem trước và xác nhận trước khi lập nháp."
        )
    if data.fingerprint and data.fingerprint != fingerprint(data, snapshot):
        raise HTTPException(
            409, "Công, đơn giá hoặc cấu hình đã đổi; xem trước lại trước khi xác nhận."
        )
    if not item:
        item = m.Payroll(
            branch_id=user.branch_id,
            employee_id=data.employee_id,
            month=data.month,
            created_by=user.id,
        )
        db.add(item)
    else:
        item.version += 1
    item.snapshot = snapshot
    item.total_vnd = snapshot["total_vnd"]
    db.flush()
    if snapshot.get("carry"):
        refresh_recoveries(db, user, item.employee_id, item.month)
    svc.audit(db, user, "payroll.generate", item.id)
    return dto(db, item)


class Reopen(Approve):
    reason: str = Field(min_length=10, max_length=500)


@router.post("/payroll/{pid}/reopen")
def reopen(pid: str, data: Reopen, user=Depends(owner), db=Depends(get_db)):
    from .payroll_delivery import require_access

    svc.lock_branch(db, user)
    require_access(db, user)
    item = svc.scoped(db, m.Payroll, pid, user.branch_id)
    owned_employee(db, user, item.employee_id)
    svc.expected(item.version, data.version)
    if item.status != "approved":
        raise HTTPException(409, "Kỳ lương đã được mở lại.")
    if dto(db, item)["paid_vnd"]:
        raise HTTPException(
            409, "Kỳ đã ghi nhận thanh toán. Cần đối soát chứng từ trước khi mở lại."
        )
    db.add(
        m.PayrollRevision(
            payroll_id=pid,
            version=item.version,
            total_vnd=item.total_vnd,
            snapshot=item.snapshot,
            approved_by=item.approved_by,
            approved_at=item.approved_at,
            reopened_by=user.id,
            reason=data.reason,
        )
    )
    for delivery in db.scalars(
        select(m.PayrollDelivery).where(
            m.PayrollDelivery.payroll_id == pid, m.PayrollDelivery.status != "cancelled"
        )
    ):
        delivery.status = "cancelled"
        delivery.cancel_reason = data.reason
        svc.audit(db, user, "payroll.delivery.cancel", delivery.id)
    db.flush()
    item.status = "draft"
    item.approved_at = None
    item.approved_by = None
    item.version += 1
    db.flush()
    if item.snapshot.get("carry") or open_adjustments(db, item.employee_id, item.month):
        first, end = salary.period(db, item.branch_id, item.month)
        refresh_draft(db, user, item.employee_id, item.month, first, end, item)
    svc.audit(db, user, "payroll.reopen", pid)
    svc.notify(
        db,
        item.employee_id,
        f"Phiếu lương tháng {item.month} đã được mở lại để hiệu chỉnh. Vui lòng chờ bản chốt mới.",
    )
    return dto(db, item)


@router.get("/payroll/{pid}/revisions")
def revisions(pid: str, user=Depends(owner), db=Depends(get_db)):
    item = svc.scoped(db, m.Payroll, pid, user.branch_id)
    history = db.scalars(
        select(m.PayrollRevision)
        .where(m.PayrollRevision.payroll_id == pid)
        .order_by(m.PayrollRevision.version.desc())
    ).all()
    first, end = salary.period(db, user.branch_id, item.month)
    work = []
    if history and item.status == "draft":
        work = [
            dict(
                id=w.id,
                start_at=w.start_at,
                end_at=w.end_at,
                break_start=w.break_start,
                break_end=w.break_end,
            )
            for w in db.scalars(
                select(m.ApprovedWork)
                .where(
                    m.ApprovedWork.branch_id == user.branch_id,
                    m.ApprovedWork.employee_id == item.employee_id,
                    m.ApprovedWork.replaced_by.is_(None),
                    m.ApprovedWork.start_at < end,
                    m.ApprovedWork.end_at > first,
                )
                .order_by(m.ApprovedWork.start_at)
            )
        ]
    return dict(
        work=work,
        history=[
            dict(
                version=r.version,
                reason=r.reason,
                total_vnd=r.total_vnd,
                seconds=r.snapshot.get("seconds", 0),
                approved_at=r.approved_at,
                created_at=r.created_at,
                actor=db.get(m.User, r.reopened_by).name,
            )
            for r in history
        ],
    )


class HourChange(Correction):
    version: int = Field(ge=1)
    reason: str = Field(min_length=10, max_length=500)


@router.post("/payroll/{pid}/work/{wid}", status_code=201)
def request_hours(
    pid: str, wid: str, data: HourChange, user=Depends(owner), db=Depends(get_db)
):
    from .attendance import create_for_employee
    from .payroll_delivery import require_access

    svc.lock_branch(db, user)
    require_access(db, user)
    item = svc.scoped(db, m.Payroll, pid, user.branch_id)
    svc.expected(item.version, data.version)
    emp = owned_employee(db, user, item.employee_id)
    old = svc.scoped(db, m.ApprovedWork, wid, user.branch_id)
    first, end = salary.period(db, user.branch_id, item.month)
    if old.employee_id != emp.id or old.start_at >= end or old.end_at <= first:
        raise HTTPException(404, "Không tìm thấy giờ công trong kỳ.")
    if (
        item.status != "draft"
        or old.replaced_by
        or not db.scalar(
            select(m.PayrollRevision.id).where(m.PayrollRevision.payroll_id == pid)
        )
    ):
        raise HTTPException(409, "Chỉ điều chỉnh giờ công của kỳ đã mở lại.")
    ensure_open(db, emp.id, old.start_at, old.end_at)
    if (
        data.start_at.astimezone(HCM).date() != old.start_at.astimezone(HCM).date()
        or data.start_at >= end
        or data.end_at <= first
    ):
        raise HTTPException(422, "Giữ nguyên ngày bắt đầu và kỳ công đang sửa.")
    if db.scalar(
        select(m.WorkCorrection.id).where(
            m.WorkCorrection.employee_id == emp.id,
            m.WorkCorrection.status == "pending",
            m.WorkCorrection.details["replaces_work"].astext == wid,
        )
    ):
        raise HTTPException(409, "Đã có yêu cầu sửa giờ đang chờ duyệt.")
    return create_for_employee(
        db,
        user,
        emp,
        Correction(**data.model_dump(exclude={"version"})),
        replacement=old,
    )


@router.post("/payroll/{pid}/approve")
def approve(pid: str, data: Approve, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    item = svc.scoped(db, m.Payroll, pid, user.branch_id)
    owned_employee(db, user, item.employee_id)
    svc.expected(item.version, data.version)
    if item.status != "draft":
        raise HTTPException(409, "Kỳ lương đã chốt.")
    first, following = salary.period(db, item.branch_id, item.month)
    if following > m.now():
        raise HTTPException(409, "Chỉ chốt tháng đã kết thúc theo giờ Việt Nam.")
    pending = db.scalar(
        select(m.WorkCorrection.id).where(
            m.WorkCorrection.employee_id == item.employee_id,
            m.WorkCorrection.status == "pending",
            (
                (m.WorkCorrection.start_at < following)
                & (m.WorkCorrection.end_at > first)
            )
            | m.WorkCorrection.details["replaces_work"].astext.in_(
                select(m.ApprovedWork.id).where(
                    m.ApprovedWork.employee_id == item.employee_id,
                    m.ApprovedWork.start_at < following,
                    m.ApprovedWork.end_at > first,
                )
            ),
        )
    )
    if pending:
        raise HTTPException(409, "Còn yêu cầu công chờ duyệt trong tháng.")
    pending_money = db.scalar(
        select(m.PayrollVoucher.id).where(
            m.PayrollVoucher.employee_id == item.employee_id,
            m.PayrollVoucher.month == item.month,
            m.PayrollVoucher.status.in_(["draft", "pending_employee", "acknowledged"]),
        )
    )
    if pending_money:
        raise HTTPException(
            409, "Còn phiếu tiền chờ xử lý trong tháng; duyệt hoặc hủy trước khi chốt."
        )
    if item.snapshot.get("work_sync_error"):
        raise HTTPException(409, item.snapshot["work_sync_error"])
    if calculate(db, item.employee_id, item.month) != item.snapshot:
        raise HTTPException(
            409,
            "Công, đơn giá hoặc nguồn điều chỉnh đã đổi; tính lại bản nháp trước khi chốt.",
        )
    item.status = "approved"
    item.version += 1
    item.approved_by = user.id
    item.approved_at = m.now()
    db.flush()
    if item.snapshot.get("carry"):
        refresh_recoveries(db, user, item.employee_id, item.month, closing=True)
    svc.audit(db, user, "payroll.approve", item.id)
    svc.notify(
        db,
        item.employee_id,
        "Phiếu lương cơ bản đã được chốt; mở Lương để đối soát công và tiền.",
    )
    return dto(db, item)


@router.get("/payroll")
def payroll_list(
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    page: int = Query(1, ge=1),
    q: str = Query("", max_length=120),
    status: str = Query("all", pattern="^(all|draft|approved)$"),
    user=Depends(actor),
    db=Depends(get_db),
):
    month_bounds(month)
    stmt = select(m.Payroll).where(
        m.Payroll.branch_id == user.branch_id, m.Payroll.month == month
    )
    if user.role != "owner":
        stmt = stmt.where(
            m.Payroll.employee_id == own_employee(db, user).id,
            m.Payroll.status == "approved",
        )
    if q.strip():
        stmt = stmt.join(m.Employee, m.Employee.id == m.Payroll.employee_id).where(
            m.Employee.name.icontains(q.strip(), autoescape=True)
        )
    if status != "all":
        stmt = stmt.where(m.Payroll.status == status)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    return dict(
        items=[
            dto(db, x)
            for x in db.scalars(
                stmt.order_by(m.Payroll.created_at, m.Payroll.id)
                .offset((page - 1) * 30)
                .limit(30)
            )
        ],
        total=total,
    )


def visible_payroll(db, user, pid):
    item = svc.scoped(db, m.Payroll, pid, user.branch_id)
    if user.role != "owner" and (
        item.employee_id != own_employee(db, user).id or item.status != "approved"
    ):
        raise HTTPException(404, "Không tìm thấy phiếu lương.")
    return item


@router.get("/payroll/{pid}/payments")
def payments(pid: str, user=Depends(actor), db=Depends(get_db)):
    visible_payroll(db, user, pid)
    return [
        dict(
            id=x.id,
            amount_vnd=x.amount_vnd,
            method=x.method,
            reference=x.reference,
            reason=x.reason,
            paid_at=x.paid_at,
            created_at=x.created_at,
            cancelled=bool(
                db.scalar(
                    select(m.PayrollPaymentReversal.id).where(
                        m.PayrollPaymentReversal.payment_id == x.id
                    )
                )
            ),
        )
        for x in db.scalars(
            select(m.PayrollPayment)
            .where(m.PayrollPayment.payroll_id == pid)
            .order_by(m.PayrollPayment.created_at)
        )
    ]


@router.post("/payroll/{pid}/payments", status_code=201)
def pay(
    pid: str,
    data: Payment,
    idempotency_key: str = Header(min_length=8, max_length=80),
    user=Depends(owner),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    item = svc.scoped(db, m.Payroll, pid, user.branch_id)
    owned_employee(db, user, item.employee_id)
    if item.status != "approved":
        raise HTTPException(409, "Phải chốt kỳ trước khi ghi nhận thanh toán.")
    previous = db.scalar(
        select(m.PayrollPayment).where(
            m.PayrollPayment.payroll_id == pid,
            m.PayrollPayment.idempotency_key == idempotency_key,
        )
    )
    if previous:
        if any(
            getattr(previous, key) != value for key, value in data.model_dump().items()
        ):
            raise HTTPException(
                409, "Mã chống trùng đã dùng với nội dung thanh toán khác."
            )
        return dict(id=previous.id, payroll=dto(db, item), replayed=True)
    if data.amount_vnd > dto(db, item)["remaining_vnd"]:
        raise HTTPException(409, "Số tiền vượt phần lương chưa thanh toán.")
    record = m.PayrollPayment(
        payroll_id=pid,
        idempotency_key=idempotency_key,
        recorded_by=user.id,
        **data.model_dump(),
    )
    db.add(record)
    db.flush()
    svc.audit(db, user, "payroll.payment.record", record.id)
    return dict(id=record.id, payroll=dto(db, item), replayed=False)


class PaidChange(Schema):
    day: date
    rate: int = Field(strict=True, ge=1, le=1000000000000)
    seconds: int = Field(strict=True, ge=0, le=86400)
    reason: str = Field(min_length=10, max_length=500)
    token: str | None = None
    agreement: str = Field(default="", max_length=200)
    approve_hours: bool = False


def corrected_amount(row, rate, seconds):
    if row.get("monthly_vnd") is not None:
        cfg = row["standard_policy"]["config"]
        days = (cfg.get("monthly_days") or [None] * 12)[
            int(row["day"][5:7]) - 1
        ] or cfg["days"]
        unit = Decimal(rate) / (Decimal(days) * Decimal(cfg["hours"]))
    else:
        if rate > 100000000:
            raise HTTPException(422, "Đơn giá giờ vượt giới hạn.")
        unit = Decimal(rate)
    factor = Decimal(
        row.get("factor_policy", {}).get("config", {}).get("multiplier", "1")
    )
    ot = row.get("overtime_segments", [])
    normal = seconds - sum(x["seconds"] for x in ot)
    if normal < 0:
        raise HTTPException(422, "Tổng giờ phải bao gồm toàn bộ giờ tăng ca đã duyệt.")
    weighted = normal * factor + sum(
        Decimal(x["percent"]) * x["seconds"] / 100 for x in ot
    )
    return int((unit * weighted / 3600).quantize(Decimal(1), rounding=ROUND_HALF_UP))


@router.post("/payroll/{pid}/adjust-paid")
def adjust_paid(pid: str, data: PaidChange, user=Depends(owner), db=Depends(get_db)):
    from .payroll_delivery import require_access

    svc.lock_branch(db, user)
    require_access(db, user)
    item = svc.scoped(db, m.Payroll, pid, user.branch_id)
    eid = item.employee_id
    owned_employee(db, user, eid)
    paid = int(dto(db, item)["paid_vnd"])
    if item.status != "approved" or paid <= 0:
        raise HTTPException(409, "Chỉ điều chỉnh phiếu đã ghi nhận thanh toán.")
    day = data.day.isoformat()
    row = next((d for d in item.snapshot["days"] if d["day"] == day), None)
    if not row or len(data.reason.strip()) < 10:
        raise HTTPException(
            422, "Chọn ngày có công trong phiếu và ghi rõ căn cứ điều chỉnh."
        )
    prior = db.scalars(
        select(m.PaidAdjustment)
        .where(m.PaidAdjustment.payroll_id == pid)
        .order_by(m.PaidAdjustment.sequence)
    ).all()
    old = next((x.details for x in reversed(prior) if x.details["day"] == day), None)
    before = old["amount"] if old else row["amount_vnd"]
    old_seconds = old["seconds"] if old else row["seconds"]
    old_rate = old["rate"] if old else row.get("monthly_vnd") or row["hourly_vnd"]
    amount = corrected_amount(row, data.rate, data.seconds)
    raw = amount - before
    if not raw:
        raise HTTPException(
            409, "Tiền công ngày này không thay đổi so với lần gần nhất."
        )
    # Apply the original rounding once across all corrections, never round earlier carry again.
    unit = item.snapshot.get("round_unit", 1)
    total = (
        item.total_vnd
        - item.snapshot.get("rounding_vnd", 0)
        + sum(x.details["raw"] for x in prior)
        + raw
    )
    fixed = item.snapshot.get("carry_vnd", 0)
    revised = ((total - fixed + unit // 2) // unit) * unit + fixed
    if not 0 <= revised <= 1000000000000:
        raise HTTPException(409, "Tổng lương sau điều chỉnh ngoài giới hạn.")
    # Already carried differences belong to later cycles. Only the unpaid balance
    # may be changed here, never the cash actually recorded.
    carried = sum(x.details["delta_vnd"] for x in prior)
    partial = paid < item.payable_vnd
    payable = max(paid, revised - carried) if partial else item.payable_vnd
    delta = revised - payable - carried
    target = item.month
    while delta:
        target = month_bounds(target)[1].strftime("%Y-%m")
        draft = db.scalar(
            select(m.Payroll).where(
                m.Payroll.employee_id == eid, m.Payroll.month == target
            )
        )
        if draft is None or draft.status == "draft":
            break
    details = dict(
        source_month=item.month,
        paid_vnd=paid,
        partial=partial,
        payable_vnd=payable,
        remaining_vnd=payable - paid,
        day=day,
        rate=data.rate,
        seconds=data.seconds,
        old_seconds=old_seconds,
        old_rate=old_rate,
        amount=amount,
        raw=raw,
        delta_vnd=delta,
        revised_vnd=revised,
        reason=data.reason.strip(),
    )
    seq = len(prior) + 1
    token = sha256(
        json.dumps([pid, item.version, seq, target, details], sort_keys=True).encode()
    ).hexdigest()
    result = dict(**details, token=token, target=target)
    if data.token is None:
        return result
    if token != data.token:
        raise HTTPException(409, "Dữ liệu hoặc kỳ nhận đã thay đổi. Vui lòng xem lại.")
    if data.seconds != old_seconds and not data.approve_hours:
        raise HTTPException(422, "Chủ cơ sở cần duyệt giờ công thực tế điều chỉnh.")
    if delta < 0 and len(data.agreement.strip()) < 5:
        raise HTTPException(422, "Cần ghi căn cứ thỏa thuận bù trừ với nhân viên.")
    change = m.PaidAdjustment(
        payroll_id=pid,
        sequence=seq,
        target_month=target,
        approved_by=user.id,
        details=dict(
            **details,
            agreement=data.agreement.strip() if delta < 0 else "",
            approved_hours=data.seconds != old_seconds,
        ),
    )
    db.add(change)
    db.flush()
    svc.audit(db, user, "payroll.adjust_paid", change.id)
    if not delta:
        svc.notify(
            db,
            eid,
            f"Điều chỉnh lương {item.month}. Đã trả {paid:,} ₫, còn phải trả {payable - paid:,} ₫.",
        )
        return dict(**result, warning=None)
    first, end = salary.period(db, user.branch_id, target)
    refresh_draft(db, user, eid, target, first, end, draft)
    dest = db.scalar(
        select(m.Payroll).where(m.Payroll.employee_id == eid, m.Payroll.month == target)
    )
    if not dest or not dest.snapshot.get("carry"):
        raise HTTPException(
            409,
            "Không thể cập nhật kỳ nhận. Kiểm tra công, đơn giá và các khoản của kỳ đó.",
        )
    svc.notify(
        db,
        eid,
        f"Điều chỉnh lương {item.month} ngày {day}: {delta:+,} ₫ áp dụng từ kỳ {target}.",
    )
    left = dest.snapshot.get("recovery_left_vnd", 0)
    return dict(
        **result,
        warning=f"Còn {left:,} ₫ sẽ được khấu trừ dần vào các kỳ sau."
        if left
        else None,
    )
