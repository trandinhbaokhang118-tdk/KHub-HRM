from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor
import re
from sqlalchemy import select, func
from backend.app import models as m, owner_email_verification as verification
from backend.app.db import SessionLocal
from backend.app.main import app
from fastapi.testclient import TestClient
from conftest import post

PASSWORD = "Owner-Verified-Password-2026!"


def setup(monkeypatch):
    messages = []
    monkeypatch.setenv("SMTP_HOST", "smtp.example.test")
    monkeypatch.setenv("SMTP_FROM", "noreply@example.test")
    monkeypatch.setenv("SMTP_USERNAME", "sender")
    monkeypatch.setenv("SMTP_PASSWORD", "test-only")
    monkeypatch.setattr(
        verification, "smtp_send", lambda message, config: messages.append(message)
    )
    return messages


def begin(client, email="new-owner@example.test"):
    return post(client, "/auth/register-owner", {"login": email, "password": PASSWORD})


def code(messages):
    return re.search(
        r"Mã xác thực: (\d{6})",
        messages[-1].get_body(preferencelist=("plain",)).get_content(),
    ).group(1)


def test_owner_is_created_only_after_email_verification(fixture, monkeypatch):
    messages = setup(monkeypatch)
    client = fixture["clients"]["alice"]
    response = begin(client)
    assert response.status_code == 201, response.text
    data = response.json()
    assert "access_token" not in data and data["email"] == "new-owner@example.test"
    otp = code(messages)
    assert otp not in response.text
    with SessionLocal() as db:
        assert db.scalar(select(m.User).where(m.User.login == data["email"])) is None
        pending = db.scalar(
            select(m.OwnerEmailVerification).where(
                m.OwnerEmailVerification.email == data["email"]
            )
        )
        assert (
            otp not in pending.code_hash
            and data["challenge"] != pending.challenge_hash
            and PASSWORD != pending.password_hash
        )
    verify = post(
        client,
        "/auth/register-owner/verify",
        {"challenge": data["challenge"], "code": otp},
    )
    assert verify.status_code == 201, verify.text
    assert verify.json()["access_token"]
    with SessionLocal() as db:
        owner = db.scalar(select(m.User).where(m.User.login == data["email"]))
        assert owner.role == "owner" and owner.active
        assert db.get(m.Branch, owner.branch_id).onboarding_pending
        pending = db.scalar(
            select(m.OwnerEmailVerification).where(
                m.OwnerEmailVerification.email == data["email"]
            )
        )
        assert (
            pending.consumed_at
            and pending.password_hash == ""
            and pending.code_hash == ""
        )
    assert (
        post(
            client,
            "/auth/register-owner/verify",
            {"challenge": data["challenge"], "code": otp},
        ).status_code
        == 422
    )
    existing = begin(client)
    assert existing.status_code == 201
    assert existing.json().keys() == data.keys()
    otp = code(messages)
    duplicate_payload = {"challenge": existing.json()["challenge"], "code": otp}
    wrong = "000000" if otp != "000000" else "000001"
    assert (
        post(
            client, "/auth/register-owner/verify", {**duplicate_payload, "code": wrong}
        ).status_code
        == 422
    )
    duplicate = post(client, "/auth/register-owner/verify", duplicate_payload)
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "OWNER_EMAIL_ALREADY_REGISTERED"
    assert "access_token" not in duplicate.json()
    assert (
        post(client, "/auth/register-owner/verify", duplicate_payload).status_code
        == 422
    )
    with SessionLocal() as db:
        pending = db.scalar(
            select(m.OwnerEmailVerification).where(
                m.OwnerEmailVerification.email == data["email"]
            )
        )
        assert pending.consumed_at and pending.code_hash == pending.password_hash == ""


def test_resend_cooldown_expiry_attempts_and_delivery_failure(fixture, monkeypatch):
    messages = setup(monkeypatch)
    client = fixture["clients"]["alice"]
    data = begin(client).json()
    first = code(messages)
    assert (
        post(
            client, "/auth/register-owner/resend", {"challenge": data["challenge"]}
        ).status_code
        == 429
    )
    with SessionLocal.begin() as db:
        pending = db.scalar(select(m.OwnerEmailVerification))
        pending.sent_at = m.now() - timedelta(seconds=61)
        pending.expires_at = m.now() - timedelta(seconds=1)
    assert (
        post(
            client,
            "/auth/register-owner/verify",
            {"challenge": data["challenge"], "code": first},
        ).status_code
        == 422
    )
    assert (
        post(
            client, "/auth/register-owner/resend", {"challenge": data["challenge"]}
        ).status_code
        == 200
    )
    fresh = code(messages)
    wrong = "000000" if fresh != "000000" else "000001"
    for _ in range(5):
        assert (
            post(
                client,
                "/auth/register-owner/verify",
                {"challenge": data["challenge"], "code": wrong},
            ).status_code
            == 422
        )
    assert (
        post(
            client,
            "/auth/register-owner/verify",
            {"challenge": data["challenge"], "code": fresh},
        ).status_code
        == 422
    )
    with SessionLocal() as db:
        assert db.scalar(select(m.OwnerEmailVerification)).attempts == 5
    monkeypatch.setenv("SMTP_PASSWORD", "")
    failed = begin(client, "unavailable@example.test")
    assert failed.status_code == 503
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(m.OwnerEmailVerification).where(
                    m.OwnerEmailVerification.email == "unavailable@example.test"
                )
            )
            is None
        )


def test_concurrent_verify_single_owner_and_origin(fixture, monkeypatch):
    messages = setup(monkeypatch)
    client = fixture["clients"]["alice"]
    data = begin(client).json()
    otp = code(messages)
    body = {"challenge": data["challenge"], "code": otp}
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as outsider:
        assert (
            outsider.post(
                "/api/v1/auth/register-owner/verify",
                json=body,
                headers={"origin": "https://untrusted.example"},
            ).status_code
            == 403
        )

    def run(_):
        with TestClient(
            app,
            headers={
                "Origin": "http://localhost:5173",
                "X-Privacy-Acknowledgement": "2026-12-05.1",
            },
        ) as peer:
            return post(peer, "/auth/register-owner/verify", body).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(run, [1, 2]))
    assert sorted(results) == [201, 422]
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.User)
                .where(m.User.login == data["email"])
            )
            == 1
        )
