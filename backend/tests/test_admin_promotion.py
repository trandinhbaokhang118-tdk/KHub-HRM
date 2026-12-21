from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import select

from backend.app import models as m
from backend.app.db import SessionLocal
from backend.tests.test_admin_operations import admin_client
from backend.tests.conftest import PASSWORD, enroll_mfa, post


def login(client, name):
    token = post(client, "/auth/login", {"login": name, "password": PASSWORD}).json()[
        "access_token"
    ]
    client.headers["Authorization"] = "Bearer " + token


def test_promote_admin_and_restore(fixture):
    bid = fixture["branch"]
    admin, aid = admin_client(bid)
    pending, _ = admin_client(bid, False)
    owner, emp = fixture["users"][:2]
    payload = dict(
        role="admin", branch_id=bid, version=1, reason="Grant platform access"
    )
    for uid, name, original in [
        (owner, "manager", "owner"),
        (emp, "alice", "employee"),
    ]:
        path = f"/api/v1/admin/accounts/{uid}/role"
        assert pending.put(path, json=payload).status_code == 403
        client = fixture["clients"][name]
        assert client.put(path, json=payload).status_code == 403
        assert (
            admin.put(path, json={**payload, "branch_id": "invalid"}).status_code == 404
        )
        resp = admin.put(path, json=payload)
        assert resp.status_code == 200, resp.text
        assert resp.json()["role"] == "admin"
        assert client.get("/api/v1/me").status_code == 401
        login(client, name)
        assert client.get("/api/v1/admin/overview").status_code == 403
        enroll_mfa(client)
        assert client.get("/api/v1/admin/overview").status_code == 200
        assert client.get("/api/v1/employees").status_code == 403
        assert admin.put(path, json=payload).status_code == 409
        promoted = admin.get("/api/v1/admin/accounts?role=promoted").json()["items"]
        assert [(r["id"], r["previous_role"]) for r in promoted] == [(uid, original)]
        restore = {**payload, "role": "restore", "version": 2}
        assert admin.put(path, json=restore).json()["role"] == original
        assert client.get("/api/v1/admin/overview").status_code == 401
        with SessionLocal() as db:
            assert db.get(m.BranchOwnership, bid).user_id == owner
            assert db.scalar(
                select(m.Audit.id).where(
                    m.Audit.actor_id == aid,
                    m.Audit.resource_id == uid,
                    m.Audit.action.like("role.%.admin:%"),
                )
            )
    assert (
        admin.put(f"/api/v1/admin/accounts/{aid}/role", json=payload).status_code == 403
    )


def test_new_owner_race_and_scope(fixture):
    bid = fixture["branch"]
    admin, _ = admin_client(bid)
    owner, uid = fixture["users"][:2]
    path = f"/api/v1/admin/accounts/{uid}/role"
    payload = dict(role="owner", branch_id=bid, version=1, reason="New owner request")
    assert admin.put(path, json=payload).status_code == 422
    payload.update(organization_name="New brand", branch_name="New store")
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda _: admin.put(path, json=payload), range(2)))
    assert sorted(r.status_code for r in results) == [200, 404]
    with SessionLocal() as db:
        target = db.get(m.User, uid)
        assert target.role == "owner" and target.branch_id != bid
        assert db.get(m.BranchOwnership, target.branch_id).user_id == uid
        assert db.get(m.BranchOwnership, bid).user_id == owner
        assert (
            db.scalar(select(m.Employee.branch_id).where(m.Employee.user_id == uid))
            == bid
        )
        assert (
            db.scalar(select(m.Organization).where(m.Organization.owner_id == uid)).name
            == "New brand"
        )
    alice = fixture["clients"]["alice"]
    assert alice.get("/api/v1/me").status_code == 401
    login(alice, "alice")
    assert alice.get("/api/v1/me").json()["role"] == "owner"
    assert alice.get("/api/v1/employees").status_code == 200
    assert (
        alice.get("/api/v1/employees", headers={"X-Branch-ID": bid}).status_code == 403
    )


def test_local_candidates(fixture):
    admin, _ = admin_client(fixture["branch"])
    with SessionLocal.begin() as db:
        home = db.get(m.Branch, fixture["branch"])
        other = m.Branch(name="Second", organization_id=home.organization_id)
        db.add(other)
        db.flush()
        bid = other.id
        db.add(m.BranchOwnership(branch_id=bid, user_id=fixture["users"][0]))
        db.add(m.Employee(branch_id=bid, code="LOCAL", name="Local team"))
    path = f"/api/v1/admin/branches/{bid}/access?kind=candidates"
    assert admin.get(path).json()["total"] > 1
    assert [
        r["name"] for r in admin.get(path + "&local_only=true").json()["items"]
    ] == ["Local team"]
    assert (
        admin.get(f"/api/v1/admin/accounts?role=owner&branch_id={bid}").json()["total"]
        == 1
    )
