from datetime import datetime
from sqlalchemy import select
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.salary_settings import HCM, scheduled, run_salary_jobs, transfer_note
from conftest import post
from test_owner_settings import put
from test_payroll import add_rate, approved_work
from test_payroll_delivery import ready


def test_salary_settings_permission_version_and_template(fixture):
    owner = fixture["clients"]["manager"]
    assert (
        put(fixture["clients"]["alice"], "salary", {"split": True}).status_code == 403
    )
    for bad in (
        {"start_day": 32},
        {"payment_note": "có dấu"},
        {"payment_note": "{bad}"},
        {"auto_send": 1},
        {"send_time": "24:00"},
        {"branch_id": "other"},
    ):
        assert put(owner, "salary", bad).status_code == 422
    body = {"split": True, "payment_note": "Luong {cycle_date} {emp_name}"}
    assert put(owner, "salary", body).status_code == 200
    assert put(owner, "salary", body).status_code == 409
    got = owner.get("/api/v1/owner-settings").json()["salary"]
    assert got["version"] == 1 and got["values"]["split"]
    assert (
        transfer_note(got["values"]["payment_note"], "2026-04", "Đỗ An")
        == "Luong thang 4 nam 2026 Do An"
    )
    assert scheduled(datetime(2024, 2, 1, tzinfo=HCM), 31, "10:15") == datetime(
        2024, 2, 29, 10, 15, tzinfo=HCM
    )


def test_salary_month_rounding_and_immutable_edges(fixture):
    owner = fixture["clients"]["manager"]
    approved_work(fixture)
    add_rate(fixture, rate=30150)
    assert (
        put(
            owner,
            "salary",
            {"start_day": 26, "round_salary": True, "taxable_night": False},
        ).status_code
        == 200
    )
    payload = dict(employee_id=fixture["employees"][0], month="2025-01", version=2)
    preview = post(owner, "/payroll/preview", payload).json()
    snapshot = preview["snapshot"]
    assert snapshot["seconds"] == 10800 and snapshot["total_vnd"] == 90000
    assert (
        snapshot["rounding_vnd"] == -450
        and snapshot["night_tax_classification"] == "exclude_for_review"
    )
    slip = post(
        owner, "/payroll/generate", {**payload, "fingerprint": preview["fingerprint"]}
    ).json()
    assert (
        post(
            owner, f"/payroll/{slip['id']}/approve", {"version": slip["version"]}
        ).status_code
        == 200
    )
    assert put(owner, "salary", {"start_day": 1}, 1).status_code == 200
    assert (
        post(owner, "/payroll/preview", {**payload, "month": "2025-02"}).status_code
        == 409
    )


def test_salary_send_once_confirm_before_due_no_receipt(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    assert (
        put(owner, "salary", {"auto_send": True, "auto_status": True}).status_code
        == 200
    )
    slip = ready(fixture)
    run_salary_jobs()
    run_salary_jobs()
    rows = alice.get("/api/v1/payroll/deliveries?month=2025-01").json()
    assert len(rows) == 1 and not rows[0]["payroll"]["payment_due"]
    assert (
        post(alice, f"/payroll/deliveries/{rows[0]['id']}/confirm", {}).status_code
        == 200
    )
    after = owner.get("/api/v1/payroll/deliveries?month=2025-01").json()[0]["payroll"]
    assert after["payment_due"] and after["paid_vnd"] == 0
    with SessionLocal() as db:
        assert not db.scalar(
            select(m.PayrollPayment.id).where(m.PayrollPayment.payroll_id == slip["id"])
        )
