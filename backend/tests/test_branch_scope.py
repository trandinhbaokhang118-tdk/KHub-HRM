from sqlalchemy import select
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.security import hasher
from fastapi.testclient import TestClient
from backend.app.main import app
from conftest import PASSWORD, post, enroll_mfa


def test_owner_branch_context_and_employee_isolation(fixture):
    owner = fixture["clients"]["manager"]
    employee = fixture["clients"]["alice"]
    before = owner.get("/api/v1/me").json()["branch"]["id"]
    created = post(
        owner, "/branches", {"name": "Second Coffee", "address": "Test address"}
    )
    assert created.status_code == 201, created.text
    second = created.json()["id"]
    assert len(owner.get("/api/v1/branches").json()) == 2
    assert len(employee.get("/api/v1/branches").json()) == 1
    assert post(employee, "/branches", {"name": "Forbidden"}).status_code == 403
    assert (
        employee.get("/api/v1/employees", headers={"X-Branch-ID": second}).status_code
        == 403
    )
    owner.headers["X-Branch-ID"] = second
    assert owner.get("/api/v1/me").json()["branch"]["id"] == second
    assert owner.get("/api/v1/employees").json()["total"] == 0
    added = post(
        owner,
        "/employees",
        {
            "code": "B2",
            "name": "Second employee",
            "position": "Staff",
            "weekly_minutes": 2400,
            "target_minutes": 960,
            "skills": [],
        },
    )
    assert added.status_code == 201, added.text
    assert owner.get("/api/v1/me").json()["branch"]["id"] == second
    owner.headers.pop("X-Branch-ID")
    assert owner.get("/api/v1/me").json()["branch"]["id"] == before
    with SessionLocal() as db:
        account = db.scalar(select(m.User).where(m.User.login == "manager"))
        assert account.branch_id == before
    assert owner.get("/api/v1/employees").json()["total"] == 3


def test_admin_catalog_without_operational_access_and_revocation(fixture):
    owner = fixture["clients"]["manager"]
    branch = owner.get("/api/v1/me").json()["branch"]["id"]
    with SessionLocal.begin() as db:
        admin = m.User(
            branch_id=branch,
            login="system-admin",
            role="admin",
            name="Admin",
            password_hash=hasher.hash(PASSWORD),
        )
        other = m.Branch(name="Other owner branch")
        db.add_all([admin, other])
        db.flush()
        other_id = other.id
    assert owner.get("/api/v1/me", headers={"X-Branch-ID": other_id}).status_code == 403
    with TestClient(app, headers={"Origin": "http://localhost:5173"}) as admin_client:
        token = post(
            admin_client, "/auth/login", {"login": "system-admin", "password": PASSWORD}
        ).json()["access_token"]
        admin_client.headers["Authorization"] = "Bearer " + token
        enroll_mfa(admin_client)
        rows = admin_client.get("/api/v1/branches").json()
        assert len(rows) == 2 and all(row["employee_count"] is None for row in rows)
        for path in [
            "/employees",
            "/periods",
            "/reports",
            "/notifications",
            f"/branches/{branch}/attendance-setup",
            f"/branches/{branch}/attendance-setup/check",
        ]:
            assert admin_client.get("/api/v1" + path).status_code == 403
        assert (
            admin_client.put(
                f"/api/v1/branches/{branch}/attendance-setup",
                json={"wifi_ssid": "Forbidden", "version": 1},
            ).status_code
            == 403
        )
        version = next(row["version"] for row in rows if row["id"] == branch)
        response = admin_client.patch(
            f"/api/v1/branches/{branch}/status",
            json={"active": False, "version": version, "reason": "Test suspension"},
        )
        assert response.status_code == 200, response.text
        assert owner.get("/api/v1/employees").status_code == 403
        assert owner.get("/api/v1/me").status_code == 200
        assert (
            next(
                row
                for row in owner.get("/api/v1/branches").json()
                if row["id"] == branch
            )["active"]
            is False
        )
        stale = admin_client.patch(
            f"/api/v1/branches/{branch}/status",
            json={"active": True, "version": version, "reason": "Test reopen"},
        )
        assert stale.status_code == 409


def test_membership_revoked_rejects_existing_session(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        member = db.scalar(select(m.BranchOwnership))
        db.delete(member)
    assert owner.get("/api/v1/employees").status_code == 403
