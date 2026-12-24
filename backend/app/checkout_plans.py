"""A session-specific early release. Never writes an attendance event."""

from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from sqlalchemy import select, func

from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import owner

router = APIRouter(prefix="/api/v1/checkout-plans")


class PlanInput(Schema):
    version: int = Field(ge=0)
    end_at: datetime
    reason: str = Field(min_length=5, max_length=500)


def latest_end(db, session_id):
    return db.scalar(
        select(m.CheckoutPlan.end_at)
        .where(m.CheckoutPlan.session_id == session_id)
        .order_by(m.CheckoutPlan.version.desc())
        .limit(1)
    )


def open_rows(branch_id):
    session, plan = m.AttendanceSession, m.CheckoutPlan
    latest = (
        select(plan.id)
        .where(plan.session_id == session.id)
        .order_by(plan.version.desc())
        .limit(1)
        .correlate(session)
        .scalar_subquery()
    )
    return (
        select(session, m.Shift, m.Employee, plan)
        .select_from(session)
        .join(m.Assignment, m.Assignment.id == session.assignment_id)
        .join(m.Shift, m.Shift.id == m.Assignment.shift_id)
        .join(m.Period, m.Period.id == m.Shift.period_id)
        .join(m.Employee, m.Employee.id == session.employee_id)
        .outerjoin(plan, plan.id == latest)
        .where(
            session.branch_id == branch_id,
            m.Period.branch_id == branch_id,
            m.Employee.branch_id == branch_id,
            m.Employee.user_id == session.user_id,
            m.Assignment.employee_id == session.employee_id,
            session.status == "open",
            session.end_at.is_(None),
        )
    )


@router.get("")
def list_open(period_id: str, user=Depends(owner), db=Depends(get_db)):
    query = (
        open_rows(user.branch_id)
        .where(m.Shift.period_id == period_id)
        .order_by(m.Employee.name)
    )
    return [
        dict(
            id=s.id,
            name=e.name,
            code=e.code,
            label=shift.label,
            checked_in=s.start_at,
            start_at=shift.start_at,
            end_at=shift.end_at,
            planned_end=p.end_at if p else None,
            version=p.version if p else 0,
        )
        for s, shift, e, p in db.execute(query)
    ]


@router.put("/{session_id}")
def change(session_id: str, data: PlanInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = db.execute(
        open_rows(user.branch_id)
        .where(m.AttendanceSession.id == session_id)
        .with_for_update(of=m.AttendanceSession)
    ).one_or_none()
    if not row:
        raise HTTPException(
            404, "Không tìm thấy phiên đang làm. Hãy kiểm tra lại giờ ra."
        )
    session, shift, employee, old = row
    if (old.version if old else 0) != data.version:
        raise HTTPException(409, "Giờ tan ca đã thay đổi. Hãy mở lại để kiểm tra.")
    if not data.end_at.tzinfo or data.end_at.second or data.end_at.microsecond:
        raise HTTPException(422, "Chọn ngày, giờ và phút theo giờ Việt Nam.")
    end = data.end_at.astimezone(timezone.utc)
    if end <= max(session.start_at, shift.start_at) or end < m.now().replace(
        second=0, microsecond=0
    ):
        raise HTTPException(
            422, "Giờ tan ca phải sau giờ vào và không được trước phút hiện tại."
        )
    if end > shift.end_at or end == (old.end_at if old else shift.end_at):
        raise HTTPException(422, "Chọn giờ khác, không muộn hơn giờ kết thúc ca gốc.")
    if len(data.reason.strip()) < 5:
        raise HTTPException(422, "Nhập lý do từ 5 ký tự.")
    item = m.CheckoutPlan(
        session_id=session.id,
        actor_id=user.id,
        version=data.version + 1,
        end_at=end,
        reason=data.reason.strip(),
    )
    db.add(item)
    db.flush()
    svc.audit(db, user, "attendance.plan_checkout", item.id)
    local = end.astimezone(ZoneInfo("Asia/Ho_Chi_Minh"))
    svc.notify(
        db,
        employee.id,
        f"Giờ tan ca của bạn đã đổi thành {local:%H:%M ngày %d/%m}. Bạn vẫn cần tự chấm công ra.",
    )
    from .swap_events import feed

    db.execute(
        select(
            func.pg_notify(
                feed.channel, f"checkout:{session.branch_id}:{session.user_id}"
            )
        )
    )
    return {"version": item.version, "planned_end": end}
