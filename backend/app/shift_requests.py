"""Employee proposals are not assignments until the owner accepts them."""

from datetime import date, datetime, time, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from sqlalchemy import select

from . import models as m, schemas as s, services as svc
from .api import assign, extra_shift_create
from .db import get_db
from .domain import TZ, covered
from .security import actor, own_employee, owner

router = APIRouter(prefix="/api/v1")


class Proposal(s.Interval):
    requirement_id: str | None = Field(default=None, min_length=1, max_length=36)
    note: str = Field(default="", max_length=300)


class Decision(s.Schema):
    decision: Literal["approved", "rejected"]


def output(row, employee):
    return dict(
        id=row.id,
        employee_name=employee.name,
        label=row.label,
        start_at=row.start_at,
        end_at=row.end_at,
        note=row.note,
        status=row.status,
        custom=row.requirement_id is None,
    )


def member(db, user):
    if user.role != "employee":
        raise HTTPException(403, "Hãy chọn hồ sơ nhân viên.")
    employee = own_employee(db, user)
    if not employee.active:
        raise HTTPException(403, "Hồ sơ nhân viên đã ngừng hoạt động.")
    return employee


@router.get("/me/shift-requests")
def personal(week: date, user=Depends(actor), db=Depends(get_db)):
    employee = member(db, user)
    start = datetime.combine(week, time.min, TZ)
    rows = db.scalars(
        select(m.ShiftRequest)
        .where(
            m.ShiftRequest.branch_id == user.branch_id,
            m.ShiftRequest.employee_id == employee.id,
            m.ShiftRequest.start_at >= start,
            m.ShiftRequest.start_at < start + timedelta(days=7),
        )
        .order_by(m.ShiftRequest.start_at)
    )
    return [output(row, employee) for row in rows]


@router.get("/shift-requests")
def inbox(user=Depends(owner), db=Depends(get_db)):
    rows = db.execute(
        select(m.ShiftRequest, m.Employee)
        .join(m.Employee, m.Employee.id == m.ShiftRequest.employee_id)
        .where(
            m.ShiftRequest.branch_id == user.branch_id,
            m.Employee.branch_id == user.branch_id,
            m.ShiftRequest.status == "pending",
            m.ShiftRequest.start_at > m.now(),
        )
        .order_by(m.ShiftRequest.start_at)
    )
    return [output(row, employee) for row, employee in rows]


def target(db, branch, data):
    if not data.requirement_id:
        return "Ca đề xuất"
    req = svc.scoped(db, m.Requirement, data.requirement_id, branch.id)
    shift = db.get(m.Shift, req.shift_id)
    if (shift.start_at, shift.end_at) != (data.start_at, data.end_at):
        raise HTTPException(409, "Ca đã thay đổi. Hãy chọn lại ca.")
    return f"{shift.label} · {req.label}"


def stamp(data):
    return f"{data.start_at.astimezone(TZ):%d/%m %H:%M} – {data.end_at.astimezone(TZ):%d/%m %H:%M}"


@router.post("/me/shift-requests", status_code=201)
def send(data: Proposal, user=Depends(actor), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    employee = member(db, user)
    if data.start_at < m.now() or data.end_at - data.start_at > timedelta(days=1):
        raise HTTPException(422, "Chọn ca chưa bắt đầu và không dài quá 24 giờ.")
    label = target(db, branch, data)
    conflict = db.scalar(
        select(m.ShiftRequest.id).where(
            m.ShiftRequest.branch_id == branch.id,
            m.ShiftRequest.employee_id == employee.id,
            m.ShiftRequest.status == "pending",
            m.ShiftRequest.start_at > m.now(),
            m.ShiftRequest.start_at < data.end_at,
            m.ShiftRequest.end_at > data.start_at,
        )
    )
    if conflict:
        raise HTTPException(409, "Đã có yêu cầu chờ duyệt trong khoảng này.")
    assigned = db.scalar(
        select(m.Assignment.id)
        .join(m.Schedule, m.Schedule.id == m.Assignment.schedule_id)
        .join(m.Shift, m.Shift.id == m.Assignment.shift_id)
        .where(
            m.Assignment.employee_id == employee.id,
            m.Schedule.state.in_(["draft", "published"]),
            m.Shift.start_at < data.end_at,
            m.Shift.end_at > data.start_at,
        )
    )
    if assigned:
        raise HTTPException(409, "Bạn đã được phân công trong khoảng này.")
    ownership = db.get(m.BranchOwnership, branch.id)
    if not ownership:
        raise HTTPException(409, "Chi nhánh chưa có chủ cơ sở nhận yêu cầu.")
    row = m.ShiftRequest(
        branch_id=branch.id, employee_id=employee.id, label=label, **data.model_dump()
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "shift_request.create", row.id)
    db.add(
        m.Notification(
            user_id=ownership.user_id,
            message=f"{employee.name} yêu cầu ca {stamp(row)}. Mở Duyệt lịch làm việc để xử lý.",
            event_key=f"shift-request:{row.id}",
        )
    )
    return output(row, employee)


def approve(db, user, branch, employee, row):
    if not employee.active or row.start_at < m.now():
        raise HTTPException(409, "Ca đã bắt đầu hoặc nhân viên đã ngừng làm việc.")
    if target(db, branch, row) != row.label:
        raise HTTPException(409, "Vị trí đã thay đổi. Hãy yêu cầu nhân viên chọn lại.")
    local = row.start_at.astimezone(TZ)
    start = datetime.combine(
        local.date() - timedelta(days=local.weekday()), time.min, TZ
    )
    period = db.scalar(
        select(m.Period).where(
            m.Period.branch_id == branch.id, m.Period.start_at == start
        )
    )
    if not period:
        period = m.Period(
            branch_id=branch.id,
            start_at=start,
            end_at=start + timedelta(days=7),
            registration_open=False,
            deadline=start,
        )
        db.add(period)
        db.flush()
        svc.audit(db, user, "period.create", period.id)
    schedules = db.scalars(
        select(m.Schedule).where(m.Schedule.period_id == period.id)
    ).all()
    draft = next((v for v in schedules if v.state == "draft"), None)
    published = next((v for v in schedules if v.state == "published"), None)
    if not draft:
        draft = svc.draft(db, period, branch, copy=published)
        svc.audit(db, user, "schedule.draft", draft.id)
    # Explicit employee consent covers only the requested interval. No existing
    # availability is replaced. A failed assignment rolls back the whole decision.
    windows = db.scalars(
        select(m.Availability).where(
            m.Availability.period_id == period.id,
            m.Availability.employee_id == employee.id,
        )
    )
    span = dict(start_at=row.start_at, end_at=row.end_at)
    if not covered([dict(start_at=v.start_at, end_at=v.end_at) for v in windows], span):
        db.add(m.Availability(period_id=period.id, employee_id=employee.id, **span))
        svc.audit(db, user, "shift_request.availability", row.id)
        branch.revision += 1
    db.flush()
    if row.requirement_id:
        assign(
            draft.id,
            s.AssignInput(
                version=draft.version,
                employee_id=employee.id,
                requirement_id=row.requirement_id,
                locked=True,
            ),
            user,
            db,
        )
    else:
        extra_shift_create(
            period.id,
            s.ExtraShiftCreate(label="Ca đề xuất", employee_ids={employee.id}, **span),
            f"shift-request:{row.id}",
            user,
            db,
        )
    return period.id


@router.post("/shift-requests/{rid}/decision")
def decide(rid: str, data: Decision, user=Depends(owner), db=Depends(get_db)):
    branch = svc.lock_branch(db, user)
    row = svc.scoped(db, m.ShiftRequest, rid, branch.id)
    if row.status != "pending":
        raise HTTPException(409, "Yêu cầu đã được xử lý.")
    employee = svc.scoped(db, m.Employee, row.employee_id, branch.id)
    pid = None
    if data.decision == "approved":
        pid = approve(db, user, branch, employee, row)
    row.status = data.decision
    svc.audit(db, user, "shift_request." + row.status, row.id)
    result = "được duyệt và thêm vào lịch nháp, chờ công bố" if pid else "bị từ chối"
    svc.notify(db, employee.id, f"Yêu cầu ca {stamp(row)} đã {result}.")
    return {**output(row, employee), "period_id": pid}
