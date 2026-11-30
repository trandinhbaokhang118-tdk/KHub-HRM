import base64
from fastapi.testclient import TestClient
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from backend.app.mfa import code
from backend.app.security import hasher
from conftest import post, PASSWORD, enroll_mfa


def test_totp_rfc_vector():
    seed = base64.b32encode(b"12345678901234567890").decode()
    assert code(seed, 1) == "287082"


def test_mfa_required_login_replay_and_backup(fixture):
    alice = fixture["clients"]["alice"]
    seed, codes = enroll_mfa(alice)
    with SessionLocal() as db:
        account = db.get(m.User, fixture["users"][1])
        assert account.mfa_secret != seed
        consumed_counter = account.mfa_counter
    new = TestClient(app)
    new.headers["Origin"] = "http://localhost:5173"
    assert (
        post(new, "/auth/login", {"login": "alice", "password": PASSWORD}).status_code
        == 401
    )
    assert (
        post(
            new,
            "/auth/login",
            {
                "login": "alice",
                "password": PASSWORD,
                "otp": code(seed, consumed_counter),
            },
        ).status_code
        == 401
    )
    result = post(
        new, "/auth/login", {"login": "alice", "password": PASSWORD, "otp": codes[0]}
    )
    assert result.status_code == 200
    new.headers["Authorization"] = "Bearer " + result.json()["access_token"]
    assert new.get("/api/v1/me").json()["mfa_verified"] is True
    assert (
        post(
            new,
            "/auth/login",
            {"login": "alice", "password": PASSWORD, "otp": codes[0]},
        ).status_code
        == 401
    )
    assert post(new, "/auth/mfa/setup", {"password": PASSWORD}).status_code == 409
    new.close()


def test_admin_cannot_provision_before_mfa(fixture):
    with SessionLocal.begin() as db:
        account = m.User(
            branch_id=fixture["branch"],
            login="no-mfa-admin",
            name="Admin",
            role="admin",
            password_hash=hasher.hash(PASSWORD),
        )
        db.add(account)
    client = TestClient(app)
    client.headers["Origin"] = "http://localhost:5173"
    token = post(
        client, "/auth/login", {"login": "no-mfa-admin", "password": PASSWORD}
    ).json()["access_token"]
    client.headers["Authorization"] = "Bearer " + token
    assert client.get("/api/v1/organizations").status_code == 403
    enroll_mfa(client)
    assert client.get("/api/v1/organizations").status_code == 200
    client.close()


def test_password_recovery_replay_revoke_and_scope(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    uid = fixture["users"][1]
    assert (
        post(
            alice,
            f"/auth/recovery-grants/{uid}",
            {"password": PASSWORD, "reason": "Cannot self grant"},
        ).status_code
        == 403
    )
    assert (
        post(
            alice,
            "/auth/recovery-grants/unknown-id",
            {"password": PASSWORD, "reason": "Cannot enumerate targets"},
        ).status_code
        == 403
    )
    item = post(
        owner,
        f"/auth/recovery-grants/{uid}",
        {"password": PASSWORD, "reason": "Identity verified by owner"},
    )
    assert item.status_code == 201, item.text
    public = TestClient(app)
    public.headers["Origin"] = "http://localhost:5173"
    new_password = PASSWORD + "new"
    payload = {"token": item.json()["token"], "password": new_password}
    assert post(public, "/auth/reset-password", payload).status_code == 200
    assert alice.get("/api/v1/me").status_code == 401
    assert post(public, "/auth/reset-password", payload).status_code == 422
    assert (
        post(
            public, "/auth/login", {"login": "alice", "password": PASSWORD}
        ).status_code
        == 401
    )
    assert (
        post(
            public, "/auth/login", {"login": "alice", "password": new_password}
        ).status_code
        == 200
    )
    public.close()


def test_password_recovery_does_not_disable_mfa(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    seed, codes = enroll_mfa(alice)
    item = post(
        owner,
        f"/auth/recovery-grants/{fixture['users'][1]}",
        {"password": PASSWORD, "reason": "Verified recovery request"},
    ).json()
    public = TestClient(app)
    public.headers["Origin"] = "http://localhost:5173"
    assert (
        post(
            public,
            "/auth/reset-password",
            {"token": item["token"], "password": PASSWORD + "new"},
        ).status_code
        == 200
    )
    assert (
        post(
            public, "/auth/login", {"login": "alice", "password": PASSWORD + "new"}
        ).status_code
        == 401
    )
    assert (
        post(
            public,
            "/auth/login",
            {"login": "alice", "password": PASSWORD + "new", "otp": codes[0]},
        ).status_code
        == 200
    )
    public.close()
