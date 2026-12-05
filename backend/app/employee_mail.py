"""Invitation email outbox. No SMTP side effect occurs inside the employee transaction."""

import json
import os
import re
import smtplib
import ssl
from datetime import timedelta
from email.message import EmailMessage
from email.utils import formataddr
from sqlalchemy import select, or_
from fastapi import APIRouter, Depends
from . import models as m
from .db import get_db, SessionLocal
from .security import owner
from .config import ORIGIN
from .mfa import cipher
from .invitation_email_template import invitation_content

router = APIRouter(prefix="/api/v1/employee-records")


def settings():
    host = os.getenv("SMTP_HOST", "").strip()
    sender = os.getenv("SMTP_FROM", "").strip()
    security = os.getenv("SMTP_SECURITY", "starttls")
    configured = bool(
        host
        and re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", sender)
        and security in ("starttls", "ssl")
        and (not os.getenv("SMTP_USERNAME", "") or bool(os.getenv("SMTP_PASSWORD", "")))
    )
    return {
        "host": host,
        "sender": sender,
        "security": security,
        "configured": configured,
    }


def enqueue(db, employee, invitation, raw):
    recipient = (employee.profile_data or {}).get("email", "").strip()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", recipient):
        return {
            "status": "unavailable",
            "message": "Chưa có email hợp lệ để gửi lời mời.",
        }
    for old in db.scalars(
        select(m.EmployeeEmail).where(
            m.EmployeeEmail.employee_id == employee.id,
            m.EmployeeEmail.status.in_(["queued", "blocked", "failed"]),
        )
    ):
        old.status, old.payload = "cancelled", None
    from fastapi import HTTPException

    try:
        encrypted = (
            cipher()
            .encrypt(
                json.dumps(
                    {
                        "name": employee.name,
                        "position": employee.position,
                        "branch": db.get(m.Branch, employee.branch_id).name,
                        "code": raw,
                        "expires_at": invitation.expires_at.isoformat(),
                        "employee_code": employee.code,
                    },
                    ensure_ascii=False,
                ).encode()
            )
            .decode()
        )
    except HTTPException:
        return {
            "status": "unavailable",
            "message": "Chưa cấu hình khóa mã hóa để xếp hàng email; vẫn có thể gửi mã riêng.",
        }
    configured = settings()["configured"]
    row = m.EmployeeEmail(
        branch_id=employee.branch_id,
        employee_id=employee.id,
        invitation_id=invitation.id,
        recipient=recipient,
        payload=encrypted,
        status="queued" if configured else "blocked",
        error_code="" if configured else "SMTP_NOT_CONFIGURED",
    )
    db.add(row)
    db.flush()
    return {
        "id": row.id,
        "status": row.status,
        "message": "Đã xếp hàng gửi email hướng dẫn đăng ký."
        if configured
        else "Đã lưu hồ sơ; email chưa gửi vì chưa cấu hình SMTP.",
    }


def message(row, data, sender):
    msg = EmailMessage()
    msg["From"] = formataddr(("KHub HRM", sender))
    msg["To"] = row.recipient
    msg["Subject"] = "KHub HRM - Thông tin tài khoản và hướng dẫn đăng ký"
    msg["Message-ID"] = f"<{row.id}@{sender.split('@')[-1]}>"
    url = ORIGIN.rstrip("/") + "/register-employee"
    text, html = invitation_content(
        name=data["name"],
        branch=data["branch"],
        position=data["position"],
        recipient=row.recipient,
        code=data["code"],
        url=url,
        expires=db_date(row, data),
        employee_code=data.get("employee_code", ""),
    )
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    return msg


def db_date(row, data):
    # Snapshot the actual expiry; legacy queued items resolve their invitation below.
    from zoneinfo import ZoneInfo

    return (
        (
            __import__("datetime").datetime.fromisoformat(data["expires_at"])
            if data.get("expires_at")
            else row.created_at + timedelta(minutes=10)
        )
        .astimezone(ZoneInfo("Asia/Ho_Chi_Minh"))
        .strftime("%d/%m/%Y %H:%M")
    )


def smtp_send(msg, config):
    port = int(os.getenv("SMTP_PORT", "465" if config["security"] == "ssl" else "587"))
    context = ssl.create_default_context()
    smtp = (
        smtplib.SMTP_SSL(config["host"], port, timeout=15, context=context)
        if config["security"] == "ssl"
        else smtplib.SMTP(config["host"], port, timeout=15)
    )
    with smtp:
        if config["security"] == "starttls":
            smtp.starttls(context=context)
        username = os.getenv("SMTP_USERNAME", "")
        if username:
            smtp.login(username, os.getenv("SMTP_PASSWORD", ""))
        refused = smtp.send_message(msg)
        if refused:
            raise smtplib.SMTPRecipientsRefused(refused)


def run_mail_once():
    with SessionLocal.begin() as db:
        expired = db.scalars(
            select(m.EmployeeEmail)
            .join(
                m.AccountInvitation,
                m.AccountInvitation.id == m.EmployeeEmail.invitation_id,
            )
            .where(
                m.EmployeeEmail.payload.is_not(None),
                or_(
                    m.AccountInvitation.expires_at <= m.now(),
                    m.AccountInvitation.revoked.is_(True),
                    m.AccountInvitation.consumed_at.is_not(None),
                ),
            )
            .with_for_update(of=m.EmployeeEmail, skip_locked=True)
            .limit(100)
        ).all()
        for item in expired:
            if item.status != "sent":
                item.status = "cancelled"
            item.payload = None
    config = settings()
    if not config["configured"]:
        return bool(expired)
    with SessionLocal.begin() as db:
        candidate = db.scalar(
            select(m.EmployeeEmail)
            .where(
                m.EmployeeEmail.status.in_(["queued", "blocked"]),
                m.EmployeeEmail.next_attempt_at <= m.now(),
            )
            .order_by(m.EmployeeEmail.created_at)
            .limit(1)
        )
        if not candidate:
            return bool(expired)
        # Same order as employee/invitation mutations: branch then rows.
        branch = db.scalar(
            select(m.Branch).where(m.Branch.id == candidate.branch_id).with_for_update()
        )
        row = db.scalar(
            select(m.EmployeeEmail)
            .where(m.EmployeeEmail.id == candidate.id)
            .with_for_update(skip_locked=True)
            .execution_options(populate_existing=True)
        )
        if (
            not row
            or row.status not in ("queued", "blocked")
            or row.next_attempt_at > m.now()
        ):
            return False
        invite = db.get(m.AccountInvitation, row.invitation_id)
        emp = db.get(m.Employee, row.employee_id)
        issuer = db.get(m.User, invite.issued_by)
        from .authorization import permits_employee

        if (
            not branch.active
            or not emp.active
            or emp.user_id
            or invite.revoked
            or invite.consumed_at
            or invite.expires_at <= m.now()
            or not issuer.active
            or not permits_employee(db, issuer, branch.id, "employees.invite", emp)
        ):
            row.status, row.payload = "cancelled", None
            return True
        row.attempts += 1
        try:
            data = json.loads(cipher().decrypt(row.payload.encode()).decode())
            data["expires_at"] = invite.expires_at.isoformat()
            smtp_send(message(row, data, config["sender"]), config)
            row.status, row.sent_at, row.error_code, row.payload = (
                "sent",
                m.now(),
                "",
                None,
            )
            db.add(
                m.Audit(
                    branch_id=branch.id,
                    actor_id=issuer.id,
                    action="employee.email.sent",
                    resource_id=row.id,
                )
            )
        except Exception:
            # Never log provider responses, credentials, recipient, or invitation code.
            row.error_code = "SMTP_SEND_FAILED"
            row.status = "failed" if row.attempts >= 3 else "queued"
            row.next_attempt_at = m.now() + timedelta(minutes=2**row.attempts)
        return True


@router.get("/email-status")
def email_status(user=Depends(owner), db=Depends(get_db)):
    rows = db.scalars(
        select(m.EmployeeEmail)
        .where(m.EmployeeEmail.branch_id == user.branch_id)
        .order_by(m.EmployeeEmail.created_at.desc())
        .limit(200)
    ).all()
    return {
        "configured": settings()["configured"],
        "items": [
            {
                "id": r.id,
                "employee_id": r.employee_id,
                "recipient": r.recipient,
                "status": r.status,
                "attempts": r.attempts,
                "error_code": r.error_code,
                "sent_at": r.sent_at,
            }
            for r in rows
        ],
    }
