from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from fastapi.testclient import TestClient
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from backend.app.security import hash_token

PASSWORD = "Registered-Employee-2026!"
ORIGIN = {
    "Origin": "http://localhost:5173",
    "X-Privacy-Acknowledgement": "2026-12-05.1",
}


def invite(fixture):
    manager = fixture["clients"]["manager"]
    created = manager.post(
        "/api/v1/employees", json={"code": "NEW", "name": "Invited Employee"}
    )
    assert created.status_code == 201, created.text
    eid = created.json()["id"]
    result = manager.post(f"/api/v1/employees/{eid}/account-invitation")
    assert result.status_code == 201, result.text
    return eid, result.json()["invitation"]


def body(token, login="new.employee"):
    return {"invitation": token, "login": login, "password": PASSWORD}


def test_registration_role_scope_session_and_single_use(paid_employee_capacity):
    fixture = paid_employee_capacity
    before_invite = m.now()
    eid, token = invite(fixture)
    with SessionLocal() as db:
        row = db.scalar(
            select(m.AccountInvitation).where(m.AccountInvitation.employee_id == eid)
        )
        assert row.token_hash == hash_token(token) and row.token_hash != token
        issued_at = row.expires_at - timedelta(minutes=10)
        assert before_invite <= issued_at <= m.now()
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as client:
        assert (
            client.post(
                "/api/v1/auth/register",
                json={**body(token), "role": "manager"},
                headers=ORIGIN,
            ).status_code
            == 422
        )
        response = client.post(
            "/api/v1/auth/register", json=body(token), headers=ORIGIN
        )
        assert response.status_code == 201, response.text
        assert "httponly" in response.headers["set-cookie"].lower()
        client.headers.update(
            {**ORIGIN, "Authorization": "Bearer " + response.json()["access_token"]}
        )
        me = client.get("/api/v1/me").json()
        assert (
            me["role"] == "employee"
            and me["employee_id"] == eid
            and me["branch"]["id"] == fixture["branch"]
        )
        assert client.get("/api/v1/employees").status_code == 403
        assert client.post("/api/v1/auth/refresh").status_code == 200
        assert (
            client.post(
                "/api/v1/auth/register", json=body(token, "reuse"), headers=ORIGIN
            ).status_code
            == 422
        )
    with SessionLocal() as db:
        assert db.get(m.Employee, eid).version == 2
        assert (
            db.scalar(
                select(func.count()).select_from(m.User).where(m.User.login == "reuse")
            )
            == 0
        )


def test_invitation_permissions_reissue_and_foreign_scope(paid_employee_capacity):
    fixture = paid_employee_capacity
    eid, token = invite(fixture)
    employee = fixture["clients"]["alice"]
    assert (
        employee.post(f"/api/v1/employees/{eid}/account-invitation").status_code == 403
    )
    manager = fixture["clients"]["manager"]
    assert (
        manager.post(
            f"/api/v1/employees/{fixture['employees'][0]}/account-invitation"
        ).status_code
        == 409
    )
    with SessionLocal.begin() as db:
        other = m.Branch(name="Other branch")
        db.add(other)
        db.flush()
        foreign = m.Employee(branch_id=other.id, code="OTHER", name="Other employee")
        db.add(foreign)
        db.flush()
        foreign_id = foreign.id
    assert (
        manager.post(f"/api/v1/employees/{foreign_id}/account-invitation").status_code
        == 404
    )
    new = manager.post(f"/api/v1/employees/{eid}/account-invitation").json()[
        "invitation"
    ]
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as client:
        assert (
            client.post(
                "/api/v1/auth/register", json=body(token), headers=ORIGIN
            ).status_code
            == 422
        )
        assert (
            client.post(
                "/api/v1/auth/register", json=body(new), headers=ORIGIN
            ).status_code
            == 201
        )


def test_expired_inactive_and_conflict_do_not_consume_invitation(paid_employee_capacity):
    fixture = paid_employee_capacity
    eid, token = invite(fixture)
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as client:
        assert (
            client.post(
                "/api/v1/auth/register", json=body(token, "alice"), headers=ORIGIN
            ).status_code
            == 409
        )
        with SessionLocal.begin() as db:
            row = db.scalar(
                select(m.AccountInvitation).where(
                    m.AccountInvitation.employee_id == eid
                )
            )
            assert row.consumed_at is None
            row.expires_at = m.now() - timedelta(seconds=1)
        assert (
            client.post(
                "/api/v1/auth/register", json=body(token), headers=ORIGIN
            ).status_code
            == 422
        )
        with SessionLocal.begin() as db:
            db.scalar(
                select(m.AccountInvitation).where(
                    m.AccountInvitation.employee_id == eid
                )
            ).expires_at = m.now() + timedelta(days=1)
            db.get(m.Employee, eid).active = False
        assert (
            client.post(
                "/api/v1/auth/register", json=body(token), headers=ORIGIN
            ).status_code
            == 422
        )


def test_concurrent_claim_creates_exactly_one_account(paid_employee_capacity):
    fixture = paid_employee_capacity
    eid, token = invite(fixture)

    def claim(login):
        with TestClient(
            app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
        ) as client:
            return client.post(
                "/api/v1/auth/register", json=body(token, login), headers=ORIGIN
            ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(claim, ["claim.one", "claim.two"])) == [201, 422]
    with SessionLocal() as db:
        assert db.get(m.Employee, eid).user_id is not None
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.User)
                .where(m.User.login.in_(["claim.one", "claim.two"]))
            )
            == 1
        )


def test_registration_origin_and_rate_limit(fixture):
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as client:
        payload = body("a" * 43)
        assert client.post("/api/v1/auth/register", json=payload).status_code == 403
        assert (
            client.post(
                "/api/v1/auth/register",
                json=payload,
                headers={"Origin": "https://other.invalid"},
            ).status_code
            == 403
        )
        for _ in range(10):
            assert (
                client.post(
                    "/api/v1/auth/register", json=payload, headers=ORIGIN
                ).status_code
                == 422
            )
        assert (
            client.post(
                "/api/v1/auth/register", json=payload, headers=ORIGIN
            ).status_code
            == 429
        )
