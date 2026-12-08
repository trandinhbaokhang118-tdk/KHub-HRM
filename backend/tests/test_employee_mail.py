from datetime import timedelta
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app import employee_mail as mail
from test_employee_records import references, sheet_rows, upload
from conftest import post


def config(monkeypatch, enabled=True):
    monkeypatch.setenv("SMTP_HOST", "smtp.example.test" if enabled else "")
    monkeypatch.setenv("SMTP_FROM", "hr@example.test")
    monkeypatch.setenv("SMTP_USERNAME", "hr@example.test")
    monkeypatch.setenv("SMTP_PASSWORD", "test-only")


def manual(fixture):
    owner = fixture["clients"]["manager"]
    data = post(
        owner, "/employee-records/import-preview", upload(sheet_rows()[:1])
    ).json()["rows"][0]["data"]
    response = post(owner, "/employee-records/invitation", data)
    assert response.status_code == 201, response.text
    return response.json()


def test_mail_encrypted_queue_then_smtp_accept(paid_employee_capacity, monkeypatch):
    fixture = paid_employee_capacity
    references(fixture)
    config(monkeypatch)
    sent = []
    monkeypatch.setattr(
        mail, "smtp_send", lambda message, settings: sent.append(message)
    )
    result = manual(fixture)
    assert result["email_delivery"]["status"] == "queued"
    from datetime import datetime, timezone

    remaining = (
        datetime.fromisoformat(result["expires_at"].replace("Z", "+00:00"))
        - datetime.now(timezone.utc)
    ).total_seconds()
    assert 590 < remaining <= 600
    assert result["employee_id"] == result["employee"]["id"]
    assert sent == []
    with SessionLocal() as db:
        row = db.scalar(select(m.EmployeeEmail))
        assert result["invitation"] not in row.payload
        assert "a@example.test" not in row.payload
    assert mail.run_mail_once()
    assert len(sent) == 1
    assert sent[0]["To"] == "a@example.test"
    assert "KHub" in sent[0]["Subject"]
    text = sent[0].get_body(preferencelist=("plain",)).get_content()
    assert result["invitation"] in text and "10 phút" in text
    assert result["employee"]["code"] in text
    assert (
        "/register-employee"
        in sent[0].get_body(preferencelist=("plain",)).get_content()
    )
    assert not mail.run_mail_once()
    with SessionLocal() as db:
        row = db.scalar(select(m.EmployeeEmail))
        assert row.status == "sent" and row.sent_at and row.payload is None
    owner = fixture["clients"]["manager"]
    status = owner.get("/api/v1/employee-records/email-status")
    assert status.status_code == 200
    assert "payload" not in status.text and result["invitation"] not in status.text
    assert (
        fixture["clients"]["alice"]
        .get("/api/v1/employee-records/email-status")
        .status_code
        == 403
    )


def test_missing_config_retry_failure_and_revoke(paid_employee_capacity, monkeypatch):
    fixture = paid_employee_capacity
    references(fixture)
    config(monkeypatch, False)
    result = manual(fixture)
    assert result["email_delivery"]["status"] == "blocked"
    assert not mail.run_mail_once()
    config(monkeypatch)

    def failure(*args):
        raise RuntimeError("sensitive provider detail must not persist")

    monkeypatch.setattr(mail, "smtp_send", failure)
    for i in range(3):
        with SessionLocal.begin() as db:
            row = db.scalar(select(m.EmployeeEmail))
            row.next_attempt_at = m.now() - timedelta(seconds=1)
        assert mail.run_mail_once()
    with SessionLocal() as db:
        row = db.scalar(select(m.EmployeeEmail))
        assert (
            row.status == "failed"
            and row.attempts == 3
            and row.error_code == "SMTP_SEND_FAILED"
        )
    owner = fixture["clients"]["manager"]
    reissued = post(
        owner, f"/employees/{result['employee']['id']}/account-invitation", {}
    )
    assert reissued.status_code == 201
    with SessionLocal() as db:
        old = db.get(m.EmployeeEmail, result["email_delivery"]["id"])
        assert old.status == "cancelled" and old.payload is None
    owner.delete(f"/api/v1/employees/{result['employee']['id']}/account-invitation")
    called = []
    monkeypatch.setattr(mail, "smtp_send", lambda *args: called.append(True))
    assert mail.run_mail_once() and not called
    with SessionLocal() as db:
        assert all(
            row.status == "cancelled" for row in db.scalars(select(m.EmployeeEmail))
        )


def test_regular_import_email_flag_atomic(paid_employee_capacity, monkeypatch):
    fixture = paid_employee_capacity
    references(fixture)
    config(monkeypatch)
    owner = fixture["clients"]["manager"]
    body = {**upload(sheet_rows()), "send_invitation_email": True}
    review = post(owner, "/employee-records/import-preview", body).json()
    response = post(
        owner,
        "/employee-records/import",
        {**body, "preview_digest": review["preview_digest"]},
    )
    assert response.status_code == 200, response.text
    assert len(response.json()["email_deliveries"]) == 2
    assert "invitations" not in response.json()
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.EmployeeEmail)) == 2
    assert (
        post(
            owner,
            "/employee-records/import",
            {**body, "preview_digest": review["preview_digest"]},
        ).status_code
        == 409
    )
    bad = sheet_rows()
    bad[1][4] = "invalid"
    bad[0][1] = "BAD100"
    bad[1][1] = "BAD101"
    invalid = {**upload(bad), "send_invitation_email": True}
    data = post(owner, "/employee-records/import-preview", invalid).json()
    assert not data["valid"]
    assert (
        post(
            owner,
            "/employee-records/import",
            {**invalid, "preview_digest": data["preview_digest"]},
        ).status_code
        == 422
    )
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.EmployeeEmail)) == 2
