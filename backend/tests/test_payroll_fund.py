from backend.app import models as m
from backend.app.db import SessionLocal


def test_fund_scope_cycles_version_and_permissions(fixture):
    owner = fixture["clients"]["manager"]
    employee = fixture["clients"]["alice"]
    with SessionLocal() as db:
        user = db.get(m.User, fixture["users"][0])
        bid = user.branch_id
    body = {
        "version": 0,
        "scope": "branch",
        "branch_ids": [bid],
        "cycle": "weekly",
        "month": None,
        "amount_vnd": 1000000,
        "note": "Test budget",
    }
    assert (
        employee.get("/api/v1/payroll-policies/fund/configuration").status_code == 403
    )
    assert (
        employee.put(
            "/api/v1/payroll-policies/fund/configuration", json=body
        ).status_code
        == 403
    )
    assert (
        owner.put(
            "/api/v1/payroll-policies/fund/configuration",
            json={**body, "branch_ids": ["foreign"]},
        ).status_code
        == 403
    )
    result = owner.put("/api/v1/payroll-policies/fund/configuration", json=body)
    assert result.status_code == 200, result.text
    assert result.json()["data"]["cycle"] == "weekly"
    assert (
        owner.put("/api/v1/payroll-policies/fund/configuration", json=body).status_code
        == 409
    )
    assert (
        owner.put(
            "/api/v1/payroll-policies/fund/configuration",
            json={**body, "version": 1, "cycle": "specific_month"},
        ).status_code
        == 422
    )
    assert (
        owner.put(
            "/api/v1/payroll-policies/fund/configuration",
            json={**body, "version": 1, "cycle": "monthly", "amount_vnd": -1},
        ).status_code
        == 422
    )
    for version, cycle in enumerate(["monthly", "yearly", "specific_month"], start=1):
        result = owner.put(
            "/api/v1/payroll-policies/fund/configuration",
            json={
                **body,
                "version": version,
                "scope": "company",
                "cycle": cycle,
                "month": "2026-12" if cycle == "specific_month" else None,
            },
        )
        assert result.status_code == 200, result.text
    assert (
        owner.get("/api/v1/payroll-policies/fund/configuration").json()["version"] == 4
    )
