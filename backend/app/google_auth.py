"""Google OIDC direct sign-in with verified email and server-owned roles."""

import base64
from datetime import timedelta
from hashlib import sha256
import hmac
import json
import os
import secrets
from urllib.parse import urlencode
import httpx
import jwt
from cryptography.fernet import Fernet
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from pydantic import Field
from sqlalchemy import select, delete
from . import models as m, services as svc
from .db import get_db, SessionLocal
from .schemas import Schema
from .security import actor, hash_token, verify_password, require_live_session
from .config import ORIGIN, ENV, SECRET, mfa_login_required
from .api import tokens, origin_check
from .mfa import consume
from .rate_limit import auth_limit

router = APIRouter(prefix="/api/v1/auth/google")
COOKIE = "khub_google_flow"
COOKIE_PATH = "/api/v1/auth/google"
CALLBACK_PATH = COOKIE_PATH + "/callback"
JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
jwks = jwt.PyJWKClient(JWKS_URL, cache_keys=True, timeout=8)


class Proof(Schema):
    password: str = Field(min_length=1, max_length=128)


class Factor(Schema):
    otp: str = Field(min_length=6, max_length=80)


def configuration():
    client_id = os.getenv("GOOGLE_CLIENT_ID", "")
    secret = os.getenv("GOOGLE_CLIENT_SECRET", "")
    return client_id, secret, ORIGIN + CALLBACK_PATH


def verifier_cipher():
    return Fernet(
        base64.urlsafe_b64encode(sha256((SECRET + ":google-pkce").encode()).digest())
    )


@router.get("/status")
def status():
    client_id, secret, redirect_uri = configuration()
    return {"configured": bool(client_id and secret), "redirect_uri": redirect_uri}


def start_flow(db, response, purpose, user=None, *, mobile=False):
    client_id, secret, redirect_uri = configuration()
    if not client_id or not secret:
        raise HTTPException(
            503, "Google chưa được cấu hình; xem file hướng dẫn thủ công mụcGoogle."
        )
    state = ("mobile:" if mobile else "") + secrets.token_urlsafe(40)
    cookie = secrets.token_urlsafe(40)
    nonce = secrets.token_urlsafe(40)
    verifier = secrets.token_urlsafe(48)
    db.add(
        m.GoogleFlow(
            state_hash=hash_token(state),
            cookie_hash=hash_token(cookie),
            nonce_hash=hash_token(nonce),
            encrypted_verifier=verifier_cipher().encrypt(verifier.encode()),
            purpose=purpose,
            user_id=user.id if user else None,
            session_id=getattr(user, "_session_id", None) if user else None,
            expires_at=m.now() + timedelta(minutes=5),
        )
    )
    response.set_cookie(
        COOKIE,
        state + "." + cookie,
        httponly=True,
        secure=ENV == "production",
        samesite="lax",
        max_age=300,
        path=COOKIE_PATH,
    )
    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email",
        "state": state,
        "nonce": nonce,
        "code_challenge": base64.urlsafe_b64encode(sha256(verifier.encode()).digest())
        .rstrip(b"=")
        .decode(),
        "code_challenge_method": "S256",
        "prompt": "select_account",
    }
    return {
        "authorization_url": "https://accounts.google.com/o/oauth2/v2/auth?"
        + urlencode(params)
    }


@router.post("/start")
def start(
    request: Request, response: Response, mobile: bool = False, db=Depends(get_db)
):
    origin_check(request)
    auth_limit(request, "google-start", "login")
    return start_flow(db, response, "login", mobile=mobile)


@router.get("/identity")
def identity(user=Depends(actor), db=Depends(get_db)):
    row = db.scalar(select(m.GoogleIdentity).where(m.GoogleIdentity.user_id == user.id))
    return {"linked": bool(row), "email": row.email if row else None}


@router.post("/link/start")
def link(
    data: Proof,
    request: Request,
    response: Response,
    user=Depends(actor),
    db=Depends(get_db),
):
    origin_check(request)
    auth_limit(request, "google-link", user.id)
    svc.lock_branch(db, user)
    if not verify_password(user.password_hash, data.password):
        raise HTTPException(401, "Mật khẩu xác nhận không đúng.")
    if db.scalar(
        select(m.GoogleIdentity.subject).where(m.GoogleIdentity.user_id == user.id)
    ):
        raise HTTPException(
            409, "Tài khoản đã liên kếtGoogle; gỡ liên kết cũ trước khi đổi."
        )
    return start_flow(db, response, "link", user)


@router.delete("/identity")
def unlink(data: Proof, request: Request, user=Depends(actor), db=Depends(get_db)):
    origin_check(request)
    svc.lock_branch(db, user)
    auth_limit(request, "google-unlink", user.id)
    if not verify_password(user.password_hash, data.password):
        raise HTTPException(401, "Mật khẩu xác nhận không đúng.")
    row = db.scalar(select(m.GoogleIdentity).where(m.GoogleIdentity.user_id == user.id))
    if row:
        db.delete(row)
        svc.audit(db, user, "google.unlink", user.id)
    return {"linked": False}


def verified_claims(id_token, client_id):
    key = jwks.get_signing_key_from_jwt(id_token).key
    claims = jwt.decode(
        id_token,
        key,
        algorithms=["RS256"],
        audience=client_id,
        issuer=["https://accounts.google.com", "accounts.google.com"],
        options={
            "require": ["iss", "sub", "aud", "exp", "iat", "nonce", "email_verified"]
        },
        leeway=30,
    )
    if (
        isinstance(claims.get("aud"), list)
        and len(claims["aud"]) > 1
        and claims.get("azp") != client_id
    ):
        raise ValueError("Authorized party required for multiple audiences")
    if (
        claims.get("email_verified") is not True
        or not isinstance(claims.get("sub"), str)
        or not 1 <= len(claims["sub"]) <= 255
        or not isinstance(claims.get("email"), str)
        or len(claims["email"]) > 254
        or (claims.get("azp") is not None and claims["azp"] != client_id)
    ):
        raise ValueError("Invalid Google identity")
    return claims


def exchange_claims(code, verifier):
    client_id, secret, redirect_uri = configuration()
    if not client_id or not secret:
        raise ValueError("Provider disabled")
    response = httpx.post(
        "https://oauth2.googleapis.com/token",
        data={
            "code": code,
            "client_id": client_id,
            "client_secret": secret,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
            "code_verifier": verifier,
        },
        timeout=10,
        follow_redirects=False,
    )
    response.raise_for_status()
    return verified_claims(response.json()["id_token"], client_id)


def bound_flow(db, request, state=None):
    raw = request.cookies.get(COOKIE, "")
    if len(raw) > 300 or "." not in raw:
        raise HTTPException(403, "Phiên Google không hợp lệ hoặc hết hạn; bắt đầu lại.")
    cookie_state, cookie = raw.split(".", 1)
    if state is not None and (
        not state.isascii()
        or not cookie_state.isascii()
        or not hmac.compare_digest(cookie_state, state)
    ):
        raise HTTPException(403, "OAuth state không khớp trình duyệt.")
    row = db.scalar(
        select(m.GoogleFlow)
        .where(m.GoogleFlow.state_hash == hash_token(cookie_state))
        .with_for_update()
    )
    if (
        not row
        or row.expires_at <= m.now()
        or not hmac.compare_digest(row.cookie_hash, hash_token(cookie))
    ):
        raise HTTPException(403, "Phiên Google không hợp lệ hoặc hết hạn; bắt đầu lại.")
    return row


def redirect_result(target):
    response = RedirectResponse(ORIGIN + target, status_code=303)
    response.delete_cookie(COOKIE, path=COOKIE_PATH)
    return response


@router.get("/callback")
def callback(
    request: Request,
    state: str = "",
    code: str = "",
    error: str = "",
    db=Depends(get_db),
):
    auth_limit(request, "google-callback", state)
    mobile = state.startswith("mobile:")
    # The system browser cannot read the app WebView's HttpOnly cookie.
    # A mobile callback may only prepare a transfer, never issue a session.
    if mobile:
        flow = db.scalar(
            select(m.GoogleFlow)
            .where(
                m.GoogleFlow.state_hash == hash_token(state),
                m.GoogleFlow.purpose == "login",
            )
            .with_for_update()
        )
    else:
        try:
            flow = bound_flow(db, request, state)
        except HTTPException as exc:
            if exc.status_code != 403:
                raise
            flow = None
    if not flow or flow.expires_at <= m.now() or flow.stage != "started":
        # A stale tab must not clear a newer flow's cookie.
        return RedirectResponse(ORIGIN + "/login?google=expired", status_code=303)
    flow.stage = "complete"

    def callback_error(reason):
        target = "/login?google=" + reason
        if mobile:
            # Safari may have an unrelated browser flow in progress.
            return RedirectResponse(ORIGIN + target, status_code=303)
        return redirect_result(target)

    if error or not code:
        return callback_error("cancelled")
    try:
        claims = exchange_claims(
            code, verifier_cipher().decrypt(flow.encrypted_verifier).decode()
        )
        if not hmac.compare_digest(flow.nonce_hash, hash_token(claims["nonce"])):
            raise ValueError("Nonce mismatch")
    except Exception:
        return callback_error("failed")
    if mobile:
        pin = f"{secrets.randbelow(100_000_000):08d}"
        payload = {
            "pin_hash": hash_token(pin),
            "claims": {key: claims[key] for key in ("sub", "email", "email_verified")},
        }
        flow.encrypted_verifier = verifier_cipher().encrypt(
            json.dumps(payload).encode()
        )
        return HTMLResponse(
            '<!doctype html><html lang="vi"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            "<title>Đăng nhập KHub</title>"
            '<main style="font:18px/1.5 system-ui;max-width:26rem;margin:10vh auto;padding:1rem">'
            "<h1>Đăng nhập KHub</h1>Quay lại ứng dụng KHub và nhập mã này để tiếp tục."
            f'<p><strong style="font-size:2rem;letter-spacing:.15em">{pin}</strong></p>'
            "Không chia sẻ mã với bất kỳ ai. Nếu bạn không tự bắt đầu đăng nhập trong ứng dụng, hãy đóng trang này.</main></html>",
            headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"},
        )
    return finish_google(db, flow, claims, request)


class MobileTransfer(Schema):
    pin: str = Field(pattern=r"^[0-9]{8}$")


@router.post("/mobile/complete")
def complete_mobile(data: MobileTransfer, request: Request, db=Depends(get_db)):
    origin_check(request)
    flow = bound_flow(db, request)
    auth_limit(request, "google-mobile", flow.state_hash)
    if (
        flow.purpose != "login"
        or flow.stage != "complete"
        or flow.subject_verified
        or not flow.encrypted_verifier
        or not request.cookies[COOKIE].startswith("mobile:")
    ):
        raise HTTPException(403, "Hãy bắt đầu lại đăng nhập Google trong ứng dụng.")
    payload = json.loads(verifier_cipher().decrypt(flow.encrypted_verifier))
    if not hmac.compare_digest(payload["pin_hash"], hash_token(data.pin)):
        raise HTTPException(403, "Mã không đúng. Hãy kiểm tra mã trong trình duyệt.")
    result = finish_google(db, flow, payload["claims"], request)
    response = JSONResponse({"next": result.headers["location"]})
    response.raw_headers.extend(
        (k, v) for k, v in result.raw_headers if k == b"set-cookie"
    )
    return response


def finish_google(db, flow, claims, request):
    flow.encrypted_verifier = b""
    identity = db.get(m.GoogleIdentity, claims["sub"])
    if flow.purpose == "link":
        user = db.scalar(
            select(m.User)
            .where(m.User.id == flow.user_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        if not user or not user.active:
            return redirect_result("/login?google=failed")
        session = db.get(m.AuthSession, flow.session_id)
        if (
            not session
            or session.revoked
            or session.expires_at <= m.now()
            or session.user_id != user.id
            or (
                mfa_login_required(user.role)
                and user.mfa_secret
                and not session.mfa_verified
            )
        ):
            return redirect_result("/login?google=failed")
        # Serialize with logout and role/account changes before linking an identity.
        user._session_id = session.id
        user._token_exp = session.expires_at.timestamp()
        require_live_session(db, user)
        current = db.scalar(
            select(m.GoogleIdentity).where(m.GoogleIdentity.user_id == user.id)
        )
        if identity or current:
            return redirect_result("/settings?google=conflict")
        db.add(
            m.GoogleIdentity(
                subject=claims["sub"], user_id=user.id, email=claims["email"]
            )
        )
        svc.audit(db, user, "google.link", user.id)
        return redirect_result("/settings?google=linked")
    if not identity:
        from .google_signin import CompanyChoiceRequired, resolve_user

        try:
            resolved = resolve_user(db, claims, allow_owner_creation=False)
        except CompanyChoiceRequired:
            flow.subject_verified = claims["sub"]
            flow.encrypted_verifier = verifier_cipher().encrypt(
                json.dumps(
                    {key: claims[key] for key in ("sub", "email", "email_verified")}
                ).encode()
            )
            return RedirectResponse(
                ORIGIN + "/select-account-type?google=1", status_code=303
            )
        if not resolved:
            return redirect_result("/login?google=failed")
        identity = db.get(m.GoogleIdentity, claims["sub"])
    user = db.scalar(
        select(m.User)
        .where(m.User.id == identity.user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not user or not user.active:
        return redirect_result("/login?google=failed")
    if not db.scalar(
        select(m.GoogleIdentity.subject).where(
            m.GoogleIdentity.subject == claims["sub"],
            m.GoogleIdentity.user_id == user.id,
        )
    ):
        return redirect_result("/login?google=unlinked")
    if user.mfa_secret and mfa_login_required(user.role):
        flow.user_id = user.id
        flow.stage = "mfa"
        flow.subject_verified = claims["sub"]
        response = RedirectResponse(ORIGIN + "/login?google=mfa", status_code=303)
        response.delete_cookie("khub_refresh", path="/api/v1/auth")
        return response
    response = redirect_result("/app")
    tokens(db, user, response, request=request)
    svc.audit(db, user, "google.login", user.id)
    return response


@router.post("/company")
def create_company(request: Request, response: Response, db=Depends(get_db)):
    from .google_signin import resolve_user

    origin_check(request)
    flow = bound_flow(db, request)
    if (
        flow.purpose != "login"
        or flow.stage != "complete"
        or flow.user_id
        or not flow.subject_verified
        or not flow.encrypted_verifier
    ):
        raise HTTPException(403, "Phiên chọn công ty không hợp lệ.")
    claims = json.loads(verifier_cipher().decrypt(flow.encrypted_verifier))
    if claims["sub"] != flow.subject_verified:
        raise HTTPException(403, "Phiên chọn công ty không hợp lệ.")
    user = resolve_user(db, claims)
    if not user or not user.active or user.mfa_secret or user.role == "admin":
        raise HTTPException(409, "Tài khoản đã thay đổi. Vui lòng đăng nhập lại.")
    flow.stage = "complete"
    flow.encrypted_verifier = b""
    response.delete_cookie(COOKIE, path=COOKIE_PATH)
    return tokens(db, user, response, request=request)


@router.post("/mfa")
def complete_mfa(
    data: Factor, request: Request, response: Response, db=Depends(get_db)
):
    origin_check(request)
    flow = bound_flow(db, request)
    auth_limit(request, "google-mfa", flow.state_hash)
    if flow.purpose != "login" or flow.stage != "mfa" or not flow.user_id:
        raise HTTPException(403, "Phiên xác thựcGoogle không hợp lệ.")
    user = db.scalar(
        select(m.User)
        .where(m.User.id == flow.user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not user or not user.active or not user.mfa_secret:
        raise HTTPException(403, "Tài khoản hoặc MFA đã thay đổi; đăng nhập lại.")
    if not db.scalar(
        select(m.GoogleIdentity.subject).where(
            m.GoogleIdentity.user_id == user.id,
            m.GoogleIdentity.subject == flow.subject_verified,
        )
    ):
        raise HTTPException(403, "Liên kếtGoogle đã bị thu hồi.")
    if not consume(user, data.otp):
        raise HTTPException(401, "Mã MFA không đúng hoặc đã dùng.")
    flow.stage = "complete"
    response.delete_cookie(COOKIE, path=COOKIE_PATH)
    svc.audit(db, user, "google.login.mfa", user.id)
    return tokens(db, user, response, mfa_verified=True, request=request)


def purge_google_flows_once():
    with SessionLocal.begin() as db:
        ids = db.scalars(
            select(m.GoogleFlow.state_hash)
            .where(m.GoogleFlow.expires_at < m.now() - timedelta(days=1))
            .with_for_update(skip_locked=True)
            .limit(100)
        ).all()
        if ids:
            db.execute(delete(m.GoogleFlow).where(m.GoogleFlow.state_hash.in_(ids)))
