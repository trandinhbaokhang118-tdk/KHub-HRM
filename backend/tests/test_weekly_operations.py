from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post
from test_attendance import payload
from backend.app.registration_settings import Settings, window, run_registration_reviews


def test_weekly_calendar_target_pending_split_and_scope(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    data = {
        **payload(),
        "employee_id": fixture["employees"][0],
        "week": "2025-01-27",
        "forgot_in": True,
    }
    result = post(owner, "/attendance-calendar", data)
    assert result.status_code == 201, result.text
    cid = result.json()["id"]
    first = owner.get("/api/v1/attendance-calendar?week=2025-01-27").json()
    employee = next(x for x in first["items"] if x["id"] == data["employee_id"])
    assert employee["seconds"] == 0
    assert employee["days"][4]["records"][0]["flags"]["forgot_in"]
    assert employee["days"][5]["records"][0]["id"] == cid
    assert post(owner, "/attendance-calendar", data).status_code == 409
    assert (
        post(owner, "/attendance-calendar", {**data, "week": "2025-02-03"}).status_code
        == 422
    )
    assert owner.get("/api/v1/attendance-calendar?week=2025-01-28").status_code == 422
    assert (
        post(
            alice,
            "/attendance-calendar",
            {**data, "employee_id": fixture["employees"][1]},
        ).status_code
        == 404
    )
    own = alice.get("/api/v1/attendance-calendar?week=2025-01-27").json()
    assert own["total"] == 1 and own["items"][0]["id"] == fixture["employees"][0]
    approved = post(
        owner,
        f"/attendance/corrections/{cid}/approve",
        {"version": 1, "reason": "Evidence independently checked."},
    )
    assert approved.status_code == 200, approved.text
    employee = next(
        x
        for x in owner.get("/api/v1/attendance-calendar?week=2025-01-27").json()[
            "items"
        ]
        if x["id"] == data["employee_id"]
    )
    assert (
        employee["seconds"] == 10800
        and employee["days"][4]["seconds"] == 3600
        and employee["days"][5]["seconds"] == 7200
    )
    assert (
        owner.get("/api/v1/attendance-calendar?week=2025-02-03").json()["items"][0][
            "seconds"
        ]
        == 0
    )
    assert (
        owner.get("/api/v1/attendance-calendar/export/xlsx?week=2025-01-27").status_code
        == 200
    )
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Foreign calendar")
        db.add(branch)
        db.flush()
        emp = m.Employee(branch_id=branch.id, code="OTHER", name="Other")
        db.add(emp)
        db.flush()
        eid = emp.id
    assert (
        post(owner, "/attendance-calendar", {**data, "employee_id": eid}).status_code
        == 404
    )


def test_weekly_registration_policy_window_receipt_and_worker(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    pid = fixture["period"]
    config = owner.get("/api/v1/registration-settings").json()
    assert config["version"] == 0
    assert (
        owner.put(
            "/api/v1/registration-settings",
            json={**config, "open_day": 5, "close_day": 1},
        ).status_code
        == 422
    )
    config = {**config, "enabled": False, "show_names": False, "show_count": False}
    result = owner.put("/api/v1/registration-settings", json=config)
    assert result.status_code == 200, result.text
    assert owner.put("/api/v1/registration-settings", json=config).status_code == 409
    assert alice.get("/api/v1/registration-settings").status_code == 403
    assert owner.get(f"/api/v1/registration-settings/{pid}/review").status_code == 200
    with SessionLocal.begin() as db:
        shift = db.scalar(select(m.Shift).where(m.Shift.period_id == pid))
        db.add(m.Registration(employee_id=fixture["employees"][0], shift_id=shift.id))
        sid = shift.id
    assert post(alice, f"/shifts/{sid}/registrations/me", {}).status_code == 409
    with SessionLocal.begin() as db:
        p = db.get(m.Period, pid)
        start, end = window(p, Settings())
        row = db.get(m.RegistrationPolicy, fixture["branch"])
        row.settings = {**row.settings, "enabled": True, "auto_review": True}
        p.start_at = datetime.now(timezone.utc) + timedelta(days=1)
        p.end_at = p.start_at + timedelta(days=7)
        p.deadline = datetime.now(timezone.utc) - timedelta(seconds=1)
    run_registration_reviews()
    status = owner.get(f"/api/v1/registration-settings/{pid}/review").json()
    assert status["reviewed"] and status["count"] == 1
    assert post(owner, f"/registration-settings/{pid}/review", {}).status_code == 409
    run_registration_reviews()
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.RegistrationReview)) == 1
