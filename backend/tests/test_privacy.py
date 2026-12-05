from fastapi.testclient import TestClient
from sqlalchemy import select, func
from backend.app.main import app
from backend.app.db import SessionLocal
from backend.app.models import PrivacyAcknowledgement
from backend.app.privacy import POLICY_VERSION, purpose
from conftest import PASSWORD


def count():
    with SessionLocal() as db:
        return db.scalar(select(func.count()).select_from(PrivacyAcknowledgement))


def test_missing_old_and_false_ack_block_before_auth_or_email(fixture, monkeypatch):
    from backend.app import owner_email_verification as verification

    calls = []
    monkeypatch.setattr(verification, "send_code", lambda *args: calls.append(args))
    with TestClient(app) as client:
        for header in [None, "false", "2025-01-01", "true"]:
            headers = {"X-Privacy-Acknowledgement": header} if header else {}
            assert (
                client.post(
                    "/api/v1/auth/login",
                    json={"login": "manager", "password": PASSWORD},
                    headers=headers,
                ).status_code
                == 428
            )
            assert (
                client.post(
                    "/api/v1/auth/register-owner",
                    json={"login": "new@example.test", "password": PASSWORD},
                    headers=headers,
                ).status_code
                == 428
            )
            assert (
                client.post(
                    "/api/v1/auth/google/start", json={}, headers=headers
                ).status_code
                == 428
            )
        assert (
            client.post(
                "/api/v1/auth/register-owner/resend", json={"challenge": "a" * 32}
            ).status_code
            == 428
        )
    assert not calls


def test_receipt_same_transaction_login_and_failure(fixture):
    before = count()
    with TestClient(app) as client:
        headers = {"X-Privacy-Acknowledgement": POLICY_VERSION}
        failed = client.post(
            "/api/v1/auth/login",
            json={"login": "alice", "password": "wrong"},
            headers=headers,
        )
        assert failed.status_code == 401 and count() == before
        response = client.post(
            "/api/v1/auth/login",
            json={"login": "alice", "password": PASSWORD},
            headers=headers,
        )
        assert response.status_code == 200, response.text
        assert response.headers.get("X-Privacy-Receipt")
        assert count() == before + 1
        with SessionLocal() as db:
            row = db.get(PrivacyAcknowledgement, response.headers["X-Privacy-Receipt"])
            assert (
                row.policy_version == POLICY_VERSION and row.purpose == "authentication"
            )
            assert set(row.__table__.columns.keys()) == {
                "id",
                "created_at",
                "purpose",
                "policy_version",
            }


def test_email_endpoints_ack_and_read_only_exempt(fixture):
    client = fixture["clients"]["manager"]
    eid = fixture["employees"][0]
    for path, data in [
        (f"/employees/{eid}/account-invitation", {}),
        ("/employee-records/invitation", {}),
        ("/employee-records", {}),
        ("/employee-records/import", {"send_invitation_email": True}),
        (
            "/employee-records/import",
            {"send_invitation_email": False, "create_invitations": True},
        ),
    ]:
        response = client.post(
            "/api/v1" + path, json=data, headers={"X-Privacy-Acknowledgement": ""}
        )
        assert response.status_code == 428, (path, response.text)
    assert (
        client.get("/api/v1/me", headers={"X-Privacy-Acknowledgement": ""}).status_code
        == 200
    )
    assert purpose("/api/v1/auth/refresh", "POST") is None
    assert (
        purpose(
            "/api/v1/employee-records/import-preview",
            "POST",
            {"send_invitation_email": True},
        )
        is None
    )
    assert (
        purpose(
            "/api/v1/employee-records/import", "POST", {"send_invitation_email": False}
        )
        is None
    )
    assert (
        purpose("/api/v1/employee-records", "POST", {"send_invitation": False}) is None
    )
    assert purpose("/api/v1/auth/register", "POST") == "registration"
