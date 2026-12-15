"""Email ownership verification precedes provisioning any owner account."""

import hmac
import hashlib
import secrets
from datetime import timedelta
from email.message import EmailMessage
from email.utils import formataddr
from html import escape
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import Field
from sqlalchemy import select, text, func
from . import models as m, schemas as s
from .db import get_db
from .security import hash_password, hash_token
from .config import SECRET
from .employee_mail import settings, smtp_send
from .rate_limit import auth_limit

router = APIRouter(prefix="/api/v1/auth/register-owner")


class Verify(s.Schema):
    challenge: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    code: str = Field(pattern=r"^[0-9]{6}$")


class Resend(s.Schema):
    challenge: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")


def lock_email(db, email):
    db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:email, 8173))"),
        {"email": email},
    )


def digest(challenge_hash, code):
    return hmac.new(
        SECRET.encode(), f"owner-email:{challenge_hash}:{code}".encode(), hashlib.sha256
    ).hexdigest()


def verification_message(email, code):
    msg = EmailMessage()
    config = settings()
    msg["From"] = formataddr(("KHub HRM", config["sender"]))
    msg["To"] = email
    msg["Subject"] = "KHub HRM - Xác thực tài khoản của bạn"
    msg.set_content(
        f"Xác thực tài khoản KHub HRM\n\nMã xác thực: {code}\nMã có hiệu lực 5 phút và chỉ dùng một lần. Không chia sẻ mã hoặc mật khẩu. Nếu bạn không đăng ký KHub, hãy bỏ qua thư này."
    )
    msg.add_alternative(
        f"""<!doctype html><html lang="vi"><body style="margin:0;background:#f2f4f7;font-family:Arial,sans-serif;color:#34465b"><table role="presentation" width="100%"><tr><td align="center" style="padding:32px 12px"><table role="presentation" width="560" style="width:100%;max-width:560px;background:white;border-radius:12px;overflow:hidden" cellpadding="0" cellspacing="0"><tr><td style="background:#12649a;color:white;padding:28px"><strong style="font-size:22px">KHub HRM</strong><h1 style="font-size:24px;margin:18px 0 0">Xác thực tài khoản của bạn</h1></td></tr><tr><td style="padding:28px;font-size:16px;line-height:1.7"><p>Bạn vừa đăng ký tài khoản KHub HRM. Nhập mã sau để xác thực email và hoàn tất đăng ký:</p><p style="background:#eef3f8;padding:16px;text-align:center;font-size:30px;font-weight:bold;letter-spacing:8px;border-radius:8px">{escape(code)}</p><p style="background:#fff4e9;padding:14px;font-size:14px;border-radius:8px">Mã có hiệu lực <strong>5 phút</strong> và chỉ dùng một lần. Mã mới sẽ thay thế mã trước.</p><p style="font-size:13px;color:#69788a">Không chia sẻ mã hoặc mật khẩu. Nếu bạn không đăng ký KHub, hãy bỏ qua email này.</p></td></tr></table><p style="font-size:12px;color:#798697">KHub HRM · Nhịp làm việc của đội ngũ</p></td></tr></table></body></html>""",
        subtype="html",
    )
    return msg


def send_code(email, code):
    config = settings()
    if not config["configured"]:
        raise HTTPException(
            503, "Chưa cấu hình dịch vụ gửi email xác thực. Vui lòng thử lại sau."
        )
    try:
        smtp_send(verification_message(email, code), config)
    except Exception:
        raise HTTPException(
            503, "Chưa gửi được email xác thực. Vui lòng thử lại sau."
        ) from None


def receipt(row, raw):
    return {
        "verification_required": True,
        "challenge": raw,
        "email": row.email,
        "expires_in": 300,
        "resend_after": 60,
        "delivery": "smtp_accepted",
    }


def start(data, request, db):
    from .api import origin_check

    origin_check(request)
    auth_limit(request, "owner-email-start", data.login)
    code_input = (data.referral_code or "").strip().upper()
    if code_input:
        from .brand import referrer

        referrer(db, code_input)
    lock_email(db, data.login)
    now = m.now()
    row = db.scalar(
        select(m.OwnerEmailVerification)
        .where(m.OwnerEmailVerification.email == data.login)
        .with_for_update()
    )
    if row and not row.consumed_at and now - row.started_at < timedelta(hours=1):
        if now - row.sent_at < timedelta(seconds=60):
            raise HTTPException(429, "Vui lòng đợi 60 giây trước khi yêu cầu mã mới.")
        if row.sends >= 5 or row.attempts >= 5:
            raise HTTPException(
                429, "Đã đạt giới hạn xác thực. Vui lòng thử lại sau một giờ."
            )
    raw = secrets.token_urlsafe(32)
    code = f"{secrets.randbelow(1000000):06d}"
    hashed = hash_token(raw)
    password = hash_password(data.password)
    if not row:
        row = m.OwnerEmailVerification(
            email=data.login, started_at=now, sends=0, attempts=0
        )
        db.add(row)
    elif row.consumed_at or now - row.started_at >= timedelta(hours=1):
        row.started_at = now
        row.sends = 0
        row.attempts = 0
    row.challenge_hash = hashed
    row.code_hash = digest(hashed, code)
    row.password_hash = password
    row.profile = {
        "referral_code": code_input,
        "company_name": data.company_name,
        "owner_name": data.owner_name,
    }
    row.expires_at = now + timedelta(minutes=5)
    row.sent_at = now
    row.sends += 1
    row.consumed_at = None
    db.flush()
    send_code(row.email, code)
    return receipt(row, raw)


def pending(db, raw):
    hashed = hash_token(raw)
    row = db.scalar(
        select(m.OwnerEmailVerification).where(
            m.OwnerEmailVerification.challenge_hash == hashed
        )
    )
    if not row:
        raise HTTPException(422, "Phiên xác thực không hợp lệ. Vui lòng đăng ký lại.")
    lock_email(db, row.email)
    db.refresh(row, with_for_update=True)
    if row.challenge_hash != hashed or row.consumed_at:
        raise HTTPException(422, "Phiên xác thực đã hết hiệu lực hoặc đã sử dụng.")
    return row


@router.post("/resend")
def resend(data: Resend, request: Request, db=Depends(get_db)):
    from .api import origin_check

    origin_check(request)
    auth_limit(request, "owner-email-resend", data.challenge)
    row = pending(db, data.challenge)
    now = m.now()
    if now - row.sent_at < timedelta(seconds=60):
        raise HTTPException(429, "Vui lòng đợi 60 giây trước khi gửi lại.")
    if (
        row.sends >= 5
        or row.attempts >= 5
        or now - row.started_at >= timedelta(hours=1)
    ):
        raise HTTPException(
            429, "Đã đạt giới hạn phiên xác thực. Vui lòng đăng ký lại sau một giờ."
        )
    code = f"{secrets.randbelow(1000000):06d}"
    row.code_hash = digest(row.challenge_hash, code)
    row.expires_at = now + timedelta(minutes=5)
    row.sent_at = now
    row.sends += 1
    db.flush()
    send_code(row.email, code)
    return receipt(row, data.challenge)


@router.post("/verify", status_code=201)
def verify(data: Verify, request: Request, response: Response, db=Depends(get_db)):
    from .api import origin_check, provision_owner, tokens

    origin_check(request)
    auth_limit(request, "owner-email-verify", data.challenge)
    row = pending(db, data.challenge)
    if row.expires_at <= m.now() or row.attempts >= 5:
        raise HTTPException(
            422,
            "Mã đã hết hạn hoặc vượt số lần nhập. Yêu cầu mã mới khi đủ thời gian chờ.",
        )
    if not hmac.compare_digest(row.code_hash, digest(row.challenge_hash, data.code)):
        row.attempts += 1
        db.commit()
        raise HTTPException(422, "Mã xác thực không đúng. Kiểm tra email và nhập lại.")
    if db.scalar(select(m.User.id).where(func.lower(m.User.login) == row.email)):
        row.consumed_at = m.now()
        row.password_hash = ""
        row.code_hash = ""
        db.commit()
        raise HTTPException(
            409,
            {
                "code": "OWNER_EMAIL_ALREADY_REGISTERED",
                "message": "Email này đã được đăng ký. Vui lòng đăng nhập hoặc đặt lại mật khẩu.",
            },
        )
    user = provision_owner(
        db,
        row.email,
        row.password_hash,
        row.profile.get("owner_name"),
        row.profile.get("company_name"),
    )
    if code_input := row.profile.get("referral_code"):
        from .brand import referrer

        branch_id, owner_id = referrer(db, code_input)
        db.add(m.Referral(customer_id=user.id, branch_id=branch_id, owner_id=owner_id))
    row.consumed_at = m.now()
    row.password_hash = ""
    row.code_hash = ""
    return tokens(db, user, response, request=request)
