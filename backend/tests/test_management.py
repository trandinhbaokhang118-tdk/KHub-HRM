from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def test_grant_live_scope_and_revoke(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    bid = fixture["branch"]
    uid = fixture["users"][1]
    path = f"/api/v1/branches/{bid}/managements/{uid}"
    assert alice.get("/api/v1/employees").status_code == 403
    assert owner.put(path, json={"active": True, "version": 0}).status_code == 200
    assert alice.get("/api/v1/me").json()["can_manage_branch"] is True
    assert alice.get("/api/v1/me").json()["role"] == "employee"
    assert alice.get("/api/v1/employees").json()["total"] == 3
    assert alice.get(f"/api/v1/reports?pid={fixture['period']}").json()["items"]
    assert post(alice, "/branches", {"name": "Denied"}).status_code == 403
    assert (
        alice.put(
            "/api/v1/policy",
            json={"revision": 1, "rest_minutes": 0, "daily_minutes": 480},
        ).status_code
        == 403
    )
    assert alice.put(path, json={"active": False, "version": 1}).status_code == 403
    assert owner.put(path, json={"active": False, "version": 0}).status_code == 409
    assert owner.put(path, json={"active": False, "version": 1}).status_code == 200
    assert alice.get("/api/v1/employees").status_code == 403
    assert alice.get("/api/v1/me").json()["can_manage_branch"] is False
    with SessionLocal() as db:
        assert db.get(m.User, uid).role == "employee"
        assert (
            len(
                db.query(m.Audit)
                .filter(m.Audit.action.in_(["management.grant", "management.revoke"]))
                .all()
            )
            == 2
        )


def test_delegate_multiple_branches_does_not_change_home(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    second = post(owner, "/branches", {"name": "Second delegated branch"}).json()["id"]
    uid = fixture["users"][1]
    path = f"/api/v1/branches/{second}/managements/{uid}"
    assert owner.put(path, json={"active": True, "version": 0}).status_code == 200
    alice.headers["X-Branch-ID"] = second
    assert alice.get("/api/v1/employees").json()["total"] == 0
    assert len(alice.get("/api/v1/branches").json()) == 2
    assert alice.get("/api/v1/me").json()["branch"]["id"] == second
    with SessionLocal() as db:
        assert db.get(m.User, uid).branch_id == fixture["branch"]
    assert owner.put(path, json={"active": False, "version": 1}).status_code == 200
    assert alice.get("/api/v1/employees").status_code == 403


def test_owner_cannot_grant_foreign_employee_or_admin(fixture):
    owner = fixture["clients"]["manager"]
    bid = fixture["branch"]
    with SessionLocal.begin() as db:
        other = m.Branch(name="Other tenant")
        db.add(other)
        db.flush()
        user = m.User(
            branch_id=other.id,
            name="Outside",
            login="outside",
            password_hash="unused",
            role="employee",
        )
        db.add(user)
        db.flush()
        db.add(
            m.Employee(branch_id=other.id, user_id=user.id, name="Outside", code="OUT")
        )
        uid = user.id
    assert (
        owner.put(
            f"/api/v1/branches/{bid}/managements/{uid}",
            json={"active": True, "version": 0},
        ).status_code
        == 422
    )


def test_employee_archive_cannot_lock_privileged_account(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        emp = m.Employee(
            branch_id=fixture["branch"],
            user_id=fixture["users"][0],
            name="Owner profile",
            code="OWNER",
        )
        db.add(emp)
        db.flush()
        eid = emp.id
    assert owner.delete(f"/api/v1/employees/{eid}?version=1").status_code == 403
    with SessionLocal() as db:
        assert db.get(m.User, fixture["users"][0]).active is True
    assert (
        owner.put(
            f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][0]}",
            json={"active": True, "version": 0},
        ).status_code
        == 422
    )
