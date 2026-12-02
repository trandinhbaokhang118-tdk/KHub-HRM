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
    for path in ("/accounts", "/overview", "/operations"):
        assert (
            fixture["clients"]["manager"].get("/api/v1/admin" + path).status_code == 403
        )
        assert (
            fixture["clients"]["alice"].get("/api/v1/admin" + path).status_code == 403
        )
        assert pending.get("/api/v1/admin" + path).status_code == 403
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
