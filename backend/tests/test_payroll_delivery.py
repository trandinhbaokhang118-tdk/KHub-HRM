import base64
from datetime import timedelta
from io import BytesIO
from zipfile import ZipFile
from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
from sqlalchemy import select
from conftest import post
from test_payroll import approved_work, add_rate, generate
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.payroll_delivery import run_reminders
from backend.app.main import app


def ready(fixture):
    approved_work(fixture)
    add_rate(fixture)
    slip = generate(fixture)
    owner = fixture["clients"]["manager"]
    assert post(owner, f"/payroll/{slip['id']}/approve", {"version": slip["version"]}).status_code == 200
    return slip


def test_free_and_expired_access_rejected_by_backend(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        db.get(m.PayrollAccess, fixture["branch"]).expires_at = m.now() - timedelta(seconds=1)
    assert owner.get("/api/v1/payroll/access").json()["enabled"] is False
    payload = dict(employee_id=fixture["employees"][0], month="2025-01", version=0)
    assert post(owner, "/payroll/generate", payload).status_code == 403
    assert post(owner, "/payroll/preview", payload).status_code == 403
    with SessionLocal.begin() as db:
        db.delete(db.get(m.PayrollAccess, fixture["branch"]))
    assert post(owner, "/payroll/generate", payload).status_code == 403


def test_delivery_notification_ownership_deadline_cancel_and_resend(fixture):
    slip = ready(fixture)
    owner, alice, bob = [fixture["clients"][k] for k in ("manager", "alice", "bob")]
    payload = dict(month="2025-01", deadline=(m.now() + timedelta(days=1)).isoformat(), reminder_minutes=60, note="Please verify actual work and wages.")
    assert post(alice, "/payroll/deliveries/send", payload).status_code == 403
    assert post(owner, "/payroll/deliveries/send", payload).json() == {"sent": 1}
    assert post(owner, "/payroll/deliveries/send", payload).json() == {"sent": 0}
    own = alice.get("/api/v1/payroll/deliveries").json()
    assert len(own) == 1 and own[0]["payroll"]["id"] == slip["id"]
    assert bob.get("/api/v1/payroll/deliveries").json() == []
    did = own[0]["id"]
    notices = alice.get("/api/v1/notifications").json()
    assert any(n["id"] == own[0]["notification_id"] for n in notices)
    assert post(bob, f"/payroll/deliveries/{did}/confirm", {}).status_code == 404
    assert post(alice, f"/payroll/deliveries/{did}/confirm", {}).status_code == 200
    assert post(alice, f"/payroll/deliveries/{did}/confirm", {}).status_code == 200
    assert post(owner, "/payroll/deliveries/cancel", dict(month="2025-01", reason="Correct note before resending.")).json() == {"cancelled": 1}
    assert post(alice, f"/payroll/deliveries/{did}/confirm", {}).status_code == 409
    assert post(owner, "/payroll/deliveries/send", payload).json() == {"sent": 1}
    latest = alice.get("/api/v1/payroll/deliveries").json()[0]
    with SessionLocal.begin() as db:
        db.get(m.PayrollDelivery, latest["id"]).deadline = m.now() - timedelta(seconds=1)
    assert post(alice, f"/payroll/deliveries/{latest['id']}/confirm", {}).status_code == 409


def test_reversal_preserves_ledger_and_allows_repayment_export(fixture):
    slip = ready(fixture)
    owner, bob = [fixture["clients"][k] for k in ("manager", "bob")]
    payload = dict(amount_vnd=slip["total_vnd"], method="cash", reference="PAY-001", reason="Salary paid with cash receipt.", paid_at=m.now().isoformat())
    r = owner.post(f"/api/v1/payroll/{slip['id']}/payments", json=payload, headers={"Idempotency-Key": "payment-key-001", "X-Requested-With": "XMLHttpRequest"})
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    data = dict(reason="Incorrect receipt must be cancelled.")
    assert post(bob, f"/payroll/payments/{pid}/cancel", data).status_code == 403
    assert post(owner, f"/payroll/payments/{pid}/cancel", data).status_code == 200
    assert post(owner, f"/payroll/payments/{pid}/cancel", data).json()["replayed"] is True
    row = owner.get("/api/v1/payroll?month=2025-01").json()["items"][0]
    assert row["paid_vnd"] == 0 and row["remaining_vnd"] == slip["total_vnd"]
    assert owner.get("/api/v1/payroll/outstanding?month=2025-01").json()["total"] == 1
    assert owner.get(f"/api/v1/payroll/{slip['id']}/payments").json()[0]["cancelled"] is True
    payload["reference"] = "PAY-002"
    r = owner.post(f"/api/v1/payroll/{slip['id']}/payments", json=payload, headers={"Idempotency-Key": "payment-key-002", "X-Requested-With": "XMLHttpRequest"})
    assert r.status_code == 201, r.text
    export = owner.get("/api/v1/payroll/export?month=2025-01")
    assert export.status_code == 200
    with ZipFile(BytesIO(base64.b64decode(export.json()["content_base64"]))) as archive:
        assert "Alice" in archive.read("xl/worksheets/sheet1.xml").decode()
    assert bob.get("/api/v1/payroll/export?month=2025-01").status_code == 403


def test_reminder_once_and_input_validation(fixture):
    ready(fixture)
    owner = fixture["clients"]["manager"]
    payload = dict(month="2025-01", deadline=(m.now() + timedelta(hours=2)).isoformat(), reminder_minutes=60)
    assert post(owner, "/payroll/deliveries/send", {**payload, "deadline": "2020-01-01T10:00:00"}).status_code == 422
    assert post(owner, "/payroll/deliveries/send", {**payload, "reminder_minutes": 1000}).status_code == 422
    assert post(owner, "/payroll/deliveries/send", payload).json()["sent"] == 1
    with SessionLocal.begin() as db:
        row = db.scalar(select(m.PayrollDelivery))
        row.deadline = m.now() + timedelta(minutes=30)
    run_reminders()
    run_reminders()
    with SessionLocal() as db:
        assert len(db.scalars(select(m.Notification).where(m.Notification.message.like("Nhắc xác nhận%"))).all()) == 1


def test_concurrent_delivery_is_not_duplicated(fixture):
    ready(fixture)
    owner = fixture["clients"]["manager"]
    headers = {"Authorization": owner.headers["Authorization"], "Origin": "http://localhost:5173"}
    payload = dict(month="2025-01", deadline=(m.now() + timedelta(days=1)).isoformat())

    def attempt(index):
        with TestClient(app) as client:
            client.headers.update(headers)
            response = post(client, "/payroll/deliveries/send", payload, key=f"delivery-race-{index}")
            assert response.status_code == 200, response.text
            return response.json()["sent"]

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(attempt, range(2))) == [0, 1]
    with SessionLocal() as db:
        assert len(db.scalars(select(m.PayrollDelivery)).all()) == 1
