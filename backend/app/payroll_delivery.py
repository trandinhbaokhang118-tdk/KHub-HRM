"""In-app payroll delivery, acknowledgment and append-only payment cancellation."""
import base64
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field
from sqlalchemy import select
from . import models as m, services as svc
from .db import get_db, SessionLocal
from .schemas import Schema
from .security import actor, owner, own_employee
from .payroll import month_bounds, dto, owned_employee

router = APIRouter(prefix="/api/v1")


def access_info(db, user):
    grant = db.get(m.PayrollAccess, user.branch_id)
    enabled = bool(grant and grant.expires_at > m.now())
    return dict(enabled=enabled, plan_name=grant.plan_name if enabled else "Gói miễn phí", expires_at=grant.expires_at if grant else None)


def require_access(db, user):
    if not access_info(db, user)["enabled"]:
        raise HTTPException(403, "Cần nâng cấp gói dịch vụ để sử dụng tính lương.")


@router.get("/payroll/access")
def access(user=Depends(owner), db=Depends(get_db)):
    return access_info(db, user)


class Send(Schema):
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    deadline: datetime
    reminder_minutes: int = Field(default=0, ge=0, le=10080)
    note: str = Field(default="", max_length=500)


@router.post("/payroll/deliveries/send")
def send(data: Send, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    month_bounds(data.month)
    now = m.now()
    if data.deadline.tzinfo is None or data.deadline <= now:
        raise HTTPException(422, "Thời hạn xác nhận phải ở tương lai và có múi giờ.")
    if data.reminder_minutes and data.deadline - timedelta(minutes=data.reminder_minutes) <= now:
        raise HTTPException(422, "Thời điểm nhắc phải sau hiện tại và trước hạn xác nhận.")
    rows = db.scalars(select(m.Payroll).where(m.Payroll.branch_id == user.branch_id, m.Payroll.month == data.month, m.Payroll.status == "approved").order_by(m.Payroll.id)).all()
    sent = 0
    for row in rows:
        emp = db.get(m.Employee, row.employee_id)
        if not emp.user_id or emp.user_id == user.id or db.get(m.User, emp.user_id).role != "employee":
            continue
        existing = db.scalar(select(m.PayrollDelivery.id).where(m.PayrollDelivery.payroll_id == row.id, m.PayrollDelivery.status != "cancelled"))
        if existing:
            continue
        notice = m.Notification(user_id=emp.user_id, message=f"Phiếu lương tháng {data.month} đã được gửi. Vui lòng mở Thông báo để kiểm tra và xác nhận.")
        db.add(notice)
        db.flush()
        delivery = m.PayrollDelivery(payroll_id=row.id, notification_id=notice.id, deadline=data.deadline, reminder_minutes=data.reminder_minutes, note=data.note)
        db.add(delivery)
        db.flush()
        svc.audit(db, user, "payroll.delivery.send", delivery.id)
        sent += 1
    return dict(sent=sent)


@router.get("/payroll/deliveries")
def deliveries(month: str | None = None, user=Depends(actor), db=Depends(get_db)):
    stmt = select(m.PayrollDelivery, m.Payroll).join(m.Payroll, m.Payroll.id == m.PayrollDelivery.payroll_id).where(m.Payroll.branch_id == user.branch_id, m.Payroll.status=="approved", m.PayrollDelivery.created_at>=m.Payroll.approved_at)
    if user.role != "owner":
        stmt = stmt.where(m.Payroll.employee_id == own_employee(db, user).id)
    if month:
        month_bounds(month)
        stmt = stmt.where(m.Payroll.month == month)
    return [dict(id=d.id, notification_id=d.notification_id, status=d.status, deadline=d.deadline, note=d.note, cancel_reason=d.cancel_reason, confirmed_at=d.confirmed_at, payroll=dto(db, p)) for d, p in db.execute(stmt.order_by(m.PayrollDelivery.created_at.desc()).limit(100))]


@router.post("/payroll/deliveries/{did}/confirm")
def confirm(did: str, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    delivery = db.get(m.PayrollDelivery, did)
    payroll = db.get(m.Payroll, delivery.payroll_id) if delivery else None
    if not payroll or payroll.branch_id != user.branch_id or payroll.employee_id != own_employee(db, user).id:
        raise HTTPException(404, "Không tìm thấy phiếu lương.")
    if delivery.status == "confirmed":
        return dict(status="confirmed")
    if delivery.status != "sent" or delivery.deadline <= m.now():
        raise HTTPException(409, "Phiếu đã hủy gửi hoặc hết hạn xác nhận.")
    delivery.status = "confirmed"
    delivery.confirmed_at = m.now()
    db.get(m.Notification, delivery.notification_id).read = True
    svc.audit(db, user, "payroll.delivery.confirm", did)
    return dict(status="confirmed")


class Cancel(Schema):
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    reason: str = Field(min_length=10, max_length=500)


@router.post("/payroll/deliveries/cancel")
def cancel(data: Cancel, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    month_bounds(data.month)
    rows = db.scalars(select(m.PayrollDelivery).join(m.Payroll, m.Payroll.id == m.PayrollDelivery.payroll_id).where(m.Payroll.branch_id == user.branch_id, m.Payroll.month == data.month, m.PayrollDelivery.status != "cancelled")).all()
    for row in rows:
        row.status = "cancelled"
        row.cancel_reason = data.reason
        payroll = db.get(m.Payroll, row.payroll_id)
        svc.notify(db, payroll.employee_id, f"Đã hủy gửi phiếu lương tháng {data.month}. Xem lịch sử trong Thông báo.")
        svc.audit(db, user, "payroll.delivery.cancel", row.id)
    return dict(cancelled=len(rows))


class Reverse(Schema):
    reason: str = Field(min_length=10, max_length=500)


@router.post("/payroll/payments/{payment_id}/cancel")
def reverse(payment_id: str, data: Reverse, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    payment = db.get(m.PayrollPayment, payment_id)
    if not payment:
        raise HTTPException(404, "Không tìm thấy chứng từ.")
    payroll = svc.scoped(db, m.Payroll, payment.payroll_id, user.branch_id)
    owned_employee(db, user, payroll.employee_id)
    previous = db.scalar(select(m.PayrollPaymentReversal).where(m.PayrollPaymentReversal.payment_id == payment_id))
    if previous:
        return dict(id=previous.id, replayed=True)
    if db.scalar(select(m.PaidAdjustment.id).where(m.PaidAdjustment.payroll_id == payroll.id)):
        raise HTTPException(409, "Phiếu đã có điều chỉnh chuyển kỳ. Không thể hủy chứng từ gốc.")
    reversal = m.PayrollPaymentReversal(payment_id=payment_id, reason=data.reason, recorded_by=user.id)
    db.add(reversal)
    db.flush()
    svc.audit(db, user, "payroll.payment.cancel", reversal.id)
    return dict(id=reversal.id, replayed=False)


@router.get("/payroll/export")
def export(month: str = Query(pattern=r"^\d{4}-\d{2}$"), user=Depends(owner), db=Depends(get_db)):
    from .employee_xlsx import workbook_bytes
    month_bounds(month)
    rows = db.scalars(select(m.Payroll).where(m.Payroll.branch_id == user.branch_id, m.Payroll.month == month).order_by(m.Payroll.id)).all()
    headers = ["Nhân viên", "Tháng", "Giờ công đã duyệt", "Tổng lương", "Đã trả", "Còn phải trả", "Trạng thái"]
    records = []
    for row in rows:
        item = dto(db, row)
        records.append([item["name"], month, round(row.snapshot["seconds"] / 3600, 2), item["total_vnd"], item["paid_vnd"], item["remaining_vnd"], "Đã chốt" if row.status == "approved" else "Bản nháp"])
    raw = workbook_bytes(headers, records, sheets=[("Bảng lương", headers, records)])
    return dict(filename=f"bang-luong-{month}.xlsx", content_base64=base64.b64encode(raw).decode())


def run_reminders():
    with SessionLocal.begin() as db:
        now = m.now()
        rows = db.scalars(select(m.PayrollDelivery).where(m.PayrollDelivery.status == "sent", m.PayrollDelivery.reminder_minutes > 0, m.PayrollDelivery.reminded_at.is_(None), m.PayrollDelivery.deadline > now).with_for_update(skip_locked=True)).all()
        for row in rows:
            if row.deadline - timedelta(minutes=row.reminder_minutes) <= now:
                payroll = db.get(m.Payroll, row.payroll_id)
                svc.notify(db, payroll.employee_id, f"Nhắc xác nhận phiếu lương tháng {payroll.month} trước khi hết hạn. Mở Thông báo để xem phiếu.")
                row.reminded_at = now
