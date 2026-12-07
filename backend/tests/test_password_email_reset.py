import re
from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import select
from backend.app import models as m, password_email_reset as reset
from backend.app.db import SessionLocal
from backend.app.security import verify_password
from backend.app.main import app
from fastapi.testclient import TestClient
from conftest import post

PASSWORD = "Recovered-Password-2026!"
BASE = "/auth/password-email"


def setup(fixture, monkeypatch):
    messages = []
    monkeypatch.setattr(
        reset,
        "settings",
        lambda: {"configured": True, "sender": "noreply@example.test"},
    )
    monkeypatch.setattr(reset, "smtp_send", lambda msg, config: messages.append(msg))
    with SessionLocal.begin() as db:
        user = db.get(m.User, fixture["users"][0])
        user.login = "recover@example.test"
    return messages


def otp(messages):
    return re.search(
        r"Mã xác thực: (\d{6})",
        messages[-1].get_body(preferencelist=("plain",)).get_content(),
    ).group(1)


def test_reset_single_use_revokes_sessions_preserves_mfa(fixture, monkeypatch):
    messages = setup(fixture, monkeypatch)
    client = fixture["clients"]["alice"]
    result = post(client, BASE + "/start", {"email": "RECOVER@example.test"})
    assert result.status_code == 201, result.text
    challenge = result.json()["challenge"]
    code = otp(messages)
    assert code not in result.text
    with SessionLocal.begin() as db:
        user = db.get(m.User, fixture["users"][0])
        user.mfa_secret = "keep-mfa"
        user.mfa_recovery_hashes = ["keep-code"]
        sessions = db.scalars(
            select(m.AuthSession).where(m.AuthSession.user_id == user.id)
        ).all()
        assert sessions
        row = db.scalar(select(m.PasswordEmailReset))
        assert row.code_hash != code
    body = {"challenge": challenge, "code": code, "password": PASSWORD}
    response = client.post(
        "/api/v1" + BASE + "/confirm",
        json=body,
        headers={"X-Privacy-Acknowledgement": ""},
    )
    assert response.status_code == 200, response.text
    assert "access_token" not in response.text
    assert post(client, BASE + "/confirm", body).status_code == 422
    with SessionLocal() as db:
        user = db.get(m.User, fixture["users"][0])
        assert verify_password(user.password_hash, PASSWORD)
        assert user.mfa_secret == "keep-mfa" and user.mfa_recovery_hashes == [
            "keep-code"
        ]
        assert all(
            x.revoked
            for x in db.scalars(
                select(m.AuthSession).where(m.AuthSession.user_id == user.id)
            )
        )


def test_reset_cooldown_resend_attempts_expiry_and_unknown(fixture, monkeypatch):
    messages = setup(fixture, monkeypatch)
    client = fixture["clients"]["alice"]
    first = post(client, BASE + "/start", {"email": "recover@example.test"}).json()
    old = otp(messages)
    assert (
        post(client, BASE + "/start", {"email": "recover@example.test"}).status_code
        == 429
    )
    with SessionLocal.begin() as db:
        db.scalar(select(m.PasswordEmailReset)).sent_at -= timedelta(seconds=61)
    second = post(client, BASE + "/start", {"email": "recover@example.test"})
    assert second.status_code == 201
    code = otp(messages)
    assert (
        post(
            client,
            BASE + "/confirm",
            {"challenge": first["challenge"], "code": old, "password": PASSWORD},
        ).status_code
        == 422
    )
    wrong = "000000" if code != "000000" else "111111"
    for _ in range(5):
        assert (
            post(
                client,
                BASE + "/confirm",
                {
                    "challenge": second.json()["challenge"],
                    "code": wrong,
                    "password": PASSWORD,
                },
            ).status_code
            == 422
        )
    assert (
        post(
            client,
            BASE + "/confirm",
            {
                "challenge": second.json()["challenge"],
                "code": code,
                "password": PASSWORD,
            },
        ).status_code
        == 422
    )
    with SessionLocal.begin() as db:
        row = db.scalar(select(m.PasswordEmailReset))
        row.attempts = 0
        row.expires_at = m.now() - timedelta(seconds=1)
    assert (
        post(
            client,
            BASE + "/confirm",
            {
                "challenge": second.json()["challenge"],
                "code": code,
                "password": PASSWORD,
            },
        ).status_code
        == 422
    )
    unknown = post(client, BASE + "/start", {"email": "unknown@example.test"})
    assert unknown.status_code == 201
    assert set(unknown.json()) == set(second.json())
    assert (
        post(
            client,
            BASE + "/confirm",
            {
                "challenge": unknown.json()["challenge"],
                "code": otp(messages),
                "password": PASSWORD,
            },
        ).status_code
        == 422
    )


def test_reset_concurrent_confirm_only_one_wins_and_smtp_rollback(fixture, monkeypatch):
    messages = setup(fixture, monkeypatch)
    client = fixture["clients"]["alice"]
    result = post(client, BASE + "/start", {"email": "recover@example.test"}).json()
    body = {
        "challenge": result["challenge"],
        "code": otp(messages),
        "password": PASSWORD,
    }

    def confirm(_):
        with TestClient(
            app,
            base_url="http://localhost:5173",
            headers={"Origin": "http://localhost:5173"},
        ) as c:
            return post(c, BASE + "/confirm", body).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(confirm, range(2))) == [200, 422]

    def fail(*args):
        raise RuntimeError("smtp unavailable")

    monkeypatch.setattr(reset, "smtp_send", fail)
    assert (
        post(client, BASE + "/start", {"email": "failure@example.test"}).status_code
        == 503
    )
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(m.PasswordEmailReset).where(
                    m.PasswordEmailReset.email == "failure@example.test"
                )
            )
            is None
        )


def test_reset_without_acknowledgement_keeps_origin_and_password_guards(
    fixture, monkeypatch
):
    setup(fixture, monkeypatch)
    client = fixture["clients"]["alice"]
    assert (
        client.post(
            "/api/v1" + BASE + "/start",
            json={"email": "recover@example.test"},
            headers={"X-Privacy-Acknowledgement": ""},
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1" + BASE + "/start",
            json={"email": "recover@example.test"},
            headers={
                "Origin": "https://other.example.test",
                "X-Privacy-Acknowledgement": "2026-12-05.1",
            },
        ).status_code
        == 403
    )
    assert post(client, BASE + "/start", {"email": "invalid"}).status_code == 422
    assert (
        post(
            client,
            BASE + "/confirm",
            {"challenge": "x" * 43, "code": "123456", "password": "short"},
        ).status_code
        == 422
    )
    monkeypatch.setattr(reset, "settings", lambda: {"configured": False})
    assert (
        post(client, BASE + "/start", {"email": "recover@example.test"}).status_code
        == 503
    )
