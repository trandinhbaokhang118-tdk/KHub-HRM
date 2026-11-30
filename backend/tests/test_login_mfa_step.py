from fastapi.testclient import TestClient
import pytest
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from conftest import post, PASSWORD, enroll_mfa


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
