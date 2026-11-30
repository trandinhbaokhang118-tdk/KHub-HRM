"""Leave decisions serialize with schedule publication through the branch lock."""

from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select, func
from . import models as m, services as svc
from .schemas import Schema, Interval
from .security import actor, owner, is_manager, own_employee
from .db import get_db
from .domain import TZ, minutes

router = APIRouter(prefix="/api/v1")


class TypeCreate(Schema):
    name: str = Field(min_length=2, max_length=80)
    paid: bool = False
    annual_minutes: int | None = Field(default=None, ge=0, le=527040)


class TypeUpdate(TypeCreate):
    version: int = Field(ge=1)
    active: bool = True


class LeaveCreate(Interval):
    type_id: str
    reason: str = Field(min_length=3, max_length=500)


class Decision(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=1)
    text_limits = {"reason": None}


def used(db, eid, tid, year):
    return db.scalar(
        select(func.coalesce(func.sum(m.LeaveRequest.minutes), 0)).where(
            m.LeaveRequest.employee_id == eid,
            m.LeaveRequest.type_id == tid,
            m.LeaveRequest.year == year,
            m.LeaveRequest.status == "approved",
        )
    )


def type_dict(item):
    return {
        "id": item.id,
        "name": item.name,
        "paid": item.paid,
        "annual_minutes": item.annual_minutes,
        "active": item.active,
        "version": item.version,
    }


@router.get("/leave-types")
def types(user=Depends(actor), db=Depends(get_db)):
    return [
        type_dict(t)
        for t in db.scalars(
            select(m.LeaveType)
            .where(m.LeaveType.branch_id == user.branch_id)
            .order_by(m.LeaveType.name)
        )
    ]


@router.post("/leave-types", status_code=201)
def create_type(data: TypeCreate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    item = m.LeaveType(branch_id=user.branch_id, **data.model_dump())
    db.add(item)
    db.flush()
    svc.audit(db, user, "leave.type.create", item.id)
    return type_dict(item)


@router.put("/leave-types/{tid}")
def update_type(tid: str, data: TypeUpdate, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    item = svc.scoped(db, m.LeaveType, tid, user.branch_id)
    svc.expected(item.version, data.version)
    if data.annual_minutes is not None:
        maximum = (
            db.scalar(
                select(func.sum(m.LeaveRequest.minutes))
                .where(
                    m.LeaveRequest.type_id == tid, m.LeaveRequest.status == "approved"
                )
                .group_by(m.LeaveRequest.employee_id, m.LeaveRequest.year)
                .order_by(func.sum(m.LeaveRequest.minutes).desc())
                .limit(1)
            )
            or 0
        )
        if data.annual_minutes < maximum:
            raise HTTPException(
                409,
                "Không giảm hạn mức dưới số giờ đã duyệt. Cần chính sách mới cho kỳ tiếp theo.",
            )
    for key, value in data.model_dump(exclude={"version"}).items():
        setattr(item, key, value)
    item.version += 1
    svc.audit(db, user, "leave.type.update", item.id)
    return type_dict(item)


@router.get("/leave-balances")
def employee_balances(
    employee_id: str,
    year: int = Query(ge=2020, le=2100),
    user=Depends(owner),
    db=Depends(get_db),
):
    emp = svc.scoped(db, m.Employee, employee_id, user.branch_id)
    return [
        {**type_dict(t), "used_minutes": used(db, emp.id, t.id, year), "year": year}
        for t in db.scalars(
            select(m.LeaveType).where(m.LeaveType.branch_id == user.branch_id)
        ).all()
    ]


@router.get("/leave-balances/me")
def balances(
    year: int | None = Query(default=None, ge=2020, le=2100),
    user=Depends(actor),
    db=Depends(get_db),
):
    emp = own_employee(db, user)
    year = year or m.now().astimezone(TZ).year
    return [
        {**type_dict(t), "used_minutes": used(db, emp.id, t.id, year), "year": year}
        for t in db.scalars(
            select(m.LeaveType)
            .where(
                m.LeaveType.branch_id == user.branch_id, m.LeaveType.active.is_(True)
            )
            .order_by(m.LeaveType.name)
        )
    ]


@router.get("/leave-requests")
def requests(
    page: int = Query(default=1, ge=1), user=Depends(actor), db=Depends(get_db)
):
    from .approval_workflows import progress

    stmt = select(m.LeaveRequest).where(m.LeaveRequest.branch_id == user.branch_id)
    from .authorization import employee_condition

    stmt = stmt.where(employee_condition(db, m.LeaveRequest.employee_id))
    if not is_manager(user):
        stmt = stmt.where(m.LeaveRequest.employee_id == own_employee(db, user).id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = []
    for item in db.scalars(
        stmt.order_by(m.LeaveRequest.created_at.desc(), m.LeaveRequest.id)
        .offset((page - 1) * 30)
        .limit(30)
    ):
        rows.append(
            {
                "id": item.id,
                "employee_id": item.employee_id,
                "department_id": db.get(m.Employee, item.employee_id).department_id,
                "workflow": progress(db, "leave", item),
                "name": db.get(m.Employee, item.employee_id).name,
                "type_name": db.get(m.LeaveType, item.type_id).name,
                "start_at": item.start_at,
                "end_at": item.end_at,
                "minutes": item.minutes,
                "paid": item.paid,
                "reason": item.reason,
                "status": item.status,
                "version": item.version,
                "decision_reason": item.decision_reason,
                "history": [
                    {
                        "action": d.action,
                        "reason": d.reason,
                        "created_at": d.created_at,
                        "actor": db.get(m.User, d.actor_id).name,
                    }
                    for d in db.scalars(
                        select(m.LeaveDecision)
                        .where(m.LeaveDecision.request_id == item.id)
                        .order_by(m.LeaveDecision.version)
                    )
                ],
            }
        )
    return {"items": rows, "total": total}


@router.post("/leave-requests", status_code=201)
def create(data: LeaveCreate, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = own_employee(db, user)
    kind = svc.scoped(db, m.LeaveType, data.type_id, user.branch_id)
    if (
        not emp.active
        or not kind.active
        or data.start_at <= m.now()
        or data.end_at - data.start_at > timedelta(days=31)
    ):
        raise HTTPException(
            422, "Chọn loại nghỉ đang hoạt động và thời gian tương lai tối đa 31 ngày."
        )
    year = data.start_at.astimezone(TZ).year
    if (data.end_at - timedelta(microseconds=1)).astimezone(TZ).year != year:
        raise HTTPException(422, "Tách yêu cầu thành từng năm để theo dõi hạn mức.")
    if db.scalar(
        select(m.LeaveRequest.id).where(
            m.LeaveRequest.employee_id == emp.id,
            m.LeaveRequest.status.in_(["pending", "approved"]),
            m.LeaveRequest.start_at < data.end_at,
            m.LeaveRequest.end_at > data.start_at,
        )
    ):
        raise HTTPException(409, "Đã có yêu cầu nghỉ trùng thời gian.")
    duration = minutes(data.start_at, data.end_at)
    if (
        kind.annual_minutes is not None
        and used(db, emp.id, kind.id, year) + duration > kind.annual_minutes
    ):
        raise HTTPException(422, "Vượt hạn mức nghỉ đã cấu hình.")
    item = m.LeaveRequest(
        branch_id=user.branch_id,
        employee_id=emp.id,
        minutes=duration,
        year=year,
        paid=kind.paid,
        **data.model_dump(),
    )
    db.add(item)
    db.flush()
    svc.audit(db, user, "leave.request", item.id)
    from .approval_workflows import start_case

    start_case(db, user, item, "leave")
    return {"id": item.id}


class LeaveBatch(Schema):
    type_id: str
    reason: str = Field(min_length=3, max_length=500)
    intervals: list[Interval] = Field(min_length=1, max_length=31)


@router.post("/leave-requests/batch", status_code=201)
def create_batch(data: LeaveBatch, user=Depends(actor), db=Depends(get_db)):
    # The dependency commits once: any invalid interval rolls back the entire batch.
    svc.lock_branch(db, user)
    items = []
    for interval in data.intervals:
        items.append(
            create(
                LeaveCreate(
                    type_id=data.type_id, reason=data.reason, **interval.model_dump()
                ),
                user,
                db,
            )
        )
    return {"items": items}


@router.post("/leave-requests/{rid}/{action}")
def decide(
    rid: str, action: str, data: Decision, user=Depends(actor), db=Depends(get_db)
):
    branch = svc.lock_branch(db, user)
    item = svc.scoped(db, m.LeaveRequest, rid, user.branch_id)
    svc.expected(item.version, data.version)
    emp = db.get(m.Employee, item.employee_id)
    if action == "cancel":
        if emp.user_id != user.id:
            raise HTTPException(403, "Chỉ hủy yêu cầu của chính mình.")
        if item.status != "pending":
            raise HTTPException(409, "Chỉ tự hủy yêu cầu chưa duyệt.")
        from .approval_workflows import gate_decision

        gate_decision(db, user, item, "leave", "cancel", data.reason)
        item.status = "cancelled"
    else:
        if not is_manager(user) or emp.user_id == user.id:
            raise HTTPException(403, "Cần quản lý độc lập phê duyệt yêu cầu.")
        if action == "revoke":
            if item.status != "approved" or item.start_at <= m.now():
                raise HTTPException(409, "Chỉ thu hồi nghỉ đã duyệt chưa bắt đầu.")
            item.status = "cancelled"
        elif action in {"approve", "reject"}:
            if item.status != "pending":
                raise HTTPException(409, "Yêu cầu đã được xử lý.")
            if action == "approve":
                kind = db.get(m.LeaveType, item.type_id)
                if not kind.active or not emp.active or item.start_at <= m.now():
                    raise HTTPException(
                        409, "Loại nghỉ, nhân viên hoặc thời gian không còn hợp lệ."
                    )
                if (
                    kind.annual_minutes is not None
                    and used(db, emp.id, kind.id, item.year) + item.minutes
                    > kind.annual_minutes
                ):
                    raise HTTPException(409, "Không còn đủ hạn mức nghỉ.")
                if db.scalar(
                    select(m.ActiveAssignment.id).where(
                        m.ActiveAssignment.employee_id == emp.id,
                        m.ActiveAssignment.start_at < item.end_at,
                        m.ActiveAssignment.end_at > item.start_at,
                    )
                ):
                    raise HTTPException(
                        409,
                        "Nhân viên còn ca đã công bố trong thời gian nghỉ. Điều chỉnh và công bố lịch trước khi duyệt.",
                    )
                from .approval_workflows import gate_decision

                if not gate_decision(db, user, item, "leave", "approve", data.reason):
                    return {"ok": True, "version": item.version, "status": "pending"}
                item.status = "approved"
            else:
                from .approval_workflows import gate_decision

                gate_decision(db, user, item, "leave", "reject", data.reason)
                item.status = "rejected"
        else:
            raise HTTPException(404, "Thao tác không tồn tại.")
        item.decided_by = user.id
    item.decision_reason = data.reason
    item.version += 1
    db.add(
        m.LeaveDecision(
            request_id=item.id,
            actor_id=user.id,
            action=action,
            reason=data.reason,
            version=item.version,
        )
    )
    branch.revision += 1
    svc.audit(db, user, "leave." + action, item.id)
    outcome = {
        "approved": "được duyệt",
        "rejected": "bị từ chối",
        "cancelled": "được hủy",
        "revoked": "bị thu hồi",
    }.get(item.status, "được cập nhật")
    svc.notify(db, emp.id, f"Yêu cầu nghỉ phép của bạn đã {outcome} bởi {user.name}.")
    return {"ok": True, "version": item.version}
