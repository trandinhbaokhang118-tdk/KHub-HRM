from concurrent.futures import ThreadPoolExecutor
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select, text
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


def generate(fixture, month="2025-01", version=None):
    if version is None:
        slips = (
            fixture["clients"]["manager"]
            .get("/api/v1/payroll?month=" + month)
            .json()["items"]
        )
        version = next(
            (
                s["version"]
                for s in slips
                if s["employee_id"] == fixture["employees"][0]
            ),
            0,
        )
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
        post(
            alice, f"/payroll/{jan['id']}/approve", dict(version=jan["version"])
        ).status_code
        == 403
    )
    assert (
        post(
            owner, f"/payroll/{jan['id']}/approve", dict(version=jan["version"])
        ).status_code
        == 200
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
        post(
            owner, f"/payroll/{draft['id']}/approve", dict(version=draft["version"])
        ).status_code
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
        post(
            owner, f"/payroll/{draft['id']}/approve", dict(version=draft["version"])
        ).status_code
        == 409
    )
    updated = owner.get("/api/v1/payroll?month=2025-01").json()["items"][0]
    assert updated["version"] == draft["version"] + 1 and updated["total_vnd"] == 1801
    assert (
        post(
            owner, f"/payroll/{draft['id']}/approve", dict(version=draft["version"])
        ).status_code
        == 409
    )
    assert (
        post(
            owner, f"/payroll/{draft['id']}/approve", dict(version=updated["version"])
        ).status_code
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
        post(
            owner, f"/payroll/{item['id']}/approve", dict(version=item["version"])
        ).status_code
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


def test_calendar_revise_withdraw_and_sync_only_final_approval(fixture):
    owner = fixture["clients"]["manager"]
    eid = fixture["employees"][0]
    add_rate(fixture)
    approved_work(fixture)
    january = owner.get("/api/v1/payroll?month=2025-01").json()["items"][0]
    february = owner.get("/api/v1/payroll?month=2025-02").json()["items"][0]
    assert january["snapshot"]["seconds"] == 3600
    assert february["snapshot"]["seconds"] == 7200
    path = "/attendance-calendar"
    data = dict(
        employee_id=eid,
        week="2025-01-27",
        start_at="2025-01-31T20:00:00+07:00",
        end_at="2025-01-31T21:00:00+07:00",
        reason="Bổ sung công đã kiểm tra",
    )
    decision = dict(version=1, reason="Đã đối chiếu giờ thực tế")

    def pay(month):
        return owner.get("/api/v1/payroll?month=" + month).json()["items"][0]

    def approve(cid):
        return post(owner, f"/attendance/corrections/{cid}/approve", decision)

    initial = post(owner, path, data).json()["id"]
    assert post(owner, f"{path}/{initial}/remove", decision).status_code == 200
    assert approve(initial).status_code == 409
    assert pay("2025-01") == january
    original = post(owner, path, data).json()["id"]
    edited = post(
        owner,
        f"{path}/{original}/revise",
        dict(data, version=1, end_at="2025-01-31T22:00:00+07:00"),
    ).json()["id"]
    assert approve(original).status_code == 409
    assert pay("2025-01") == january
    inbox = owner.get(
        "/api/v1/approvals?category=attendance&correction_id=" + edited
    ).json()
    assert [item["id"] for item in inbox["items"]] == [edited]
    assert approve(edited).status_code == 200
    assert approve(edited).status_code == 409
    assert (
        post(owner, f"{path}/{edited}/remove", dict(decision, version=2)).status_code
        == 409
    )
    assert (
        post(owner, f"{path}/{edited}/revise", dict(data, version=2)).status_code == 409
    )
    updated = pay("2025-01")
    assert updated["version"] == 2
    assert updated["snapshot"]["seconds"] == 10800
    assert updated["total_vnd"] == 90000
    assert pay("2025-02") == february
    assert (
        post(owner, f"/payroll/{updated['id']}/approve", dict(version=2)).status_code
        == 200
    )
    assert post(owner, path, data).status_code == 409


def test_calendar_converted_overnight_updates_both_drafts(fixture):
    from test_owner_settings import put

    owner = fixture["clients"]["manager"]
    eid = fixture["employees"][0]
    add_rate(fixture)
    approved_work(fixture, "2025-01-30T08:00:00+07:00", "2025-01-30T09:00:00+07:00")
    approved_work(fixture, "2025-02-02T08:00:00+07:00", "2025-02-02T09:00:00+07:00")
    assert (
        put(owner, "attendance", {"allow_schedule_conversion": True}).status_code == 200
    )
    entry = post(
        owner,
        "/attendance-calendar",
        dict(
            employee_id=eid,
            week="2025-01-27",
            start_at="2025-01-31T22:00:00+07:00",
            end_at="2025-01-31T23:30:00+07:00",
            reason="Công bổ sung chờ duyệt",
        ),
    ).json()
    response = post(
        owner,
        f"/attendance/corrections/{entry['id']}/approve",
        dict(
            version=1,
            approved_start_at="2025-01-31T23:00:00+07:00",
            approved_end_at="2025-02-01T02:00:00+07:00",
            reason="Kiểm tra giờ làm sau nửa đêm",
        ),
    )
    assert response.status_code == 200, response.text
    for month, hours in [("2025-01", 2), ("2025-02", 3)]:
        pay = owner.get("/api/v1/payroll?month=" + month).json()["items"][0]
        assert pay["snapshot"]["seconds"] == hours * 3600
        assert pay["total_vnd"] == hours * 30000
    week = owner.get("/api/v1/attendance-calendar?week=2025-01-27").json()
    days = next(item["days"] for item in week["items"] if item["id"] == eid)
    assert days[4]["seconds"] == 3600 and days[5]["seconds"] == 7200
    assert days[4]["records"][0]["seconds"] == 10800


def test_missing_rate_does_not_lose_approved_hours(fixture):
    add_rate(fixture, "2025-01-15")
    approved_work(fixture)
    generate(fixture)
    approved_work(fixture, "2025-01-05T08:00:00+07:00", "2025-01-05T09:00:00+07:00")
    owner = fixture["clients"]["manager"]
    row = owner.get("/api/v1/payroll?month=2025-01").json()["items"][0]
    assert row["snapshot"]["seconds"] == 7200
    assert "2025-01-05" in row["snapshot"]["work_sync_error"]
    assert (
        post(
            owner, f"/payroll/{row['id']}/approve", dict(version=row["version"])
        ).status_code
        == 409
    )


def test_parallel_final_votes_create_one_draft_per_employee_and_period(fixture):
    owner = fixture["clients"]["manager"]
    eid = fixture["employees"][0]
    add_rate(fixture)
    ids = []
    for start, end in [(8, 10), (11, 14)]:
        entry = post(
            owner,
            "/attendance-calendar",
            {
                "employee_id": eid,
                "week": "2025-01-27",
                "start_at": f"2025-01-30T{start:02}:00:00+07:00",
                "end_at": f"2025-01-30T{end:02}:00:00+07:00",
                "reason": "Đối chiếu công thực tế",
            },
        )
        assert entry.status_code == 201
        ids.append(entry.json()["id"])

    def slips():
        return owner.get("/api/v1/payroll?month=2025-01").json()["items"]

    assert not slips()

    def vote(cid):
        return post(
            owner,
            f"/attendance/corrections/{cid}/approve",
            dict(version=1, reason="Đã kiểm tra giờ làm"),
        ).status_code

    with ThreadPoolExecutor(max_workers=3) as pool:
        assert sorted(pool.map(vote, [*ids, ids[0]])) == [200, 200, 409]
    (row,) = slips()
    assert row["status"] == "draft" and row["version"] == 2
    assert row["snapshot"]["seconds"] == 18000 and row["total_vnd"] == 150000
    assert len(set(row["snapshot"]["days"][0]["sources"])) == 2
    assert (
        post(
            owner,
            "/payroll/generate",
            dict(employee_id=eid, month="2025-01", version=0),
        ).status_code
        == 409
    )
    assert slips() == [row]


def test_first_approval_without_rate_retains_hours(fixture):
    owner = fixture["clients"]["manager"]
    approved_work(fixture, "2025-01-31T22:00:00+07:00", "2025-02-01T00:00:00+07:00")
    (draft,) = owner.get("/api/v1/payroll?month=2025-01").json()["items"]
    assert draft["snapshot"]["seconds"] == 7200 and draft["snapshot"]["work_sync_error"]
    assert not owner.get("/api/v1/payroll?month=2025-02").json()["items"]
    assert (
        post(
            owner, f"/payroll/{draft['id']}/approve", dict(version=draft["version"])
        ).status_code
        == 409
    )
    add_rate(fixture)
    (priced,) = owner.get("/api/v1/payroll?month=2025-01").json()["items"]
    assert priced["version"] == draft["version"] + 1
    assert (
        post(
            owner,
            "/payroll/generate",
            dict(
                employee_id=draft["employee_id"],
                month="2025-01",
                version=draft["version"],
            ),
        ).status_code
        == 409
    )
    assert priced["id"] == draft["id"] and priced["total_vnd"] == 60000
    assert "work_sync_error" not in priced["snapshot"]


def test_approval_crossing_configured_payday_creates_exactly_two_drafts(fixture):
    from test_owner_settings import put

    owner = fixture["clients"]["manager"]
    assert put(owner, "salary", {"start_day": 26}).status_code == 200
    add_rate(fixture)
    approved_work(fixture, "2025-02-25T23:00:00+07:00", "2025-02-26T02:00:00+07:00")
    for month, seconds in (("2025-01", 3600), ("2025-02", 7200)):
        (row,) = owner.get("/api/v1/payroll?month=" + month).json()["items"]
        assert row["snapshot"]["seconds"] == seconds
        assert row["status"] == "draft" and row["version"] == 1
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.Payroll)) == 2


def test_reprice_missing_partial_and_backdated_rate_ranges(fixture):
    owner = fixture["clients"]["manager"]
    approved_work(fixture, "2025-01-10T08:00:00+07:00", "2025-01-10T09:00:00+07:00")
    approved_work(fixture)

    def slip(month):
        (row,) = owner.get("/api/v1/payroll?month=" + month).json()["items"]
        return row

    jan, feb = slip("2025-01"), slip("2025-02")
    add_rate(fixture, "2025-01-20", 40000)
    partial = slip("2025-01")
    assert (
        partial["snapshot"]["seconds"] == 7200
        and partial["snapshot"]["work_sync_error"]
    )
    priced_feb = slip("2025-02")
    assert priced_feb["id"] == feb["id"] and priced_feb["total_vnd"] == 80000
    add_rate(fixture, "2025-01-01", 30000)
    priced = slip("2025-01")
    assert priced["id"] == jan["id"] and priced["total_vnd"] == 70000
    assert slip("2025-02") == priced_feb
    add_rate(fixture, "2025-01-25", 50000)
    assert (
        slip("2025-01")["total_vnd"] == 80000 and slip("2025-02")["total_vnd"] == 100000
    )
    add_rate(fixture, "2025-03-01", 99000)
    assert not owner.get("/api/v1/payroll?month=2025-03").json()["items"]


def test_rate_after_custom_month_close(fixture):
    from test_owner_settings import put

    owner = fixture["clients"]["manager"]
    assert put(owner, "salary", {"start_day": 26}).status_code == 200
    approved_work(fixture)
    add_rate(fixture)
    (row,) = owner.get("/api/v1/payroll?month=2025-01").json()["items"]
    assert row["snapshot"]["seconds"] == 10800 and row["total_vnd"] == 90000
    assert (
        post(
            owner, f"/payroll/{row['id']}/approve", dict(version=row["version"])
        ).status_code
        == 200
    )
    assert (
        post(
            owner,
            "/payroll/rates",
            dict(
                employee_id=row["employee_id"],
                effective_day="2025-02-25",
                hourly_vnd=40000,
                reason="Annual pay adjustment.",
            ),
        ).status_code
        == 409
    )
    add_rate(fixture, "2025-02-26", 40000)
    assert (
        owner.get("/api/v1/payroll?month=2025-01").json()["items"][0]["total_vnd"]
        == 90000
    )


def test_concurrent_rate_and_work_approval_share_one_priced_draft(fixture):
    owner = fixture["clients"]["manager"]
    eid = fixture["employees"][0]
    record = post(
        owner,
        "/attendance-calendar",
        dict(
            employee_id=eid,
            week="2025-01-27",
            start_at="2025-01-28T12:00:00+07:00",
            end_at="2025-01-28T14:00:00+07:00",
            reason="Công đã đối chiếu",
        ),
    ).json()
    with ThreadPoolExecutor(max_workers=2) as pool:
        vote = pool.submit(
            post,
            owner,
            f"/attendance/corrections/{record['id']}/approve",
            dict(version=1, reason="Đã kiểm tra công thực"),
        )
        rate = pool.submit(add_rate, fixture)
        assert vote.result().status_code == 200
        rate.result()
    (row,) = owner.get("/api/v1/payroll?month=2025-01").json()["items"]
    assert row["total_vnd"] == 60000 and row["snapshot"]["seconds"] == 7200
    assert row["status"] == "draft" and "work_sync_error" not in row["snapshot"]


def test_rate_revision_and_removal_reprice_both_windows(fixture):
    owner = fixture["clients"]["manager"]
    eid = fixture["employees"][0]
    base = "/payroll/rates"

    def rates():
        return owner.get(f"/api/v1/payroll/rates?employee_id={eid}").json()

    def slip(month):
        (row,) = owner.get("/api/v1/payroll?month=" + month).json()["items"]
        return row

    add_rate(fixture)
    add_rate(fixture, "2025-02-01", 40000)
    approved_work(fixture)
    jan, feb = slip("2025-01"), slip("2025-02")
    later, early = rates()
    url = f"{base}/{later['id']}/revise"
    reason = "Sửa mức lương nhập nhầm"
    data = dict(
        reason=reason, employee_id=eid, effective_day="2025-01-31", hourly_vnd=50000
    )
    assert post(fixture["clients"]["alice"], url, data).status_code == 403
    assert (
        post(owner, url, dict(data, employee_id=fixture["employees"][1])).status_code
        == 422
    )
    assert (
        post(owner, url, dict(data, effective_day=early["effective_day"])).status_code
        == 409
    )
    assert rates() == [later, early]
    response = post(owner, url, data)
    assert response.status_code == 200, response.text
    assert response.json()["updated_drafts"] == 2
    assert post(owner, url, data).status_code == 409
    revised, original = rates()
    assert original == early and revised["hourly_vnd"] == 50000
    assert (
        slip("2025-01")["total_vnd"] == 50000 and slip("2025-02")["total_vnd"] == 100000
    )
    url = f"{base}/{revised['id']}/remove"
    assert post(owner, url, dict(reason=" ")).status_code == 422
    assert post(owner, url, dict(reason=reason)).status_code == 200
    assert post(owner, url, dict(reason=reason)).status_code == 409
    assert (
        slip("2025-01")["total_vnd"] == 30000 and slip("2025-02")["total_vnd"] == 60000
    )
    assert (
        post(owner, f"{base}/{early['id']}/remove", dict(reason=reason)).json()[
            "incomplete_drafts"
        ]
        == 2
    )
    assert rates() == []
    for old, month in [(jan, "2025-01"), (feb, "2025-02")]:
        current = slip(month)
        assert (
            current["id"] == old["id"]
            and current["snapshot"]["seconds"] == old["snapshot"]["seconds"]
        )
        assert current["snapshot"]["work_sync_error"]
        assert (
            post(
                owner, f"/payroll/{old['id']}/approve", dict(version=current["version"])
            ).status_code
            == 409
        )
    add_rate(fixture)
    assert slip("2025-02")["total_vnd"] == 60000
    with SessionLocal() as db:
        old = db.get(m.WageRate, later["id"])
        assert (
            old.retired_at
            and old.hourly_vnd == 40000
            and old.retirement_reason == reason
        )
        with pytest.raises(DBAPIError):
            db.delete(old)
            db.flush()


def test_rate_concurrent_edit_and_closed_guard(fixture):
    owner = fixture["clients"]["manager"]
    eid = fixture["employees"][0]
    add_rate(fixture)
    approved_work(fixture)
    (row,) = owner.get(f"/api/v1/payroll/rates?employee_id={eid}").json()
    data = dict(
        reason="Điều chỉnh đơn giá chính xác",
        employee_id=eid,
        effective_day=row["effective_day"],
        hourly_vnd=60000,
    )
    url = f"/payroll/rates/{row['id']}/revise"
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(
            pool.map(lambda _: post(owner, url, data).status_code, range(2))
        ) == [200, 409]
    (current,) = owner.get(f"/api/v1/payroll/rates?employee_id={eid}").json()
    (slip,) = owner.get("/api/v1/payroll?month=2025-01").json()["items"]
    assert slip["total_vnd"] == 60000 and slip["version"] == 2
    assert not current["locked"]
    assert (
        post(owner, f"/payroll/{slip['id']}/approve", dict(version=2)).status_code
        == 200
    )
    assert owner.get(f"/api/v1/payroll/rates?employee_id={eid}").json()[0]["locked"]
    assert (
        post(
            owner, f"/payroll/rates/{current['id']}/remove", dict(reason=data["reason"])
        ).status_code
        == 409
    )
    assert (
        post(owner, f"/payroll/rates/{current['id']}/revise", data).status_code == 409
    )
