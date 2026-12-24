"""Enrollment and recovery never disable an existing second factor."""

import base64
from datetime import timedelta
import io
import secrets
from urllib.parse import quote
from .workplaces import linked
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import Field
from sqlalchemy import select, update
import qrcode
from qrcode.image.svg import SvgPathFillImage
from . import models as m
from .db import get_db
from .schemas import Schema
from .security import actor, hash_token, verify_password, hash_password, manages_branch
from .api import origin_check
from .rate_limit import auth_limit
from .mfa import cipher, consume

router = APIRouter(prefix="/api/v1")


class PasswordProof(Schema):
    password: str = Field(min_length=1, max_length=128)


class Confirm(Schema):
    otp: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class Grant(PasswordProof):
    reason: str = Field(min_length=5, max_length=200)


class Reset(Schema):
    token: str = Field(min_length=32, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")
    password: str = Field(min_length=12, max_length=128)


def lock_account(db, user):
    role = user.role
    db.refresh(user, with_for_update=True)
    if not user.active or user.role != role:
        raise HTTPException(403, "Quyền tài khoản đã thay đổi.")
    from .security import require_live_session

    require_live_session(db, user)


@router.post("/auth/mfa/setup")
def setup(data: PasswordProof, user=Depends(actor), db=Depends(get_db)):
    lock_account(db, user)
    if user.mfa_secret:
        raise HTTPException(409, "MFA đã bật; không tự thay khóa qua thiết lập mới.")
    if not verify_password(user.password_hash, data.password):
        raise HTTPException(401, "Mật khẩu xác nhận không đúng.")
    seed = base64.b32encode(secrets.token_bytes(20)).decode()
    user.mfa_pending = cipher().encrypt(seed.encode()).decode()
    user.mfa_pending_until = m.now() + timedelta(minutes=10)
    uri = f"otpauth://totp/{quote('KHub:' + user.login, safe='')}?secret={seed}&issuer=KHub&algorithm=SHA1&digits=6&period=30"
    image = qrcode.make(uri, image_factory=SvgPathFillImage, box_size=8, border=4)
    buffer = io.BytesIO()
    image.save(buffer)
    return {
        "image": "data:image/svg+xml;base64,"
        + base64.b64encode(buffer.getvalue()).decode(),
        "secret": seed,
        "expires_at": user.mfa_pending_until,
    }


@router.post("/auth/mfa/confirm")
def confirm(data: Confirm, request: Request, user=Depends(actor), db=Depends(get_db)):
    lock_account(db, user)
    if user.mfa_secret or not user.mfa_pending or user.mfa_pending_until <= m.now():
        raise HTTPException(409, "Thiết lập MFA đã hết hạn hoặc đã bật.")
    auth_limit(request, "mfa-confirm", user.id)
    user.mfa_secret = user.mfa_pending
    if not consume(user, data.otp):
        raise HTTPException(401, "Mã MFA không đúng hoặc đã dùng.")
    user.mfa_pending = None
    user.mfa_pending_until = None
    codes = [secrets.token_urlsafe(16) for _ in range(10)]
    user.mfa_recovery_hashes = [hash_token(value) for value in codes]
    # Revoke other sessions instead of silently upgrading their assurance.
    from .config import SECRET
    import jwt

    payload = jwt.decode(
        request.headers["authorization"][7:],
        SECRET,
        algorithms=["HS256"],
        audience="khub-web",
        issuer="khub",
    )
    db.execute(
        update(m.AuthSession)
        .where(m.AuthSession.user_id == user.id, m.AuthSession.id != payload["sid"])
        .values(revoked=True)
    )
    db.get(m.AuthSession, payload["sid"]).mfa_verified = True
    db.add(
        m.Audit(
            branch_id=user.branch_id,
            actor_id=user.id,
            action="auth.mfa.enable",
            resource_id=user.id,
        )
    )
    return {"recovery_codes": codes}


@router.post("/auth/recovery-grants/{uid}", status_code=201)
def grant(uid: str, data: Grant, user=Depends(actor), db=Depends(get_db)):
    target = db.get(m.User, uid)
    if not target or uid == user.id:
        raise HTTPException(404, "Không tìm thấy tài khoản cần hỗ trợ.")
    bid = target.branch_id
    if user.role == "admin":
        if not user.mfa_secret or not user._mfa_verified or target.role != "owner":
            raise HTTPException(403, "Admin đã xác thực MFA chỉ hỗ trợ owner.")
    elif user.role != "owner" or target.role != "employee" or bid != user.branch_id:
        raise HTTPException(
            403, "Chỉ chủ cơ sở hỗ trợ nhân viên thuộc cơ sở đang chọn."
        )
    db.scalar(select(m.Branch).where(m.Branch.id == bid).with_for_update())
    lock_account(db, user)
    db.refresh(target, with_for_update=True)
    if (
        linked(db, target) or not target.active
        or (
            user.role == "owner"
            and (target.role != "employee" or not manages_branch(db, user, bid))
        )
        or (user.role == "admin" and target.role != "owner")
    ):
        raise HTTPException(403, "Quyền hỗ trợ hoặc tài khoản đã thay đổi.")
    if not verify_password(getattr(user, "_identity", user).password_hash, data.password):
        raise HTTPException(401, "Mật khẩu xác nhận không đúng.")
    raw = secrets.token_urlsafe(32)
    db.execute(
        update(m.PasswordRecovery)
        .where(
            m.PasswordRecovery.user_id == uid, m.PasswordRecovery.consumed_at.is_(None)
        )
        .values(consumed_at=m.now())
    )
    item = m.PasswordRecovery(
        user_id=uid,
        branch_id=bid,
        issued_by=user.id,
        token_hash=hash_token(raw),
        expires_at=m.now() + timedelta(minutes=30),
        reason=data.reason,
    )
    db.add(item)
    db.add(
        m.Audit(
            branch_id=bid,
            actor_id=user.id,
            action="auth.recovery.issue",
            resource_id=uid,
        )
    )
    return {"token": raw, "expires_at": item.expires_at}


@router.post("/auth/reset-password")
def reset(data: Reset, request: Request, db=Depends(get_db)):
    origin_check(request)
    auth_limit(request, "password-reset", data.token)
    item = db.scalar(
        select(m.PasswordRecovery).where(
            m.PasswordRecovery.token_hash == hash_token(data.token)
        )
    )
    invalid = "Mã khôi phục không hợp lệ, hết hạn hoặc đã dùng."
    if not item:
        raise HTTPException(422, invalid)
    db.scalar(select(m.Branch).where(m.Branch.id == item.branch_id).with_for_update())
    db.refresh(item)
    issuer = db.scalar(
        select(m.User)
        .where(m.User.id == item.issued_by)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    target = db.scalar(
        select(m.User)
        .where(m.User.id == item.user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    allowed = issuer.active and (
        (issuer.role == "admin" and bool(issuer.mfa_secret) and target.role == "owner")
        or (
            issuer.role == "owner"
            and target.role == "employee"
            and target.branch_id == item.branch_id
            and manages_branch(db, issuer, item.branch_id)
        )
    )
    if (
        item.consumed_at
        or item.expires_at <= m.now()
        or not target.active
        or linked(db, target)
        or not allowed
    ):
        raise HTTPException(422, invalid)
    target.password_hash = hash_password(data.password)
    item.consumed_at = m.now()
    db.execute(
        update(m.AuthSession)
        .where(m.AuthSession.user_id == target.id)
        .values(revoked=True)
    )
    db.add(
        m.Audit(
            branch_id=item.branch_id,
            actor_id=target.id,
            action="auth.password.recover",
            resource_id=target.id,
        )
    )
    return {
        "ok": True,
        "message": "Mật khẩu đã đổi; đăng nhập lại và xác thực MFA nếu đã bật.",
    }
