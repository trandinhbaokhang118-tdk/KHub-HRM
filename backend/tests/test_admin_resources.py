from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError

from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.authorization import resolve_access
from backend.tests.test_admin_operations import admin_client


def test_employee_create_update_and_metadata_guards(paid_employee_capacity):
    fixture = paid_employee_capacity
    client, _ = admin_client(fixture["branch"])
    payload = {
        "branch_id": fixture["branch"],
        "name": "New employee",
        "login": "new.employee",
        "password": "Employee-Test-Password-2026!",
        "reason": "Requested new employee",
    }
    for key in ("manager", "alice"):
        assert (
            fixture["clients"][key]
            .post("/api/v1/admin/accounts", json=payload)
            .status_code
            == 403
        )
    assert (
        client.post(
            "/api/v1/admin/accounts", json={**payload, "role": "admin"}
        ).status_code
        == 422
    )
    response = client.post("/api/v1/admin/accounts", json=payload)
    assert response.status_code == 201, response.text
    row = response.json()
    assert row["role"] == "employee" and "password" not in row
    assert client.post("/api/v1/admin/accounts", json=payload).status_code == 409
    with SessionLocal() as db:
        emp = db.scalar(select(m.Employee).where(m.Employee.user_id == row["id"]))
        assert emp and emp.branch_id == fixture["branch"]
        assert not resolve_access(db, db.get(m.User, row["id"]), fixture["branch"])[0]
    path = f"/api/v1/admin/accounts/{row['id']}"
    body = {
        "name": "Updated account",
        "version": 1,
        "reason": "Update account display name",
    }
    assert client.put(path, json=body).status_code == 200
    assert client.put(path, json=body).status_code == 409
    assert client.put(path, json={**body, "role": "owner"}).status_code == 422
    owner = fixture["users"][0]
    assert client.put(f"/api/v1/admin/accounts/{owner}", json=body).status_code == 404


def test_branch_crud_permissions_versions_and_live_revocation(fixture):
    client, aid = admin_client(fixture["branch"])
    bid = fixture["branch"]
    with SessionLocal() as db:
        org_id = db.get(m.Branch, bid).organization_id
    payload = {
        "organization_id": org_id,
        "name": "New branch",
        "address": "Test address",
        "reason": "Create branch requested",
    }
    assert (
        fixture["clients"]["manager"]
        .post("/api/v1/admin/branches", json=payload)
        .status_code
        == 403
    )
    response = client.post("/api/v1/admin/branches", json=payload)
    assert response.status_code == 201, response.text
    new_bid = response.json()["id"]
    with SessionLocal() as db:
        assert db.get(m.BranchOwnership, new_bid).user_id == fixture["users"][0]
    body = {
        "name": "Edited branch",
        "address": "New address",
        "version": 1,
        "reason": "Correct branch metadata",
    }
    assert client.put(f"/api/v1/admin/branches/{new_bid}", json=body).status_code == 200
    assert client.put(f"/api/v1/admin/branches/{new_bid}", json=body).status_code == 409
    role_body = {
        "name": "Employee editor",
        "permissions": ["employees.write"],
        "version": 0,
        "reason": "Grant limited editing",
    }
    path = f"/api/v1/admin/branches/{bid}"
    assert (
        client.put(
            path + "/roles/new", json={**role_body, "permissions": ["admin"]}
        ).status_code
        == 422
    )
    response = client.put(path + "/roles/new", json=role_body)
    assert response.status_code == 200, response.text
    role = response.json()
    assert set(role["permissions"]) == {"employees.read", "employees.write"}
    uid = fixture["users"][1]
    with SessionLocal.begin() as db:
        db.add(m.Employee(branch_id=bid, code="NO-ACCOUNT", name="Profile only"))
    candidates = client.get(path + "/access?kind=candidates")
    assert candidates.status_code == 200, candidates.text
    by_code = {item["code"]: item for item in candidates.json()["items"]}
    first = client.get(path + "/access?kind=candidates&page_size=1").json()
    second = client.get(path + "/access?kind=candidates&page_size=1&page=2").json()
    assert first["total"] == second["total"] == candidates.json()["total"]
    assert len(first["items"]) == len(second["items"]) == 1
    assert first["items"][0]["id"] != second["items"][0]["id"]
    last = client.get(path + "/access?kind=candidates&page_size=1&page=999").json()
    assert last["items"] == candidates.json()["items"][-1:]
    assert by_code["NO-ACCOUNT"]["eligibility"] == "no_account"
    assert any(
        item["id"] == uid and item["eligibility"] == "eligible"
        for item in by_code.values()
    )
    grant = {
        "user_id": uid,
        "role_id": role["id"],
        "active": True,
        "version": 0,
        "reason": "Assign employee editor role",
    }
    assert client.put(path + "/grants", json=grant).status_code == 200
    assert fixture["clients"]["alice"].get("/api/v1/me").status_code == 401
    with SessionLocal() as db:
        assert "employees.write" in resolve_access(db, db.get(m.User, uid), bid)[0]

    def directory_roles():
        owner = fixture["clients"]["manager"]
        rows = owner.get("/api/v1/employees?directory=true").json()["items"]
        return next(e for e in rows if e["id"] == fixture["employees"][0])["access_roles"]

    assert directory_roles() == [role["name"]]
    assert client.put(path + "/grants", json=grant).status_code == 409
    grants = client.get(path + "/access?kind=grants").json()["items"]
    assert len(grants) == 1 and grants[0]["effective"]
    assert grants[0]["employee_code"] == next(
        item["code"] for item in by_code.values() if item["id"] == uid
    )
    assert (
        client.put(
            path + "/grants", json={**grant, "active": False, "version": 1}
        ).status_code
        == 200
    )
    assert directory_roles() == []
    with SessionLocal() as db:
        assert not resolve_access(db, db.get(m.User, uid), bid)[0]
        history = db.scalars(
            select(m.BranchAccessEvent)
            .where(m.BranchAccessEvent.entity_id == grants[0]["id"])
            .order_by(m.BranchAccessEvent.version)
        ).all()
        assert [e.snapshot["active"] for e in history] == [True, False]
        assert all(e.actor_id == aid for e in history)
    foreign = client.post(
        "/api/v1/organizations",
        json={
            "name": "Other business",
            "branch_name": "Other branch",
            "owner_name": "Other owner",
            "login": "other.owner",
        },
    ).json()
    with SessionLocal() as db:
        foreign_bid = db.scalar(
            select(m.Branch.id).where(m.Branch.organization_id == foreign["id"])
        )
    foreign_role = client.put(
        f"/api/v1/admin/branches/{foreign_bid}/roles/new", json=role_body
    ).json()
    assert (
        client.put(
            path + "/grants", json={**grant, "role_id": foreign_role["id"]}
        ).status_code
        == 404
    )
    assert (
        client.put(
            f"/api/v1/admin/branches/{foreign_bid}/grants",
            json={**grant, "role_id": foreign_role["id"]},
        ).status_code
        == 422
    )
    assert (
        client.get(
            f"/api/v1/admin/branches/{foreign_bid}/access?kind=candidates"
        ).json()["total"]
        == 0
    )
    for kind in ("roles", "grants", "candidates"):
        assert fixture["clients"]["alice"].get(
            path + "/access?kind=" + kind
        ).status_code in (401, 403)


def test_delete_inactive_branch_only_and_keep_history(fixture):
    bid = fixture["branch"]
    admin, aid = admin_client(bid)
    unverified, _ = admin_client(bid, verified=False)
    owner = fixture["clients"]["manager"]
    path = f"/api/v1/admin/branches/{bid}"
    status = f"/api/v1/branches/{bid}/status"
    data = {"version": 1, "reason": "Retire branch"}
    with SessionLocal() as db:
        org = db.get(m.Branch, bid).organization_id
        staff = db.scalar(select(func.count()).select_from(m.Employee).where(m.Employee.branch_id == bid))
    for actor in (owner, fixture["clients"]["alice"], unverified):
        assert actor.request("DELETE", path, json=data).status_code == 403
    assert admin.request("DELETE", path, json=data).status_code == 409
    assert admin.patch(status, json={**data, "active": False}).status_code == 200
    assert admin.request("DELETE", path, json=data).status_code == 409
    data["version"] = 2
    assert admin.request("DELETE", path, json={**data, "reason": "     "}).status_code == 422
    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = list(pool.map(lambda _: admin.request("DELETE", path, json=data).status_code, range(2)))
    assert sorted(codes) == [200, 404]
    assert admin.patch(status, json={**data, "version": 3, "active": True}).status_code == 404
    assert admin.get(path + "/access").status_code == 404
    for actor in (admin, owner):
        assert all(b["id"] != bid for b in actor.get("/api/v1/branches").json())
    assert all(b["id"] != bid for b in owner.get("/api/v1/workplaces").json())
    orgs = admin.get("/api/v1/organizations").json()["items"]
    assert next(o for o in orgs if o["id"] == org)["branch_count"] == 0
    with SessionLocal() as db:
        branch = db.get(m.Branch, bid)
        assert branch.deleted_at and not branch.active and branch.revision == 3
        assert db.scalar(select(func.count()).select_from(m.Employee).where(m.Employee.branch_id == bid)) == staff > 0
        assert db.scalar(select(func.count()).select_from(m.Audit).where(
            m.Audit.actor_id == aid, m.Audit.resource_id == bid,
            m.Audit.action == "admin.branch.delete:Retire branch",
        )) == 1


def test_admin_account_update_race_and_audit(fixture):
    client, _ = admin_client(fixture["branch"])
    uid = fixture["users"][1]
    payload = {
        "name": "Concurrent edit",
        "version": 1,
        "reason": "Concurrent update test",
    }
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(
            pool.map(
                lambda _: client.put(
                    f"/api/v1/admin/accounts/{uid}", json=payload
                ).status_code,
                range(2),
            )
        )
    assert sorted(results) == [200, 409]
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Audit)
                .where(
                    m.Audit.resource_id == uid,
                    m.Audit.action.like("admin.account.update:%"),
                )
            )
            == 1
        )
    with pytest.raises(IntegrityError), SessionLocal.begin() as db:
        row = db.scalar(select(m.Audit).where(m.Audit.resource_id == uid))
        row.action = "tampered"
        db.flush()


@pytest.mark.parametrize("disable_role", [False, True])
def test_admin_removes_management_preserving_employee_session(fixture, disable_role):
    from backend.tests.conftest import PASSWORD

    bid = fixture["branch"]
    path = f"/api/v1/admin/branches/{bid}"
    admin, _ = admin_client(bid)
    employee = fixture["clients"]["alice"]
    role = dict(name="Team editor", permissions=["employees.write"], version=0, reason="Editor test")
    rid = admin.put(path + "/roles/new", json=role).json()["id"]
    grant = dict(user_id=fixture["users"][1], role_id=rid, version=0, active=True, reason="Editor test")
    assert admin.put(path + "/grants", json=grant).status_code == 200
    assert employee.get("/api/v1/me").status_code == 401
    login = employee.post("/api/v1/auth/login", json={"login": "alice", "password": PASSWORD})
    employee.headers["Authorization"] = "Bearer " + login.json()["access_token"]
    assert employee.get("/api/v1/me").json()["can_manage_branch"]
    assert employee.get("/api/v1/employees").status_code == 200
    if disable_role:
        response = admin.put(path + "/roles/" + rid, json={**role, "version": 1, "active": False})
    else:
        response = admin.put(path + "/grants", json={**grant, "version": 1, "active": False})
    assert response.status_code == 200
    me = employee.get("/api/v1/me").json()
    assert me["role"] == "employee" and not me["can_manage_branch"]
    assert me["branch"]["id"] == bid and not me["permissions"]
    assert employee.get("/api/v1/employees").status_code == 403
    assert employee.get("/api/v1/me/schedule").status_code == 200
    assert employee.post("/api/v1/auth/refresh").status_code == 200
