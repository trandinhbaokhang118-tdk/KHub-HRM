from concurrent.futures import ThreadPoolExecutor
from conftest import post
from test_payroll_reopen import setup, WHY
from test_payroll import approved_work
from backend.app import models as m


def paid(f):
    owner, path, closed = setup(f)
    payment = post(
        owner,
        path + "/payments",
        dict(
            amount_vnd=120000,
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
    assert (
        post(
            o, "/payroll/" + dest["id"] + "/approve", dict(version=dest["version"])
        ).status_code
        == 409
    )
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
