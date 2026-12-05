from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
from sqlalchemy import select, func
from backend.app.main import app
from backend.app.db import SessionLocal
from backend.app import models as m
from backend.app.api import attempts

ORIGIN = {
    "Origin": "http://localhost:5173",
    "X-Privacy-Acknowledgement": "2026-12-05.1",
}
BODY = {"login": "new.owner@example.test", "password": "Owner-Registration-2026!"}


def test_owner_signup_isolated_scope_and_setup(fixture, monkeypatch):
    from backend.tests.test_owner_email_verification import setup, code

    messages = setup(monkeypatch)
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as client:
        for extra in [
            {"role": "admin"},
            {"branch_id": fixture["branch"]},
            {"invitation": "x" * 32},
        ]:
            assert (
                client.post(
                    "/api/v1/auth/register-owner",
                    json={**BODY, **extra},
                    headers=ORIGIN,
                ).status_code
                == 422
            )
        response = client.post(
            "/api/v1/auth/register-owner",
            json={**BODY, "login": BODY["login"].upper()},
            headers=ORIGIN,
        )
        assert response.status_code == 201, response.text
        response = client.post(
            "/api/v1/auth/register-owner/verify",
            json={"challenge": response.json()["challenge"], "code": code(messages)},
            headers=ORIGIN,
        )
        assert response.status_code == 201, response.text
        client.headers.update(
            {**ORIGIN, "Authorization": "Bearer " + response.json()["access_token"]}
        )
        me = client.get("/api/v1/me").json()
        assert me["role"] == "owner" and me["employee_id"] is None
        branch = me["branch"]
        assert branch["id"] != fixture["branch"] and branch["onboarding_pending"]
        listing = client.get("/api/v1/branches").json()
        assert len(listing) == 1 and listing[0]["id"] == branch["id"]
        assert (
            client.get(
                f"/api/v1/branches/{fixture['branch']}/attendance-setup"
            ).status_code
            == 404
        )
        assert (
            client.get(
                "/api/v1/employees", headers={"X-Branch-ID": fixture["branch"]}
            ).status_code
            == 403
        )
        path = f"/api/v1/branches/{branch['id']}"
        assert (
            client.put(path, json={"name": "New Cafe", "version": 1}).status_code == 422
        )
        data = {
            "name": "New Cafe",
            "province": "Tỉnh kiểm thử",
            "ward": "Phường kiểm thử",
            "address_detail": "Địa chỉ kiểm thử",
            "version": 1,
        }
        assert client.put(path, json=data).status_code == 200
        assert client.put(path, json=data).status_code == 409
        assert not client.get("/api/v1/me").json()["branch"]["onboarding_pending"]
        assert client.get(path + "/attendance-setup").status_code == 200
        duplicate = client.post("/api/v1/auth/register-owner", json=BODY)
        assert duplicate.status_code == 201
        conflict = client.post(
            "/api/v1/auth/register-owner/verify",
            json={"challenge": duplicate.json()["challenge"], "code": code(messages)},
        )
        assert conflict.status_code == 409


def test_signup_race_one_tenant_no_orphans(fixture, monkeypatch):
    from backend.tests.test_owner_email_verification import setup, code

    messages = setup(monkeypatch)
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as client:
        receipt = client.post(
            "/api/v1/auth/register-owner", json=BODY, headers=ORIGIN
        ).json()
    verification = {"challenge": receipt["challenge"], "code": code(messages)}

    def register(_):
        with TestClient(
            app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
        ) as client:
            return client.post(
                "/api/v1/auth/register-owner/verify", json=verification, headers=ORIGIN
            ).status_code

    with SessionLocal() as db:
        before = db.scalar(select(func.count()).select_from(m.Branch))
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(register, range(2))) == [201, 422]
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.Branch)) == before + 1
        user = db.scalar(select(m.User).where(m.User.login == BODY["login"]))
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Organization)
                .where(m.Organization.owner_id == user.id)
            )
            == 1
        )


def test_signup_origin_email_and_rate_limit(fixture, monkeypatch):
    from backend.tests.test_owner_email_verification import setup

    setup(monkeypatch)
    attempts.clear()
    with TestClient(
        app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"}
    ) as client:
        assert client.post("/api/v1/auth/register-owner", json=BODY).status_code == 403
        assert (
            client.post(
                "/api/v1/auth/register-owner",
                json={**BODY, "login": "not-an-email"},
                headers=ORIGIN,
            ).status_code
            == 422
        )
        codes = [
            client.post(
                "/api/v1/auth/register-owner", json=BODY, headers=ORIGIN
            ).status_code
            for _ in range(11)
        ]
        assert codes[0] == 201 and 429 in codes
