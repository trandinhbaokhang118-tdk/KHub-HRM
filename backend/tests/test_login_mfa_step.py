from fastapi.testclient import TestClient
import pytest
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from conftest import post, PASSWORD, enroll_mfa


def test_admin_operator_pause_is_scoped_and_reversible(monkeypatch):
    from backend.app import config

    monkeypatch.setattr(config, "ENV", "production")
    monkeypatch.delenv("ADMIN_MFA_TEMPORARILY_DISABLED", raising=False)
    assert config.mfa_login_required("admin") is True
    monkeypatch.setenv("ADMIN_MFA_TEMPORARILY_DISABLED", "true")
    assert config.mfa_login_required("admin") is False
    assert config.mfa_login_required("owner") is True
    assert config.mfa_login_required("employee") is True
    monkeypatch.setenv("ADMIN_MFA_TEMPORARILY_DISABLED", "false")
    assert config.mfa_login_required("admin") is True


@pytest.mark.parametrize("role", ["owner", "admin"])
def test_password_before_mfa_challenge_no_session(fixture, role):
    login = "manager"
    enrolled = fixture["clients"]["manager"]
    extra = None
    if role == "admin":
        from backend.app.security import hasher

        login = "step-admin"
        with SessionLocal.begin() as db:
            db.add(
                m.User(
                    branch_id=fixture["branch"],
                    login=login,
                    name="Test admin",
                    role="admin",
                    password_hash=hasher.hash(PASSWORD),
                )
            )
        extra = TestClient(app)
        extra.headers["Origin"] = "http://localhost:5173"
        token = post(
            extra, "/auth/login", {"login": login, "password": PASSWORD}
        ).json()["access_token"]
        extra.headers["Authorization"] = "Bearer " + token
        enrolled = extra
    _, codes = enroll_mfa(enrolled)
    if extra:
        extra.close()
    with SessionLocal() as db:
        before = db.scalar(select(func.count()).select_from(m.AuthSession))
    with TestClient(app) as client:
        client.headers["Origin"] = "http://localhost:5173"
        wrong = post(client, "/auth/login", {"login": login, "password": "wrong"})
        assert wrong.status_code == 401
        assert wrong.json()["code"] != "MFA_REQUIRED"
        challenge = post(client, "/auth/login", {"login": login, "password": PASSWORD})
        assert challenge.status_code == 401
        assert challenge.json()["code"] == "MFA_REQUIRED"
        assert "access_token" not in challenge.json()
        assert "khub_refresh" not in challenge.cookies
        with SessionLocal() as db:
            assert db.scalar(select(func.count()).select_from(m.AuthSession)) == before
        verified = post(
            client,
            "/auth/login",
            {"login": login, "password": PASSWORD, "otp": codes[0]},
        )
        assert verified.status_code == 200
        replay = post(
            client,
            "/auth/login",
            {"login": login, "password": PASSWORD, "otp": codes[0]},
        )
        assert replay.status_code == 401
        assert replay.json()["code"] == "MFA_INVALID"


def test_ordinary_employee_password_login(fixture):
    with TestClient(app) as client:
        client.headers["Origin"] = "http://localhost:5173"
        result = post(client, "/auth/login", {"login": "alice", "password": PASSWORD})
        assert result.status_code == 200
        assert result.json()["access_token"]


def test_local_mfa_pause_is_reversible_and_never_production(fixture, monkeypatch):
    from backend.app import config

    owner = fixture["clients"]["manager"]
    enroll_mfa(owner)
    config.MFA_PAUSE_FILE.touch()
    with TestClient(app) as client:
        client.headers["Origin"] = "http://localhost:5173"
        result = post(client, "/auth/login", {"login": "manager", "password": PASSWORD})
        assert result.status_code == 200
        client.headers["Authorization"] = "Bearer " + result.json()["access_token"]
        me = client.get("/api/v1/me").json()
        assert me["mfa_required"] is False
        assert me["mfa_enabled"] is True
        assert me["mfa_verified"] is False
        assert client.get("/api/v1/branches").status_code == 200
        config.MFA_PAUSE_FILE.unlink()
        assert client.get("/api/v1/branches").status_code == 403
        config.MFA_PAUSE_FILE.touch()
        monkeypatch.setattr(config, "ENV", "production")
        assert config.mfa_login_required() is True
        assert client.get("/api/v1/branches").status_code == 403


def test_local_admin_pause_access_without_fake_verification(fixture):
    from backend.app import config
    from backend.tests.test_admin_operations import admin_client

    config.MFA_PAUSE_FILE.touch()
    client, _ = admin_client(fixture["branch"], verified=False)
    assert client.get("/api/v1/admin/accounts").status_code == 200
    me = client.get("/api/v1/me").json()
    assert me["mfa_verified"] is False
    assert me["mfa_required"] is False
    config.MFA_PAUSE_FILE.unlink()
    assert client.get("/api/v1/admin/accounts").status_code == 403
    client.close()
