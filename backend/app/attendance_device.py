"""Device/GPS/server-time capture feeds independently reviewed work, never payroll directly."""

import base64
import hashlib
import hmac
import json
import math
import os
import secrets

import qrcode
from qrcode.image.svg import SvgPathFillImage
from datetime import date, datetime, timedelta
from urllib.parse import urlsplit
from uuid import uuid5, NAMESPACE_URL
from typing import Literal
from fastapi import Request, Response, APIRouter, Depends, HTTPException, Query
from pydantic import Field, model_validator
from sqlalchemy import select, func, text, or_
from webauthn import (
    generate_registration_options,
    verify_registration_response,
    generate_authentication_options,
    verify_authentication_response,
    options_to_json,
)
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    UserVerificationRequirement,
    PublicKeyCredentialDescriptor,
)
from . import models as m, services as svc, attendance_face_provider as face
from .db import get_db, SessionLocal
from . import shift_presence as presence
from .config import ORIGIN, SECRET
from .rate_limit import limiter
from .schemas import Schema
from .security import manages_branch, actor, owner, own_employee, verify_password, require_live_session
from .authorization import employee_condition, permits_employee
from .mfa import cipher
from .attendance import Correction, create as create_correction

router = APIRouter(prefix="/api/v1/attendance-device")
RP_ID = urlsplit(ORIGIN).hostname
# Only the production RP trusts the release certificate published in assetlinks.json.
PASSKEY_ORIGINS = [ORIGIN]
if ORIGIN == "https://khub.io.vn":
    PASSKEY_ORIGINS.append("android:apk-key-hash:lJsUBFZwmenVvZRsLd9MiJaZi2PGTvGmYHO4EJFYm_I")


def encode(value):
    return base64.urlsafe_b64encode(value).decode().rstrip("=")


def decode(value):
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


class PolicyInput(Schema):
    monitor_presence: bool = False
    presence_interval: int = Field(default=15, ge=1, le=60)
    outside_minutes: int = Field(default=5, ge=1, le=120)
    location_only: bool = False
    version: int = Field(ge=0)
    active: bool = False
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)
    radius_m: int = Field(ge=20, le=2000)
    accuracy_m: int = Field(ge=1, le=200)
    early_minutes: int = Field(ge=0, le=180)
    max_hours: int = Field(ge=1, le=24)
    require_face: bool = False
    notice: str = Field(min_length=20, max_length=2000)
    reason: str = Field(min_length=10, max_length=500)
    password: str = Field(min_length=1, max_length=128)


class Password(Schema):
    password: str = Field(min_length=1, max_length=128)
    label: str = Field(default="Thiết bị cá nhân", min_length=2, max_length=80)
    consent: str = Field(default="", max_length=120)


class ChallengeInput(Schema):
    on_site: bool = False
    display_code: str | None = Field(default=None, pattern=r"^[0-9]{4}$")
    action: Literal["in", "out"]
    assignment_id: str | None = None
    session_id: str | None = None
    consent: str = Field(default="", max_length=120)


class GPS(Schema):
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)
    accuracy: float = Field(gt=0, le=10000, allow_inf_nan=False)
    timestamp: datetime

    @model_validator(mode="after")
    def aware(self):
        if self.timestamp.tzinfo is None:
            raise ValueError("Vị trí phải có múi giờ.")
        return self


class Proof(Schema):
    challenge_id: str
    credential: dict | None = None
    location: GPS
    wifi: "WifiProof | None" = None
    break_start: datetime | None = None
    break_end: datetime | None = None


class WifiProof(Schema):
    ssid: str = Field(min_length=1, max_length=32)
    bssid: str = Field(pattern=r"^(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$")
    platform: Literal["android", "ios", "ios_shortcut"]


def company_wifi(db, user, data):
    branch = db.get(m.Branch, user.branch_id)
    if not branch.wifi_ssid or not branch.wifi_bssid:
        raise HTTPException(
            409, "Chi nhánh chưa cấu hình đầy đủ WiFi chấm công. Liên hệ chủ cơ sở."
        )
    if (
        not data
        or data.ssid != branch.wifi_ssid
        or data.bssid.upper() != branch.wifi_bssid.upper()
    ):
        raise HTTPException(
            403, "Cần dùng ứng dụng điện thoại kết nối đúng WiFi công ty để chấm công."
        )
    # A client observation is an additional signal, never hardware attestation.
    return {"wifi": "client_reported_match", "wifi_platform": data.platform}


class Registration(Schema):
    challenge_id: str
    credential: dict
    label: str = Field(min_length=2, max_length=80)


class Finish(Schema):
    challenge_id: str
    consent: str = Field(min_length=10, max_length=120)


class Review(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=10, max_length=500)
    password: str = Field(min_length=1, max_length=128)


class Abandon(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=10, max_length=500)


def policy(db, bid):
    return db.scalar(
        select(m.AttendancePolicy)
        .where(m.AttendancePolicy.branch_id == bid)
        .order_by(m.AttendancePolicy.version.desc())
        .limit(1)
    )


def proof_password(user, password):
    if not verify_password(getattr(user, "_identity", user).password_hash, password):
        raise HTTPException(403, "Mật khẩu xác nhận không đúng.")


def session_id(user):
    sid = getattr(user, "_session_id", None)
    if not sid:
        raise HTTPException(401, "Cần phiên đăng nhập còn hiệu lực.")
    return sid


def employee(db, user):
    emp = own_employee(db, user)
    if not emp.active:
        raise HTTPException(403, "Hồ sơ nhân viên đã ngừng hoạt động.")
    return emp


def credentials(db, user):
    return db.scalars(
        select(m.AttendanceCredential).where(
            m.AttendanceCredential.user_id == user.id,
            m.AttendanceCredential.branch_id == user.branch_id,
            m.AttendanceCredential.revoked_at.is_(None),
        )
    ).all()


def challenge(db, user, purpose, **values):
    db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),
        {"key": "attendance:" + user.id},
    )
    count = db.scalar(
        select(func.count())
        .select_from(m.AttendanceChallenge)
        .where(
            m.AttendanceChallenge.user_id == user.id,
            m.AttendanceChallenge.expires_at > m.now(),
            m.AttendanceChallenge.consumed_at.is_(None),
        )
    )
    if count >= 6:
        raise HTTPException(
            429, "Đang có nhiều lượt xác minh; chờ tối đa 3 phút rồi thử lại."
        )
    item = m.AttendanceChallenge(
        user_id=user.id,
        branch_id=user.branch_id,
        auth_session_id=session_id(user),
        purpose=purpose,
        nonce=secrets.token_bytes(32),
        expires_at=m.now() + timedelta(minutes=3),
        **values,
    )
    db.add(item)
    db.flush()
    return item


def live_challenge(db, user, cid, purpose=None):
    row = db.scalar(
        select(m.AttendanceChallenge)
        .where(m.AttendanceChallenge.id == cid)
        .with_for_update()
    )
    if (
        not row
        or row.user_id != user.id
        or row.branch_id != user.branch_id
        or row.auth_session_id != session_id(user)
    ):
        raise HTTPException(404, "Không tìm thấy lượt xác minh.")
    if (
        row.consumed_at
        or row.expires_at <= m.now()
        or purpose
        and row.purpose != purpose
    ):
        raise HTTPException(
            409, "Lượt xác minh đã dùng, hết hạn hoặc sai hành động; bắt đầu lại."
        )
    return row


def assigned(db, user, aid, now, early=None):
    emp = employee(db, user)
    active = db.scalar(
        select(m.ActiveAssignment).where(
            m.ActiveAssignment.assignment_id == aid,
            m.ActiveAssignment.employee_id == emp.id,
            m.ActiveAssignment.branch_id == user.branch_id,
        )
    )
    if not active:
        raise HTTPException(
            409, "Ca đã đổi hoặc không còn trong lịch phát hành của bạn."
        )
    if (
        early is not None
        and not active.start_at - timedelta(minutes=early) <= now < active.end_at
    ):
        raise HTTPException(
            409, "Chưa đến giờ vào ca hoặc ca đã kết thúc; gửi ngoại lệ nếu cần."
        )
    return active


def position(data, config, now):
    age = (now - data.timestamp).total_seconds()
    if not -5 <= age <= 60:
        raise HTTPException(
            422, "Thời gian đo vị trí không hợp lệ. Bật ngày giờ tự động trên thiết bị và thử lại."
        )
    if data.accuracy > config["accuracy_m"]:
        raise HTTPException(
            422,
            f"Sai số vị trí ±{math.ceil(data.accuracy)} m, tối đa {config['accuracy_m']} m. "
            "Hãy bật vị trí chính xác hoặc thử trên điện thoại.",
        )
    distance = presence.distance_m(data, config)
    if config.get("location_only"):
        if distance > config["radius_m"]:
            raise HTTPException(422, f"Ngoài phạm vi chấm công. Bạn cách cơ sở khoảng {math.ceil(distance)} m, bán kính cho phép {config['radius_m']} m.")
    elif distance + data.accuracy > config["radius_m"]:
        raise HTTPException(
            422,
            f"Bạn cách điểm chấm công khoảng {math.ceil(distance)} m, sai số ±{math.ceil(data.accuracy)} m. "
            f"Cả khoảng sai số phải nằm trong bán kính {config['radius_m']} m. "
            "Hãy đến gần điểm chấm công hoặc nhờ chủ cơ sở kiểm tra vị trí đã cài đặt.",
        )
    return {
        "distance_bucket_m": math.ceil(distance / 25) * 25,
        "accuracy_m": math.ceil(data.accuracy),
        "gps_age_seconds": max(0, int(age)),
    }


def face_profile(db, user):
    return db.scalar(
        select(m.AttendanceFace)
        .where(
            m.AttendanceFace.user_id == user.id,
            m.AttendanceFace.branch_id == user.branch_id,
            m.AttendanceFace.status == "approved",
            m.AttendanceFace.expires_at > m.now(),
        )
        .with_for_update()
    )


DISPLAY_SECONDS = 60
DISPLAY_COOKIE = "khub_clock_display"
DISPLAY_PATH = "/api/v1/attendance-device/display"


def display_active(branch, now):
    return bool(branch.active and branch.clock_display_hash and branch.clock_display_until and branch.clock_display_until > now)


def display_code(branch, slot):
    message = f"clock-display:v2:{branch.id}:{branch.clock_display_hash}:{slot}"
    digest = hmac.digest(SECRET.encode(), message.encode(), "sha256")
    return f"{int.from_bytes(digest[:8], 'big') % 10_000:04d}"


class DisplayChange(Schema):
    password: str = Field(min_length=1, max_length=128)
    enable: bool
    version: str | None = None


@router.post("/display")
def pair_display(data: DisplayChange, response: Response, user=Depends(owner), db=Depends(get_db)):
    limiter.check("clock-display-pair", user.id, 5)
    svc.lock_branch(db, user)
    require_live_session(db, user)
    proof_password(user, data.password)
    branch = db.get(m.Branch, user.branch_id)
    if data.version != (branch.clock_display_until.isoformat() if branch.clock_display_until else None):
        raise HTTPException(409, "Máy hiển thị đã thay đổi. Tải lại cài đặt.")
    if data.enable:
        row = policy(db, user.branch_id)
        if not row or not row.config["active"]:
            raise HTTPException(409, "Hãy bật chấm công thiết bị trước.")
        if row.config.get("location_only"):
            raise HTTPException(409, "Cơ sở đang chấm công chỉ bằng vị trí.")
        token = secrets.token_urlsafe(32)
        branch.clock_display_hash = hashlib.sha256(token.encode()).hexdigest()
        branch.clock_display_until = m.now() + timedelta(days=90)
        response.set_cookie(
            DISPLAY_COOKIE, branch.id + "." + token, max_age=90*86400,
            httponly=True, secure=ORIGIN.startswith("https://"),
            samesite="strict", path=DISPLAY_PATH,
        )
    else:
        branch.clock_display_hash = None
        branch.clock_display_until = None
        response.delete_cookie(DISPLAY_COOKIE, path=DISPLAY_PATH)
    svc.audit(db, user, "attendance.display.pair" if data.enable else "attendance.display.revoke", branch.id)
    return {"enabled": data.enable}


@router.get("/display")
def show_display(request: Request, db=Depends(get_db)):
    bid, _, token = request.cookies.get(DISPLAY_COOKIE, "").partition(".")
    branch = db.get(m.Branch, bid) if len(bid) == 36 else None
    now = m.now()
    if not branch or not display_active(branch, now) or not secrets.compare_digest(
        branch.clock_display_hash, hashlib.sha256(token.encode()).hexdigest()
    ):
        raise HTTPException(403, "Máy chưa được kích hoạt hoặc đã bị thu hồi.")
    return display_payload(db, branch, now)


@router.get("/owner-display")
def owner_display(user=Depends(owner), db=Depends(get_db)):
    """Authenticated preview only. Never issue or replace a kiosk cookie."""
    require_live_session(db, user)
    branch = db.get(m.Branch, user.branch_id)
    now = m.now()
    if not display_active(branch, now):
        raise HTTPException(409, "Mã tại quầy chưa được kích hoạt hoặc đã hết hạn.")
    return display_payload(db, branch, now)


def display_payload(db, branch, now):
    bid = branch.id
    row = policy(db, bid)
    if not row or not row.config["active"]:
        raise HTTPException(409, "Chấm công thiết bị đang tắt.")
    if row.config.get("location_only"):
        raise HTTPException(409, "Cơ sở đang chấm công chỉ bằng vị trí.")
    slot = int(now.timestamp()) // DISPLAY_SECONDS
    code = display_code(branch, slot)
    expires = (slot + 1) * DISPLAY_SECONDS
    url = f"{ORIGIN}/attendance#branch={bid}&clock={code}&expires={expires}"
    qr = qrcode.make(url, image_factory=SvgPathFillImage, border=4)
    return {
        "code": code,
        "name": branch.name,
        "branch_id": branch.id,
        "qr": "data:image/svg+xml;base64," + base64.b64encode(qr.to_string()).decode(),
        "expires_at_ms": expires * 1000,
        "remaining_ms": max(0, int((expires - m.now().timestamp()) * 1000)),
    }


@router.get("/policy")
def get_policy(user=Depends(actor), db=Depends(get_db)):
    from .owner_settings import values as settings_values

    row = policy(db, user.branch_id)
    return {
        "display_until": (until.isoformat() if (until := db.get(m.Branch, user.branch_id).clock_display_until) else None),
        "version": row.version if row else 0,
        "config": row.config if row else None,
        "face_provider_configured": face.configured(),
        "allow_schedule_conversion": settings_values(db, user.branch_id, "attendance")[
            "allow_schedule_conversion"
        ],
    }


@router.put("/policy")
def put_policy(data: PolicyInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    proof_password(user, data.password)
    old = policy(db, user.branch_id)
    svc.expected(old.version if old else 0, data.version)
    if data.monitor_presence and not data.location_only:
        raise HTTPException(422, "Theo dõi hiện diện cần chế độ chỉ dùng vị trí.")
    if data.location_only and data.require_face:
        raise HTTPException(422, "Chế độ chỉ dùng vị trí không yêu cầu camera.")
    if data.accuracy_m >= data.radius_m:
        raise HTTPException(422, "Độ chính xác cho phép phải nhỏ hơn bán kính.")
    row = m.AttendancePolicy(
        branch_id=user.branch_id,
        version=data.version + 1,
        config=data.model_dump(exclude={"version", "reason", "password"}),
        actor_id=user.id,
        reason=data.reason,
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "attendance.policy", row.id)
    return {"version": row.version, "config": row.config}


@router.get("/status")
def status(user=Depends(actor), db=Depends(get_db)):
    emp = employee(db, user)
    now = m.now()
    row = policy(db, user.branch_id)
    profile = db.scalar(
        select(m.AttendanceFace).where(
            m.AttendanceFace.user_id == user.id,
            m.AttendanceFace.branch_id == user.branch_id,
            m.AttendanceFace.status.in_(["pending", "approved"]),
        )
    )
    open_session = db.scalar(
        select(m.AttendanceSession).where(
            m.AttendanceSession.user_id == user.id, m.AttendanceSession.status == "open"
        )
    )
    shifts = db.scalars(
        select(m.ActiveAssignment)
        .where(
            m.ActiveAssignment.employee_id == emp.id,
            m.ActiveAssignment.branch_id == user.branch_id,
            m.ActiveAssignment.start_at < now + timedelta(hours=3),
            m.ActiveAssignment.end_at > now,
        )
        .order_by(m.ActiveAssignment.start_at)
    ).all()
    branch = db.get(m.Branch, user.branch_id)
    return {
        "policy": row.config if row else None,
        "wifi_required": True,
        "on_site_available": True,
        "display_active": bool(row and row.config["active"] and not row.config.get("location_only") and display_active(branch, m.now())),
        "wifi_configured": bool(branch.wifi_ssid and branch.wifi_bssid),
        "wifi_name": branch.wifi_ssid,
        "wifi_bssid": branch.wifi_bssid,
        "policy_version": row.version if row else 0,
        "face_provider_configured": face.configured(),
        "devices": [
            {
                "id": d.id,
                "label": d.label,
                "backed_up": d.backed_up,
                "created_at": d.created_at,
            }
            for d in credentials(db, user)
        ],
        "face": {
            "id": profile.id,
            "status": profile.status if profile.expires_at > now else "expired",
            "version": profile.version,
            "expires_at": profile.expires_at,
        }
        if profile
        else None,
        "open_session": session_dto(db, open_session) if open_session else None,
        "open_shift_id": (
            db.scalar(select(m.Assignment.shift_id).where(
                m.Assignment.id == open_session.assignment_id,
                m.Assignment.employee_id == emp.id,
            )) if open_session and open_session.branch_id == user.branch_id else None
        ),
        "shifts": [
            {
                "assignment_id": a.assignment_id,
                "start_at": a.start_at,
                "end_at": a.end_at,
            }
            for a in shifts
        ],
    }


@router.post("/devices/options")
def registration_options(data: Password, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    employee(db, user)
    proof_password(user, data.password)
    current = credentials(db, user)
    if len(current) >= 5:
        raise HTTPException(
            409, "Tối đa 5 passkey còn hiệu lực; thu hồi thiết bị cũ trước."
        )
    item = challenge(db, user, "register")
    options = generate_registration_options(
        rp_id=RP_ID,
        rp_name="KHub",
        user_name=getattr(user, "_identity", user).login,
        user_id=user.id.encode(),
        challenge=item.nonce,
        timeout=180000,
        authenticator_selection=AuthenticatorSelectionCriteria(
            user_verification=UserVerificationRequirement.REQUIRED
        ),
        exclude_credentials=[
            PublicKeyCredentialDescriptor(id=decode(d.id)) for d in current
        ],
    )
    return {"challenge_id": item.id, "options": json.loads(options_to_json(options))}


@router.post("/devices", status_code=201)
def register(data: Registration, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    employee(db, user)
    item = live_challenge(db, user, data.challenge_id, "register")
    if len(credentials(db, user)) >= 5:
        raise HTTPException(409, "Tối đa 5 passkey còn hiệu lực.")
    try:
        result = verify_registration_response(
            credential=data.credential,
            expected_challenge=item.nonce,
            expected_rp_id=RP_ID,
            expected_origin=PASSKEY_ORIGINS,
            require_user_verification=True,
        )
    except Exception:
        raise HTTPException(
            422, "Không xác minh được đăng ký passkey; không lưu thiết bị."
        ) from None
    cid = encode(result.credential_id)
    if len(cid) > 1024 or db.get(m.AttendanceCredential, cid):
        raise HTTPException(
            409, "Passkey đã được đăng ký; không chuyển khóa sang tài khoản khác."
        )
    db.add(
        m.AttendanceCredential(
            id=cid,
            user_id=user.id,
            branch_id=user.branch_id,
            public_key=result.credential_public_key,
            sign_count=result.sign_count,
            label=data.label,
            backed_up=result.credential_backed_up,
        )
    )
    item.consumed_at = m.now()
    svc.audit(db, user, "attendance.device.register", item.id)
    return {"registered": True}


@router.post("/devices/{cid}/revoke")
def revoke(cid: str, data: Password, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    proof_password(user, data.password)
    row = db.get(m.AttendanceCredential, cid)
    if (
        not row
        or row.branch_id != user.branch_id
        or row.user_id != user.id
        and user.role != "owner"
    ):
        raise HTTPException(404, "Không tìm thấy passkey.")
    if not row.revoked_at:
        row.revoked_at = m.now()
        svc.audit(
            db,
            user,
            "attendance.device.revoke",
            str(uuid5(NAMESPACE_URL, "khub-device:" + cid)),
        )
    return {"revoked": True}


@router.get("/managed-devices")
def managed_devices(
    page: int = Query(1, ge=1),
    employee_id: str | None = None,
    own_account: bool = False,
    user=Depends(owner),
    db=Depends(get_db),
):
    query = select(m.AttendanceCredential).where(
        m.AttendanceCredential.branch_id == user.branch_id,
        m.AttendanceCredential.revoked_at.is_(None),
    )
    if own_account:
        query = query.where(m.AttendanceCredential.user_id == user.id)
    if employee_id:
        target = db.scalar(
            select(m.Employee).where(
                m.Employee.id == employee_id, m.Employee.branch_id == user.branch_id
            )
        )
        if target is None:
            raise HTTPException(404, "Không tìm thấy nhân viên")
        query = query.where(m.AttendanceCredential.user_id == target.user_id)
    rows = db.scalars(
        query.order_by(
            m.AttendanceCredential.created_at.desc(), m.AttendanceCredential.id
        )
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    return {
        "items": [
            {
                "id": r.id,
                "label": r.label,
                "name": db.get(m.User, r.user_id).name,
                "backed_up": r.backed_up,
            }
            for r in rows
        ],
        "total": db.scalar(select(func.count()).select_from(query.subquery())),
    }


@router.post("/challenge")
def auth_options(data: ChallengeInput, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    employee(db, user)
    now = m.now()
    row = policy(db, user.branch_id)
    if not row or not row.config["active"]:
        raise HTTPException(
            409, "Cơ sở chưa bật chấm công thiết bị; gửi công ngoại lệ nếu cần."
        )
    if row.config.get("location_only"):
        raise HTTPException(409, "Cơ sở dùng vị trí. Tải lại trang để chấm công.")
    current = credentials(db, user)
    if data.display_code is None and not current:
        raise HTTPException(409, "Đăng ký passkey trước khi chấm công.")
    if row.config["require_face"] and (
        not face.configured() or not face_profile(db, user)
    ):
        raise HTTPException(
            409, "Cần provider camera và hồ sơ khuôn mặt đã được chủ cơ sở đối chiếu."
        )
    if (
        row.config["require_face"]
        and data.consent != f"attendance-policy-v{row.version}"
    ):
        raise HTTPException(
            422, "Cần đồng ý thông báo xử lý camera hiện tại trước khi bắt đầu."
        )
    open_session = open_for_account(db, user)
    if data.action == "in":
        if open_session:
            raise HTTPException(409, "Đang có phiên mở; kết thúc phiên đó trước.")
        if not data.assignment_id or data.session_id:
            raise HTTPException(422, "Cần đúng ca để vào.")
        assigned(db, user, data.assignment_id, now, row.config["early_minutes"])
    else:
        if (
            not open_session
            or open_session.branch_id != user.branch_id
            or data.session_id != open_session.id
        ):
            raise HTTPException(409, "Không có phiên mở phù hợp ở cơ sở này.")
        if now - open_session.start_at > timedelta(hours=row.config["max_hours"]):
            raise HTTPException(
                409, "Phiên quá hạn; kết thúc ngoại lệ rồi gửi công cần đối chiếu."
            )
        data.assignment_id = open_session.assignment_id
    binding = None
    if data.display_code is not None:
        if data.on_site:
            raise HTTPException(422, "Chỉ chọn một cách xác nhận.")
        branch = db.get(m.Branch, user.branch_id)
        now = m.now()
        slot = int(now.timestamp()) // DISPLAY_SECONDS
        limiter.check("attendance-display", f"{user.id}:{slot}", 3, DISPLAY_SECONDS)
        if not display_active(branch, now):
            raise HTTPException(403, "Máy tại quầy đã hết hạn hoặc bị thu hồi. Liên hệ chủ cơ sở.")
        if not secrets.compare_digest(display_code(branch, slot), data.display_code):
            raise HTTPException(
                403,
                "Mã tại quầy sai hoặc đã hết hạn. Kiểm tra tên cơ sở và nhập 4 số mới nhất trên màn hình tại quầy.",
            )
        binding = branch.clock_display_hash
    item = challenge(
        db,
        user,
        data.action,
        display_binding=binding,
        presence_code=f"{secrets.randbelow(100_000_000):08d}" if data.on_site else None,
        assignment_id=data.assignment_id,
        attendance_session_id=open_session.id if data.action == "out" else None,
        policy_id=row.id,
    )
    if binding:
        item.expires_at = now + timedelta(seconds=90)
    options = generate_authentication_options(
        rp_id=RP_ID,
        challenge=item.nonce,
        timeout=90000 if binding else 180000,
        allow_credentials=[
            PublicKeyCredentialDescriptor(id=decode(d.id)) for d in current
        ],
        user_verification=UserVerificationRequirement.REQUIRED,
    )
    return {
        "challenge_id": item.id,
        "options": json.loads(options_to_json(options)),
        "requires_face": row.config["require_face"],
        "presence_code": item.presence_code,
        "expires_at": item.expires_at,
    }


class WitnessInput(Schema):
    code: str = Field(pattern=r"^[0-9]{8}$")


def awaiting_witness(user):
    c = m.AttendanceChallenge
    return select(c).where(
        c.branch_id == user.branch_id,
        c.user_id != user.id,
        c.purpose.in_(("in", "out")),
        c.presence_code.is_not(None),
        c.witness_id.is_(None),
        c.consumed_at.is_(None),
        c.expires_at > m.now(),
    )


@router.get("/witness")
def waiting(user=Depends(owner), db=Depends(get_db)):
    c = m.AttendanceChallenge
    rows = db.execute(
        awaiting_witness(user).join(m.User, m.User.id == c.user_id)
        .add_columns(m.User.name).order_by(c.expires_at)
    )
    return [
        {"id": item.id, "name": name, "action": item.purpose, "expires_at": item.expires_at}
        for item, name in rows
    ]


@router.post("/witness/{cid}")
def witness(cid: str, data: WitnessInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    item = db.scalar(awaiting_witness(user).where(m.AttendanceChallenge.id == cid).with_for_update())
    if not item or not secrets.compare_digest(item.presence_code, data.code):
        raise HTTPException(409, "Mã không đúng, đã xác nhận hoặc hết hạn.")
    item.witness_id = user.id
    item.witnessed_at = m.now()
    svc.audit(db, user, "attendance.witness", item.id)
    return {"confirmed": True}


@router.get("/presence/{cid}")
def witness_presence(cid: str, user=Depends(actor), db=Depends(get_db)):
    item = live_challenge(db, user, cid)
    return {"confirmed": bool(item.presence_code and item.witness_id)}


@router.post("/face/start/{cid}")
def face_start(cid: str, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    employee(db, user)
    item = live_challenge(db, user, cid)
    if item.purpose not in {"in", "out", "face_enroll"}:
        raise HTTPException(422, "Sai mục đích camera.")
    if item.face_session_id:
        raise HTTPException(409, "Camera đã bắt đầu; hết hạn cần tạo lượt mới.")
    data = face.start(item.id)
    item.face_session_id = data["session_id"]
    require_live_session(db, user)
    return data


@router.post("/proof", status_code=201)
def capture(data: Proof, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = employee(db, user)
    item = live_challenge(db, user, data.challenge_id)
    now = m.now()
    if item.purpose not in {"in", "out"}:
        raise HTTPException(422, "Sai mục đích chấm công.")
    row = policy(db, user.branch_id)
    if not row or row.id != item.policy_id or not row.config["active"]:
        raise HTTPException(409, "Cấu hình chấm công đã đổi; bắt đầu lại.")
    evidence = position(data.location, row.config, now)
    if item.display_binding:
        branch = db.get(m.Branch, user.branch_id)
        if data.wifi or not display_active(branch, now) or item.display_binding != branch.clock_display_hash:
            raise HTTPException(409, "Máy hiển thị đã thay đổi. Xác minh lại.")
        wifi_evidence = {"presence": "branch_display"}
    elif item.presence_code is not None:
        if data.wifi or not item.witness_id or not item.witnessed_at:
            raise HTTPException(403, "Cần chủ cơ sở xác nhận trực tiếp lượt này.")
        witness_user = db.get(m.User, item.witness_id)
        if not witness_user or witness_user.role != "owner" or not witness_user.active or not manages_branch(db, witness_user, user.branch_id):
            raise HTTPException(403, "Người xác nhận không còn quyền.")
        wifi_evidence = {
            "presence": "owner_witnessed",
            "witness_id": item.witness_id,
            "witnessed_at": item.witnessed_at.isoformat(),
        }
    else:
        wifi_evidence = company_wifi(db, user, data.wifi)
    device = None
    if data.credential is not None:
        device, result = verify_device(db, user, item, data.credential)
    elif not item.display_binding:
        raise HTTPException(403, "Cần passkey cho phương thức chấm công này.")
    if row.config["require_face"]:
        profile = face_profile(db, user)
        if not item.face_session_id or not profile:
            raise HTTPException(
                409, "Cần hoàn thành camera và hồ sơ khuôn mặt còn hiệu lực."
            )
        face.result(
            item.face_session_id, cipher().decrypt(profile.image_encrypted.encode())
        )
    require_live_session(db, user)
    now = m.now()
    if item.expires_at <= now:
        raise HTTPException(409, "Lượt xác minh đã hết hạn; bắt đầu lại.")
    evidence = position(data.location, row.config, now)
    evidence.update(wifi_evidence, user_verified=device is not None)
    if device is not None:
        device.sign_count = result.new_sign_count
        device.backed_up = result.credential_backed_up
        evidence["backed_up"] = result.credential_backed_up
    item.consumed_at = now
    db.flush()
    return record_attendance(db, user, emp, row, now, data, evidence, item.purpose,
                             item.assignment_id, item.attendance_session_id, item.id,
                             device.id if device else None)


def verify_device(db, user, item, credential):
    cid = credential.get("id", "")
    device = db.scalar(
        select(m.AttendanceCredential)
        .where(
            m.AttendanceCredential.id == cid,
            m.AttendanceCredential.user_id == user.id,
            m.AttendanceCredential.branch_id == user.branch_id,
            m.AttendanceCredential.revoked_at.is_(None),
        )
        .with_for_update()
    )
    if not device:
        raise HTTPException(403, "Passkey không thuộc tài khoản/cơ sở hoặc đã thu hồi.")
    try:
        result = verify_authentication_response(
            credential=credential,
            expected_challenge=item.nonce,
            expected_rp_id=RP_ID,
            expected_origin=PASSKEY_ORIGINS,
            credential_public_key=device.public_key,
            credential_current_sign_count=device.sign_count,
            require_user_verification=True,
        )
    except Exception:
        raise HTTPException(
            422,
            "Chữ ký passkey không hợp lệ, không có xác minh người dùng hoặc bị phát lại.",
        ) from None
    if encode(result.credential_id) != device.id:
        raise HTTPException(403, "Passkey không khớp.")
    return device, result


class LocationCapture(Schema):
    acknowledge_presence: bool = False
    action: Literal["in", "out"]
    version: int = Field(ge=1)
    assignment_id: str | None = None
    session_id: str | None = None
    location: GPS
    break_start: datetime | None = None
    break_end: datetime | None = None


@router.post("/location", status_code=201)
def capture_location(data: LocationCapture, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    require_live_session(db, user)
    emp = employee(db, user)
    row = policy(db, user.branch_id)
    if not row or not row.config["active"] or not row.config.get("location_only") or row.config["require_face"]:
        raise HTTPException(403, "Cơ sở chưa bật chấm công chỉ bằng vị trí.")
    svc.expected(row.version, data.version)
    if data.action == "in":
        if row.config.get("monitor_presence") and not data.acknowledge_presence:
            raise HTTPException(422, "Cần xác nhận thông báo kiểm tra vị trí trong ca.")
        if not data.assignment_id or data.session_id or data.break_start or data.break_end:
            raise HTTPException(422, "Cần đúng ca để vào.")
    elif not data.session_id or data.assignment_id:
        raise HTTPException(422, "Cần phiên đang mở để ra ca.")
    now = m.now()
    evidence = position(data.location, row.config, now)
    evidence.update(presence="location_only", user_verified=False)
    return record_attendance(db, user, emp, row, now, data, evidence, data.action,
                             data.assignment_id, data.session_id)


def open_for_account(db, user):
    identity = user.account_id or user.id
    db.scalar(select(m.User.id).where(m.User.id == identity).with_for_update())
    ids = select(m.User.id).where((m.User.id == identity) | (m.User.account_id == identity))
    return db.scalar(
        select(m.AttendanceSession)
        .where(
            m.AttendanceSession.user_id.in_(ids), m.AttendanceSession.status == "open"
        )
        .with_for_update()
    )


def record_attendance(db, user, emp, row, now, data, evidence, action,
                      assignment_id, attendance_session_id, challenge_id=None, credential_id=None):
    open_session = open_for_account(db, user)
    if action == "in":
        assigned(db, user, assignment_id, now, row.config["early_minutes"])
        if open_session:
            raise HTTPException(409, "Đã có phiên vào; không ghi trùng.")
        from .payroll import ensure_open

        ensure_open(db, emp.id, now, now + timedelta(seconds=1))
        record = m.AttendanceSession(
            branch_id=user.branch_id,
            employee_id=emp.id,
            user_id=user.id,
            assignment_id=assignment_id,
            start_at=now.replace(microsecond=0),
        )
        db.add(record)
        db.flush()
        if row.config.get("monitor_presence"):
            db.add(m.ShiftPresence(session_id=record.id,data=presence.initial(row,hashlib.sha256(session_id(user).encode()).hexdigest(),now)))
    else:
        record = open_session
        if (
            not record
            or record.user_id != user.id
            or record.id != attendance_session_id
            or record.branch_id != user.branch_id
        ):
            raise HTTPException(409, "Phiên mở đã đổi; không ghi ra trùng.")
        if (
            not timedelta(seconds=1)
            <= now.replace(microsecond=0) - record.start_at
            <= timedelta(hours=row.config["max_hours"])
        ):
            raise HTTPException(
                409, "Khoảng công không hợp lệ; dùng ngoại lệ để đối chiếu."
            )
        from .owner_settings import attendance_gate

        attendance_gate(db, user, record, now)
        correction = create_correction(
            Correction(
                start_at=record.start_at,
                end_at=now.replace(microsecond=0),
                break_start=data.break_start,
                break_end=data.break_end,
                reason=(
                    "Chấm công bằng vị trí" if row.config.get("location_only")
                    else "Mã tại quầy và vị trí" if evidence.get("presence") == "branch_display"
                    else "Phiên thiết bị với passkey/vị trí"
                )
                + ("/camera" if row.config["require_face"] else "")
                + "; cần đối chiếu công thực độc lập.",
            ),
            user,
            db,
        )
        # The existing correction service refreshes the identity map under its branch lock.
        # Load the version before dirtying the record, so autoflush cannot write a partial transition.
        next_version = record.version + 1
        record.end_at = now.replace(microsecond=0)
        record.status = "pending_review"
        record.correction_id = correction["id"]
        record.version = next_version
    if row.config.get("location_only"):
        attempt = challenge(
            db, user, action, assignment_id=record.assignment_id,
            attendance_session_id=attendance_session_id, policy_id=row.id,
        )
        attempt.consumed_at = now
        db.flush()
        challenge_id = attempt.id
    db.add(
        m.AttendanceEvent(
            session_id=record.id,
            challenge_id=challenge_id,
            credential_id=credential_id,
            actor_id=user.id,
            kind=action,
            server_time=now,
            proof={
                **evidence,
                "face": "provider_matched"
                if row.config["require_face"]
                else "not_required",
                "policy_id": row.id,
                "policy_version": row.version,
            },
        )
    )
    from .owner_settings import capture_notice

    capture_notice(db, user, record, action)
    svc.audit(db, user, "attendance.device." + action, record.id)
    db.flush()
    return session_dto(db, record)


def session_dto(db, row):
    from .checkout_plans import latest_end

    correction = (
        db.get(m.WorkCorrection, row.correction_id) if row.correction_id else None
    )
    return {
        "id": row.id,
        "name": db.get(m.Employee, row.employee_id).name,
        "employee_id": row.employee_id,
        "assignment_id": row.assignment_id,
        "planned_end": latest_end(db, row.id) if row.status == "open" else None,
        "start_at": row.start_at,
        "end_at": row.end_at,
        "version": row.version,
        "status": correction.status if correction else row.status,
        "correction_id": row.correction_id,
        "events": [
            {"kind": e.kind, "server_time": e.server_time, "proof": e.proof}
            for e in db.scalars(
                select(m.AttendanceEvent)
                .where(m.AttendanceEvent.session_id == row.id)
                .order_by(m.AttendanceEvent.server_time)
            )
        ],
    }


@router.get("/sessions")
def sessions(page: int = Query(1, ge=1), user=Depends(actor), db=Depends(get_db)):
    query = select(m.AttendanceSession).where(
        m.AttendanceSession.branch_id == user.branch_id,
        or_(
            employee_condition(
                db,
                m.AttendanceSession.employee_id,
                "attendance.read",
                include_own=False,
            ),
            m.AttendanceSession.user_id == user.id,
        ),
    )
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(
        query.order_by(m.AttendanceSession.start_at.desc(), m.AttendanceSession.id)
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    return {"items": [session_dto(db, row) for row in rows], "total": total}


@router.post("/sessions/{sid}/abandon")
def abandon(sid: str, data: Abandon, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = svc.scoped(db, m.AttendanceSession, sid, user.branch_id)
    if row.user_id != user.id and not permits_employee(
        db,
        user,
        user.branch_id,
        "attendance.review",
        db.get(m.Employee, row.employee_id),
    ):
        raise HTTPException(404, "Không tìm thấy phiên.")
    svc.expected(row.version, data.version)
    if row.status != "open":
        raise HTTPException(409, "Phiên đã kết thúc.")
    if m.now().replace(microsecond=0) <= row.start_at:
        raise HTTPException(409, "Phiên vừa mở; thử lại sau.")
    row.end_at = m.now().replace(microsecond=0)
    row.status = "abandoned"
    row.version += 1
    db.add(
        m.AttendanceEvent(
            session_id=row.id,
            actor_id=user.id,
            kind="abandon",
            proof={"reason": data.reason, "verified_checkout": False},
        )
    )
    svc.audit(db, user, "attendance.device.abandon", row.id)
    return session_dto(db, row)


@router.post("/face/enroll")
def enroll(data: Password, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    employee(db, user)
    proof_password(user, data.password)
    row = policy(db, user.branch_id)
    if not row or data.consent != f"attendance-policy-v{row.version}":
        raise HTTPException(
            422, "Cần đồng ý thông báo xử lý khuôn mặt của phiên bản hiện tại."
        )
    if not face.configured():
        raise HTTPException(
            503, "Camera chưa cấu hình; không đăng ký ảnh selfie thay liveness."
        )
    existing = db.scalar(
        select(m.AttendanceFace).where(
            m.AttendanceFace.user_id == user.id,
            m.AttendanceFace.branch_id == user.branch_id,
            m.AttendanceFace.status.in_(["pending", "approved"]),
        )
    )
    if existing:
        raise HTTPException(409, "Đã có hồ sơ; thu hồi mẫu cũ trước khi đăng ký lại.")
    item = challenge(db, user, "face_enroll", policy_id=row.id)
    return {"challenge_id": item.id}


@router.post("/face/enroll/finish", status_code=201)
def finish(data: Finish, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    emp = employee(db, user)
    item = live_challenge(db, user, data.challenge_id, "face_enroll")
    row = policy(db, user.branch_id)
    if (
        not row
        or row.id != item.policy_id
        or data.consent != f"attendance-policy-v{row.version}"
        or not item.face_session_id
    ):
        raise HTTPException(
            409, "Thông báo/camera đã đổi hoặc chưa hoàn tất; bắt đầu lại."
        )
    image = face.result(item.face_session_id)
    require_live_session(db, user)
    try:
        retention = int(os.getenv("ATTENDANCE_FACE_RETENTION_DAYS", "90"))
    except ValueError:
        raise HTTPException(503, "Thời gian lưu mẫu cấu hình không hợp lệ.") from None
    if not 1 <= retention <= 365:
        raise HTTPException(503, "Thời gian lưu mẫu phải từ 1 đến 365 ngày.")
    profile = m.AttendanceFace(
        user_id=user.id,
        employee_id=emp.id,
        branch_id=user.branch_id,
        image_encrypted=cipher().encrypt(image).decode(),
        consent=data.consent,
        expires_at=m.now() + timedelta(days=retention),
    )
    db.add(profile)
    item.consumed_at = m.now()
    db.flush()
    svc.audit(db, user, "attendance.face.enroll", profile.id)
    return {"id": profile.id, "status": profile.status}


@router.get("/faces")
def faces(page: int = Query(1, ge=1), user=Depends(owner), db=Depends(get_db)):
    query = select(m.AttendanceFace).where(
        m.AttendanceFace.branch_id == user.branch_id,
        m.AttendanceFace.status.in_(["pending", "approved"]),
    )
    rows = db.scalars(
        query.order_by(m.AttendanceFace.created_at.desc())
        .offset((page - 1) * 30)
        .limit(30)
    ).all()
    return {
        "items": [
            {
                "id": r.id,
                "employee_id": r.employee_id,
                "name": db.get(m.Employee, r.employee_id).name,
                "status": r.status,
                "version": r.version,
                "expires_at": r.expires_at,
            }
            for r in rows
        ],
        "total": db.scalar(select(func.count()).select_from(query.subquery())),
    }


@router.get("/faces/{fid}/reference")
def face_reference(fid: str, user=Depends(owner), db=Depends(get_db)):
    row = svc.scoped(db, m.AttendanceFace, fid, user.branch_id)
    if (
        row.status not in {"pending", "approved"}
        or row.expires_at <= m.now()
        or not row.image_encrypted
    ):
        raise HTTPException(410, "Mẫu đã xóa hoặc hết hạn.")
    svc.audit(db, user, "attendance.face.view", row.id)
    return {
        "image_base64": base64.b64encode(
            cipher().decrypt(row.image_encrypted.encode())
        ).decode()
    }


@router.post("/faces/{fid}/{action}")
def face_review(
    fid: str,
    action: Literal["approve", "revoke"],
    data: Review,
    user=Depends(actor),
    db=Depends(get_db),
):
    svc.lock_branch(db, user)
    proof_password(user, data.password)
    row = svc.scoped(db, m.AttendanceFace, fid, user.branch_id)
    if user.id != row.user_id and user.role != "owner":
        raise HTTPException(404, "Không tìm thấy hồ sơ.")
    svc.expected(row.version, data.version)
    if action == "approve":
        if user.role != "owner" or user.id == row.user_id:
            raise HTTPException(
                403, "Chủ cơ sở độc lập cần đối chiếu đúng người trước khi kích hoạt."
            )
        if row.status != "pending" or row.expires_at <= m.now():
            raise HTTPException(409, "Mẫu không còn chờ đối chiếu hoặc đã hết hạn.")
        row.status = "approved"
        row.reviewer_id = user.id
    else:
        row.status = "revoked"
        row.image_encrypted = None
    row.reason = data.reason
    row.version += 1
    svc.audit(db, user, "attendance.face." + action, row.id)
    return {"status": row.status, "version": row.version}


def purge_once():
    with SessionLocal.begin() as db:
        rows = db.scalars(
            select(m.AttendanceFace)
            .where(
                m.AttendanceFace.expires_at <= m.now(),
                m.AttendanceFace.image_encrypted.is_not(None),
            )
            .limit(100)
            .with_for_update(skip_locked=True)
        ).all()
        for row in rows:
            row.image_encrypted = None
            row.reason = "Tự động xóa mẫu hết hạn lưu"
            row.status = "expired"
            row.version += 1
        # Challenges are retained as event FKs; erase nonce after expiry rather than deleting evidence.
        expired = db.scalars(
            select(m.AttendanceChallenge)
            .where(
                m.AttendanceChallenge.expires_at < m.now() - timedelta(days=1),
                func.octet_length(m.AttendanceChallenge.nonce) > 0,
            )
            .limit(100)
            .with_for_update(skip_locked=True)
        ).all()
        for item in expired:
            item.nonce = b""
        return len(rows)


@router.get("/open-shifts")
def open_shifts(user=Depends(owner), db=Depends(get_db)):
    """Match a copied draft by shift and employee, never by time alone."""
    session, assignment = m.AttendanceSession, m.Assignment
    query = (
        select(assignment.shift_id, session.employee_id)
        .select_from(session)
        .join(assignment, assignment.id == session.assignment_id)
        .join(m.Shift, m.Shift.id == assignment.shift_id)
        .join(m.Period, m.Period.id == m.Shift.period_id)
        .where(
            session.branch_id == user.branch_id,
            m.Period.branch_id == user.branch_id,
            assignment.employee_id == session.employee_id,
            session.status == "open",
            session.end_at.is_(None),
        )
    )
    return [dict(row) for row in db.execute(query).mappings()]


@router.get("/roll-call")
def clock_summary(day: date, user=Depends(owner), db=Depends(get_db)):
    from .attendance_rollcall import roll_call

    return roll_call(db, day, user.branch_id)


class PresenceSample(Schema):
    session_id: str
    location: GPS | None = None


def monitoring(db, user, data=None):
    emp = employee(db, user)
    query = select(m.AttendanceSession).where(
        m.AttendanceSession.branch_id == user.branch_id,
        m.AttendanceSession.employee_id == emp.id,
        m.AttendanceSession.user_id == user.id,
        m.AttendanceSession.status == "open",
    )
    if data:
        query = query.with_for_update()
    record = db.scalar(query)
    state = db.get(m.ShiftPresence, record.id) if record else None
    if (
        not state
        or state.data["login"] != hashlib.sha256(session_id(user).encode()).hexdigest()
    ):
        return None
    if data and record.id != data.session_id:
        return None
    row = policy(db, user.branch_id)
    if (
        not row
        or not row.config["active"]
        or not row.config.get("monitor_presence")
        or state.data["policy"] != row.id
    ):
        return None
    now = m.now()
    shift = db.scalar(
        select(m.ActiveAssignment).where(
            m.ActiveAssignment.assignment_id == record.assignment_id,
            m.ActiveAssignment.branch_id == user.branch_id,
            m.ActiveAssignment.employee_id == emp.id,
        )
    )
    if not shift or not shift.start_at <= now < shift.end_at:
        return None
    windows = presence.exemptions(db, user.branch_id, now, user.id).get(user.id, [])
    if data:
        result = presence.sample(
            db, state, record, emp, row, now, data.location, windows, shift.end_at
        )
    else:
        result = presence.view(state.data, now, windows, shift.end_at, row.id)
    if not result:
        return None
    return {
        **result,
        "session_id": record.id,
        "expires_in": (shift.end_at - now).total_seconds(),
        "due_in": max(0, state.data["due"] - now.timestamp()),
    }


@router.get("/shift-presence")
def check_presence(user=Depends(actor), db=Depends(get_db)):
    return monitoring(db, user)


@router.post("/shift-presence")
def report_presence(data: PresenceSample, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    require_live_session(db, user)
    result = monitoring(db, user, data)
    if result is None:
        raise HTTPException(409, "Không còn phiên kiểm tra hiện diện phù hợp.")
    return result


class ShiftTicket(Schema):
    session_id: str


@router.post("/ios-ticket")
def ios_ticket(
    data: ShiftTicket, response: Response, user=Depends(actor), db=Depends(get_db)
):
    import jwt
    from datetime import timezone

    require_live_session(db, user)
    active = monitoring(db, user)
    if user.role != "employee" or not active or active["session_id"] != data.session_id:
        raise HTTPException(
            409, "Chỉ bật định vị nền trong ca đã xác nhận theo dõi trên máy này."
        )
    ttl = min(86400, int(active["expires_in"]))
    if ttl < 2:
        raise HTTPException(409, "Ca đã kết thúc.")
    response.headers["Cache-Control"] = "no-store"
    ticket = jwt.encode(
        {
            "iss": "khub",
            "aud": "khub-ios-presence",
            "sub": user.account_id or user.id,
            "sid": session_id(user),
            "shift": data.session_id,
            "branch": user.branch_id,
            "exp": datetime.now(timezone.utc) + timedelta(seconds=ttl),
        },
        SECRET,
        algorithm="HS256",
    )
    return {"ticket": ticket, "expires_in": ttl, "session_id": data.session_id}


@router.post("/ios-presence")
def ios_presence(
    data: PresenceSample, request: Request, user=Depends(actor), db=Depends(get_db)
):
    if (
        user.role != "employee"
        or getattr(request.state, "presence_shift", None) != data.session_id
    ):
        raise HTTPException(403, "Phiên định vị không đúng ca.")
    if data.location is not None:
        return report_presence(data, user, db)
    require_live_session(db, user)
    result = monitoring(db, user)
    if not result or result["session_id"] != data.session_id:
        raise HTTPException(409, "Đã dừng xác minh trong ca.")
    return result
