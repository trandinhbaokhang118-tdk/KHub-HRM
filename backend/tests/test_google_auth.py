from datetime import timedelta
from types import SimpleNamespace
from urllib.parse import urlsplit, parse_qs
import base64
from hashlib import sha256
import jwt
import pytest
from fastapi.testclient import TestClient
from cryptography.hazmat.primitives.asymmetric import rsa
from sqlalchemy import select, func
from backend.app import google_auth as google, models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from conftest import post, PASSWORD, enroll_mfa


def configured(monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "fixture-client")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "fixture-not-real-secret")


def begin(
    client,
    monkeypatch,
    link=False,
    subject="google-alice",
    email="alice@example.test",
    nonce_wrong=False,
):
    response = post(
        client,
        "/auth/google/link/start" if link else "/auth/google/start",
        {"password": PASSWORD} if link else {},
    )
    assert response.status_code == 200, response.text
    query = parse_qs(urlsplit(response.json()["authorization_url"]).query)
    assert query["code_challenge_method"] == ["S256"]
    assert response.cookies.get(google.COOKIE)

    def exchange(code, verifier):
        assert code == "fixture-code"
        assert (
            base64.urlsafe_b64encode(sha256(verifier.encode()).digest())
            .rstrip(b"=")
            .decode()
            == query["code_challenge"][0]
        )
        return {
            "sub": subject,
            "email": email,
            "email_verified": True,
            "nonce": "wrong" if nonce_wrong else query["nonce"][0],
        }

    monkeypatch.setattr(google, "exchange_claims", exchange)
    return query["state"][0]


def callback(client, state):
    return client.get(
        "/api/v1/auth/google/callback",
        params={"state": state, "code": "fixture-code"},
        follow_redirects=False,
    )


def test_explicit_link_login_unlink_without_role_escalation(fixture, monkeypatch):
    configured(monkeypatch)
    alice = fixture["clients"]["alice"]
    state = begin(alice, monkeypatch, link=True)
    result = callback(alice, state)
    assert result.status_code == 303 and result.headers["location"].endswith(
        "/settings?google=linked"
    )
    assert alice.get("/api/v1/auth/google/identity").json() == {
        "linked": True,
        "email": "alice@example.test",
    }
    with TestClient(
        app,
        headers={
            "Origin": "http://localhost:5173",
            "X-Privacy-Acknowledgement": "2026-12-05.1",
        },
    ) as public:
        state = begin(public, monkeypatch)
        result = callback(public, state)
        assert result.headers["location"].endswith("/app")
        refresh = post(public, "/auth/refresh", {})
        assert refresh.status_code == 200
        public.headers["Authorization"] = "Bearer " + refresh.json()["access_token"]
        assert public.get("/api/v1/me").json()["role"] == "employee"
        assert public.get("/api/v1/employees").status_code == 403
    response = alice.request(
        "DELETE", "/api/v1/auth/google/identity", json={"password": PASSWORD}
    )
    assert response.status_code == 200
    with SessionLocal.begin() as db:
        db.get(m.User, fixture["users"][1]).login = "alice@example.test"
    with TestClient(
        app,
        headers={
            "Origin": "http://localhost:5173",
            "X-Privacy-Acknowledgement": "2026-12-05.1",
        },
    ) as public:
        state = begin(public, monkeypatch)
        assert callback(public, state).headers["location"].endswith("/app")


def test_browser_binding_nonce_replay_and_verified_email_signin(fixture, monkeypatch):
    configured(monkeypatch)
    with SessionLocal.begin() as db:
        db.get(m.User, fixture["users"][1]).login = "alice@example.test"
    with (
        TestClient(
            app,
            headers={
                "Origin": "http://localhost:5173",
                "X-Privacy-Acknowledgement": "2026-12-05.1",
            },
        ) as public,
        TestClient(app) as other,
    ):
        state = begin(public, monkeypatch)
        assert callback(other, state).status_code == 403
        assert callback(public, "wrong-state").status_code == 403
        assert callback(public, state).headers["location"].endswith("/app")
        assert callback(public, state).status_code == 403
        state = begin(public, monkeypatch, nonce_wrong=True)
        assert callback(public, state).headers["location"].endswith("google=failed")
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.User)) == 4
        assert db.scalar(select(func.count()).select_from(m.GoogleIdentity)) == 1


def test_google_login_preserves_mfa_and_one_use_ticket(fixture, monkeypatch):
    configured(monkeypatch)
    _, codes = enroll_mfa(fixture["clients"]["manager"])
    with SessionLocal.begin() as db:
        db.add(
            m.GoogleIdentity(
                subject="owner-sub",
                user_id=fixture["users"][0],
                email="owner@example.test",
            )
        )
    with TestClient(
        app,
        headers={
            "Origin": "http://localhost:5173",
            "X-Privacy-Acknowledgement": "2026-12-05.1",
        },
    ) as public:
        state = begin(
            public, monkeypatch, subject="owner-sub", email="owner@example.test"
        )
        result = callback(public, state)
        assert result.headers["location"].endswith("google=mfa")
        assert public.get("/api/v1/me").status_code == 401
        assert (
            post(
                public, "/auth/google/mfa", {"otp": "not-a-valid-mfa-code"}
            ).status_code
            == 401
        )
        response = post(public, "/auth/google/mfa", {"otp": codes[0]})
        assert response.status_code == 200, response.text
        public.headers["Authorization"] = "Bearer " + response.json()["access_token"]
        assert public.get("/api/v1/me").json()["mfa_verified"] is True
        assert post(public, "/auth/google/mfa", {"otp": codes[0]}).status_code == 403


def test_link_rechecks_revoked_session_and_expired_flow(fixture, monkeypatch):
    configured(monkeypatch)
    alice = fixture["clients"]["alice"]
    state = begin(alice, monkeypatch, link=True)
    assert post(alice, "/auth/logout", {}).status_code == 200
    assert callback(alice, state).headers["location"].endswith("google=failed")
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.GoogleIdentity)) == 0
    with TestClient(
        app,
        headers={
            "Origin": "http://localhost:5173",
            "X-Privacy-Acknowledgement": "2026-12-05.1",
        },
    ) as public:
        state = begin(public, monkeypatch)
        with SessionLocal.begin() as db:
            db.get(m.GoogleFlow, sha256(state.encode()).hexdigest()).expires_at = (
                m.now() - timedelta(seconds=1)
            )
        assert callback(public, state).status_code == 403


def test_missing_provider_is_not_fake_success(fixture, monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.delenv("GOOGLE_CLIENT_SECRET", raising=False)
    client = fixture["clients"]["alice"]
    assert client.get("/api/v1/auth/google/status").json()["configured"] is False
    assert post(client, "/auth/google/start", {}).status_code == 503


def test_google_jwt_signature_audience_issuer_expiry_verified_email(monkeypatch):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(
        google.jwks,
        "get_signing_key_from_jwt",
        lambda token: SimpleNamespace(key=key.public_key()),
    )
    payload = {
        "iss": "https://accounts.google.com",
        "sub": "google-sub",
        "aud": "fixture-client",
        "iat": m.now(),
        "exp": m.now() + timedelta(minutes=2),
        "nonce": "one-use-nonce",
        "email_verified": True,
        "email": "verified@example.test",
    }
    assert (
        google.verified_claims(
            jwt.encode(payload, key, algorithm="RS256"), "fixture-client"
        )["sub"]
        == "google-sub"
    )
    for overrides in (
        {"aud": "attacker"},
        {"iss": "https://attacker.invalid"},
        {"exp": m.now() - timedelta(minutes=2)},
        {"email_verified": False},
        {"azp": "attacker"},
    ):
        with pytest.raises((jwt.PyJWTError, ValueError)):
            google.verified_claims(
                jwt.encode({**payload, **overrides}, key, algorithm="RS256"),
                "fixture-client",
            )


def test_new_google_account_waits_for_company_choice(fixture, monkeypatch):
    configured(monkeypatch)
    email = "new-company@example.test"
    with TestClient(
        app,
        headers={
            "Origin": "http://localhost:5173",
            "X-Privacy-Acknowledgement": "2026-12-05.1",
        },
    ) as client:
        state = begin(client, monkeypatch, subject="new-company", email=email)
        result = callback(client, state)
        assert result.headers["location"].endswith("/select-account-type?google=1")
        with SessionLocal() as db:
            assert db.scalar(select(m.User).where(m.User.login == email)) is None
        assert post(client, "/auth/google/company", {}).status_code == 200
        assert post(client, "/auth/google/company", {}).status_code == 403
        with SessionLocal() as db:
            assert (
                db.scalar(select(m.User).where(m.User.login == email)).role == "owner"
            )
