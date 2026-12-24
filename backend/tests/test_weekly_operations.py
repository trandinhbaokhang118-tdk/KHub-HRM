from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func
from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post
from test_attendance import payload
from backend.app.registration_settings import Settings, window, run_registration_reviews


def test_morning_correction_is_eighteen_minutes_on_both_forms(fixture):
    for client, path, extra in (
        ("manager", "/attendance-calendar", {"employee_id": fixture["employees"][1], "week": "2025-01-27"}),
        ("alice", "/attendance/corrections", {}),
    ):
        actor = fixture["clients"][client]
        body = {**payload("2025-01-31T05:31:00+07:00", "2025-01-31T05:49:00+07:00"), **extra}
        for invalid in ("2025-01-31T05:30:00+07:00", "2025-02-01T05:49:00+07:00"):
            assert post(actor, path, {**body, "end_at": invalid}).status_code == 422
        response = post(actor, path, body)
        assert response.status_code == 201, response.text
        record = response.json()
        assert record["status"] == "pending"
        assert datetime.fromisoformat(record["end_at"]) - datetime.fromisoformat(record["start_at"]) == timedelta(minutes=18)


def test_weekly_calendar_target_pending_split_and_scope(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    data = {
        **payload(),
        "employee_id": fixture["employees"][0],
        "week": "2025-01-27",
        "forgot_in": True,
        "reason": "Quên",
    }
    assert (
        post(owner, "/attendance-calendar", {**data, "reason": " "}).status_code == 422
    )
    assert (
        post(
            alice, "/attendance/corrections", {**payload(), "reason": "Quên"}
        ).status_code
        == 422
    )
    result = post(owner, "/attendance-calendar", data)
    assert result.status_code == 201, result.text
    assert result.json()["reason"] == "Quên"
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


def test_weekly_calendar_marks_each_missed_published_assignment(fixture, monkeypatch):
    owner = fixture["clients"]["manager"]
    employees = fixture["employees"]
    period_path = f"/periods/{fixture['period']}"
    schedule_path = f"/schedules/{fixture['schedule']}"
    with SessionLocal.begin() as db:
        db.get(m.Requirement, fixture["requirements"][0]).headcount = 2
    for index, employee in enumerate(employees):
        response = post(
            owner,
            f"{schedule_path}/assignments",
            {
                "version": index + 1,
                "employee_id": employee,
                "requirement_id": fixture["requirements"][int(index == 2)],
            },
        )
        assert response.status_code == 200, response.text
    url = "/api/v1/attendance-calendar?week=2030-01-07"
    assert all(not row["days"][0]["shifts"] for row in owner.get(url).json()["items"])
    revision = owner.get("/api/v1/me").json()["branch"]["revision"]
    result = post(
        owner, f"{schedule_path}/publish", {"version": 4, "input_revision": revision}
    )
    assert result.status_code == 200, result.text
    monkeypatch.setattr(m, "now", lambda: datetime(2030, 1, 7, 4, tzinfo=timezone.utc))
    data = {row["id"]: row for row in owner.get(url).json()["items"]}
    assert [data[e]["days"][0]["shifts"][0]["status"] for e in employees[:2]] == [
        "missed",
        "missed",
    ]
    assert data[employees[2]]["days"][1]["shifts"][0]["status"] == "not-due"
    assert all(row["seconds"] == 0 for row in data.values())
    own = fixture["clients"]["alice"].get(url).json()["items"]
    assert [row["id"] for row in own] == [employees[0]]
    assert post(owner, f"{period_path}/schedules").status_code == 201
    assert owner.get(url).json()["items"] == list(data.values())
    with SessionLocal.begin() as db:
        assignment = db.scalar(
            select(m.ActiveAssignment).where(
                m.ActiveAssignment.employee_id == employees[0]
            )
        )
        db.add(
            m.AttendanceSession(
                branch_id=fixture["branch"],
                employee_id=employees[0],
                user_id=fixture["users"][1],
                assignment_id=assignment.assignment_id,
                start_at=assignment.start_at + timedelta(minutes=5),
            )
        )
    updated = {row["id"]: row for row in owner.get(url).json()["items"]}
    assert updated[employees[0]]["days"][0]["shifts"][0]["status"] == "off-time"
    assert updated[employees[1]]["days"][0]["shifts"][0]["status"] == "missed"


def test_daily_attendance_summary_uses_local_days_and_scoped_evidence(
    fixture, monkeypatch
):
    from conftest import assign_all

    owner = fixture["clients"]["manager"]
    branch = fixture["branch"]
    employee, absent = fixture["employees"][:2]
    with SessionLocal.begin() as db:
        night, following = [db.get(m.Shift, sid) for sid in fixture["shifts"]]
        night.start_at += timedelta(hours=15)
        night.end_at += timedelta(hours=15)
        night.settings = {"late_grace_minutes": 5, "early_grace_minutes": 10}
        night.is_extra = True
        start, end = night.start_at, night.end_at
    assign_all(fixture)
    summary = "/api/v1/attendance/daily-summary"

    def daily(day):
        result = owner.get(summary, params={"day": day})
        assert result.status_code == 200, result.text
        return result.json()

    monkeypatch.setattr(m, "now", lambda: start + timedelta(hours=1))
    assert daily("2030-01-08")["forgot_out"] == 0
    assert daily("2030-01-08")["absent"] == 0
    monkeypatch.setattr(m, "now", lambda: end + timedelta(days=2))
    with SessionLocal.begin() as db:
        assignment = db.scalar(
            select(m.ActiveAssignment).filter_by(employee_id=employee)
        )
        session = m.AttendanceSession(
            branch_id=branch,
            employee_id=employee,
            user_id=fixture["users"][1],
            assignment_id=assignment.assignment_id,
            start_at=start + timedelta(minutes=6),
        )
        db.add(session)
        other = m.Branch(name="Foreign attendance")
        db.add(other)
        db.flush()
        kind = m.LeaveType(branch_id=other.id, name="Nghỉ")
        other_employee = m.Employee(branch_id=other.id, code="OTHER", name="Other")
        db.add_all([kind, other_employee])
        db.flush()
        db.add(
            m.LeaveRequest(
                branch_id=other.id,
                employee_id=other_employee.id,
                type_id=kind.id,
                start_at=start,
                end_at=end,
                status="approved",
                minutes=240,
                year=2030,
                paid=False,
                reason="Foreign leave",
            )
        )
        session_id = session.id

    assert daily("2030-01-07") == {
        "late": 1,
        "early": 0,
        "forgot_in": 0,
        "forgot_out": 0,
        "leave": 0,
        "absent": 0,
        "extra": 1,
        "duplicate_devices": 0,
    }
    assert daily("2030-01-08") == {
        "late": 0,
        "early": 0,
        "forgot_in": 1,
        "forgot_out": 1,
        "leave": 0,
        "absent": 1,
        "extra": 1,
        "duplicate_devices": 0,
    }
    with SessionLocal.begin() as db:
        session = db.get(m.AttendanceSession, session_id)
        session.end_at = end - timedelta(minutes=11)
        session.status = "pending_review"
        session.version += 1
        kind = m.LeaveType(branch_id=branch, name="Nghỉ")
        db.add(kind)
        db.flush()
        shift = db.get(m.Shift, fixture["shifts"][1])
        db.add(
            m.LeaveRequest(
                branch_id=branch,
                employee_id=absent,
                type_id=kind.id,
                start_at=shift.start_at,
                end_at=shift.end_at,
                status="approved",
                minutes=240,
                year=2030,
                paid=False,
                reason="Approved leave",
            )
        )
    assert daily("2030-01-08") == {
        "late": 0,
        "early": 1,
        "forgot_in": 0,
        "forgot_out": 0,
        "leave": 1,
        "absent": 0,
        "extra": 1,
        "duplicate_devices": 0,
    }
    assert set(daily("2030-01-14").values()) == {0}
    assert (
        fixture["clients"]["alice"]
        .get(summary, params={"day": "2030-01-08"})
        .status_code
        == 403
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


def test_calendar_revision_and_batch(fixture):
    owner, other = [fixture["clients"][x] for x in ("manager", "alice")]
    first, second = fixture["employees"][:2]
    data = dict(**payload(), employee_id=first, week="2025-01-27")
    base = "/attendance-calendar"
    cid = post(owner, base, data).json()["id"]
    rev = f"{base}/{cid}/revise"
    edit = dict(
        data,
        version=1,
        overtime_requested=True,
        reason="Điều chỉnh giờ kết thúc",
        end_at="2025-02-01T03:00:00+07:00",
    )
    assert post(other, rev, edit).status_code in (403, 404)
    assert post(owner, rev, dict(edit, employee_id=second)).status_code == 422
    assert (
        post(
            owner, base + "/batch", dict(data, employee_id=second, others=[first])
        ).status_code
        == 409
    )
    result = post(owner, rev, edit)
    assert result.status_code == 200, result.text
    assert post(owner, rev, edit).status_code == 409
    current = result.json()["id"]

    def rows():
        people = owner.get("/api/v1/attendance-calendar?week=2025-01-27").json()[
            "items"
        ]
        return next(p for p in people if p["id"] == first)["days"][4]["records"]

    assert len(rows()) == 1 and rows()[0]["revisions"][0]["id"] == cid
    assert rows()[0]["overtime_requested"]
    delete = f"{base}/{current}/remove"
    decision = dict(version=1, reason="Hủy công nhập nhầm")
    assert post(other, delete, decision).status_code in (403, 404)
    assert post(owner, delete, decision).status_code == 200
    assert not rows()
    ids = post(owner, base + "/batch", dict(data, others=[second])).json()
    assert len(ids) == 2
    assert (
        post(owner, f"/attendance/corrections/{ids[0]}/approve", decision).status_code
        == 200
    )
    assert (
        post(owner, f"{base}/{ids[0]}/remove", dict(decision, version=2)).status_code
        == 409
    )
