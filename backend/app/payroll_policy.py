"""Configuration never silently approves money or changes a closed period."""

from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from hashlib import sha256
import json
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import Field, model_validator, ValidationError
from sqlalchemy import func, or_, select

from . import models as m, services as svc
from .attendance import HCM
from .db import get_db
from .schemas import Schema
from .security import owner
from .payroll import owned_employee, month_bounds, rate_create, Rate
from .payroll_finance import create_voucher, Voucher, ensure_month_open

router = APIRouter(prefix="/api/v1/payroll-policies")
Kind = Literal[
    "fines",
    "allowance",
    "union",
    "standard",
    "factor",
    "budget",
    "hold",
    "raises",
    "staffing",
]


class NoFine(Schema):
    handling: Literal["incident_only"] = "incident_only"


class NoHold(Schema):
    handling: Literal["outstanding_only"] = "outstanding_only"


class Allowance(Schema):
    amount_vnd: int = Field(strict=True, ge=1, le=1000000000000)
    employee_ids: list[str] = Field(min_length=1, max_length=200)


class UnionConfig(Schema):
    amount_vnd: int = Field(strict=True, ge=0, le=1000000000000)
    agreement_reference: str = Field(min_length=3, max_length=120)
    apply_on_payroll: bool = False
    employee_ids: list[str] = Field(default_factory=list, max_length=200)

    @model_validator(mode="after")
    def recipients(self):
        if self.apply_on_payroll and not self.employee_ids:
            raise ValueError(
                "Chọn nhân viên thuộc diện trước khi áp chi phí công đoàn."
            )
        return self


StandardDays = Annotated[Decimal, Field(gt=0, le=31, decimal_places=2)]


class Standard(Schema):
    days: StandardDays
    hours: Decimal = Field(gt=0, le=24, decimal_places=2)
    monthly_days: list[StandardDays | None] | None = Field(
        default=None, min_length=12, max_length=12
    )


class Factor(Schema):
    multiplier: Decimal = Field(gt=0, le=10, decimal_places=4)
    agreement_reference: str = Field(min_length=3, max_length=120)
    apply_on_payroll: bool = False


class Budget(Schema):
    amount_vnd: int = Field(strict=True, ge=0, le=1000000000000)


class Raises(Schema):
    percent: Decimal = Field(gt=0, le=100, decimal_places=4)
    employee_ids: list[str] = Field(min_length=1, max_length=200)


class Target(Schema):
    position: str = Field(min_length=2, max_length=80)
    headcount: int = Field(strict=True, ge=0, le=10000)


class Staffing(Schema):
    targets: list[Target] = Field(min_length=1, max_length=50)

    @model_validator(mode="after")
    def unique(self):
        if len({t.position.casefold() for t in self.targets}) != len(self.targets):
            raise ValueError("Chức vụ định biên không được trùng.")
        return self


CONFIGS = {
    "fines": NoFine,
    "allowance": Allowance,
    "union": UnionConfig,
    "standard": Standard,
    "factor": Factor,
    "budget": Budget,
    "hold": NoHold,
    "raises": Raises,
    "staffing": Staffing,
}


class Policy(Schema):
    kind: Kind
    expected_version: int = Field(ge=0)
    effective_day: date
    active: bool = Field(strict=True)
    config: dict
    reference: str = Field(min_length=3, max_length=120)
    reason: str = Field(min_length=10, max_length=1000)


class Execute(Schema):
    version: int = Field(ge=1)
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    fingerprint: str = Field(pattern=r"^[a-f0-9]{64}$")


def output(row, db):
    result = {
        k: getattr(row, k)
        for k in (
            "id",
            "kind",
            "version",
            "effective_day",
            "active",
            "config",
            "reference",
            "reason",
            "created_at",
        )
    }
    ids = row.config.get("employee_ids", [])
    result["recipients"] = (
        [
            {"id": emp.id, "name": emp.name}
            for emp in db.scalars(
                select(m.Employee).where(
                    m.Employee.branch_id == row.branch_id, m.Employee.id.in_(ids)
                )
            ).all()
        ]
        if ids
        else []
    )
    return result


def effective_policy(db, branch_id, kind, day):
    return db.scalar(
        select(m.PayrollPolicy)
        .where(
            m.PayrollPolicy.branch_id == branch_id,
            m.PayrollPolicy.kind == kind,
            m.PayrollPolicy.effective_day <= day,
        )
        .order_by(m.PayrollPolicy.effective_day.desc(), m.PayrollPolicy.version.desc())
        .limit(1)
    )


@router.get("")
def policies(
    kind: Kind,
    page: int = Query(1, ge=1),
    q: str = Query("", max_length=120),
    active: bool | None = None,
    user=Depends(owner),
    db=Depends(get_db),
):
    policy = m.PayrollPolicy
    employee = m.Employee
    history = (
        select(policy)
        .where(policy.branch_id == user.branch_id, policy.kind == kind)
        .order_by(policy.version.desc())
    )
    results = history
    if active is not None:
        results = results.where(policy.active == active)
    if q := q.strip():
        matching_recipient = (
            select(employee.id)
            .where(
                employee.branch_id == policy.branch_id,
                employee.name.icontains(q, autoescape=True),
                policy.config["employee_ids"].contains(
                    func.jsonb_build_array(employee.id)
                ),
            )
            .exists()
        )
        results = results.where(
            or_(
                policy.reference.icontains(q, autoescape=True),
                policy.reason.icontains(q, autoescape=True),
                matching_recipient,
            )
        )
    rows = db.scalars(results.offset((page - 1) * 30).limit(31)).all()
    latest = (
        db.scalar(history.limit(1))
        if q or active is not None or page != 1
        else (rows[0] if rows else None)
    )
    return {
        "items": [output(row, db) for row in rows[:30]],
        "has_more": len(rows) > 30,
        "latest": output(latest, db) if latest else None,
    }


@router.post("", status_code=201)
def save(
    data: Policy,
    key: str = Header(alias="Idempotency-Key", min_length=8, max_length=80),
    user=Depends(owner),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    try:
        config = CONFIGS[data.kind].model_validate(data.config).model_dump(mode="json")
    except ValidationError as exc:
        raise HTTPException(422, str(exc)) from None
    if data.kind == "standard" and config["monthly_days"] is None:
        del config["monthly_days"]
    comparable = {
        "kind": data.kind,
        "effective_day": data.effective_day.isoformat(),
        "active": data.active,
        "config": config,
        "reference": data.reference,
        "reason": data.reason,
    }
    replay = db.scalar(
        select(m.PayrollPolicy).where(
            m.PayrollPolicy.branch_id == user.branch_id,
            m.PayrollPolicy.idempotency_key == key,
        )
    )
    if replay:
        if (
            any(getattr(replay, k) != value for k, value in comparable.items())
            or replay.version != data.expected_version + 1
        ):
            raise HTTPException(409, "Mã gửi lại đã dùng cho cấu hình khác.")
        return output(replay, db)
    latest = db.scalar(
        select(m.PayrollPolicy)
        .where(
            m.PayrollPolicy.branch_id == user.branch_id,
            m.PayrollPolicy.kind == data.kind,
        )
        .order_by(m.PayrollPolicy.version.desc())
        .limit(1)
    )
    svc.expected(latest.version if latest else 0, data.expected_version)
    day = data.effective_day.isoformat()
    if data.effective_day < m.now().astimezone(HCM).date() or (
        latest and day < latest.effective_day
    ):
        raise HTTPException(
            422, "Ngày hiệu lực không được lùi trước hôm nay hoặc phiên bản mới nhất."
        )
    if data.kind in {"union", "standard", "factor"} and db.scalar(
        select(m.Payroll.id).where(
            m.Payroll.branch_id == user.branch_id,
            m.Payroll.status == "approved",
            m.Payroll.month >= day[:7],
        )
    ):
        raise HTTPException(409, "Cấu hình ảnh hưởng kỳ đã chốt; chọn ngày sau kỳ đó.")
    if "employee_ids" in config:
        if len(set(config["employee_ids"])) != len(config["employee_ids"]):
            raise HTTPException(422, "Nhân viên cấu hình không được trùng.")
        for eid in config["employee_ids"]:
            owned_employee(db, user, eid)
    row = m.PayrollPolicy(
        branch_id=user.branch_id,
        version=data.expected_version + 1,
        created_by=user.id,
        idempotency_key=key,
        **comparable,
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "payroll.policy.version", row.id)
    return output(row, db)


def preview_data(db, user, row, month):
    from .salary_settings import period, settings

    first, end = month_bounds(month)
    allowances = row.kind == "allowance"
    restrict_leave = allowances and not settings(db, user.branch_id).paid_leave_allowance
    if allowances:
        first, end = period(db, user.branch_id, month)
    day = row.effective_day if row.kind == "raises" else first.date().isoformat()
    if row.kind not in {"allowance", "raises"}:
        raise HTTPException(
            409, "Cấu hình này chỉ đối chiếu, không phát sinh khoản tiền tự động."
        )
    current = effective_policy(db, user.branch_id, row.kind, day)
    if (
        not row.active
        or row.effective_day >= end.date().isoformat()
        or not current
        or current.id != row.id
    ):
        raise HTTPException(409, "Cấu hình không có hiệu lực cho thời điểm đã chọn.")
    if row.kind == "raises" and month != row.effective_day[:7]:
        raise HTTPException(
            409, "Tăng đơn giá chỉ áp một lần tại ngày hiệu lực trong tháng đã chọn."
        )
    if row.kind == "allowance" and row.effective_day > day:
        raise HTTPException(
            409, "Phụ cấp theo tháng trọn kỳ; chọn tháng bắt đầu sau ngày hiệu lực."
        )
    items = []
    for eid in row.config["employee_ids"]:
        emp = owned_employee(db, user, eid)
        account = db.get(m.User, emp.user_id)
        if not emp.active or not account.active:
            raise HTTPException(
                409, "Có người nhận đã ngừng hoạt động; tạo phiên bản cấu hình mới."
            )
        ensure_month_open(db, eid, month)
        if row.kind == "allowance":
            if restrict_leave and db.scalar(
                select(m.LeaveRequest.id).where(
                    m.LeaveRequest.branch_id == user.branch_id,
                    m.LeaveRequest.employee_id == eid,
                    m.LeaveRequest.paid,
                    m.LeaveRequest.status == "approved",
                    m.LeaveRequest.start_at < end,
                    m.LeaveRequest.end_at > first,
                )
            ):
                continue
            amount = row.config["amount_vnd"]
            items.append(
                {
                    "employee_id": eid,
                    "name": emp.name,
                    "before": 0,
                    "amount_vnd": amount,
                }
            )
        else:
            old = db.scalar(
                select(m.WageRate)
                .where(
                    m.WageRate.retired_at.is_(None),
                    m.WageRate.employee_id == eid,
                    m.WageRate.effective_day < day,
                )
                .order_by(m.WageRate.effective_day.desc())
                .limit(1)
            )
            if not old or db.scalar(
                select(m.WageRate.id).where(
                    m.WageRate.retired_at.is_(None),
                    m.WageRate.employee_id == eid,
                    m.WageRate.effective_day == day,
                )
            ):
                raise HTTPException(
                    409, "Thiếu đơn giá gốc hoặc đã có đơn giá tại ngày hiệu lực."
                )
            amount = int(
                (
                    Decimal(old.monthly_vnd or old.hourly_vnd)
                    * (1 + Decimal(row.config["percent"]) / 100)
                ).quantize(Decimal(1), rounding=ROUND_HALF_UP)
            )
            if amount > (1000000000000 if old.monthly_vnd else 100000000):
                raise HTTPException(422, "Đơn giá đề xuất vượt giới hạn.")
            items.append(
                {
                    "employee_id": eid,
                    "name": emp.name,
                    "before": old.monthly_vnd or old.hourly_vnd,
                    "basis": "monthly" if old.monthly_vnd else "hourly",
                    "amount_vnd": amount,
                    "source_id": old.id,
                }
            )
    if not items:
        raise HTTPException(409, "Không có nhân viên đủ điều kiện nhận phụ cấp trong kỳ.")
    fingerprint = sha256(
        json.dumps(
            {"policy": row.id, "month": month, "items": items},
            sort_keys=True,
            ensure_ascii=False,
        ).encode()
    ).hexdigest()
    return {
        "policy_id": row.id,
        "version": row.version,
        "month": month,
        "kind": row.kind,
        "items": items,
        "fingerprint": fingerprint,
    }


@router.get("/{pid}/preview")
def preview(
    pid: str,
    month: str = Query(pattern=r"^\d{4}-\d{2}$"),
    user=Depends(owner),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.PayrollPolicy, pid, user.branch_id)
    return preview_data(db, user, row, month)


@router.post("/{pid}/apply")
def apply(pid: str, data: Execute, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.PayrollPolicy, pid, user.branch_id)
    svc.expected(row.version, data.version)
    replay = db.scalar(
        select(m.PayrollPolicyExecution).where(
            m.PayrollPolicyExecution.policy_id == pid,
            m.PayrollPolicyExecution.month == data.month,
        )
    )
    if replay:
        if replay.fingerprint != data.fingerprint:
            raise HTTPException(409, "Lượt này đã thực hiện với bản xem trước khác.")
        return {"results": replay.results, "replayed": True}
    proposal = preview_data(db, user, row, data.month)
    if proposal["fingerprint"] != data.fingerprint:
        raise HTTPException(409, "Nguồn đã đổi; cần xem trước và xác nhận lại.")
    results = []
    for item in proposal["items"]:
        if row.kind == "allowance":
            key = sha256(
                f"{pid}:{data.month}:{item['employee_id']}".encode()
            ).hexdigest()
            result = create_voucher(
                Voucher(
                    employee_id=item["employee_id"],
                    month=data.month,
                    kind="credit",
                    amount_vnd=item["amount_vnd"],
                    reference=f"POL-{pid}-{data.month}-{len(results)}",
                    reason=f"Phụ cấp theo cấu hình {row.reference}: {row.reason}"[
                        :1000
                    ],
                ),
                key,
                user,
                db,
            )
        else:
            result = rate_create(
                Rate(
                    employee_id=item["employee_id"],
                    effective_day=date.fromisoformat(row.effective_day),
                    hourly_vnd=item["amount_vnd"]
                    if item.get("basis") != "monthly"
                    else None,
                    monthly_vnd=item["amount_vnd"]
                    if item.get("basis") == "monthly"
                    else None,
                    reason=f"Đơn giá theo cấu hình {row.reference}: {row.reason}"[:500],
                ),
                user,
                db,
            )
        results.append(
            {
                "employee_id": item["employee_id"],
                "id": result["id"],
                "kind": "voucher_draft" if row.kind == "allowance" else "wage_rate",
            }
        )
    execution = m.PayrollPolicyExecution(
        policy_id=pid,
        month=data.month,
        fingerprint=data.fingerprint,
        results=results,
        created_by=user.id,
    )
    db.add(execution)
    db.flush()
    svc.audit(db, user, "payroll.policy.apply", execution.id)
    return {"results": results, "replayed": False}


class FundConfiguration(Schema):
    version: int = Field(ge=0)
    scope: Literal["branch", "company"]
    branch_ids: list[str] = Field(min_length=1, max_length=200)
    cycle: Literal["weekly", "monthly", "yearly", "specific_month"]
    month: str | None = Field(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    amount_vnd: int = Field(strict=True, ge=0, le=1000000000000)
    note: str = Field(default="", max_length=500)

    @model_validator(mode="after")
    def specific_month(self):
        if (self.cycle == "specific_month") != (self.month is not None):
            raise ValueError("Chỉ chọn tháng/năm cho chu kỳ tháng cụ thể.")
        if len(set(self.branch_ids)) != len(self.branch_ids):
            raise ValueError("Chi nhánh bị lặp.")
        return self


@router.get("/fund/configuration")
def fund_configuration(user=Depends(owner), db=Depends(get_db)):
    record = db.get(m.PayrollFundConfig, user.id)
    return {
        "data": record.data if record else None,
        "version": record.version if record else 0,
    }


@router.put("/fund/configuration")
def save_fund_configuration(
    payload: FundConfiguration, user=Depends(owner), db=Depends(get_db)
):
    db.scalar(select(m.User).where(m.User.id == user.id).with_for_update())
    branches = list(
        db.scalars(
            select(m.Branch)
            .join(m.BranchOwnership, m.BranchOwnership.branch_id == m.Branch.id)
            .where(
                m.BranchOwnership.user_id == user.id,
                m.Branch.active.is_(True),
                m.Branch.id.in_(payload.branch_ids),
            )
            .with_for_update(of=m.Branch)
        )
    )
    if len(branches) != len(payload.branch_ids):
        raise HTTPException(403, "Chỉ chọn chi nhánh đang sở hữu và hoạt động.")
    if len({b.organization_id for b in branches}) > 1:
        raise HTTPException(422, "Các chi nhánh phải cùng công ty.")
    record = db.get(m.PayrollFundConfig, user.id)
    svc.expected(record.version if record else 0, payload.version)
    if not record:
        record = m.PayrollFundConfig(user_id=user.id, version=0, data={})
        db.add(record)
    record.data = payload.model_dump(exclude={"version"})
    record.version += 1
    svc.audit(db, user, "payroll_fund.configure", user.id)
    return {"data": record.data, "version": record.version}
