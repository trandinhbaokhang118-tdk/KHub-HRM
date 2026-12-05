"""Email reset never changes MFA or signs a user in."""

import hashlib
import hmac
import secrets
from datetime import timedelta
from email.message import EmailMessage
from email.utils import formataddr
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import Field, field_validator
from sqlalchemy import func, select, update
from . import models as m
from .schemas import Schema, RegistrationPassword
from .config import SECRET
from .db import get_db
from .security import hash_password, hash_token
from .rate_limit import auth_limit
from .employee_mail import settings, smtp_send
from .owner_email_verification import lock_email

router = APIRouter(prefix="/api/v1/auth/password-email")


class Start(Schema):
    email: str = Field(max_length=120, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

    @field_validator("email")
    @classmethod
    def normalize(cls, value):
        return value.lower()


class Confirm(RegistrationPassword):
    password: str = Field(min_length=12, max_length=128)
    challenge: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    code: str = Field(pattern=r"^[0-9]{6}$")


def digest(challenge_hash, code):
    return hmac.new(
        SECRET.encode(),
        f"password-reset:{challenge_hash}:{code}".encode(),
        hashlib.sha256,
    ).hexdigest()


def message(email, code, sender):
    msg = EmailMessage()
    msg["From"] = formataddr(("KHub HRM", sender))
    msg["To"] = email
    msg["Subject"] = "KHub HRM - Đặt lại mật khẩu"
    msg.set_content(
        f"Bạn vừa yêu cầu đặt lại mật khẩu KHub HRM.\nMã xác thực: {code}\nMã có hiệu lực 5 phút và chỉ dùng một lần. Không chia sẻ mã. Nếu không phải bạn yêu cầu, hãy bỏ qua thư này."
    )
    msg.add_alternative(
        f'<html lang="vi"><body style="background:#f3f5f8;font-family:Arial,sans-serif;padding:24px"><main style="max-width:560px;margin:auto;background:white"><h1 style="background:#0868ab;color:white;padding:28px;font-size:24px">KHub HRM · Đặt lại mật khẩu</h1><div style="padding:28px"><p>Bạn vừa yêu cầu đặt lại mật khẩu. Mã xác thực của bạn là:</p><p style="font-size:30px;font-weight:bold;letter-spacing:6px;background:#edf3f8;padding:18px;text-align:center">{code}</p><p>Mã có hiệu lực <strong>5 phút</strong> và chỉ dùng một lần. Mã mới thay thế mã cũ.</p><p>Không chia sẻ mã. Nếu không phải bạn yêu cầu, hãy bỏ qua thư này. Xác thực hai bước vẫn được giữ nguyên.</p></div></main></body></html>',
        subtype="html",
    )
    return msg


@router.post("/start", status_code=201)
def start(data: Start, request: Request, db=Depends(get_db)):
    from .api import origin_check

    origin_check(request)
    auth_limit(request, "password-email-start", data.email)
    config = settings()
    if not config["configured"]:
        raise HTTPException(503, "Dịch vụ email chưa sẵn sàng. Vui lòng thử lại sau.")
    lock_email(db, "password-reset:" + data.email)
    now = m.now()
    row = db.scalar(
        select(m.PasswordEmailReset)
        .where(m.PasswordEmailReset.email == data.email)
        .with_for_update()
    )
    if row and now - row.sent_at < timedelta(seconds=60):
        raise HTTPException(429, "Vui lòng đợi 60 giây trước khi yêu cầu mã mới.")
    user = db.scalar(
        select(m.User).where(
            func.lower(m.User.login) == data.email,
            m.User.active.is_(True),
            m.User.role != "admin",
        )
    )
    raw, code = secrets.token_urlsafe(32), f"{secrets.randbelow(1000000):06d}"
    if row is None:
        row = m.PasswordEmailReset(email=data.email)
        db.add(row)
    row.user_id = user.id if user else None
    row.challenge_hash = hash_token(raw)
    row.code_hash = digest(row.challenge_hash, code)
    row.expires_at, row.sent_at = now + timedelta(minutes=5), now
    row.attempts, row.consumed_at = 0, None
    # Same SMTP path for unknown emails; never disclose account existence.
    try:
        smtp_send(message(data.email, code, config["sender"]), config)
    except Exception:
        raise HTTPException(503, "Chưa gửi được email. Vui lòng thử lại sau.") from None
    return {
        "challenge": raw,
        "expires_in": 300,
        "resend_after": 60,
        "message": "Nếu email gắn với tài khoản hợp lệ, mã có thể được dùng để đặt lại mật khẩu.",
    }


@router.post("/confirm")
def confirm(data: Confirm, request: Request, db=Depends(get_db)):
    from .api import origin_check

    origin_check(request)
    auth_limit(request, "password-email-confirm", data.challenge)
    row = db.scalar(
        select(m.PasswordEmailReset)
        .where(m.PasswordEmailReset.challenge_hash == hash_token(data.challenge))
        .with_for_update()
    )
    invalid = "Mã không hợp lệ, đã hết hạn hoặc đã sử dụng."
    if not row or row.consumed_at or row.expires_at <= m.now() or row.attempts >= 5:
        raise HTTPException(422, invalid)
    if (
        not hmac.compare_digest(row.code_hash, digest(row.challenge_hash, data.code))
        or not row.user_id
    ):
        row.attempts += 1
        db.commit()
        raise HTTPException(422, invalid)
    user = db.scalar(select(m.User).where(m.User.id == row.user_id).with_for_update())
    if (
        not user
        or not user.active
        or user.login.lower() != row.email
        or user.role == "admin"
    ):
        raise HTTPException(422, invalid)
    user.password_hash = hash_password(data.password)
    row.consumed_at, row.code_hash = m.now(), ""
    db.execute(
        update(m.AuthSession)
        .where(m.AuthSession.user_id == user.id)
        .values(revoked=True)
    )
    db.execute(
        update(m.PasswordRecovery)
        .where(
            m.PasswordRecovery.user_id == user.id,
            m.PasswordRecovery.consumed_at.is_(None),
        )
        .values(consumed_at=m.now())
    )
    db.add(
        m.Audit(
            branch_id=user.branch_id,
            actor_id=user.id,
            action="auth.password.email_reset",
            resource_id=user.id,
        )
    )
    return {"ok": True}
