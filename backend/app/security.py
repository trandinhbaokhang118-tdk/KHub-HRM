from datetime import timedelta
from hashlib import sha256
import secrets
from threading import BoundedSemaphore
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from fastapi import Depends, Header, HTTPException, Request
from sqlalchemy.orm.attributes import set_committed_value
from sqlalchemy import select
from .config import SECRET, mfa_login_required
from .db import get_db
from .models import User, AuthSession, Branch, now

hasher = PasswordHasher()
dummy_hash = hasher.hash(secrets.token_urlsafe(24))
password_slots = BoundedSemaphore(4)


def hash_password(password):
    if not password_slots.acquire(blocking=False):
        raise HTTPException(
            503,
            "Xác thực đang bận. Vui lòng thử lại sau.",
            headers={"Retry-After": "1"},
        )
    try:
        return hasher.hash(password)
    finally:
        password_slots.release()


def verify_password(encoded, password):
    if not password_slots.acquire(blocking=False):
        raise HTTPException(
            503,
            "Xác thực đang bận. Vui lòng thử lại sau.",
            headers={"Retry-After": "1"},
        )
    try:
        try:
            return hasher.verify(encoded, password)
        except (VerificationError, InvalidHashError):
            return False
    finally:
        password_slots.release()


def hash_token(value):
    return sha256(value.encode()).hexdigest()


def decode_access_token(token):
    return jwt.decode(
        token,
        SECRET,
        algorithms=["HS256"],
        audience="khub-web",
        issuer="khub",
        options={"require": ["sub", "sid", "exp", "iss", "aud"]},
    )


def access_token(user, session, *, issued_at=None):
    return jwt.encode(
        {
            "sub": user.id,
            "sid": session.id,
            "exp": (issued_at or now()) + timedelta(minutes=15),
            "iss": "khub",
            "aud": "khub-web",
        },
        SECRET,
        algorithm="HS256",
    )


def manages_branch(db, user, bid):
    from .authorization import resolve_access

    return bool(resolve_access(db, user, bid)[0])


def is_manager(user):
    return user.role == "owner" or bool(getattr(user, "_can_manage_branch", False))


def require_live_session(db, user):
    sid = getattr(user, "_session_id", None)
    if not sid:
        return  # Background workers use independently checked live authority.
    session = db.scalar(
        select(AuthSession)
        .where(AuthSession.id == sid)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if (
        not session
        or session.user_id != (user.account_id or user.id)
        or session.revoked
        or session.expires_at <= now()
        or getattr(user, "_token_exp", 0) <= now().timestamp()
    ):
        raise HTTPException(401, "Phiên đăng nhập đã hết hạn hoặc bị thu hồi.")
    if mfa_login_required(user.role) and user.mfa_secret and not session.mfa_verified:
        raise HTTPException(403, "Cần xác thực MFA lại trước khi thao tác.")


def actor(
    request: Request,
    authorization: str = Header(default=""),
    x_branch_id: str = Header(default=""),
    db=Depends(get_db),
):
    try:
        if not authorization.startswith("Bearer "):
            raise ValueError()
        if request.url.path == "/api/v1/attendance-device/ios-presence":
            payload = jwt.decode(
                authorization[7:], SECRET, algorithms=["HS256"],
                audience="khub-ios-presence", issuer="khub",
                options={"require": ["sub", "sid", "exp", "iss", "aud", "shift", "branch"]},
            )
            request.state.presence_shift = payload["shift"]
            x_branch_id = payload["branch"]
        else:
            payload = decode_access_token(authorization[7:])
        user = db.get(User, payload["sub"])
        session = db.get(AuthSession, payload["sid"])
        if (
            not user
            or user.account_id
            or not user.active
            or not session
            or session.user_id != user.id
            or session.revoked
            or session.expires_at <= now()
        ):
            raise ValueError()
        user._session_id = session.id
        user._token_exp = payload["exp"]
        if user.role == "admin":
            user._mfa_verified = session.mfa_verified
            if (
                request.url.path != "/api/v1/me"
                and not request.url.path.startswith("/api/v1/auth/")
                and mfa_login_required(user.role)
                and (not user.mfa_secret or not session.mfa_verified)
            ):
                raise HTTPException(403, "Quản trị viên cần thiết lập và xác thực MFA.")
            if request.url.path not in {
                "/api/v1/me",
                "/api/v1/branches",
            } and not request.url.path.startswith(
                (
                    "/api/v1/auth/",
                    "/api/v1/branches/",
                    "/api/v1/organizations",
                    "/api/v1/admin/",
                )
            ):
                raise HTTPException(
                    403, "Quản trị viên không có quyền thao tác nghiệp vụ cơ sở."
                )
            return user
        from .workplaces import select_profile

        account = user
        if request.url.path.startswith("/api/v1/auth/") and not request.url.path.startswith("/api/v1/auth/recovery-grants/"):
            selected = account.branch_id
        else:
            user, selected = select_profile(db, account, x_branch_id)
        user._session_id = session.id
        user._token_exp = payload["exp"]
        user._identity = account
        user._mfa_verified = session.mfa_verified
        if (
            mfa_login_required(user.role)
            and account.mfa_secret
            and not session.mfa_verified
            and request.url.path != "/api/v1/me"
            and not request.url.path.startswith("/api/v1/auth/")
        ):
            raise HTTPException(403, "Phiên này cần xác thực MFA lại.")
        branch = db.get(Branch, selected)
        from .authorization import resolve_access, route_policy, apply_context

        access, legacy = resolve_access(db, user, selected)
        user._can_manage_branch = bool(access)
        allowed = user._can_manage_branch or (
            user.role == "employee" and selected == user.branch_id
        )
        catalog = request.url.path in {"/api/v1/me", "/api/v1/branches", "/api/v1/workplaces"} or request.url.path.startswith("/api/v1/auth/")
        if not branch or (not branch.active and not catalog) or not allowed:
            raise HTTPException(
                403,
                "Bạn không có quyền truy cập cơ sở này hoặc cơ sở đã ngừng hoạt động.",
            )
        # Request context only: never persist a branch switch to the account.
        set_committed_value(user, "branch_id", selected)
        user._access_permissions = access
        user._legacy_management = legacy
        user._access_snapshot = apply_context(
            db,
            user,
            access,
            route_policy(request.method, request.url.path),
            request.method,
        )
        if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
            from .mutation_audit import track_changes
            track_changes(db,user,request)
        return user
    except (jwt.PyJWTError, ValueError, KeyError):
        raise HTTPException(
            401, "Phiên đăng nhập đã hết hạn hoặc không hợp lệ."
        ) from None


def manager(user=Depends(actor)):
    if not is_manager(user):
        raise HTTPException(403, "Chỉ quản lý được thực hiện thao tác này.")
    return user


def owner(user=Depends(actor)):
    if user.role != "owner":
        raise HTTPException(403, "Chỉ chủ cơ sở được thực hiện thao tác này.")
    return user


def own_employee(db, user):
    from .models import Employee

    emp = db.scalar(
        select(Employee).where(
            Employee.user_id == user.id, Employee.branch_id == user.branch_id
        )
    )
    if not emp:
        raise HTTPException(403, "Tài khoản chưa được liên kết hồ sơ nhân viên.")
    return emp
