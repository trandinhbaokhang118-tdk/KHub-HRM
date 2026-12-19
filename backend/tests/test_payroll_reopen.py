from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
import pytest
from sqlalchemy.exc import DBAPIError
from sqlalchemy import select
from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from test_payroll import approved_work, add_rate

WHY = "Kiểm tra lại bảng công và đơn giá"


def setup(f):
    client = f["clients"]["manager"]
    add_rate(f)
    approved_work(f, "2025-01-15T08:00:00+07:00", "2025-01-15T12:00:00+07:00")
    (row,) = client.get("/api/v1/payroll?month=2025-01").json()["items"]
    path = f"/payroll/{row['id']}"
    closed = post(client, path + "/approve", {"version": row["version"]})
    assert closed.status_code == 200, closed.text
    return client, path, closed.json()


def test_reopen_reprice_adjust_review_reclose(fixture):
    owner, path, closed = setup(fixture)
    alice = fixture["clients"]["alice"]
    data = dict(version=closed["version"], reason=WHY)
    assert post(alice, path + "/reopen", data).status_code == 403
    assert post(owner, path + "/reopen", dict(data, reason=" ")).status_code == 422
    sent = post(
        owner,
        "/payroll/deliveries/send",
        dict(
            month="2025-01",
            deadline=(m.now() + timedelta(days=1)).isoformat(),
            reminder_minutes=60,
            note=WHY,
        ),
    )
    assert sent.json()["sent"] == 1
    with ThreadPoolExecutor(max_workers=2) as pool:
        attempts = list(
            pool.map(lambda _: post(owner, path + "/reopen", data), range(2))
        )
    assert sorted(x.status_code for x in attempts) == [200, 409], [
        x.text for x in attempts
    ]
    draft = next(x.json() for x in attempts if x.status_code == 200)
    assert draft["reopened"] and draft["status"] == "draft"
    assert alice.get("/api/v1/payroll/deliveries").json() == []
    assert alice.get("/api/v1/payroll?month=2025-01").json()["items"] == []
    assert alice.get("/api/v1" + path + "/revisions").status_code == 403
    history = owner.get("/api/v1" + path + "/revisions").json()
    assert history["history"][0]["total_vnd"] == 120000
    (rate,) = owner.get(
        "/api/v1/payroll/rates?employee_id=" + draft["employee_id"]
    ).json()
    assert not rate["locked"]
    assert (
        post(
            owner,
            f"/payroll/rates/{rate['id']}/revise",
            dict(
                employee_id=draft["employee_id"],
                effective_day=rate["effective_day"],
                hourly_vnd=40000,
                reason=WHY,
            ),
        ).status_code
        == 200
    )

    def row():
        return owner.get("/api/v1/payroll?month=2025-01").json()["items"][0]

    current = row()
    assert current["total_vnd"] == 160000
    work = history["work"][0]
    hours = dict(
        version=current["version"],
        start_at="2025-01-15T08:00:00+07:00",
        end_at="2025-01-15T13:00:00+07:00",
        reason=WHY,
    )
    url = path + "/work/" + work["id"]
    assert post(alice, url, hours).status_code == 403
    change = post(owner, url, hours)
    assert change.status_code == 201, change.text
    assert post(owner, url, hours).status_code == 409
    assert (
        post(owner, path + "/approve", dict(version=current["version"])).status_code
        == 409
    )
    assert row()["total_vnd"] == 160000
    decision = post(
        owner,
        f"/attendance/corrections/{change.json()['id']}/approve",
        dict(version=1, reason=WHY),
    )
    assert decision.status_code == 200, decision.text
    updated = row()
    assert updated["snapshot"]["seconds"] == 18000 and updated["total_vnd"] == 200000
    assert (
        post(owner, path + "/approve", dict(version=current["version"])).status_code
        == 409
    )
    assert (
        post(owner, path + "/approve", dict(version=updated["version"])).status_code
        == 200
    )
    assert row()["status"] == "approved"
    assert alice.get("/api/v1/payroll/deliveries").json() == []
    assert post(owner, path + "/reopen", data).status_code == 409
    with SessionLocal() as db:
        archived = db.scalar(select(m.PayrollRevision))
        assert archived.snapshot == closed["snapshot"]
        with pytest.raises(DBAPIError):
            db.delete(archived)
            db.flush()


def test_paid_slip_cannot_reopen(fixture):
    owner, path, closed = setup(fixture)
    payload = dict(
        amount_vnd=10000,
        method="cash",
        reference="PAY-001",
        reason=WHY,
        paid_at=m.now().isoformat(),
    )
    payment = post(owner, path + "/payments", payload, key="reopen-payment-test")
    assert payment.status_code in (200, 201), payment.text
    assert (
        post(
            owner, path + "/reopen", dict(version=closed["version"], reason=WHY)
        ).status_code
        == 409
    )
    assert not owner.get("/api/v1" + path + "/revisions").json()["history"]
