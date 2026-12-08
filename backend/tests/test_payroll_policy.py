from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import DBAPIError

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post
from test_payroll import add_rate


def policy(
    f,
    kind="allowance",
    config=None,
    day="2030-01-01",
    expected=0,
    key=None,
    active=True,
):
    data = {
        "kind": kind,
        "expected_version": expected,
        "effective_day": day,
        "active": active,
        "config": config or {"amount_vnd": 10000, "employee_ids": [f["employees"][0]]},
        "reference": "POLICY-TEST",
        "reason": "Thỏa thuận cấu hình được chủ cơ sở xác nhận",
    }
    response = post(f["clients"]["manager"], "/payroll-policies", data, key=key)
    assert response.status_code == 201, response.text
    return response.json(), data


def test_policy_versions_effective_idempotency_and_guard(fixture):
    f = fixture
    key = str(uuid4())
    row, data = policy(f, key=key, day="2030-01-15")
    owner = f["clients"]["manager"]
    assert post(owner, "/payroll-policies", data, key=key).json()["id"] == row["id"]
    assert (
        post(
            owner,
            "/payroll-policies",
            {**data, "reason": "Một căn cứ khác không được ghi đè"},
            key=key,
        ).status_code
        == 409
    )
    assert (
        owner.get(
            f"/api/v1/payroll-policies/{row['id']}/preview?month=2030-01"
        ).status_code
        == 409
    )
    assert post(owner, "/payroll-policies", data).status_code == 409
    newer, _ = policy(f, expected=1, day="2030-02-01", active=False)
    assert newer["version"] == 2
    assert (
        owner.get(
            f"/api/v1/payroll-policies/{newer['id']}/preview?month=2030-02"
        ).status_code
        == 409
    )
    assert (
        owner.get(
            f"/api/v1/payroll-policies/{row['id']}/preview?month=2030-02"
        ).status_code
        == 409
    )
    for field, value in [
        ("effective_day", "2020-01-01"),
        ("config", {"amount_vnd": True, "employee_ids": f["employees"]}),
    ]:
        assert (
            post(
                owner,
                "/payroll-policies",
                {**data, "expected_version": 2, field: value},
            ).status_code
            == 422
        )
    assert (
        f["clients"]["alice"].get("/api/v1/payroll-policies?kind=allowance").status_code
        == 403
    )
    with SessionLocal() as db:
        with pytest.raises(DBAPIError):
            db.execute(
                text("UPDATE payroll_policies SET active=false WHERE id=:id"),
                {"id": row["id"]},
            )
            db.commit()
        db.rollback()


def test_allowance_preview_atomic_race_replay_and_stale(fixture):
    f = fixture
    row, _ = policy(f)
    owner = f["clients"]["manager"]
    url = f"/api/v1/payroll-policies/{row['id']}"
    preview = owner.get(url + "/preview?month=2030-01").json()
    assert preview["items"][0]["amount_vnd"] == 10000
    payload = {
        "version": row["version"],
        "month": "2030-01",
        "fingerprint": preview["fingerprint"],
    }
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(
            pool.map(lambda _: owner.post(url + "/apply", json=payload), range(2))
        )
    assert [r.status_code for r in responses] == [200, 200]
    assert sorted(r.json()["replayed"] for r in responses) == [False, True]
    with SessionLocal() as db:
        vouchers = db.scalars(select(m.PayrollVoucher)).all()
        assert len(vouchers) == 1 and vouchers[0].status == "draft"
        assert (
            db.scalar(select(m.PayrollPolicyExecution)).results[0]["id"]
            == vouchers[0].id
        )
    next_preview = owner.get(url + "/preview?month=2030-02").json()
    with SessionLocal.begin() as db:
        db.get(m.Employee, f["employees"][0]).name = "Tên đã cập nhật"
    stale = owner.post(
        url + "/apply",
        json={
            **payload,
            "month": "2030-02",
            "fingerprint": next_preview["fingerprint"],
        },
    )
    assert stale.status_code == 409
    with SessionLocal.begin() as db:
        db.get(m.Employee, f["employees"][0]).active = False
    assert owner.get(url + "/preview?month=2030-02").status_code == 409


def test_raise_proposal_uses_effective_rate_and_requires_confirmation(fixture):
    f = fixture
    add_rate(f, day="2029-01-01", rate=30000)
    row, _ = policy(
        f, kind="raises", config={"percent": "10", "employee_ids": [f["employees"][0]]}
    )
    owner = f["clients"]["manager"]
    url = f"/api/v1/payroll-policies/{row['id']}"
    preview = owner.get(url + "/preview?month=2030-01").json()
    assert preview["items"][0]["before"] == 30000
    assert preview["items"][0]["amount_vnd"] == 33000
    with SessionLocal() as db:
        assert len(db.scalars(select(m.WageRate)).all()) == 1
    response = owner.post(
        url + "/apply",
        json={"version": 1, "month": "2030-01", "fingerprint": preview["fingerprint"]},
    )
    assert response.status_code == 200, response.text
    with SessionLocal() as db:
        rates = db.scalars(select(m.WageRate).order_by(m.WageRate.effective_day)).all()
        assert rates[1].hourly_vnd == 33000
    assert owner.get(url + "/preview?month=2030-02").status_code == 409


def test_policy_safe_kinds_and_cross_scope(fixture):
    f = fixture
    owner = f["clients"]["manager"]
    configs = {
        "fines": {"handling": "incident_only"},
        "hold": {"handling": "outstanding_only"},
        "union": {"amount_vnd": 10000, "agreement_reference": "Đối chiếu thỏa thuận"},
        "standard": {"days": "26", "hours": "8"},
        "factor": {"multiplier": "1.2", "agreement_reference": "Thỏa thuận tham chiếu"},
        "budget": {"amount_vnd": 1000000},
        "staffing": {"targets": [{"position": "Phục vụ", "headcount": 2}]},
    }
    for kind, config in configs.items():
        row, _ = policy(f, kind=kind, config=config)
        assert (
            owner.get(
                f"/api/v1/payroll-policies/{row['id']}/preview?month=2030-01"
            ).status_code
            == 409
        )
    fund = owner.get("/api/v1/hr-reports/fund?month=2030-01").json()
    assert fund["totals"]["Mục tiêu quỹ VND"] == 1000000
    assert fund["totals"]["Chênh nghĩa vụ so mục tiêu VND"] == -1000000
    staffing = owner.get("/api/v1/hr-reports/staffing?month=2030-01").json()
    assert any("Phục vụ: hiện tại 0/2" in note for note in staffing["notes"])
    data = {
        "kind": "fines",
        "expected_version": 1,
        "effective_day": "2030-01-01",
        "active": True,
        "config": {"handling": "incident_only", "amount_vnd": 10000},
        "reference": "NO-FINE",
        "reason": "Không được chấp nhận tiền phạt kỷ luật",
    }
    assert post(owner, "/payroll-policies", data).status_code == 422
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Foreign")
        db.add(branch)
        db.flush()
        user = m.User(
            branch_id=branch.id,
            login="foreign-policy",
            password_hash="unused",
            role="employee",
            name="Foreign",
        )
        db.add(user)
        db.flush()
        emp = m.Employee(
            branch_id=branch.id, user_id=user.id, code="foreign", name="Foreign"
        )
        db.add(emp)
        db.flush()
        eid = emp.id
    data.update(
        kind="allowance",
        expected_version=0,
        config={"amount_vnd": 1000, "employee_ids": [eid]},
    )
    assert post(owner, "/payroll-policies", data).status_code == 404


def test_history_filters_before_pagination(fixture):
    first, _ = policy(fixture, active=False)
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        original = db.get(m.PayrollPolicy, first["id"])
        for version in range(2, 32):
            db.add(
                m.PayrollPolicy(
                    branch_id=original.branch_id,
                    kind=original.kind,
                    version=version,
                    effective_day=original.effective_day,
                    active=True,
                    config={},
                    reference=f"NEW-{version}",
                    reason="New configuration version",
                    created_by=original.created_by,
                    idempotency_key=str(uuid4()),
                )
            )

    url = "/api/v1/payroll-policies?kind=allowance"
    response = owner.get(url)
    assert response.status_code == 200, response.text
    assert response.json()["has_more"] is True
    assert all(row["id"] != first["id"] for row in response.json()["items"])
    for term in (first["reference"], first["reason"], first["recipients"][0]["name"]):
        response = owner.get(
            url, params={"kind": "allowance", "q": term, "active": "false"}
        )
        assert response.status_code == 200, response.text
        history = response.json()
        assert [row["id"] for row in history["items"]] == [first["id"]]
        assert history["has_more"] is False
        assert history["latest"]["version"] == 31
    empty = owner.get(url, params={"kind": "allowance", "q": "NO-SUCH-POLICY"}).json()
    assert empty["items"] == []
    assert empty["latest"]["version"] == 31


def test_standard_months_are_validated_and_legacy_payload_replays(fixture):
    owner = fixture["clients"]["manager"]
    key = str(uuid4())
    config = {"days": "26", "hours": "8"}
    old, payload = policy(fixture, kind="standard", config=config, key=key)
    assert old["config"] == config
    assert post(owner, "/payroll-policies", payload, key=key).json()["id"] == old["id"]
    for monthly_days in (["20"], ["32"] + [None] * 11, ["20.001"] + [None] * 11):
        invalid = {
            **payload,
            "expected_version": 1,
            "config": {**config, "monthly_days": monthly_days},
        }
        assert post(owner, "/payroll-policies", invalid).status_code == 422
    monthly_days = [None, "20.5"] + [None] * 10
    new, _ = policy(
        fixture,
        kind="standard",
        config={**config, "monthly_days": monthly_days},
        expected=1,
    )
    assert new["config"]["monthly_days"] == monthly_days
    history = owner.get("/api/v1/payroll-policies?kind=standard").json()
    assert [row["id"] for row in history["items"]] == [new["id"], old["id"]]
