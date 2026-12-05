"""Require an explicit policy acknowledgement for user-initiated auth/email actions."""

import re
from fastapi import Depends, HTTPException, Request, Response
from .db import get_db
from .models import PrivacyAcknowledgement

POLICY_VERSION = "2026-12-05.1"


def purpose(path, method, body=None):
    if method != "POST":
        return None
    if path in {
        "/api/v1/auth/password-email/start",
        "/api/v1/auth/password-email/confirm",
        "/api/v1/auth/login",
        "/api/v1/auth/google/start",
        "/api/v1/auth/google/mfa",
    }:
        return "authentication"
    if path in {
        "/api/v1/auth/register",
        "/api/v1/auth/register-owner",
        "/api/v1/auth/register-owner/verify",
    }:
        return "registration"
    if path == "/api/v1/auth/register-owner/resend" or re.fullmatch(
        r"/api/v1/employees/[^/]+/account-invitation", path
    ):
        return "service_email"
    if path == "/api/v1/employee-records/invitation":
        return "service_email"
    if path == "/api/v1/employee-records" and (body or {}).get("send_invitation", True):
        return "service_email"
    if path == "/api/v1/employee-records/import" and (
        (body or {}).get("send_invitation_email")
        or (body or {}).get("create_invitations")
    ):
        return "service_email"
    return None


async def require_privacy(request: Request, response: Response, db=Depends(get_db)):
    body = None
    if request.method == "POST" and request.url.path in {
        "/api/v1/employee-records",
        "/api/v1/employee-records/import",
    }:
        try:
            body = await request.json()
        except ValueError:
            return
        if not isinstance(body, dict):
            return
    action = purpose(request.url.path, request.method, body)
    if not action:
        return
    if request.headers.get("X-Privacy-Acknowledgement") != POLICY_VERSION:
        raise HTTPException(
            428,
            "Vui lòng đọc và đánh dấu đồng ý Chính sách bảo mật hiện hành trước khi tiếp tục.",
        )
    receipt = PrivacyAcknowledgement(policy_version=POLICY_VERSION, purpose=action)
    db.add(receipt)
    db.flush()
    response.headers["X-Privacy-Receipt"] = receipt.id
