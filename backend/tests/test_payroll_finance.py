from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post
from test_incidents import proposed, act
from test_payroll import approved_work, add_rate, generate


def voucher(f, kind="credit", amount=10000, reference="CREDIT-1", **extra):
    response = post(
        f["clients"]["manager"],
        "/payroll/vouchers",
        {
            "employee_id": f["employees"][0],
            "month": "2025-01",
            "kind": kind,
            "amount_vnd": amount,
            "reference": reference,
            "reason": "Căn cứ chứng từ được đối chiếu độc lập",
            **extra,
        },
        key="key-" + reference,
    )
    assert response.status_code == 201, response.text
    return response.json()


def decide(f, row, action="approve", who="manager", **checks):
    return post(
        f["clients"][who],
        f"/payroll/vouchers/{row['id']}/{action}",
        {
            "version": row["version"],
            "reason": "Đã đối chiếu căn cứ và số tiền của phiếu",
            **checks,
        },
    )


def setup(f):
    approved_work(f)
    add_rate(f)


def assessment(f, reference="KPI-1"):
    response = post(
        f["clients"]["manager"],
        "/payroll/kpi",
        {
            "employee_id": f["employees"][0],
            "month": "2025-01",
            "reference": reference,
            "criteria": [
                {"name": "Checklist", "target": "10", "actual": "8", "weight": "60"},
                {"name": "Đúng hạn", "target": "5", "actual": "5", "weight": "40"},
            ],
        },
        key="key-" + reference,
    )
    assert response.status_code == 201, response.text
    assert response.json()["score_bps"] == 8800
    return response.json()


def test_credit_pending_stale_close_idempotency_and_immutability(fixture):
    setup(fixture)
    owner = fixture["clients"]["manager"]
    base = generate(fixture)
    credit = voucher(fixture)
    duplicate = post(
        owner,
        "/payroll/vouchers",
        {
            "employee_id": fixture["employees"][1],
            "month": "2025-01",
            "kind": "credit",
            "amount_vnd": 20000,
            "reference": "CREDIT-1",
            "reason": "Căn cứ chứng từ được đối chiếu độc lập",
        },
        key="duplicate-reference",
    )
    assert duplicate.status_code == 409, duplicate.text
    assert "Mã chứng từ đã được dùng" in duplicate.json()["message"]
    assert (
        post(
            owner, f"/payroll/{base['id']}/approve", {"version": base["version"]}
        ).status_code
        == 409
    )
    approved = decide(fixture, credit)
    assert approved.status_code == 200, approved.text
    assert (
        post(
            owner, f"/payroll/{base['id']}/approve", {"version": base["version"]}
        ).status_code
        == 409
    )
    refreshed = generate(fixture, version=base["version"])
    assert refreshed["total_vnd"] == 40000
    assert refreshed["snapshot"]["base_vnd"] == 30000
    assert refreshed["snapshot"]["credits_vnd"] == 10000
    assert (
        post(
            owner, f"/payroll/{base['id']}/approve", {"version": refreshed["version"]}
        ).status_code
        == 200
    )
    replay = voucher(fixture)
    assert replay["id"] == credit["id"] and replay["status"] == "approved"
    assert decide(fixture, approved.json(), "void").status_code == 409
    assert (
        post(
            owner,
            "/payroll/vouchers",
            {
                "employee_id": fixture["employees"][0],
                "month": "2025-01",
                "kind": "credit",
                "amount_vnd": 1,
                "reference": "CLOSED",
                "reason": "Không thêm vào tháng đã chốt",
            },
            key="key-closed",
        ).status_code
        == 409
    )
    with pytest.raises(DBAPIError), SessionLocal.begin() as db:
        db.execute(
            text("UPDATE payroll_vouchers SET amount_vnd=1 WHERE id=:id"),
            {"id": credit["id"]},
        )
    with pytest.raises(DBAPIError), SessionLocal.begin() as db:
        db.execute(
            text("DELETE FROM payroll_vouchers WHERE id=:id"), {"id": credit["id"]}
        )


def test_confirmed_insurance_kpi_bonus_and_limited_material_recovery(fixture):
    setup(fixture)
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    credit = voucher(fixture)
    assert decide(fixture, credit).status_code == 200
    insurance = voucher(
        fixture,
        "insurance",
        0,
        "INSURANCE-1",
        social_employee_vnd=1000,
        employer_vnd=2000,
    )
    assert decide(fixture, insurance).status_code == 422
    assert decide(fixture, insurance, statutory_checked=True).status_code == 200
    kpi = assessment(fixture)
    approved = post(
        owner,
        f"/payroll/kpi/{kpi['id']}/approve",
        {"version": 1, "reason": "Đã kiểm tra chỉ tiêu theo bằng chứng"},
    )
    assert approved.status_code == 200
    bonus = voucher(fixture, "performance", 5000, "BONUS-1", assessment_id=kpi["id"])
    assert decide(fixture, bonus).status_code == 200
    incident = proposed(fixture)
    resolved = act(fixture, incident, "accept", "alice").json()
    too_high = voucher(fixture, "debit", 9000, "DEBIT-HIGH", incident_id=resolved["id"])
    assert decide(fixture, too_high).status_code == 409
    assert decide(fixture, too_high, "accept", who="bob").status_code == 404
    ack = decide(fixture, too_high, "accept", who="alice")
    assert ack.status_code == 200
    assert decide(fixture, ack.json(), legal_basis_checked=True).status_code == 409
    assert decide(fixture, ack.json(), "void").status_code == 200
    debit = voucher(fixture, "debit", 8700, "DEBIT-VALID", incident_id=resolved["id"])
    ack = decide(fixture, debit, "accept", who="alice").json()
    assert decide(fixture, ack, who="alice").status_code == 403
    assert decide(fixture, ack).status_code == 422
    final_debit = decide(fixture, ack, legal_basis_checked=True)
    assert final_debit.status_code == 200, final_debit.text
    assert (
        post(
            owner,
            f"/incidents/{resolved['id']}/collections",
            {"amount_vnd": 41400, "reference": "TOO-MUCH"},
        ).status_code
        == 409
    )
    assert (
        post(
            owner,
            f"/incidents/{resolved['id']}/collections",
            {"amount_vnd": 41300, "reference": "CASH-BALANCE"},
        ).status_code
        == 201
    )
    payroll = generate(fixture)
    assert payroll["total_vnd"] == 35300
    assert payroll["snapshot"]["deductions_vnd"] == 8700
    assert payroll["snapshot"]["employer_insurance_vnd"] == 2000
    assert (
        post(
            owner, f"/payroll/{payroll['id']}/approve", {"version": payroll["version"]}
        ).status_code
        == 200
    )
    assert (
        alice.get("/api/v1/payroll?month=2025-01").json()["items"][0]["total_vnd"]
        == 35300
    )
    assert owner.get("/api/v1/payroll/outstanding?month=2025-01").json()["total"] == 1
    outstanding = owner.get(
        "/api/v1/payroll/outstanding", params={"month": "2025-01"}
    ).json()["items"][0]
    assert (
        owner.get(
            "/api/v1/payroll/outstanding",
            params={"month": "2025-01", "q": outstanding["name"]},
        ).json()["total"]
        == 1
    )
    assert (
        owner.get(
            "/api/v1/payroll/outstanding", params={"month": "2025-01", "q": "%"}
        ).json()["total"]
        == 0
    )


def test_recovery_approval_races_cash_collection_without_double_recovery(fixture):
    setup(fixture)
    insurance = voucher(fixture, "insurance", 0, "INS-ZERO")
    assert decide(fixture, insurance, statutory_checked=True).status_code == 200
    incident = act(fixture, proposed(fixture), "accept", "alice").json()
    debit = voucher(fixture, "debit", 5000, "DEBIT-RACE", incident_id=incident["id"])
    ack = decide(fixture, debit, "accept", who="alice").json()

    def cash():
        return post(
            fixture["clients"]["manager"],
            f"/incidents/{incident['id']}/collections",
            {"amount_vnd": 50000, "reference": "CASH-RACE"},
        ).status_code

    def deduction():
        return decide(fixture, ack, legal_basis_checked=True).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        cash_job, deduction_job = pool.submit(cash), pool.submit(deduction)
        outcomes = (cash_job.result(), deduction_job.result())
    assert outcomes in [(201, 409), (409, 200)]


def test_financial_privacy_numeric_validation_and_bonus_without_hours(fixture):
    owner, alice, bob = [
        fixture["clients"][name] for name in ("manager", "alice", "bob")
    ]
    row = voucher(fixture)
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(lambda _: decide(fixture, row).status_code, (0, 1))) == [
            200,
            409,
        ]
    assert generate(fixture, version=0)["total_vnd"] == 10000
    assert alice.get("/api/v1/payroll/vouchers?month=2025-01").json()["total"] == 1
    assert bob.get("/api/v1/payroll/vouchers?month=2025-01").json()["total"] == 0
    assert alice.get("/api/v1/payroll/company?month=2025-01").status_code == 403
    assert alice.get("/api/v1/payroll/outstanding?month=2025-01").status_code == 403
    assert post(alice, "/payroll/kpi", {}).status_code in (403, 422)
    for amount in (True, 1.5, 1000000000001):
        assert (
            post(
                owner,
                "/payroll/vouchers",
                {
                    "employee_id": fixture["employees"][0],
                    "month": "2025-01",
                    "kind": "credit",
                    "amount_vnd": amount,
                    "reference": "BAD-INPUT",
                    "reason": "Không chấp nhận đầu vào tiền không hợp lệ",
                },
            ).status_code
            == 422
        )
    assert (
        post(
            owner,
            "/payroll/vouchers",
            {
                "employee_id": fixture["employees"][0],
                "month": "2025-01",
                "kind": "fine",
                "amount_vnd": 1000,
                "reference": "FINE",
                "reason": "Không có loại phạt tiền trong payroll",
            },
        ).status_code
        == 422
    )
    bad_kpi = {
        "employee_id": fixture["employees"][0],
        "month": "2025-01",
        "reference": "BAD-WEIGHT",
        "criteria": [
            {"name": "Test", "target": "1", "actual": "1", "weight": "99.9999"}
        ],
    }
    assert post(owner, "/payroll/kpi", bad_kpi).status_code == 422


def test_company_aggregate_only_owned_active_branches_in_current_business(fixture):
    owner = fixture["clients"]["manager"]
    setup(fixture)
    first = generate(fixture)
    assert (
        post(
            owner, f"/payroll/{first['id']}/approve", {"version": first["version"]}
        ).status_code
        == 200
    )
    second = post(owner, "/branches", {"name": "Second branch", "address": "Test"})
    assert second.status_code == 201
    with SessionLocal.begin() as db:
        employee = m.Employee(
            branch_id=second.json()["id"], code="SECOND", name="Second employee"
        )
        db.add(employee)
        db.flush()
        payroll = m.Payroll(
            branch_id=second.json()["id"],
            employee_id=employee.id,
            month="2025-01",
            status="approved",
            total_vnd=40000,
            snapshot={},
            created_by=fixture["users"][0],
            approved_by=fixture["users"][0],
            approved_at=m.now(),
        )
        db.add(payroll)
        db.flush()
        db.add(
            m.PayrollPayment(
                payroll_id=payroll.id,
                amount_vnd=10000,
                method="cash",
                reference="COMPANY-PAYMENT",
                reason="Ghi nhận đã trả bằng tiền mặt",
                idempotency_key="company-payment-key",
                recorded_by=fixture["users"][0],
                paid_at=m.now(),
            )
        )
        foreign = m.Branch(
            name="Foreign not owned",
            organization_id=db.get(m.Branch, fixture["branch"]).organization_id,
        )
        db.add(foreign)
        db.flush()
    report = owner.get("/api/v1/payroll/company?month=2025-01")
    assert report.status_code == 200, report.text
    body = report.json()
    assert (
        body["approved_vnd"] == 70000
        and body["paid_vnd"] == 10000
        and body["remaining_vnd"] == 60000
    )
    assert {row["name"] for row in body["items"]} == {"Test Coffee", "Second branch"}
    with SessionLocal.begin() as db:
        db.get(m.Branch, second.json()["id"]).active = False
    assert (
        owner.get("/api/v1/payroll/company?month=2025-01").json()["approved_vnd"]
        == 30000
    )
