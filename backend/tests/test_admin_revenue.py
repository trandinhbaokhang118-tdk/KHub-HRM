from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app
from backend.app.security import hasher
from backend.tests.conftest import PASSWORD
from backend.tests.test_admin_operations import admin_client


def test_platform_receipts_scoped_immutable_and_reversal_race(fixture):
    client, uid = admin_client(fixture["branch"])
    with SessionLocal.begin() as db:
        db.get(m.User, uid).password_hash = hasher.hash(PASSWORD)
        oid = db.scalar(
            select(m.Organization.id).where(
                m.Organization.owner_id == fixture["users"][0]
            )
        )
    month = (
        m.now()
        .astimezone(
            __import__("datetime").timezone(__import__("datetime").timedelta(hours=7))
        )
        .strftime("%Y-%m")
    )
    payload = {
        "organization_id": oid,
        "amount_vnd": 1500000,
        "reference": "TEST-FEE-001",
        "note": "Platform service fee received",
        "received_at": m.now().isoformat(),
        "password": PASSWORD,
    }
    assert (
        fixture["clients"]["manager"]
        .post("/api/v1/admin/revenue", json=payload)
        .status_code
        == 403
    )
    assert (
        fixture["clients"]["alice"]
        .get(f"/api/v1/admin/revenue?month={month}")
        .status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/admin/revenue", json={**payload, "password": "wrong"}
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/admin/revenue", json={**payload, "amount_vnd": True}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/admin/revenue", json={**payload, "role": "admin"}
        ).status_code
        == 422
    )
    response = client.post("/api/v1/admin/revenue", json=payload)
    assert response.status_code == 201, response.text
    rid = response.json()["id"]
    assert client.post("/api/v1/admin/revenue", json=payload).status_code == 409
    report = client.get(f"/api/v1/admin/revenue?month={month}").json()
    assert report["net_vnd"] == 1500000 and report["gross_vnd"] == 1500000

    def reverse(_):
        with TestClient(app) as concurrent:
            concurrent.headers.update(client.headers)
            return concurrent.post(
                f"/api/v1/admin/revenue/{rid}/reverse",
                json={"password": PASSWORD, "reason": "Correct duplicate fee receipt"},
            ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(reverse, range(2))) == [201, 409]
    report = client.get(f"/api/v1/admin/revenue?month={month}").json()
    assert (
        report["net_vnd"] == 0
        and report["reversed_vnd"] == 1500000
        and report["total"] == 2
    )
    assert client.get("/api/v1/admin/revenue?month=9999-01").status_code == 422
    assert client.delete(f"/api/v1/admin/revenue/{rid}").status_code == 404
    for statement in (
        "UPDATE platform_service_receipts SET amount_vnd=1 WHERE id=:id",
        "DELETE FROM platform_service_receipts WHERE id=:id",
    ):
        with pytest.raises(IntegrityError), SessionLocal.begin() as db:
            db.execute(text(statement), {"id": rid})
    client.close()
