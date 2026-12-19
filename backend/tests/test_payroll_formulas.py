from uuid import uuid4
from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import select
from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from test_payroll import approved_work, add_rate

REASON = "Thỏa thuận công thức được đối chiếu độc lập"


def config(f, kind, data, day="2025-01-01", version=1):
    # Historical setup only: operational API correctly refuses backdated new policies.
    with SessionLocal.begin() as db:
        row = m.PayrollPolicy(
            branch_id=f["branch"],
            kind=kind,
            version=version,
            effective_day=day,
            active=True,
            config=data,
            reference="TEST-AGREEMENT",
            reason=REASON,
            created_by=f["users"][0],
            idempotency_key=str(uuid4()),
        )
        db.add(row)
        db.flush()
        return row.id


def preview(f, month="2025-01"):
    data = {"employee_id": f["employees"][0], "month": month, "version": 2}
    r = post(f["clients"]["manager"], "/payroll/preview", data)
    assert r.status_code == 200, r.text
    return r.json(), data


def test_monthly_standard_factor_overnight_and_confirm_race(fixture):
    f = fixture
    owner = f["clients"]["manager"]
    approved_work(f)
    r = post(
        owner,
        "/payroll/rates",
        {
            "employee_id": f["employees"][0],
            "effective_day": "2025-01-01",
            "monthly_vnd": 5200000,
            "reason": REASON,
        },
    )
    assert r.status_code == 201, r.text
    assert (
        post(
            owner,
            "/payroll/preview",
            {"employee_id": f["employees"][0], "month": "2025-01"},
        ).status_code
        == 409
    )
    config(
        f,
        "standard",
        {"days": "26", "hours": "8", "monthly_days": [None, "20"] + [None] * 10},
    )
    config(
        f,
        "factor",
        {"multiplier": "1.5", "agreement_reference": "TEST", "apply_on_payroll": True},
    )
    config(
        f,
        "union",
        {
            "amount_vnd": 10000,
            "agreement_reference": "TEST",
            "apply_on_payroll": True,
            "employee_ids": [f["employees"][0]],
        },
    )
    jan, data = preview(f)
    assert jan["snapshot"]["total_vnd"] == 37500
    assert jan["snapshot"]["employer_union_vnd"] == 10000
    assert jan["snapshot"]["days"][0]["monthly_vnd"] == 5200000
    assert jan["snapshot"]["days"][0]["standard_policy"]["version"] == 1
    feb, _ = preview(f, "2025-02")
    assert feb["snapshot"]["total_vnd"] == 97500
    assert post(owner, "/payroll/generate", data).status_code == 409
    config(
        f,
        "factor",
        {"multiplier": "2", "agreement_reference": "TEST", "apply_on_payroll": True},
        version=2,
    )
    assert (
        post(
            owner, "/payroll/generate", {**data, "fingerprint": jan["fingerprint"]}
        ).status_code
        == 409
    )
    fresh, _ = preview(f)
    payload = {**data, "fingerprint": fresh["fingerprint"]}
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(
            pool.map(lambda _: post(owner, "/payroll/generate", payload), range(2))
        )
    assert sorted(r.status_code for r in results) == [200, 409]
    item = next(r.json() for r in results if r.status_code == 200)
    assert item["total_vnd"] == 50000
    assert (
        post(
            owner, f"/payroll/{item['id']}/approve", {"version": item["version"]}
        ).status_code
        == 200
    )
    with SessionLocal() as db:
        assert sorted(db.scalars(select(m.Payroll.month))) == ["2025-01", "2025-02"]
    assert post(f["clients"]["bob"], "/payroll/preview", data).status_code == 403


def test_reference_configs_do_not_change_hourly_and_round_half_up(fixture):
    f = fixture
    approved_work(f, start="2025-01-01T00:00:00+07:00", end="2025-01-01T00:00:01+07:00")
    add_rate(f, rate=1800)
    config(
        f,
        "factor",
        {"multiplier": "5", "agreement_reference": "TEST", "apply_on_payroll": False},
    )
    config(f, "union", {"amount_vnd": 100000, "agreement_reference": "TEST"})
    result, _ = preview(f)
    assert result["snapshot"]["total_vnd"] == 1
    assert "employer_union_vnd" not in result["snapshot"]
    assert "factor_policy" not in result["snapshot"]["days"][0]
    invalid = post(
        f["clients"]["manager"],
        "/payroll/rates",
        {
            "employee_id": f["employees"][0],
            "effective_day": "2025-02-01",
            "hourly_vnd": 20000,
            "monthly_vnd": 5000000,
            "reason": REASON,
        },
    )
    assert invalid.status_code == 422


def test_monthly_raise_preserves_basis_and_union_requires_named_recipients(fixture):
    from test_payroll_policy import policy

    f = fixture
    owner = f["clients"]["manager"]
    r = post(
        owner,
        "/payroll/rates",
        {
            "employee_id": f["employees"][0],
            "effective_day": "2029-01-01",
            "monthly_vnd": 5000000,
            "reason": REASON,
        },
    )
    assert r.status_code == 201, r.text
    row, _ = policy(
        f,
        kind="raises",
        config={"percent": "10", "employee_ids": [f["employees"][0]]},
        day="2030-01-01",
    )
    proposal = owner.get(
        f"/api/v1/payroll-policies/{row['id']}/preview?month=2030-01"
    ).json()
    assert (
        proposal["items"][0]["basis"] == "monthly"
        and proposal["items"][0]["amount_vnd"] == 5500000
    )
    r = post(
        owner,
        f"/payroll-policies/{row['id']}/apply",
        {"version": 1, "month": "2030-01", "fingerprint": proposal["fingerprint"]},
    )
    assert r.status_code == 200, r.text
    with SessionLocal() as db:
        rate = db.get(m.WageRate, r.json()["results"][0]["id"])
        assert rate.monthly_vnd == 5500000 and rate.hourly_vnd is None
    bad = post(
        owner,
        "/payroll-policies",
        {
            "kind": "union",
            "expected_version": 0,
            "effective_day": "2030-01-01",
            "active": True,
            "config": {
                "amount_vnd": 10000,
                "agreement_reference": "TEST",
                "apply_on_payroll": True,
            },
            "reference": "TEST",
            "reason": REASON,
        },
    )
    assert bad.status_code == 422
