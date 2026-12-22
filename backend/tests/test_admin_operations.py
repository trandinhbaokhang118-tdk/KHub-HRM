from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor

import pytest

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from backend.app import models as m
from backend.app.admin_operations import AccountStatusChange
from backend.app.db import SessionLocal
from backend.app.main import app
from backend.app.security import access_token


def admin_client(branch, verified=True):
    with SessionLocal.begin() as db:
        user = m.User(
            branch_id=branch,
            login="admin-ops-" + str(verified),
            name="Platform admin",
            role="admin",
            password_hash="unused",
            mfa_secret="configured",
        )
        db.add(user)
        db.flush()
        session = m.AuthSession(
            user_id=user.id,
            refresh_hash=user.id,
            expires_at=m.now() + timedelta(hours=1),
            mfa_verified=verified,
        )
        db.add(session)
        db.flush()
        token = access_token(user, session)
        uid = user.id
    client = TestClient(app)
    client.headers.update(
        {"Authorization": "Bearer " + token, "Origin": "http://localhost:5173"}
    )
    return client, uid


def test_admin_metadata_and_versioned_account_status(fixture):
    client, aid = admin_client(fixture["branch"])
    pending, _ = admin_client(fixture["branch"], False)
    for path in ("/accounts", "/overview", "/operations", "/clock-displays", "/clock-summary?day=2026-01-01"):
        assert (
            fixture["clients"]["manager"].get("/api/v1/admin" + path).status_code == 403
        )
        assert (
            fixture["clients"]["alice"].get("/api/v1/admin" + path).status_code == 403
        )
        assert pending.get("/api/v1/admin" + path).status_code == 403
    assert client.get("/api/v1/admin/clock-summary?day=2026-01-01").status_code == 200
    screens = client.get("/api/v1/admin/clock-displays").json()
    assert screens and all(set(row) == {"id", "name", "until", "status"} for row in screens)
    result = client.get("/api/v1/admin/accounts?role=employee&status=active").json()
    assert result["total"] == 3
    assert all(
        set(row)
        == {"id", "name", "role", "active", "version", "branch_id", "branch_name"}
        for row in result["items"]
    )
    assert client.get("/api/v1/admin/accounts?search=%25").json()["total"] == 0
    assert client.get("/api/v1/admin/accounts?page=2").json()["items"] == []
    uid = fixture["users"][1]
    path = f"/api/v1/admin/accounts/{uid}/status"
    payload = {"active": False, "version": 1, "reason": "Test suspension reason"}
    assert fixture["clients"]["manager"].patch(path, json=payload).status_code == 403
    assert client.patch(path, json={**payload, "reason": "  "}).status_code == 422
    assert (
        client.patch(f"/api/v1/admin/accounts/{aid}/status", json=payload).status_code
        == 403
    )
    response = client.patch(path, json=payload)
    assert response.status_code == 200, response.text
    assert response.json()["version"] == 2
    assert fixture["clients"]["alice"].get("/api/v1/me").status_code == 401
    assert client.patch(path, json=payload).status_code == 409
    response = client.patch(
        path, json={"active": True, "version": 2, "reason": "Approved after review"}
    )
    assert response.status_code == 200, response.text
    assert response.json()["version"] == 3
    # Old sessions stay revoked even after reactivation.
    assert fixture["clients"]["alice"].get("/api/v1/me").status_code == 401
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(AccountStatusChange)
                .where(AccountStatusChange.user_id == uid)
            )
            == 2
        )
        assert (
            db.scalar(
                select(AccountStatusChange.reason).where(
                    AccountStatusChange.user_id == uid, AccountStatusChange.version == 2
                )
            )
            == payload["reason"]
        )
    assert client.get("/api/v1/admin/overview").json()["totals"]["accounts"] == 6
    operations = client.get("/api/v1/admin/operations").json()
    assert operations["database"]["status"] == "ok"
    assert operations["backup"] == {"status": "unverified", "last_verified_at": None}
    assert client.get("/api/v1/employees").status_code == 403
    client.close()
    pending.close()


def test_admin_status_concurrent_version_and_immutable_history(fixture):
    client, _ = admin_client(fixture["branch"])
    uid = fixture["users"][2]
    path = f"/api/v1/admin/accounts/{uid}/status"
    payload = {
        "active": False,
        "version": 1,
        "reason": "Concurrent account status review",
    }

    def write(_):
        with TestClient(app) as concurrent:
            concurrent.headers.update(client.headers)
            return concurrent.patch(path, json=payload).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(write, range(2))) == [200, 409]
    history = client.get(f"/api/v1/admin/accounts/{uid}/history").json()
    assert history["total"] == 1
    assert history["items"][0]["reason"] == payload["reason"]
    for statement in (
        "UPDATE account_status_changes SET reason = 'tampered' WHERE user_id = :uid",
        "DELETE FROM account_status_changes WHERE user_id = :uid",
    ):
        with pytest.raises(IntegrityError), SessionLocal.begin() as db:
            db.execute(text(statement), {"uid": uid})
    client.close()


def test_admin_crud_contract_rejects_coercion_role_fields_and_foreign_origin(fixture):
    client, _ = admin_client(fixture["branch"])
    uid = fixture["users"][1]
    path = f"/api/v1/admin/accounts/{uid}/status"
    payload = {
        "active": False,
        "version": 1,
        "reason": "Administrative security review",
    }
    assert client.patch(path, json={**payload, "active": "false"}).status_code == 422
    assert client.patch(path, json={**payload, "version": True}).status_code == 422
    assert client.patch(path, json={**payload, "role": "admin"}).status_code == 422
    assert (
        client.patch(
            path, json=payload, headers={"Origin": "https://untrusted.example"}
        ).status_code
        == 403
    )
    assert client.delete(f"/api/v1/admin/accounts/{uid}").status_code in (404, 405)
    # Employee creation is now supported with a validated request body (AC04).
    assert client.post("/api/v1/admin/accounts").status_code == 422
    for method in ("put", "delete"):
        assert getattr(client, method)("/api/v1/admin/accounts").status_code == 405
    capabilities = client.get("/api/v1/admin/capabilities").json()
    assert all(not resource["delete"] for resource in capabilities["resources"])
    assert (
        fixture["clients"]["manager"].get("/api/v1/admin/capabilities").status_code
        == 403
    )
    assert (
        fixture["clients"]["alice"].get("/api/v1/admin/capabilities").status_code == 403
    )
    assert client.get("/api/v1/admin/accounts").json()["items"][0]["version"] == 1
    client.close()


def test_branch_operations_reports_only_selected_branch(fixture):
    client, _ = admin_client(fixture["branch"])
    path = f"/api/v1/admin/branch-operations/{fixture['branch']}"
    assert fixture["clients"]["manager"].get(path).status_code == 403
    assert fixture["clients"]["alice"].get(path).status_code == 403
    with SessionLocal.begin() as db:
        other = m.Branch(name="Isolated reporting test")
        db.add(other)
        db.flush()
        other_id = other.id
    response = client.get(path)
    assert response.status_code == 200
    assert response.json()["staff"] == {"active": 3}
    assert sum(response.json()["employment"].values()) == 3
    assert sum(response.json()["departments"].values()) == 3
    assert response.json()["schedule"] == {"open": 1}
    assert client.get(f"/api/v1/admin/branch-operations/{other_id}").json() == {
        "staff": {},
        "employment": {},
        "departments": {},
        "recruitment": {},
        "schedule": {},
        "tasks": {},
    }
    assert client.get("/api/v1/admin/branch-operations/missing").status_code == 404
    client.close()


def test_admin_attention_scope_and_empty_counts(fixture):
    client, _ = admin_client(fixture["branch"])
    path = "/api/v1/admin/attention"
    assert fixture["clients"]["manager"].get(path).status_code == 403
    assert fixture["clients"]["alice"].get(path).status_code == 403
    response = client.get(path)
    assert response.status_code == 200
    row = next(
        item for item in response.json()["branches"] if item["id"] == fixture["branch"]
    )
    assert (row["shortages"], row["approvals"], row["contracts"]) == (0, 0, 0)
    assert set(row) == {
        "id",
        "name",
        "organization",
        "shortages",
        "approvals",
        "contracts",
    }
    client.close()


def test_admin_expiring_contracts_include_locked_branches(fixture):
    branch_id = fixture["branch"]
    client, _ = admin_client(branch_id)
    path = "/api/v1/admin/attention?contracts_only=true"
    assert fixture["clients"]["manager"].get(path).status_code == 403
    assert fixture["clients"]["alice"].get(path).status_code == 403

    with SessionLocal.begin() as db:
        employee = db.scalar(
            select(m.Employee).where(m.Employee.branch_id == branch_id)
        )
        db.get(m.Branch, branch_id).active = False
        contract = m.EmploymentContract(
            branch_id=branch_id, employee_id=employee.id, kind="main", active_revision=1
        )
        db.add(contract)
        db.flush()
        db.add(
            m.ContractRevision(
                contract_id=contract.id,
                revision=1,
                title="Fixture contract",
                body="Fixture content",
                start_at=m.now() - timedelta(days=10),
                end_at=m.now() + timedelta(days=10),
                actor_id=employee.user_id,
            )
        )

    response = client.get(path)
    assert response.status_code == 200
    row = next(item for item in response.json()["branches"] if item["id"] == branch_id)
    assert row["contracts"] == 1
    assert not {"title", "body", "employee_id"} & row.keys()
    assert branch_id not in {
        item["id"] for item in client.get(path.split("?")[0]).json()["branches"]
    }
    client.close()


def test_admin_owner_directory_lists_owned_branches_and_scoped_accounts(fixture):
    bid = fixture["branch"]
    owner = fixture["users"][0]
    client, _ = admin_client(bid)
    with SessionLocal.begin() as db:
        organization = db.get(m.Branch, bid).organization_id
        second = m.Branch(name="Second owned branch", organization_id=organization)
        other = m.Branch(name="Unowned branch", organization_id=organization)
        db.add_all([second, other])
        db.flush()
        db.add(m.BranchOwnership(branch_id=second.id, user_id=owner))
        second_id = second.id
    path = f"/api/v1/admin/accounts/{owner}/owned-branches"
    assert fixture["clients"]["manager"].get(path).status_code == 403
    assert client.get(path.replace(owner, fixture["users"][1])).status_code == 404
    response = client.get(path)
    assert response.status_code == 200
    assert {branch["id"] for branch in response.json()} == {bid, second_id}
    query = "/api/v1/admin/accounts?role=employee"
    assert client.get(f"{query}&branch_id={second_id}").json()["total"] == 0
    filtered = client.get(f"{query}&branch_id={bid}&search=alice").json()
    assert [item["id"] for item in filtered["items"]] == [fixture["users"][1]]
    client.close()
