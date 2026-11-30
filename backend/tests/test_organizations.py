from datetime import timedelta
from fastapi.testclient import TestClient
from sqlalchemy import select
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.security import hasher
from backend.app.main import app
from conftest import PASSWORD, post, enroll_mfa


def admin(fixture):
    with SessionLocal.begin() as db:
        account = m.User(
            branch_id=fixture["branch"],
            login="platform-admin",
            name="Platform",
            role="admin",
            password_hash=hasher.hash(PASSWORD),
        )
        db.add(account)
        db.flush()
        uid = account.id
    client = TestClient(app)
    token = post(
        client, "/auth/login", {"login": "platform-admin", "password": PASSWORD}
    ).json()["access_token"]
    client.headers.update(
        {"Authorization": "Bearer " + token, "Origin": "http://localhost:5173"}
    )
    enroll_mfa(client)
    return client, uid


def provision(client):
    return post(
        client,
        "/organizations",
        {
            "name": "Second business",
            "branch_name": "New branch",
            "owner_name": "New owner",
            "login": "new-owner",
        },
    )


def test_platform_onboarding_activation_and_tenant_isolation(fixture):
    platform, uid = admin(fixture)
    owner = fixture["clients"]["manager"]
    assert provision(owner).status_code == 403
    assert provision(fixture["clients"]["alice"]).status_code == 403
    result = provision(platform)
    assert result.status_code == 201, result.text
    item = result.json()
    assert item["owner_active"] is False
    new = TestClient(app)
    new.headers["Origin"] = "http://localhost:5173"
    assert (
        post(
            new, "/auth/login", {"login": "new-owner", "password": PASSWORD}
        ).status_code
        == 401
    )
    activated = post(
        new, "/auth/activate-owner", {"token": item["activation"], "password": PASSWORD}
    )
    assert activated.status_code == 201, activated.text
    new.headers["Authorization"] = "Bearer " + activated.json()["access_token"]
    assert (
        post(
            new,
            "/auth/activate-owner",
            {"token": item["activation"], "password": PASSWORD},
        ).status_code
        == 422
    )
    assert new.get("/api/v1/organizations").json()["total"] == 1
    assert new.get("/api/v1/employees").json()["total"] == 0
    new.headers["X-Branch-ID"] = fixture["branch"]
    assert new.get("/api/v1/employees").status_code == 403
    del new.headers["X-Branch-ID"]
    assert (
        owner.put(
            f"/api/v1/organizations/{item['id']}", json={"name": "Stolen", "version": 1}
        ).status_code
        == 404
    )
    assert (
        new.put(
            f"/api/v1/organizations/{item['id']}",
            json={"name": "Renamed", "version": 1},
        ).status_code
        == 200
    )
    assert (
        new.put(
            f"/api/v1/organizations/{item['id']}", json={"name": "Stale", "version": 1}
        ).status_code
        == 409
    )
    bid = post(new, "/branches", {"name": "Another branch"}).json()["id"]
    with SessionLocal() as db:
        assert db.get(m.Branch, bid).organization_id == item["id"]
        assert db.scalar(select(m.OwnerActivation)).token_hash != item["activation"]
    assert platform.get("/api/v1/employees").status_code == 403
    new.close()
    platform.close()


def test_activation_expiry_and_issuer_revocation(fixture):
    platform, uid = admin(fixture)
    item = provision(platform).json()
    public = TestClient(app)
    public.headers["Origin"] = "http://localhost:5173"
    with SessionLocal.begin() as db:
        invitation = db.scalar(select(m.OwnerActivation))
        invitation.expires_at = m.now() - timedelta(seconds=1)
    assert (
        post(
            public,
            "/auth/activate-owner",
            {"token": item["activation"], "password": PASSWORD},
        ).status_code
        == 422
    )
    with SessionLocal.begin() as db:
        db.scalar(select(m.OwnerActivation)).expires_at = m.now() + timedelta(hours=1)
        db.get(m.User, uid).active = False
    assert (
        post(
            public,
            "/auth/activate-owner",
            {"token": item["activation"], "password": PASSWORD},
        ).status_code
        == 422
    )
    platform.close()
    public.close()


def test_management_candidate_pagination_and_search(fixture):
    owner = fixture["clients"]["manager"]
    path = f"/api/v1/branches/{fixture['branch']}/managements"
    result = owner.get(path + "?search=Alice").json()
    assert result["total"] == 1
    assert result["candidates"][0]["name"] == "Alice"
    assert owner.get(path + "?page=2").json()["candidates"] == []
    assert owner.get(path + "?page=0").status_code == 422
