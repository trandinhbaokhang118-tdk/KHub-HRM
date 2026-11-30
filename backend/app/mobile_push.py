"""Native push registrations and provider adapters. Never log device tokens."""

import base64
from datetime import timedelta
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import time
from typing import Literal

from cryptography.fernet import Fernet
from fastapi import APIRouter, Depends, HTTPException
import httpx
import jwt
from pydantic import Field, model_validator
from sqlalchemy import select, func
from sqlalchemy.dialects.postgresql import insert

from . import models as m
from .config import SECRET
from .db import get_db, SessionLocal
from .schemas import Schema
from .security import actor, require_live_session

router = APIRouter(prefix="/api/v1/notifications/devices")


def cipher():
    return Fernet(
        base64.urlsafe_b64encode(sha256((SECRET + ":mobile-push").encode()).digest())
    )


def configured(platform):
    if platform == "android":
        return bool(os.getenv("FCM_SERVICE_ACCOUNT_FILE"))
    return all(
        os.getenv(key)
        for key in ("APNS_KEY_FILE", "APNS_KEY_ID", "APNS_TEAM_ID", "APNS_TOPIC")
    )


@router.get("/status")
def status(user=Depends(actor)):
    return {"android": configured("android"), "ios": configured("ios")}


class Registration(Schema):
    platform: Literal["android", "ios"]
    token: str = Field(min_length=32, max_length=4096)

    @model_validator(mode="after")
    def valid(self):
        pattern = r"[a-fA-F0-9]{64}" if self.platform == "ios" else r"[A-Za-z0-9_:\-]+"
        if not re.fullmatch(pattern, self.token):
            raise ValueError("Token thiết bị không hợp lệ.")
        return self


@router.post("")
def register(data: Registration, user=Depends(actor), db=Depends(get_db)):
    require_live_session(db, user)
    if user.role != "employee":
        raise HTTPException(403, "Chỉ đăng ký thiết bị nhân viên của chính bạn.")
    if not configured(data.platform):
        raise HTTPException(503, "Cơ sở chưa cấu hình dịch vụ push cho nền tảng này.")
    digest = sha256(data.token.encode()).hexdigest()
    count = db.scalar(
        select(func.count())
        .select_from(m.PushDevice)
        .where(m.PushDevice.user_id == user.id, m.PushDevice.active.is_(True))
    )
    existing = db.scalar(select(m.PushDevice).where(m.PushDevice.token_hash == digest))
    if count >= 10 and (not existing or existing.user_id != user.id):
        raise HTTPException(409, "Tài khoản đã đăng ký tối đa 10 thiết bị.")
    values = dict(
        user_id=user.id,
        session_id=user._session_id,
        platform=data.platform,
        token_hash=digest,
        token_cipher=cipher().encrypt(data.token.encode()).decode(),
        active=True,
    )
    if existing:
        changed = existing.user_id != user.id or existing.session_id != user._session_id
        for key, value in values.items():
            setattr(existing, key, value)
        if changed:
            existing.created_at = m.now()
        device = existing
    else:
        device = m.PushDevice(**values)
        db.add(device)
    db.flush()
    return {"id": device.id, "active": True}


@router.delete("/{device_id}")
def remove(device_id: str, user=Depends(actor), db=Depends(get_db)):
    device = db.get(m.PushDevice, device_id)
    if not device or device.user_id != user.id:
        raise HTTPException(404, "Không tìm thấy thiết bị.")
    require_live_session(db, user)
    device.active = False
    return {"active": False}


def presentation(message):
    lower = message.lower()
    for key, title, href in (
        ("đến giờ", "Đến giờ làm việc", "/my-schedule"),
        ("hồ sơ", "Hồ sơ nhân viên thay đổi", "/employee/requests"),
        ("nghỉ phép", "Kết quả yêu cầu nghỉ phép", "/employee/requests"),
        ("đổi ca", "Yêu cầu đổi ca cập nhật", "/swaps"),
        ("điều chỉnh công", "Yêu cầu chấm công cập nhật", "/attendance"),
        ("lịch làm việc", "Lịch làm việc thay đổi", "/my-schedule"),
        ("công việc", "Công việc cập nhật", "/tasks/mine"),
        ("việc mới", "Bạn có công việc mới", "/tasks/mine"),
    ):
        if key in lower:
            return title, href
    return "Thông báo từ cơ sở", "/notifications"


_fcm_cache = {"token": "", "expires": 0.0, "project": ""}


def send_provider(device, notice):
    """Return sent/retry/invalid plus a sanitized code; no raw provider errors."""
    title, href = presentation(notice.message)
    token = cipher().decrypt(device.token_cipher.encode()).decode()
    if device.platform == "android":
        with httpx.Client(timeout=10) as client:
            if _fcm_cache["expires"] <= time.time():
                service = json.loads(
                    Path(os.environ["FCM_SERVICE_ACCOUNT_FILE"]).read_text()
                )
                issued = int(time.time())
                assertion = jwt.encode(
                    {
                        "iss": service["client_email"],
                        "scope": "https://www.googleapis.com/auth/firebase.messaging",
                        "aud": "https://oauth2.googleapis.com/token",
                        "iat": issued,
                        "exp": issued + 3600,
                    },
                    service["private_key"],
                    algorithm="RS256",
                )
                response = client.post(
                    "https://oauth2.googleapis.com/token",
                    data={
                        "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                        "assertion": assertion,
                    },
                )
                if response.status_code != 200:
                    return "retry", "fcm_auth"
                credentials = response.json()
                _fcm_cache.update(
                    token=credentials["access_token"],
                    expires=time.time() + int(credentials.get("expires_in", 3600)) - 60,
                    project=service["project_id"],
                )
            response = client.post(
                f"https://fcm.googleapis.com/v1/projects/{_fcm_cache['project']}/messages:send",
                headers={"Authorization": "Bearer " + _fcm_cache["token"]},
                json={
                    "message": {
                        "token": token,
                        "notification": {"title": title, "body": notice.message},
                        "data": {
                            "notice_id": notice.id,
                            "event_key": notice.event_key or "",
                            "href": href,
                        },
                        "android": {
                            "priority": "high",
                            "ttl": "300s",
                            "notification": {
                                "channel_id": "khub_updates",
                                "tag": notice.id,
                                "sound": "default",
                            },
                        },
                    }
                },
            )
            if response.status_code == 200:
                return "sent", ""
            if response.status_code == 401:
                _fcm_cache["expires"] = 0
            try:
                details = response.json().get("error", {}).get("details", [])
                invalid = any(
                    item.get("errorCode") == "UNREGISTERED" for item in details
                )
            except ValueError:
                invalid = False
            return (
                ("invalid", "fcm_unregistered")
                if invalid
                else ("retry", f"fcm_{response.status_code}")
            )
    issued = int(time.time())
    auth = jwt.encode(
        {"iss": os.environ["APNS_TEAM_ID"], "iat": issued},
        Path(os.environ["APNS_KEY_FILE"]).read_text(),
        algorithm="ES256",
        headers={"kid": os.environ["APNS_KEY_ID"]},
    )
    host = (
        "api.sandbox.push.apple.com"
        if os.getenv("APNS_SANDBOX", "true").lower() == "true"
        else "api.push.apple.com"
    )
    with httpx.Client(http2=True, timeout=10) as client:
        response = client.post(
            f"https://{host}/3/device/{token}",
            headers={
                "authorization": "bearer " + auth,
                "apns-topic": os.environ["APNS_TOPIC"],
                "apns-push-type": "alert",
                "apns-priority": "10",
                "apns-expiration": str(issued + 300),
                "apns-collapse-id": notice.id,
            },
            json={
                "aps": {
                    "alert": {"title": title, "body": notice.message},
                    "sound": "default",
                },
                "notice_id": notice.id,
                "event_key": notice.event_key or "",
                "href": href,
            },
        )
        return (
            ("sent", "")
            if response.status_code == 200
            else (
                ("invalid", "apns_unregistered")
                if response.status_code == 410
                else ("retry", f"apns_{response.status_code}")
            )
        )


def run_shift_reminders():
    """Only current published projections; unique key deduplicates concurrent workers."""
    with SessionLocal.begin() as db:
        rows = db.execute(
            select(m.ActiveAssignment, m.Employee, m.Shift, m.Branch)
            .join(m.Employee, m.Employee.id == m.ActiveAssignment.employee_id)
            .join(m.Assignment, m.Assignment.id == m.ActiveAssignment.assignment_id)
            .join(m.Shift, m.Shift.id == m.Assignment.shift_id)
            .join(m.Branch, m.Branch.id == m.ActiveAssignment.branch_id)
            .where(
                m.ActiveAssignment.start_at <= m.now(),
                m.ActiveAssignment.start_at > m.now() - timedelta(minutes=2),
                m.Employee.active.is_(True),
                m.Branch.active.is_(True),
                m.Employee.user_id.is_not(None),
            )
        ).all()
        for active, emp, shift, branch in rows:
            db.execute(
                insert(m.Notification)
                .values(
                    id=m.uid(),
                    user_id=emp.user_id,
                    message=f"[{branch.name[:60]}] Đến giờ làm ca {shift.label[:60]}. Mở lịch để xem chi tiết và chấm công khi có mặt.",
                    event_key=f"shift:{active.assignment_id}:{int(active.start_at.timestamp() * 1000)}",
                    read=False,
                    created_at=m.now(),
                )
                .on_conflict_do_nothing(index_elements=["event_key"])
            )


def run_push_once(sender=send_provider):
    with SessionLocal.begin() as db:
        pairs = db.execute(
            select(m.Notification.id, m.PushDevice.id)
            .join(m.PushDevice, m.PushDevice.user_id == m.Notification.user_id)
            .join(m.AuthSession, m.AuthSession.id == m.PushDevice.session_id)
            .join(m.User, m.User.id == m.PushDevice.user_id)
            .outerjoin(
                m.PushDelivery,
                (m.PushDelivery.notification_id == m.Notification.id)
                & (m.PushDelivery.device_id == m.PushDevice.id),
            )
            .where(
                m.PushDevice.active.is_(True),
                m.User.active.is_(True),
                m.AuthSession.revoked.is_(False),
                m.AuthSession.expires_at > m.now(),
                m.Notification.created_at >= m.PushDevice.created_at,
                m.Notification.created_at > m.now() - timedelta(hours=24),
                m.PushDelivery.id.is_(None),
            )
            .limit(100)
        ).all()
        for notice_id, device_id in pairs:
            db.execute(
                insert(m.PushDelivery)
                .values(
                    id=m.uid(),
                    notification_id=notice_id,
                    device_id=device_id,
                    attempts=0,
                    status="queued",
                    next_attempt_at=m.now(),
                    error_code="",
                )
                .on_conflict_do_nothing(index_elements=["notification_id", "device_id"])
            )
    with SessionLocal.begin() as db:
        delivery = db.scalar(
            select(m.PushDelivery)
            .where(
                m.PushDelivery.status == "queued",
                m.PushDelivery.next_attempt_at <= m.now(),
            )
            .order_by(m.PushDelivery.next_attempt_at)
            .with_for_update(skip_locked=True)
            .limit(1)
        )
        if not delivery:
            return False
        device, notice = (
            db.get(m.PushDevice, delivery.device_id),
            db.get(m.Notification, delivery.notification_id),
        )
        session, user = (
            db.get(m.AuthSession, device.session_id),
            db.get(m.User, device.user_id),
        )
        if (
            not device.active
            or not user.active
            or session.revoked
            or session.expires_at <= m.now()
            or device.user_id != notice.user_id
            or notice.created_at < device.created_at
            or notice.created_at < m.now() - timedelta(hours=24)
        ):
            delivery.status = "skipped"
            return True
        if notice.event_key and notice.event_key.startswith("shift:"):
            assignment_id = notice.event_key.split(":")[1]
            expected_start = notice.event_key.split(":")[2]
            if notice.created_at < m.now() - timedelta(minutes=2) or not db.scalar(
                select(m.ActiveAssignment.assignment_id).where(
                    m.ActiveAssignment.assignment_id == assignment_id,
                    m.ActiveAssignment.start_at <= m.now(),
                    m.ActiveAssignment.end_at > m.now(),
                    func.floor(
                        func.extract("epoch", m.ActiveAssignment.start_at) * 1000
                    )
                    == int(expected_start),
                )
            ):
                delivery.status = "skipped"
                return True
        if not configured(device.platform):
            delivery.next_attempt_at = m.now() + timedelta(minutes=5)
            delivery.error_code = "provider_not_configured"
            return False
        try:
            state, code = sender(device, notice)
        except Exception:
            state, code = "retry", "provider_error"
        delivery.attempts += 1
        delivery.error_code = code
        if state == "sent":
            delivery.status = "sent"
        elif state == "invalid":
            delivery.status = "invalid"
            device.active = False
        elif delivery.attempts >= 5:
            delivery.status = "failed"
        else:
            delivery.next_attempt_at = m.now() + timedelta(
                seconds=30 * 2**delivery.attempts
            )
        return True
