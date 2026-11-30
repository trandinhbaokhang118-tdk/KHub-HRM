from concurrent.futures import ThreadPoolExecutor
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.exc import DBAPIError, IntegrityError
from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app


def approved_work(
    fixture, start="2025-01-31T23:00:00+07:00", end="2025-02-01T02:00:00+07:00"
):
    alice, owner = fixture["clients"]["alice"], fixture["clients"]["manager"]
    response = post(
        alice,
        "/attendance/corrections",
        dict(
            start_at=start, end_at=end, reason="Work exception independently witnessed."
        ),
    )
    assert response.status_code == 201, response.text
    item = response.json()
    response = post(
        owner,
        f"/attendance/corrections/{item['id']}/approve",
        dict(version=1, reason="Actual worked interval evidence confirmed."),
    )
    assert response.status_code == 200, response.text


def add_rate(fixture, day="2025-01-01", rate=30000):
    owner = fixture["clients"]["manager"]
    response = post(
        owner,
        "/payroll/rates",
        dict(
            employee_id=fixture["employees"][0],
            effective_day=day,
            hourly_vnd=rate,
            reason="Hourly wage agreement recorded.",
        ),
    )
    assert response.status_code == 201, response.text


def generate(fixture, month="2025-01", version=0):
    response = post(
        fixture["clients"]["manager"],
        "/payroll/generate",
        dict(employee_id=fixture["employees"][0], month=month, version=version),
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_effective_rate_day_month_snapshot_and_privacy(fixture):
    owner, alice, bob = [fixture["clients"][x] for x in ("manager", "alice", "bob")]
    approved_work(fixture)
    assert (
        post(
            owner,
            "/payroll/generate",
            dict(employee_id=fixture["employees"][0], month="2025-01", version=0),
        ).status_code
        == 409
    )
    add_rate(fixture)
    add_rate(fixture, "2025-02-01", 40000)
    jan = generate(fixture)
    feb = generate(fixture, "2025-02")
    assert jan["total_vnd"] == 30000
    assert feb["total_vnd"] == 80000
    assert alice.get("/api/v1/payroll?month=2025-01").json()["total"] == 0
    assert alice.get(f"/api/v1/payroll/{jan['id']}/payments").status_code == 404
    assert (
        post(alice, f"/payroll/{jan['id']}/approve", dict(version=1)).status_code == 403
    )
    assert (
        post(owner, f"/payroll/{jan['id']}/approve", dict(version=1)).status_code == 200
    )
    assert (
        alice.get("/api/v1/payroll?month=2025-01").json()["items"][0]["total_vnd"]
        == 30000
    )
    assert bob.get("/api/v1/payroll?month=2025-01").json()["total"] == 0
    assert bob.get(f"/api/v1/payroll/{jan['id']}/payments").status_code == 404
    assert (
        post(
            owner,
            "/payroll/generate",
            dict(employee_id=fixture["employees"][0], month="2025-01", version=2),
        ).status_code
        == 409
    )
    assert (
        post(
            owner,
            "/payroll/rates",
            dict(
                employee_id=fixture["employees"][0],
                effective_day="2025-01-10",
                hourly_vnd=50000,
                reason="Cannot change already closed payroll.",
            ),
        ).status_code
        == 409
    )
    assert (
        post(
            alice,
            "/attendance/corrections",
            dict(
                start_at="2025-01-10T08:00:00+07:00",
                end_at="2025-01-10T10:00:00+07:00",
                reason="Cannot append work to a closed payroll.",
            ),
        ).status_code
        == 409
    )


def test_stale_snapshot_pending_and_rounding(fixture):
    owner = fixture["clients"]["manager"]
    approved_work(fixture, "2025-01-20T08:00:00+07:00", "2025-01-20T08:00:01+07:00")
    add_rate(fixture, rate=1800)
    draft = generate(fixture)
    assert draft["total_vnd"] == 1  # half VND rounds up at day boundary
    pending = post(
        fixture["clients"]["alice"],
        "/attendance/corrections",
        dict(
            start_at="2025-01-21T08:00:00+07:00",
            end_at="2025-01-21T09:00:00+07:00",
            reason="Additional actual work awaiting approval.",
        ),
    ).json()
    assert (
        post(owner, f"/payroll/{draft['id']}/approve", dict(version=1)).status_code
        == 409
    )
    assert (
        post(
            owner,
            f"/attendance/corrections/{pending['id']}/approve",
            dict(version=1, reason="Verified additional actual work interval."),
        ).status_code
        == 200
    )
    assert (
        post(owner, f"/payroll/{draft['id']}/approve", dict(version=1)).status_code
        == 409
    )
    updated = generate(fixture, version=1)
    assert updated["version"] == 2 and updated["total_vnd"] == 1801
    assert (
        post(owner, f"/payroll/{draft['id']}/approve", dict(version=1)).status_code
        == 409
    )
    assert (
        post(owner, f"/payroll/{draft['id']}/approve", dict(version=2)).status_code
        == 200
    )


def test_payments_retry_concurrency_and_immutable(fixture):
    owner = fixture["clients"]["manager"]
    approved_work(fixture)
    add_rate(fixture)
    item = generate(fixture)
    data = dict(
        amount_vnd=20000,
        method="bank_transfer",
        reference="BANK-QA-001",
        reason="Actual transfer receipt reconciled.",
        paid_at="2025-02-10T08:00:00+07:00",
    )
    path = f"/payroll/{item['id']}/payments"
    assert post(owner, path, data, key="payment-draft-test").status_code == 409
    assert (
        post(owner, f"/payroll/{item['id']}/approve", dict(version=1)).status_code
        == 200
    )
    headers = {
        "Authorization": owner.headers["Authorization"],
        "Origin": "http://localhost:5173",
    }

    def pay(index):
        with TestClient(app) as client:
            client.headers.update(headers)
            return post(client, path, data, key=f"payment-race-{index}").status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(pay, range(2))) == [201, 409]
    with SessionLocal() as db:
        record = db.scalar(select(m.PayrollPayment))
        key = record.idempotency_key
    replay = post(owner, path, data, key=key)
    assert replay.status_code == 201 and replay.json()["replayed"]
    assert (
        post(
            owner, path, {**data, "amount_vnd": 1000}, key="different-key-same-receipt"
        ).status_code
        == 409
    )
    assert post(owner, path, {**data, "amount_vnd": 1}, key=key).status_code == 409
    # Historical approved wages remain payable after employment is archived.
    with SessionLocal.begin() as db:
        db.get(m.Employee, fixture["employees"][0]).active = False
    assert (
        post(
            owner,
            path,
            {**data, "amount_vnd": 10000, "reference": "BANK-QA-002"},
            key="payment-final-test",
        ).status_code
        == 201
    )
    assert (
        post(
            owner, path, {**data, "amount_vnd": 1}, key="payment-over-test"
        ).status_code
        == 409
    )
    assert (
        fixture["clients"]["alice"]
        .get("/api/v1/payroll?month=2025-01")
        .json()["items"][0]["remaining_vnd"]
        == 0
    )
    with SessionLocal() as db:
        with pytest.raises(DBAPIError):
            db.execute(
                text("UPDATE payrolls SET total_vnd=999 WHERE id=:id"),
                {"id": item["id"]},
            )
        db.rollback()
        with pytest.raises(DBAPIError):
            db.execute(
                text("DELETE FROM payroll_payments WHERE payroll_id=:id"),
                {"id": item["id"]},
            )
        db.rollback()
        db.add(
            m.PayrollPayment(
                payroll_id=item["id"],
                amount_vnd=1,
                method="cash",
                reference="bypass-test",
                reason="Direct database overpayment test.",
                idempotency_key="db-bypass-payment",
                recorded_by=fixture["users"][0],
                paid_at=m.now(),
            )
        )
        with pytest.raises(IntegrityError):
            db.flush()
        db.rollback()
