from concurrent.futures import ThreadPoolExecutor
from conftest import post
from test_payroll_reopen import setup, WHY
from test_payroll import approved_work
from backend.app import models as m


def paid(f, amount=120000):
    owner, path, closed = setup(f)
    payment = post(
        owner,
        path + "/payments",
        dict(
            amount_vnd=amount,
            method="cash",
            reference="CP-001",
            reason=WHY,
            paid_at=m.now().isoformat(),
        ),
        key="paid-adjustment-test",
    )
    assert payment.status_code in (200, 201), payment.text
    return (
        owner,
        path + "/adjust-paid",
        dict(day="2025-01-15", rate=40000, seconds=14400, reason=WHY),
    )


def slip(owner, month="02"):
    return owner.get("/api/v1/payroll?month=2025-" + month).json()["items"][0]


def test_paid_deltas(fixture):
    o, url, d = paid(fixture)
    assert post(fixture["clients"]["alice"], url, d).status_code == 403
    preview = post(o, url, d)
    assert preview.status_code == 200, preview.text
    assert preview.json()["delta_vnd"] == 40000
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(
            pool.map(
                lambda _: post(o, url, dict(d, token=preview.json()["token"])), range(2)
            )
        )
    assert sorted(r.status_code for r in responses) == [200, 409], [
        r.text for r in responses
    ]
    assert slip(o)["total_vnd"] == 40000
    d.update(seconds=7200)
    estimate = post(o, url, d).json()
    assert estimate["delta_vnd"] == -80000
    d.update(token=estimate["token"])
    assert post(o, url, d).status_code == 422
    d.update(approve_hours=True)
    assert post(o, url, d).status_code == 422
    d.update(agreement="Biên bản số 01")
    saved = post(o, url, d)
    assert saved.status_code == 200, saved.text
    assert saved.json()["warning"]
    dest = slip(o)
    assert dest["total_vnd"] == 0
    assert dest["snapshot"]["recovery_vnd"] == 40000
    assert dest["snapshot"]["recovery_left_vnd"] == 40000
    assert not dest["snapshot"].get("work_sync_error")
    approved_work(fixture, "2025-02-02T08:00:00+07:00", "2025-02-02T12:00:00+07:00")
    dest = slip(o)
    assert dest["total_vnd"] == 80000 and len(dest["snapshot"]["carry"]) == 2
    assert (
        post(
            o, "/payroll/" + dest["id"] + "/approve", dict(version=dest["version"])
        ).status_code
        == 200
    )
    original = slip(o, "01")
    assert original["total_vnd"] == original["paid_vnd"] == 120000
    assert len(original["paid_changes"]) == 2
    d.pop("token")
    d.update(rate=50000)
    next_change = post(o, url, d).json()
    assert next_change["delta_vnd"] == 20000 and next_change["target"] == "2025-03"
    assert post(o, url, dict(d, token=next_change["token"])).status_code == 200
    assert slip(o, "03")["total_vnd"] == 20000
    assert slip(o)["total_vnd"] == 80000


def test_payment_preserved(fixture):
    o, url, d = paid(fixture)
    path = url.split("/adjust-paid")[0]
    pay = o.get("/api/v1" + path + "/payments").json()[0]
    assert post(o, url, dict(d, day="2025-01-03")).status_code == 422
    token = post(o, url, d).json()["token"]
    assert post(o, url, dict(d, rate=50000, token=token)).status_code == 409
    assert post(o, url, dict(d, token=token)).status_code == 200
    assert (
        post(
            o, "/payroll/payments/" + pay["id"] + "/cancel", dict(reason=WHY)
        ).status_code
        == 409
    )
    assert slip(o, "01")["paid_vnd"] == 120000


def test_frozen_rate_calculation():
    from backend.app.payroll import corrected_amount

    row = dict(
        day="2025-01-01",
        monthly_vnd=5200000,
        standard_policy={"config": {"days": "26", "hours": "8"}},
        factor_policy={"config": {"multiplier": "2"}},
        overtime_segments=[{"seconds": 3600, "percent": "150"}],
    )
    assert corrected_amount(row, 5200000, 7200) == 87500


def remainder(o, url, amount, ref):
    return post(
        o,
        url.replace("adjust-paid", "payments"),
        dict(
            amount_vnd=amount,
            method="cash",
            reference=ref,
            reason=WHY,
            paid_at=m.now().isoformat(),
        ),
        key="payment-" + ref,
    )


def commit_change(o, url, d):
    preview = post(o, url, d)
    assert preview.status_code == 200, preview.text
    change = post(o, url, dict(d, token=preview.json()["token"]))
    assert change.status_code == 200, change.text
    return change.json()


def test_partial_rate_and_payment_limit(fixture):
    o, url, d = paid(fixture, 50000)
    assert post(fixture["clients"]["alice"], url, d).status_code == 403
    result = commit_change(o, url, d)
    assert result["remaining_vnd"] == 110000 and result["delta_vnd"] == 0
    current = slip(o, "01")
    assert current["original_vnd"] == 120000 and current["total_vnd"] == 160000
    assert current["paid_vnd"] == 50000 and current["remaining_vnd"] == 110000
    assert o.get("/api/v1/payroll?month=2025-02").json()["total"] == 0
    assert remainder(o, url, 110001, "OVER").status_code == 409
    assert remainder(o, url, 110000, "FINAL").status_code == 201
    assert slip(o, "01")["remaining_vnd"] == 0
    assert o.get("/api/v1/payroll/outstanding?month=2025-01").json()["total"] == 0
    # Full payment after a partial correction still carries only the new difference.
    assert commit_change(o, url, dict(d, rate=45000))["delta_vnd"] == 20000
    assert slip(o, "02")["total_vnd"] == 20000


def test_partial_overpayment(fixture):
    o, url, d = paid(fixture, 80000)
    d.update(rate=30000, seconds=10800, approve_hours=True)
    assert commit_change(o, url, d)["remaining_vnd"] == 10000
    assert remainder(o, url, 10001, "LIMIT").status_code == 409
    d.update(seconds=7200)
    estimate = post(o, url, d).json()
    assert estimate["delta_vnd"] == -20000 and estimate["remaining_vnd"] == 0
    confirm = dict(d, token=estimate["token"])
    assert post(o, url, confirm).status_code == 422
    confirm["agreement"] = "Biên bản xác nhận"
    with ThreadPoolExecutor(max_workers=2) as pool:
        replies = list(pool.map(lambda _: post(o, url, confirm), range(2)))
    assert sorted(r.status_code for r in replies) == [200, 409]
    assert slip(o, "01")["remaining_vnd"] == 0
    assert slip(o, "01")["paid_vnd"] == 80000
    assert slip(o, "02")["snapshot"]["carry_vnd"] == 0
    assert slip(o, "02")["snapshot"]["recovery_left_vnd"] == 20000
    assert remainder(o, url, 1, "BLOCK").status_code == 409
    approved_work(fixture, "2025-02-02T08:00:00+07:00", "2025-02-02T12:00:00+07:00")
    assert slip(o)["total_vnd"] == 100000


def test_partial_stale_and_exact(fixture):
    o, url, d = paid(fixture, 70000)
    d.update(rate=20000)
    token = post(o, url, d).json()["token"]
    assert remainder(o, url, 10000, "SECOND").status_code == 201
    assert post(o, url, dict(d, token=token)).status_code == 409
    result = commit_change(o, url, d)
    assert result["remaining_vnd"] == result["delta_vnd"] == 0
    assert slip(o, "01")["total_vnd"] == 80000
    assert o.get("/api/v1/payroll?month=2025-02").json()["total"] == 0


def test_partial_db_rejects_stale_payment(fixture):
    import pytest
    from sqlalchemy import select
    from sqlalchemy.exc import IntegrityError
    from backend.app.db import SessionLocal

    o, url, d = paid(fixture, 70000)
    assert commit_change(o, url, dict(d, rate=20000))["remaining_vnd"] == 10000
    with SessionLocal() as db:
        payment = db.scalar(select(m.PayrollPayment))
        db.add(
            m.PayrollPayment(
                payroll_id=payment.payroll_id,
                amount_vnd=10001,
                method="cash",
                reference="STALE",
                reason=WHY,
                idempotency_key="stale-payment",
                recorded_by=payment.recorded_by,
                paid_at=m.now(),
            )
        )
        with pytest.raises(IntegrityError, match="cannot exceed outstanding"):
            db.flush()
    assert slip(o, "01")["remaining_vnd"] == 10000


def work_month(f, month, hours):
    approved_work(
        f,
        f"2025-{month}-03T08:00:00+07:00",
        f"2025-{month}-03T{8 + hours:02}:00:00+07:00",
    )


def close_month(o, month):
    draft = slip(o, month)
    result = post(
        o, "/payroll/" + draft["id"] + "/approve", dict(version=draft["version"])
    )
    assert result.status_code == 200, result.text
    return result.json()


def test_recovery_rolls_and_stops(fixture):
    o, url, d = paid(fixture)
    work_month(fixture, "03", 1)
    work_month(fixture, "04", 2)
    commit_change(
        o, url, dict(d, seconds=3600, rate=30000, approve_hours=True, agreement=WHY)
    )
    assert slip(o)["snapshot"]["recovery_left_vnd"] == 90000
    assert slip(o, "03")["snapshot"]["recovery_left_vnd"] == 60000
    assert slip(o, "04")["total_vnd"] == 0
    work_month(fixture, "02", 1)
    assert slip(o, "04")["total_vnd"] == 30000
    feb = slip(o)
    for _ in range(2):
        response = post(
            o,
            "/payroll/generate",
            dict(
                employee_id=feb["employee_id"],
                month=feb["month"],
                version=slip(o)["version"],
            ),
        )
        assert response.status_code in (200, 201), response.text
        assert slip(o)["snapshot"]["recovery_vnd"] == 30000
    feb = slip(o)
    with ThreadPoolExecutor(max_workers=2) as pool:
        replies = list(
            pool.map(
                lambda _: post(
                    o,
                    "/payroll/" + feb["id"] + "/approve",
                    dict(version=feb["version"]),
                ),
                range(2),
            )
        )
    assert sorted(x.status_code for x in replies) == [200, 409]
    close_month(o, "03")
    close_month(o, "04")
    feb = slip(o)
    opened = post(
        o, "/payroll/" + feb["id"] + "/reopen", dict(version=feb["version"], reason=WHY)
    )
    assert opened.status_code == 200, opened.text
    assert slip(o)["snapshot"]["recovery_vnd"] == 30000
    close_month(o, "02")
    assert (
        sum(slip(o, mo)["snapshot"]["recovery_vnd"] for mo in ["02", "03", "04"])
        == 90000
    )
    work_month(fixture, "05", 1)
    assert slip(o, "05")["total_vnd"] == 30000
    assert "carry" not in slip(o, "05")["snapshot"]


def test_recovery_missing_month_and_multiple_sources(fixture):
    o, url, d = paid(fixture, 90000)
    commit_change(o, url, dict(d, rate=10000, approve_hours=True, agreement=WHY))
    commit_change(o, url, dict(d, rate=5000, approve_hours=True, agreement=WHY))
    feb = close_month(o, "02")
    assert feb["snapshot"]["recovery_left_vnd"] == 70000
    work_month(fixture, "04", 2)
    april = close_month(o, "04")
    assert april["total_vnd"] == 0
    assert [x["applied_vnd"] for x in april["snapshot"]["carry"]] == [-50000, -10000]
    work_month(fixture, "05", 1)
    may = close_month(o, "05")
    assert may["snapshot"]["recovery_vnd"] == 10000
    assert may["total_vnd"] == 20000


def test_recovery_reprices_pending_months(fixture):
    from test_payroll import add_rate

    o, url, d = paid(fixture)
    commit_change(o, url, dict(d, rate=10000, agreement=WHY))
    work_month(fixture, "02", 1)
    work_month(fixture, "03", 2)
    assert slip(o, "03")["total_vnd"] == 10000
    add_rate(fixture, day="2025-02-01", rate=50000)
    assert slip(o, "02")["snapshot"]["recovery_left_vnd"] == 30000
    assert slip(o, "03")["total_vnd"] == 70000
    close_month(o, "03")
    assert slip(o, "02")["snapshot"]["recovery_left_vnd"] == 0
    close_month(o, "02")
    assert sum(slip(o, mo)["snapshot"]["recovery_vnd"] for mo in ("02", "03")) == 80000


def test_recovery_limit_shared_and_recomputed(fixture):
    from test_owner_settings import put

    o, url, d = paid(fixture, 90000)
    commit_change(o, url, dict(d, rate=10000, agreement=WHY))
    commit_change(o, url, dict(d, rate=5000, agreement=WHY))
    for mo in ["02", "03", "04"]:
        work_month(fixture, mo, 2)
    assert slip(o, "02")["total_vnd"] == 0
    assert slip(o, "04")["total_vnd"] == 60000
    config = dict(recovery_mode="percent", recovery_percent=25)
    assert put(fixture["clients"]["alice"], "salary", config).status_code == 403
    assert put(o, "salary", config).status_code == 200
    for mo in ["02", "03", "04"]:
        assert slip(o, mo)["total_vnd"] == 45000
    assert slip(o, "04")["snapshot"]["recovery_left_vnd"] == 25000
    feb = close_month(o, "02")
    fixed = dict(recovery_mode="fixed", recovery_fixed_vnd=40000)
    assert put(o, "salary", fixed).status_code == 409
    assert put(o, "salary", fixed, 1).status_code == 200
    assert slip(o, "02")["snapshot"] == feb["snapshot"]
    march = slip(o, "03")
    assert march["total_vnd"] == 20000
    assert [x["applied_vnd"] for x in march["snapshot"]["carry"]] == [-35000, -5000]
    assert slip(o, "04")["total_vnd"] == 45000
    assert put(o, "salary", fixed, 2).status_code == 200
    assert slip(o, "03")["snapshot"] == march["snapshot"]
    close_month(o, "03")
    close_month(o, "04")
    work_month(fixture, "05", 2)
    assert slip(o, "05")["total_vnd"] == 60000
    assert (
        sum(slip(o, mo)["snapshot"]["recovery_vnd"] for mo in ["02", "03", "04"])
        == 70000
    )


def test_recovery_limit_validation_and_rounding(fixture):
    from test_owner_settings import put
    from test_payroll import add_rate

    o, url, d = paid(fixture)
    for invalid in [
        dict(recovery_mode="other"),
        dict(recovery_percent=True),
        dict(recovery_percent=101),
        dict(recovery_percent=0),
        dict(recovery_fixed_vnd=-1),
        dict(recovery_fixed_vnd=0.5),
    ]:
        assert put(o, "salary", invalid).status_code == 422
    assert (
        put(o, "salary", dict(recovery_mode="percent", recovery_percent=33)).status_code
        == 200
    )
    commit_change(o, url, dict(d, rate=10000, agreement=WHY))
    assert slip(o)["snapshot"]["recovery_vnd"] == 0
    add_rate(fixture, day="2025-02-01", rate=30003)
    work_month(fixture, "02", 1)
    assert slip(o)["snapshot"]["recovery_vnd"] == 9900
    assert (
        put(
            o, "salary", dict(recovery_mode="fixed", recovery_fixed_vnd=90000), 1
        ).status_code
        == 200
    )
    assert slip(o)["total_vnd"] == 0
    assert slip(o)["snapshot"]["recovery_vnd"] == 30003
    assert put(o, "salary", dict(recovery_mode="all"), 2).status_code == 200
    assert "recovery_limit" not in slip(o)["snapshot"]


def test_personal_recovery_override_and_fallback(fixture):
    from test_owner_settings import put

    o, url, d = paid(fixture, 90000)
    eid, second = fixture["employees"][:2]
    commit_change(o, url, dict(d, rate=10000, agreement=WHY))
    commit_change(o, url, dict(d, rate=5000, agreement=WHY))
    work_month(fixture, "02", 2)
    work_month(fixture, "03", 2)
    settings = dict(
        recovery_mode="percent",
        recovery_percent=25,
        recovery_overrides={second: dict(mode="fixed", value=1000)},
    )
    assert put(o, "salary", settings).status_code == 200
    assert slip(o)["snapshot"]["recovery_vnd"] == 15000
    settings["recovery_overrides"][eid] = dict(mode="fixed", value=55000)
    with ThreadPoolExecutor(max_workers=2) as pool:
        writes = list(pool.map(lambda _: put(o, "salary", settings, 1), range(2)))
    assert sorted(x.status_code for x in writes) == [200, 409]
    feb = slip(o)
    assert feb["snapshot"]["recovery_limit"]["personal"]
    assert [x["applied_vnd"] for x in feb["snapshot"]["carry"]] == [-50000, -5000]
    assert slip(o, "03")["snapshot"]["recovery_vnd"] == 15000
    assert put(o, "salary", dict(recovery_percent=10), 2).status_code == 200
    assert slip(o)["version"] == feb["version"]
    feb = close_month(o, "02")
    assert (
        put(
            o,
            "salary",
            dict(recovery_overrides={eid: dict(mode="percent", value=20)}),
            3,
        ).status_code
        == 200
    )
    assert slip(o, "03")["snapshot"]["recovery_vnd"] == 12000
    assert put(o, "salary", dict(recovery_overrides={}), 4).status_code == 200
    march = slip(o, "03")
    assert march["snapshot"]["recovery_vnd"] == 6000
    assert not march["snapshot"]["recovery_limit"].get("personal")
    assert slip(o)["snapshot"] == feb["snapshot"]
    close_month(o, "03")
    work_month(fixture, "04", 2)
    close_month(o, "04")
    work_month(fixture, "05", 2)
    assert slip(o, "05")["snapshot"]["recovery_vnd"] == 3000
    assert (
        sum(slip(o, mo)["snapshot"]["recovery_vnd"] for mo in ["02", "03", "04", "05"])
        == 70000
    )
    work_month(fixture, "06", 2)
    assert "carry" not in slip(o, "06")["snapshot"]


def test_personal_recovery_scope(fixture):
    from test_owner_settings import put
    from backend.app.db import SessionLocal

    o = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    eid = fixture["employees"][0]
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Other test branch")
        db.add(branch)
        db.flush()
        other = m.Employee(name="Test", code="E001", branch_id=branch.id)
        db.add(other)
        db.flush()
        other_id = other.id
    roster = o.get("/api/v1/owner-settings/recovery-employees")
    assert roster.status_code == 200, roster.text
    assert {x["id"] for x in roster.json()} == set(fixture["employees"])
    assert alice.get("/api/v1/owner-settings/recovery-employees").status_code == 403
    for key, mode, value in [
        (other_id, "percent", 10),
        (eid, "percent", 101),
        (eid, "fixed", 0),
        (eid, "fixed", True),
        (eid, "invalid", 10),
    ]:
        assert (
            put(
                o,
                "salary",
                dict(recovery_overrides={key: dict(mode=mode, value=value)}),
            ).status_code
            == 422
        )
    assert (
        put(
            alice,
            "salary",
            dict(recovery_overrides={eid: dict(mode="percent", value=10)}),
        ).status_code
        == 403
    )
