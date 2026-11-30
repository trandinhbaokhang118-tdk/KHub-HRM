"""Incident records are not fines. Collection requires employee acknowledgement."""

from datetime import datetime
from typing import Literal
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import Field, field_validator
from sqlalchemy import select, func
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, own_employee

router = APIRouter(prefix="/api/v1")


class Report(Schema):
    employee_id: str
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=10, max_length=4000)
    occurred_at: datetime
    estimated_vnd: int = Field(strict=True, ge=0, le=1000000000000)

    @field_validator("occurred_at")
    @classmethod
    def past(cls, value):
        if value.tzinfo is None or value.utcoffset() is None or value > m.now():
            raise ValueError("Thời điểm phải có múi giờ và không ở tương lai.")
        return value


class Decision(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=10, max_length=4000)
    verified_vnd: int = Field(strict=True, default=0, ge=0, le=1000000000000)
    proposed_vnd: int = Field(strict=True, default=0, ge=0, le=1000000000000)


class Receipt(Schema):
    amount_vnd: int = Field(strict=True, ge=1, le=1000000000000)
    reference: str = Field(min_length=3, max_length=120)


def visible(db, user, iid):
    item = svc.scoped(db, m.Incident, iid, user.branch_id)
    if user.role != "owner" and item.employee_id != own_employee(db, user).id:
        raise HTTPException(404, "Không tìm thấy hồ sơ.")
    return item


def output(db, item):
    events = db.scalars(
        select(m.IncidentEvent)
        .where(m.IncidentEvent.incident_id == item.id)
        .order_by(m.IncidentEvent.version)
    ).all()
    receipts = db.scalars(
        select(m.IncidentCollection)
        .where(m.IncidentCollection.incident_id == item.id)
        .order_by(m.IncidentCollection.created_at)
    ).all()
    return dict(
        id=item.id,
        employee_id=item.employee_id,
        name=db.get(m.Employee, item.employee_id).name,
        title=item.title,
        description=item.description,
        occurred_at=item.occurred_at,
        estimated_vnd=item.estimated_vnd,
        verified_vnd=item.verified_vnd,
        agreed_vnd=item.agreed_vnd,
        status=item.status,
        version=item.version,
        collected_vnd=sum(x.amount_vnd for x in receipts),
        payroll_reserved_vnd=db.scalar(
            select(func.coalesce(func.sum(m.PayrollVoucher.amount_vnd), 0)).where(
                m.PayrollVoucher.incident_id == item.id,
                m.PayrollVoucher.status == "approved",
            )
        ),
        history=[
            dict(
                action=e.action,
                reason=e.reason,
                version=e.version,
                created_at=e.created_at,
            )
            for e in events
        ],
        receipts=[
            dict(
                id=x.id,
                amount_vnd=x.amount_vnd,
                reference=x.reference,
                created_at=x.created_at,
            )
            for x in receipts
        ],
    )


def record(db, user, item, action, reason):
    db.add(
        m.IncidentEvent(
            incident_id=item.id,
            actor_id=user.id,
            action=action,
            reason=reason,
            version=item.version,
        )
    )
    svc.audit(db, user, "incident." + action, item.id)
    db.flush()


@router.get("/incidents")
def listing(page: int = Query(1, ge=1), user=Depends(actor), db=Depends(get_db)):
    query = select(m.Incident).where(m.Incident.branch_id == user.branch_id)
    if user.role != "owner":
        query = query.where(m.Incident.employee_id == own_employee(db, user).id)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    return dict(
        items=[
            output(db, x)
            for x in db.scalars(
                query.order_by(m.Incident.created_at.desc(), m.Incident.id)
                .offset((page - 1) * 20)
                .limit(20)
            )
        ],
        total=total,
    )


@router.post("/incidents", status_code=201)
def create(data: Report, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = svc.scoped(db, m.Employee, data.employee_id, user.branch_id)
    if not emp.user_id or emp.user_id == user.id or not emp.active:
        raise HTTPException(
            422, "Cần nhân viên đang hoạt động có tài khoản, khác người lập."
        )
    item = m.Incident(branch_id=user.branch_id, created_by=user.id, **data.model_dump())
    db.add(item)
    db.flush()
    record(db, user, item, "reported", data.description)
    svc.notify(db, emp.id, "Hồ sơ sự cố mới: " + item.title)
    return output(db, item)


@router.post("/incidents/{iid}/actions/{action}")
def transition(
    iid: str,
    action: Literal[
        "request_response", "respond", "propose", "accept", "dispute", "no_liability"
    ],
    data: Decision,
    user=Depends(actor),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    item = visible(db, user, iid)
    employee_action = action in {"respond", "accept", "dispute"}
    emp = db.get(m.Employee, item.employee_id)
    if employee_action and emp.user_id != user.id:
        raise HTTPException(403, "Chỉ nhân viên liên quan được giải trình/xác nhận.")
    if not employee_action and (user.role != "owner" or emp.user_id == user.id):
        raise HTTPException(403, "Cần chủ cơ sở độc lập xử lý.")
    svc.expected(item.version, data.version)
    if action == "request_response" and item.status == "reported":
        item.status = "awaiting_response"
    elif action == "respond" and item.status == "awaiting_response":
        item.status = "responded"
    elif action == "propose" and item.status == "responded":
        if data.proposed_vnd > data.verified_vnd:
            raise HTTPException(422, "Đề xuất không vượt thiệt hại đã xác minh.")
        item.verified_vnd = data.verified_vnd
        item.agreed_vnd = data.proposed_vnd
        item.status = "proposed"
    elif action == "accept" and item.status == "proposed":
        item.status = "resolved"
    elif action == "dispute" and item.status == "proposed":
        item.status = "disputed"
    elif action == "no_liability" and item.status in {
        "reported",
        "awaiting_response",
        "responded",
        "proposed",
        "disputed",
    }:
        item.agreed_vnd = 0
        item.status = "no_liability"
    else:
        raise HTTPException(409, "Trạng thái không cho phép thao tác này.")
    item.version += 1
    record(db, user, item, action, data.reason)
    svc.notify(db, emp.id, "Hồ sơ sự cố được cập nhật: " + item.title)
    return output(db, item)


@router.post("/incidents/{iid}/collections", status_code=201)
def collect(
    iid: str,
    data: Receipt,
    user=Depends(owner),
    db=Depends(get_db),
    key: str = Header(alias="Idempotency-Key", min_length=8, max_length=80),
):
    svc.lock_branch(db, user)
    item = visible(db, user, iid)
    if db.get(m.Employee, item.employee_id).user_id == user.id:
        raise HTTPException(403, "Không tự ghi nhận thu tiền của mình.")
    old = db.scalar(
        select(m.IncidentCollection).where(
            m.IncidentCollection.incident_id == iid,
            m.IncidentCollection.idempotency_key == key,
        )
    )
    if old:
        if old.amount_vnd != data.amount_vnd or old.reference != data.reference:
            raise HTTPException(409, "Retry key đã dùng với nội dung khác.")
        return output(db, item)
    if item.status != "resolved":
        raise HTTPException(
            409, "Chỉ ghi nhận sau khi nhân viên xác nhận; tranh chấp không được thu."
        )
    if db.scalar(
        select(m.IncidentCollection.id).where(
            m.IncidentCollection.incident_id == iid,
            m.IncidentCollection.reference == data.reference,
        )
    ):
        raise HTTPException(409, "Chứng từ đã được ghi nhận.")
    total = db.scalar(
        select(func.coalesce(func.sum(m.IncidentCollection.amount_vnd), 0)).where(
            m.IncidentCollection.incident_id == iid
        )
    )
    reserved = db.scalar(
        select(func.coalesce(func.sum(m.PayrollVoucher.amount_vnd), 0)).where(
            m.PayrollVoucher.incident_id == iid, m.PayrollVoucher.status == "approved"
        )
    )
    if total + reserved + data.amount_vnd > item.agreed_vnd:
        raise HTTPException(409, "Số thu vượt phần còn lại.")
    db.add(
        m.IncidentCollection(
            incident_id=iid,
            recorded_by=user.id,
            idempotency_key=key,
            **data.model_dump(),
        )
    )
    svc.audit(db, user, "incident.collection", iid)
    db.flush()
    return output(db, item)
