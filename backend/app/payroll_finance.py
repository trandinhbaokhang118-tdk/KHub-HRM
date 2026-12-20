"""Explicit, audited payroll sources. No disciplinary fines or inferred tax rates."""

from decimal import Decimal, ROUND_HALF_UP
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import Field, field_validator, model_validator
from sqlalchemy import func, select, or_

from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, own_employee

router = APIRouter(prefix="/api/v1/payroll")
Kind = Literal["credit", "performance", "debit", "insurance"]


class Criterion(Schema):
    name: str = Field(min_length=2, max_length=120)
    target: Decimal = Field(gt=0, le=1000000000, decimal_places=4, max_digits=14)
    actual: Decimal = Field(ge=0, le=1000000000, decimal_places=4, max_digits=14)
    weight: Decimal = Field(gt=0, le=100, decimal_places=4, max_digits=7)


class Assessment(Schema):
    employee_id: str
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    reference: str = Field(min_length=3, max_length=120)
    criteria: list[Criterion] = Field(min_length=1, max_length=20)
    note: str = Field(default="", max_length=3000)

    @model_validator(mode="after")
    def weights(self):
        if sum(item.weight for item in self.criteria) != 100:
            raise ValueError("Tổng trọng số phải bằng 100%.")
        if len({item.name.casefold() for item in self.criteria}) != len(self.criteria):
            raise ValueError("Tên tiêu chí không được trùng.")
        return self


class Voucher(Schema):
    employee_id: str
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    kind: Kind
    amount_vnd: int = Field(default=0, strict=True, ge=0, le=1000000000000)
    employer_vnd: int = Field(default=0, strict=True, ge=0, le=1000000000000)
    social_employee_vnd: int = Field(default=0, strict=True, ge=0, le=1000000000000)
    health_employee_vnd: int = Field(default=0, strict=True, ge=0, le=1000000000000)
    unemployment_employee_vnd: int = Field(
        default=0, strict=True, ge=0, le=1000000000000
    )
    pit_vnd: int = Field(default=0, strict=True, ge=0, le=1000000000000)
    incident_id: str | None = None
    assessment_id: str | None = None
    reference: str = Field(min_length=3, max_length=120)
    reason: str = Field(min_length=10, max_length=1000)

    @field_validator("incident_id", "assessment_id", mode="before")
    @classmethod
    def empty_id(cls, value):
        return None if isinstance(value, str) and not value.strip() else value

    @model_validator(mode="after")
    def sources(self):
        if (self.kind == "debit") != bool(self.incident_id):
            raise ValueError("Phiếu trừ cần hồ sơ bồi thường đã được xác nhận.")
        if (self.kind == "performance") != bool(self.assessment_id):
            raise ValueError("Thưởng hiệu suất cần đánh giá đã duyệt.")
        charges = (
            self.social_employee_vnd
            + self.health_employee_vnd
            + self.unemployment_employee_vnd
            + self.pit_vnd
        )
        if self.kind == "insurance":
            if charges > 1000000000000 or self.amount_vnd not in (0, charges):
                raise ValueError("Tổng khoản đã đối chiếu không hợp lệ.")
            self.amount_vnd = charges
        elif charges or self.employer_vnd or not self.amount_vnd:
            raise ValueError(
                "Khoản tiền phải dương; chỉ phiếu bảo hiểm có các khoản đối chiếu."
            )
        return self


class Decision(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=10, max_length=500)
    legal_basis_checked: bool = Field(default=False, strict=True)
    statutory_checked: bool = Field(default=False, strict=True)


def ensure_month_open(db, employee_id, month):
    from .payroll import month_bounds

    month_bounds(month)
    if db.scalar(
        select(m.Payroll.id).where(
            m.Payroll.employee_id == employee_id,
            m.Payroll.month == month,
            m.Payroll.status == "approved",
        )
    ):
        raise HTTPException(
            409, "Kỳ đã chốt; không thêm, duyệt hoặc hủy nguồn tiền của kỳ này."
        )


def approved_sources(db, employee_id, month):
    return db.scalars(
        select(m.PayrollVoucher)
        .where(
            m.PayrollVoucher.employee_id == employee_id,
            m.PayrollVoucher.month == month,
            m.PayrollVoucher.status == "approved",
        )
        .order_by(m.PayrollVoucher.id)
    ).all()


def source_dict(row):
    return {
        key: getattr(row, key)
        for key in (
            "id",
            "kind",
            "amount_vnd",
            "employer_vnd",
            "reference",
            "reason",
            "incident_id",
            "assessment_id",
            "details",
            "version",
        )
    }


def combine_snapshot(base, sources):
    if not sources:
        return base
    insurance = [row for row in sources if row.kind == "insurance"]
    if len(insurance) > 1:
        raise HTTPException(
            409, "Có nhiều bộ số liệu bảo hiểm/thuế đang áp dụng cho cùng tháng."
        )
    credit = sum(
        row.amount_vnd for row in sources if row.kind in ("credit", "performance")
    )
    debit = sum(row.amount_vnd for row in sources if row.kind == "debit")
    statutory = insurance[0].amount_vnd if insurance else 0
    ceiling = max(0, base["total_vnd"] - statutory) * 3 // 10
    if debit and (not insurance or debit > ceiling):
        raise HTTPException(
            409,
            f"Khoản bồi thường vượt trần đối chiếu {ceiling} VND hoặc chưa có số liệu bảo hiểm/thuế đã xác nhận.",
        )
    total = base["total_vnd"] + credit - statutory - debit
    if not 0 <= total <= 1000000000000:
        raise HTTPException(
            409, "Tổng phải trả âm hoặc vượt giới hạn xử lý; kiểm tra nguồn tiền."
        )
    return {
        **base,
        "base_vnd": base["total_vnd"],
        "credits_vnd": credit,
        "deductions_vnd": debit,
        "statutory_vnd": statutory,
        "statutory_confirmed": bool(insurance),
        "employer_insurance_vnd": insurance[0].employer_vnd if insurance else 0,
        "total_vnd": total,
        "adjustments": [source_dict(row) for row in sources],
        "scope": "basic_hourly_with_confirmed_adjustments",
        "source": "approved_work_and_adjustments"
        if base["seconds"]
        else "approved_adjustments_only",
        "formula": base["formula"]
        + "; + approved credits - confirmed statutory amounts - approved material recovery",
    }


def validate_sources(db, employee_id, month, sources):
    from .payroll import calculate_base

    base = calculate_base(
        db,
        employee_id,
        month,
        allow_empty=any(
            row.kind in ("credit", "performance", "insurance") for row in sources
        ),
    )
    return combine_snapshot(base, sorted(sources, key=lambda row: row.id))


def reserved_recovery(db, incident_id, exclude=None):
    query = select(func.coalesce(func.sum(m.PayrollVoucher.amount_vnd), 0)).where(
        m.PayrollVoucher.incident_id == incident_id,
        m.PayrollVoucher.status == "approved",
    )
    if exclude:
        query = query.where(m.PayrollVoucher.id != exclude)
    return db.scalar(query)


def check_incident(db, user, incident_id, employee_id, amount):
    incident = svc.scoped(db, m.Incident, incident_id, user.branch_id)
    db.refresh(incident, with_for_update=True)
    paid = db.scalar(
        select(func.coalesce(func.sum(m.IncidentCollection.amount_vnd), 0)).where(
            m.IncidentCollection.incident_id == incident.id
        )
    )
    if (
        incident.employee_id != employee_id
        or incident.status != "resolved"
        or amount + paid + reserved_recovery(db, incident.id) > incident.agreed_vnd
    ):
        raise HTTPException(
            409,
            "Hồ sơ bồi thường chưa được nhân viên xác nhận hoặc không còn đủ nghĩa vụ chưa phân bổ.",
        )
    return incident


def voucher_output(db, row):
    events = db.scalars(
        select(m.PayrollVoucherEvent)
        .where(m.PayrollVoucherEvent.voucher_id == row.id)
        .order_by(m.PayrollVoucherEvent.version)
    )
    return {
        **source_dict(row),
        "employee_id": row.employee_id,
        "name": db.get(m.Employee, row.employee_id).name,
        "month": row.month,
        "status": row.status,
        "created_at": row.created_at,
        "incident_title": db.get(m.Incident, row.incident_id).title
        if row.incident_id
        else None,
        "assessment_score_bps": db.get(m.KpiAssessment, row.assessment_id).score_bps
        if row.assessment_id
        else None,
        "period_closed": bool(
            db.scalar(
                select(m.Payroll.id).where(
                    m.Payroll.employee_id == row.employee_id,
                    m.Payroll.month == row.month,
                    m.Payroll.status == "approved",
                )
            )
        ),
        "history": [
            {
                "action": event.action,
                "reason": event.reason,
                "checks": event.checks,
                "created_at": event.created_at,
            }
            for event in events
        ],
    }


def voucher_event(db, user, row, action, reason, checks=None):
    db.add(
        m.PayrollVoucherEvent(
            voucher_id=row.id,
            actor_id=user.id,
            action=action,
            reason=reason,
            checks=checks or {},
            version=row.version,
        )
    )
    svc.audit(db, user, "payroll.voucher." + action, row.id)
    db.flush()


def kpi_output(db, row):
    return {
        **{
            key: getattr(row, key)
            for key in (
                "id",
                "employee_id",
                "month",
                "reference",
                "criteria",
                "score_bps",
                "note",
                "status",
                "version",
                "created_at",
            )
        },
        "name": db.get(m.Employee, row.employee_id).name,
        "history": [
            {
                "action": event.action,
                "reason": event.reason,
                "created_at": event.created_at,
            }
            for event in db.scalars(
                select(m.KpiEvent)
                .where(m.KpiEvent.assessment_id == row.id)
                .order_by(m.KpiEvent.version)
            )
        ],
    }


@router.get("/kpi")
def assessments(
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    page: int = Query(1, ge=1),
    q: str = Query("", max_length=120),
    status: str = Query(
        "all",
        pattern="^(all|draft|pending_employee|acknowledged|approved|rejected|void)$",
    ),
    employee_id: str | None = None,
    user=Depends(actor),
    db=Depends(get_db),
):
    from .payroll import month_bounds

    month_bounds(month)
    query = select(m.KpiAssessment).where(
        m.KpiAssessment.branch_id == user.branch_id, m.KpiAssessment.month == month
    )
    if user.role != "owner":
        query = query.where(
            m.KpiAssessment.employee_id == own_employee(db, user).id,
            m.KpiAssessment.status == "approved",
        )
    elif employee_id:
        svc.scoped(db, m.Employee, employee_id, user.branch_id)
        query = query.where(m.KpiAssessment.employee_id == employee_id)
    if q.strip():
        query = query.join(
            m.Employee, m.Employee.id == m.KpiAssessment.employee_id
        ).where(
            or_(
                m.Employee.name.icontains(q.strip(), autoescape=True),
                m.KpiAssessment.reference.icontains(q.strip(), autoescape=True),
            )
        )
    if status != "all":
        query = query.where(m.KpiAssessment.status == status)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.KpiAssessment.created_at.desc(), m.KpiAssessment.id)
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {"items": [kpi_output(db, row) for row in rows], "total": total}


@router.post("/kpi", status_code=201)
def assess(
    data: Assessment,
    key: str = Header(alias="Idempotency-Key", min_length=8, max_length=80),
    user=Depends(owner),
    db=Depends(get_db),
):
    from .payroll import month_bounds, owned_employee

    svc.lock_branch(db, user)
    month_bounds(data.month)
    owned_employee(db, user, data.employee_id)
    canonical = data.model_dump(mode="json")
    old = db.scalar(
        select(m.KpiAssessment).where(
            m.KpiAssessment.branch_id == user.branch_id,
            m.KpiAssessment.idempotency_key == key,
        )
    )
    if old:
        if {name: getattr(old, name) for name in canonical} != canonical:
            raise HTTPException(409, "Mã chống trùng đã dùng với đánh giá khác.")
        return kpi_output(db, old)
    score = int(
        sum(
            min(item.actual / item.target, Decimal(1)) * item.weight * 100
            for item in data.criteria
        ).quantize(Decimal(1), rounding=ROUND_HALF_UP)
    )
    row = m.KpiAssessment(
        branch_id=user.branch_id,
        employee_id=data.employee_id,
        month=data.month,
        reference=data.reference,
        criteria=canonical["criteria"],
        note=data.note,
        score_bps=score,
        idempotency_key=key,
        created_by=user.id,
    )
    db.add(row)
    db.flush()
    db.add(
        m.KpiEvent(
            assessment_id=row.id,
            actor_id=user.id,
            action="create",
            reason="Lập đánh giá theo tiêu chí và trọng số",
            version=1,
        )
    )
    svc.audit(db, user, "payroll.kpi.create", row.id)
    db.flush()
    return kpi_output(db, row)


@router.post("/kpi/{aid}/{action}")
def decide_kpi(
    aid: str,
    action: Literal["approve", "void"],
    data: Decision,
    user=Depends(owner),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.KpiAssessment, aid, user.branch_id)
    svc.expected(row.version, data.version)
    if row.status == "void" or (action == "approve" and row.status != "draft"):
        raise HTTPException(409, "Đánh giá đã kết thúc hoặc đã duyệt.")
    if action == "void" and db.scalar(
        select(m.PayrollVoucher.id).where(
            m.PayrollVoucher.assessment_id == row.id,
            m.PayrollVoucher.status.not_in(["void", "rejected"]),
        )
    ):
        raise HTTPException(409, "Hủy phiếu thưởng liên quan trước khi hủy đánh giá.")
    row.status = "approved" if action == "approve" else "void"
    row.version += 1
    db.add(
        m.KpiEvent(
            assessment_id=row.id,
            actor_id=user.id,
            action=action,
            reason=data.reason,
            version=row.version,
        )
    )
    svc.audit(db, user, "payroll.kpi." + action, row.id)
    db.flush()
    return kpi_output(db, row)


@router.get("/vouchers")
def vouchers(
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    kind: Kind | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    q: str = Query("", max_length=120),
    status: str = Query(
        "all",
        pattern="^(all|draft|pending_employee|acknowledged|approved|rejected|void)$",
    ),
    user=Depends(actor),
    db=Depends(get_db),
):
    from .payroll import month_bounds

    month_bounds(month)
    query = select(m.PayrollVoucher).where(
        m.PayrollVoucher.branch_id == user.branch_id, m.PayrollVoucher.month == month
    )
    if kind:
        query = query.where(m.PayrollVoucher.kind == kind)
    if user.role != "owner":
        query = query.where(
            m.PayrollVoucher.employee_id == own_employee(db, user).id,
            (m.PayrollVoucher.kind == "debit")
            | (m.PayrollVoucher.status == "approved"),
        )
    if q.strip():
        query = query.join(
            m.Employee, m.Employee.id == m.PayrollVoucher.employee_id
        ).where(
            or_(
                m.Employee.name.icontains(q.strip(), autoescape=True),
                m.PayrollVoucher.reference.icontains(q.strip(), autoescape=True),
            )
        )
    if status != "all":
        query = query.where(m.PayrollVoucher.status == status)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.PayrollVoucher.created_at.desc(), m.PayrollVoucher.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return {"items": [voucher_output(db, row) for row in rows], "total": total}


@router.post("/vouchers", status_code=201)
def create_voucher(
    data: Voucher,
    key: str = Header(alias="Idempotency-Key", min_length=8, max_length=80),
    user=Depends(owner),
    db=Depends(get_db),
):
    from .payroll import owned_employee

    svc.lock_branch(db, user)
    owned_employee(db, user, data.employee_id)
    canonical = data.model_dump(mode="json")
    old = db.scalar(
        select(m.PayrollVoucher).where(
            m.PayrollVoucher.branch_id == user.branch_id,
            m.PayrollVoucher.idempotency_key == key,
        )
    )
    if old:
        if old.details != canonical:
            raise HTTPException(409, "Mã chống trùng đã dùng với phiếu khác.")
        return voucher_output(db, old)
    if db.scalar(
        select(m.PayrollVoucher.id).where(
            m.PayrollVoucher.branch_id == user.branch_id,
            m.PayrollVoucher.reference == data.reference,
        )
    ):
        raise HTTPException(
            409, "Mã chứng từ đã được dùng tại chi nhánh này. Hãy nhập mã khác."
        )
    ensure_month_open(db, data.employee_id, data.month)
    if data.incident_id:
        check_incident(db, user, data.incident_id, data.employee_id, data.amount_vnd)
    if data.assessment_id:
        assessment = svc.scoped(db, m.KpiAssessment, data.assessment_id, user.branch_id)
        if (
            assessment.employee_id != data.employee_id
            or assessment.status != "approved"
            or assessment.month > data.month
        ):
            raise HTTPException(
                409, "Chọn đánh giá đã duyệt của đúng nhân viên, không ở kỳ tương lai."
            )
    row = m.PayrollVoucher(
        branch_id=user.branch_id,
        employee_id=data.employee_id,
        month=data.month,
        kind=data.kind,
        amount_vnd=data.amount_vnd,
        employer_vnd=data.employer_vnd,
        reference=data.reference,
        reason=data.reason,
        details=canonical,
        incident_id=data.incident_id,
        assessment_id=data.assessment_id,
        status="pending_employee" if data.kind == "debit" else "draft",
        idempotency_key=key,
        created_by=user.id,
    )
    db.add(row)
    db.flush()
    voucher_event(db, user, row, "create", "Lập phiếu theo căn cứ đã ghi nhận")
    if data.kind == "debit":
        svc.notify(
            db,
            data.employee_id,
            "Có đề nghị khấu trừ bồi thường cần bạn kiểm tra và phản hồi.",
        )
    return voucher_output(db, row)


@router.post("/vouchers/{vid}/{action}")
def decide_voucher(
    vid: str,
    action: Literal["approve", "void", "accept", "dispute"],
    data: Decision,
    user=Depends(actor),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.PayrollVoucher, vid, user.branch_id)
    employee = db.get(m.Employee, row.employee_id)
    if action in ("accept", "dispute"):
        if row.kind != "debit" or own_employee(db, user).id != row.employee_id:
            raise HTTPException(404, "Không tìm thấy đề nghị của bạn.")
    elif user.role != "owner" or employee.user_id == user.id:
        raise HTTPException(403, "Chỉ chủ cơ sở độc lập xử lý khoản tiền.")
    svc.expected(row.version, data.version)
    ensure_month_open(db, row.employee_id, row.month)
    if row.status in ("void", "rejected"):
        raise HTTPException(409, "Phiếu đã kết thúc.")
    if action in ("accept", "dispute"):
        if row.status != "pending_employee":
            raise HTTPException(409, "Đề nghị không còn chờ nhân viên phản hồi.")
        row.status = "acknowledged" if action == "accept" else "rejected"
    elif action == "void":
        if row.status == "approved":
            future = [
                source
                for source in approved_sources(db, row.employee_id, row.month)
                if source.id != row.id
            ]
            if future:
                validate_sources(db, row.employee_id, row.month, future)
        row.status = "void"
    else:
        if row.status != ("acknowledged" if row.kind == "debit" else "draft"):
            raise HTTPException(409, "Phiếu chưa sẵn sàng duyệt.")
        if row.kind == "debit":
            if not data.legal_basis_checked:
                raise HTTPException(
                    422, "Cần đối chiếu căn cứ bồi thường và giới hạn trước khi duyệt."
                )
            check_incident(db, user, row.incident_id, row.employee_id, row.amount_vnd)
        if row.kind == "insurance" and not data.statutory_checked:
            raise HTTPException(
                422,
                "Cần xác nhận số liệu bảo hiểm/thuế theo chứng từ, kể cả số bằng 0.",
            )
        if row.kind == "performance":
            assessment = db.get(m.KpiAssessment, row.assessment_id)
            if assessment.status != "approved":
                raise HTTPException(409, "Đánh giá nguồn không còn được duyệt.")
        validate_sources(
            db,
            row.employee_id,
            row.month,
            [*approved_sources(db, row.employee_id, row.month), row],
        )
        row.status = "approved"
    row.version += 1
    voucher_event(
        db,
        user,
        row,
        action,
        data.reason,
        {
            "legal_basis_checked": data.legal_basis_checked,
            "statutory_checked": data.statutory_checked,
        }
        if action == "approve"
        else {},
    )
    return voucher_output(db, row)


@router.get("/eligible-incidents")
def eligible_incidents(employee_id: str, user=Depends(owner), db=Depends(get_db)):
    svc.scoped(db, m.Employee, employee_id, user.branch_id)
    rows = db.scalars(
        select(m.Incident)
        .where(
            m.Incident.branch_id == user.branch_id,
            m.Incident.employee_id == employee_id,
            m.Incident.status == "resolved",
        )
        .order_by(m.Incident.created_at.desc())
    )
    items = []
    for row in rows:
        cash = db.scalar(
            select(func.coalesce(func.sum(m.IncidentCollection.amount_vnd), 0)).where(
                m.IncidentCollection.incident_id == row.id
            )
        )
        remaining = row.agreed_vnd - cash - reserved_recovery(db, row.id)
        if remaining > 0:
            items.append({"id": row.id, "title": row.title, "remaining_vnd": remaining})
    return items


@router.get("/outstanding")
def outstanding(
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    page: int = Query(1, ge=1),
    q: str = Query("", max_length=120),
    user=Depends(owner),
    db=Depends(get_db),
):
    from .payroll import month_bounds, dto

    month_bounds(month)
    paid = (
        select(func.coalesce(func.sum(m.PayrollPayment.amount_vnd), 0))
        .where(
            m.PayrollPayment.payroll_id == m.Payroll.id,
            ~select(m.PayrollPaymentReversal.id)
            .where(m.PayrollPaymentReversal.payment_id == m.PayrollPayment.id)
            .exists(),
        )
        .correlate(m.Payroll)
        .scalar_subquery()
    )
    query = select(m.Payroll).where(
        m.Payroll.branch_id == user.branch_id,
        m.Payroll.month == month,
        m.Payroll.status == "approved",
        m.Payroll.payable_vnd > paid,
    )
    if q.strip():
        query = query.join(m.Employee, m.Employee.id == m.Payroll.employee_id).where(
            m.Employee.name.icontains(q.strip(), autoescape=True)
        )
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.Payroll.created_at, m.Payroll.id)
        .offset((page - 1) * 30)
        .limit(30)
    )
    return {"items": [dto(db, row) for row in rows], "total": total}


@router.get("/company")
def company(
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    user=Depends(owner),
    db=Depends(get_db),
):
    from .payroll import month_bounds

    month_bounds(month)
    current = db.get(m.Branch, user.branch_id)
    if not current.organization_id:
        raise HTTPException(409, "Cơ sở chưa được gắn doanh nghiệp.")
    organization = db.get(m.Organization, current.organization_id)
    if organization.owner_id != user.id or not organization.active:
        raise HTTPException(403, "Không có quyền tài chính doanh nghiệp này.")
    branches = db.scalars(
        select(m.Branch)
        .join(m.BranchOwnership, m.BranchOwnership.branch_id == m.Branch.id)
        .where(
            m.Branch.organization_id == organization.id,
            m.BranchOwnership.user_id == user.id,
            m.Branch.active.is_(True),
        )
        .order_by(m.Branch.name, m.Branch.id)
    ).all()
    ids = [branch.id for branch in branches]
    payrolls = (
        db.scalars(
            select(m.Payroll).where(
                m.Payroll.branch_id.in_(ids), m.Payroll.month == month
            )
        ).all()
        if ids
        else []
    )
    payments = (
        dict(
            db.execute(
                select(
                    m.PayrollPayment.payroll_id, func.sum(m.PayrollPayment.amount_vnd)
                )
                .where(
                    m.PayrollPayment.payroll_id.in_([row.id for row in payrolls]),
                    ~select(m.PayrollPaymentReversal.id)
                    .where(m.PayrollPaymentReversal.payment_id == m.PayrollPayment.id)
                    .exists(),
                )
                .group_by(m.PayrollPayment.payroll_id)
            ).all()
        )
        if payrolls
        else {}
    )
    items = []
    for branch in branches:
        rows = [row for row in payrolls if row.branch_id == branch.id]
        approved = [row for row in rows if row.status == "approved"]
        due = sum(row.payable_vnd for row in approved)
        paid = sum(payments.get(row.id, 0) for row in approved)
        items.append(
            {
                "id": branch.id,
                "name": branch.name,
                "draft_vnd": sum(
                    row.total_vnd for row in rows if row.status == "draft"
                ),
                "approved_vnd": due,
                "paid_vnd": paid,
                "remaining_vnd": due - paid,
                "slips": len(approved),
            }
        )
    return {
        "organization_name": organization.name,
        "month": month,
        "items": items,
        "approved_vnd": sum(row["approved_vnd"] for row in items),
        "paid_vnd": sum(row["paid_vnd"] for row in items),
        "remaining_vnd": sum(row["remaining_vnd"] for row in items),
    }
