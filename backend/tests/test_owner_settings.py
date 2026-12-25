from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
import pytest
from fastapi import HTTPException
from sqlalchemy import select
from backend.app import models as m, owner_settings as settings
from backend.app.db import SessionLocal
from conftest import post


def put(client, section, values, version=0):
    return client.put(
        "/api/v1/owner-settings/" + section, json={"version": version, "values": values}
    )


def test_owner_only_versions_validation_and_codes(fixture):
    owner = fixture["clients"]["manager"]
    assert fixture["clients"]["alice"].get("/api/v1/owner-settings").status_code == 403
    assert (
        fixture["clients"]["alice"]
        .put(
            "/api/v1/owner-settings/employees",
            json={"version": 0, "values": {"prefix": "BAD"}},
        )
        .status_code
        == 403
    )
    result = put(owner, "employees", {"prefix": "TEAM", "format": "dash"})
    assert result.status_code == 200, result.text
    assert (
        put(owner, "employees", {"prefix": "NV", "format": "compact"}).status_code
        == 409
    )
    assert (
        put(owner, "employees", {"prefix": "../", "format": "compact"}, 1).status_code
        == 422
    )
    assert (
        put(
            owner,
            "employees",
            {"prefix": "TEAM", "format": "dash", "reuse_codes": True},
            1,
        ).status_code
        == 422
    )
    assert put(owner, "contracts", {"format": 7}).status_code == 200
    with SessionLocal() as db:
        assert settings.employee_code(db, fixture["branch"], 12) == "TEAM-0012"
        assert (
            settings.contract_code(db, fixture["branch"], 12, 2026, "HD")
            == "HD2026/0012NV"
        )
    assert (
        put(
            owner,
            "company",
            {"name": "Company", "address": "Test", "logo": "bad-image"},
        ).status_code
        == 422
    )
    assert (
        put(
            owner, "company", {"name": "Company", "address": "Test", "logo": ""}
        ).status_code
        == 200
    )


def test_scheduling_cutoff(fixture, monkeypatch):
    owner = fixture["clients"]["manager"]
    assert put(owner, "scheduling", {"close_sunday": True}).status_code == 200
    monday = datetime(2030, 1, 7, tzinfo=timezone(timedelta(hours=7)))
    with SessionLocal() as db:
        monkeypatch.setattr(m, "now", lambda: monday - timedelta(hours=4, seconds=1))
        settings.schedule_window(db, fixture["branch"], monday)
        monkeypatch.setattr(m, "now", lambda: monday - timedelta(hours=4))
        with pytest.raises(HTTPException) as e:
            settings.schedule_window(db, fixture["branch"], monday)
        assert e.value.status_code == 409


def test_conversion_requires_policy_preserves_original_and_replay(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    item = post(
        alice,
        "/attendance/corrections",
        {
            "start_at": "2025-02-01T08:00:00+07:00",
            "end_at": "2025-02-01T12:00:00+07:00",
            "reason": "Quên chấm công cần đối chiếu",
        },
    ).json()
    payload = {
        "version": item["version"],
        "reason": "Đã đối chiếu với ca và quản lý độc lập",
        "approved_start_at": "2025-02-01T07:30:00+07:00",
        "approved_end_at": "2025-02-01T12:30:00+07:00",
    }
    url = f"/attendance/corrections/{item['id']}/approve"
    assert post(owner, url, payload).status_code == 422
    assert (
        put(owner, "attendance", {"allow_schedule_conversion": True}).status_code == 200
    )
    assert (
        post(
            owner, url, {**payload, "approved_end_at": "2025-01-01T12:30:00+07:00"}
        ).status_code
        == 422
    )
    result = post(owner, url, payload)
    assert result.status_code == 200, result.text
    assert post(owner, url, payload).status_code == 409
    with SessionLocal() as db:
        original = db.get(m.WorkCorrection, item["id"])
        work = db.scalar(
            select(m.ApprovedWork).where(m.ApprovedWork.correction_id == item["id"])
        )
        assert (
            original.start_at.astimezone(timezone.utc).hour == 1
            and original.end_at.astimezone(timezone.utc).hour == 5
        )
        assert (work.end_at - work.start_at) == timedelta(hours=5)
        assert work.start_at != original.start_at


def test_attendance_limits_scoped_to_organization(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        org_id = db.get(m.Branch, fixture["branch"]).organization_id
        other = m.Organization(owner_id=fixture["users"][1], name="Other")
        db.add(other)
        db.flush()
        departments = [
            m.Department(organization_id=org_id, name="Kitchen"),
            m.Department(organization_id=org_id, name="Closed", active=False),
            m.Department(organization_id=other.id, name="Kitchen"),
        ]
        db.add_all(departments)
        db.flush()
        valid, inactive, foreign = [d.id for d in departments]

    def save(*ids):
        limits = [{"department_id": did, "maximum": 5} for did in ids]
        return put(owner, "attendance", {"edit_limits": limits})

    assert save(foreign).status_code == 404
    assert save(inactive).status_code == 422
    assert save(valid, valid).status_code == 422
    assert save([]).status_code == 422
    assert save(valid).status_code == 200
    with SessionLocal() as db:
        assert settings.values(db, fixture["branch"], "attendance")["edit_limits"] == [
            {"department_id": valid, "maximum": 5}
        ]


def test_conditions_reject_unknown_department_and_task_gate(fixture):
    owner = fixture["clients"]["manager"]
    assert (
        put(
            owner,
            "attendance",
            {"edit_limits": [{"department_id": "unknown", "maximum": 5}]},
        ).status_code
        == 404
    )
    assert (
        put(
            owner,
            "attendance",
            {"edit_limits": [{"department_id": "unknown", "maximum": 0}]},
        ).status_code
        == 422
    )
    assert put(owner, "attendance", {"require_tasks": True}).status_code == 200
    with SessionLocal() as db:
        # A missing shift does not invent a task or block an exception.
        record = SimpleNamespace(
            assignment_id=None, employee_id=fixture["employees"][0]
        )
        settings.attendance_gate(
            db, SimpleNamespace(branch_id=fixture["branch"]), record, m.now()
        )


def test_checkout_task_gate_and_owner_notice(fixture):
    from conftest import assign_all

    published = assign_all(fixture)
    assignment = published["assignments"][0]
    owner = fixture["clients"]["manager"]
    assert (
        put(
            owner,
            "attendance",
            {
                "require_tasks": True,
                "notify_in": True,
                "enforce_checkout_window": True,
                "checkout_minutes": 30,
            },
        ).status_code
        == 200
    )
    with SessionLocal.begin() as db:
        a = db.get(m.Assignment, assignment["id"])
        shift = db.get(m.Shift, a.shift_id)
        emp = db.get(m.Employee, a.employee_id)
        user = db.get(m.User, emp.user_id)
        record = SimpleNamespace(
            id="test-session",
            assignment_id=a.id,
            employee_id=emp.id,
            start_at=shift.start_at,
            end_at=None,
        )
        with pytest.raises(HTTPException):
            settings.attendance_gate(
                db, user, record, shift.end_at + timedelta(minutes=31)
            )
        task = m.StaffTask(
            branch_id=user.branch_id,
            employee_id=emp.id,
            created_by=fixture["users"][0],
            title="Kiểm tra ca",
            description="",
            due_at=shift.end_at,
            created_at=shift.start_at,
            checklist=[{"label": "Kiểm tra", "done": False}],
            status="assigned",
        )
        db.add(task)
        db.flush()
        with pytest.raises(HTTPException):
            settings.attendance_gate(db, user, record, shift.end_at)
        task.status = "submitted"
        db.flush()
        settings.attendance_gate(db, user, record, shift.end_at)
        settings.capture_notice(db, user, record, "in")
        db.flush()
        assert (
            db.scalar(
                select(m.Notification).where(
                    m.Notification.event_key == "attendance:test-session:in"
                )
            )
            is not None
        )


def test_preferences_policy_and_delegate_window(fixture):
    owner = fixture["clients"]["manager"]
    assert (
        put(
            owner, "scheduling", {"allow_preferences": False, "close_sunday": False}
        ).status_code
        == 200
    )
    with SessionLocal() as db:
        assert (
            db.get(m.RegistrationPolicy, fixture["branch"]).settings["enabled"] is False
        )
    assert (
        put(
            owner, "attendance", {"enforce_edit_week": True, "edit_week_days": 0}
        ).status_code
        == 200
    )
    with SessionLocal() as db:
        employee = db.get(m.Employee, fixture["employees"][0])
        request = SimpleNamespace(end_at=datetime(2025, 1, 1, tzinfo=timezone.utc))
        with pytest.raises(HTTPException):
            settings.review_limits(
                db,
                SimpleNamespace(
                    role="employee", branch_id=fixture["branch"], id=fixture["users"][1]
                ),
                employee,
                request,
            )
        settings.review_limits(
            db,
            SimpleNamespace(role="owner", branch_id=fixture["branch"]),
            employee,
            request,
        )


def test_conversion_overlap_and_future_still_rejected(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    assert (
        put(owner, "attendance", {"allow_schedule_conversion": True}).status_code == 200
    )
    first = post(
        alice,
        "/attendance/corrections",
        {
            "start_at": "2025-02-01T08:00:00+07:00",
            "end_at": "2025-02-01T09:00:00+07:00",
            "reason": "Cần đối chiếu công thực tế",
        },
    ).json()
    assert (
        post(
            owner,
            f"/attendance/corrections/{first['id']}/approve",
            {"version": 1, "reason": "Đã đối chiếu công thực tế"},
        ).status_code
        == 200
    )
    second = post(
        alice,
        "/attendance/corrections",
        {
            "start_at": "2025-02-01T10:00:00+07:00",
            "end_at": "2025-02-01T11:00:00+07:00",
            "reason": "Cần đối chiếu phiên thứ hai",
        },
    ).json()
    path = f"/attendance/corrections/{second['id']}/approve"
    overlap = {
        "version": 1,
        "reason": "Quy đổi có giải trình cụ thể",
        "approved_start_at": "2025-02-01T08:30:00+07:00",
        "approved_end_at": "2025-02-01T11:00:00+07:00",
    }
    assert post(owner, path, overlap).status_code == 409
    assert (
        post(
            owner,
            path,
            {
                **overlap,
                "approved_start_at": "2099-02-01T08:30:00+07:00",
                "approved_end_at": "2099-02-01T11:00:00+07:00",
            },
        ).status_code
        == 422
    )
    with SessionLocal() as db:
        assert db.get(m.WorkCorrection, second["id"]).status == "pending"
        assert (
            db.scalar(
                select(m.ApprovedWork).where(
                    m.ApprovedWork.correction_id == second["id"]
                )
            )
            is None
        )


def test_preferences_bidirectional_and_stale_owner_form(fixture):
    owner = fixture["clients"]["manager"]
    url = "/api/v1/registration-settings"
    assert put(owner, "scheduling", {"close_sunday": True}).status_code == 200
    assert owner.get(url).json()["version"] == 0
    response = owner.put(url, json={"enabled": False, "version": 0})
    assert response.status_code == 200
    saved = owner.get("/api/v1/owner-settings").json()["scheduling"]
    assert saved["values"] == {
        "allow_preferences": False,
        "close_sunday": True,
        "show_positions": True,
    }
    assert put(owner, "scheduling", {"allow_preferences": True}, 1).status_code == 409
    assert (
        put(
            owner, "scheduling", {"allow_preferences": True}, saved["version"]
        ).status_code
        == 200
    )
    assert owner.get(url).json()["enabled"] is True


def test_overnight_controls_new_shifts_and_templates(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal() as db:
        start = db.get(m.Period, fixture["period"]).start_at + timedelta(hours=22)
    req = [{"label": "Barista", "headcount": 1}]
    payload = {
        "label": "Night",
        "start_at": start.isoformat(),
        "end_at": (start + timedelta(hours=4)).isoformat(),
        "requirements": req,
    }
    template = {
        "name": "Night",
        "start_minute": 1320,
        "end_minute": 120,
        "requirements": req,
    }
    path = "/api/v1/periods/" + fixture["period"] + "/shifts"
    assert put(owner, "company", {"allow_overnight": False}).status_code == 200
    assert owner.post(path, json=payload).status_code == 409
    assert owner.post("/api/v1/shift-templates", json=template).status_code == 409
    assert (
        owner.post(
            path, json={**payload, "end_at": (start + timedelta(hours=2)).isoformat()}
        ).status_code
        == 201
    )
    assert put(owner, "company", {"allow_overnight": True}, 1).status_code == 200
    assert owner.post(path, json=payload).status_code == 201
    assert owner.post("/api/v1/shift-templates", json=template).status_code == 201


def test_switches_do_not_reset_one_another(fixture):
    owner = fixture["clients"]["manager"]
    assert put(owner, "scheduling", {"show_positions": False}).status_code == 200
    assert owner.get("/api/v1/me").json()["branch"]["show_positions"] is False
    assert put(owner, "scheduling", {"show_positions": True}, 1).status_code == 200
    assert owner.get("/api/v1/me").json()["branch"]["show_positions"] is True
    assert (
        put(
            owner, "attendance", {"notify_late": True, "notify_early": True}
        ).status_code
        == 200
    )
    result = put(owner, "attendance", {"notify_early": False}, 1)
    assert result.json()["values"]["notify_late"] is True
    assert result.json()["values"]["notify_early"] is False


def test_clock_notification_filters(fixture):
    from conftest import assign_all

    assignment = assign_all(fixture)["assignments"][0]
    owner = fixture["clients"]["manager"]
    for version, (key, purpose, offset, expected) in enumerate(
        [
            ("notify_late", "in", 1, True),
            ("notify_late", "in", 0, False),
            ("notify_early", "out", -1, True),
            ("notify_early", "out", 0, False),
            ("notify_in", "in", 0, True),
            ("notify_out", "out", 0, True),
            ("notify_in", "out", 0, False),
            ("notify_out", "in", 0, False),
        ]
    ):
        flags = {
            k: k == key
            for k in ("notify_in", "notify_out", "notify_early", "notify_late")
        }
        assert put(owner, "attendance", flags, version).status_code == 200
        with SessionLocal() as db:
            a = db.get(m.Assignment, assignment["id"])
            shift = db.get(m.Shift, a.shift_id)
            user = db.get(m.User, db.get(m.Employee, a.employee_id).user_id)
            record = SimpleNamespace(
                id="switch",
                assignment_id=a.id,
                start_at=shift.start_at + timedelta(minutes=offset),
                end_at=shift.end_at + timedelta(minutes=offset),
            )
            if key == "notify_early" and expected:
                record.start_at = record.end_at - timedelta(seconds=73)
            settings.capture_notice(db, user, record, purpose)
            notices = [obj for obj in db.new if isinstance(obj, m.Notification)]
            assert len(notices) == int(expected)
            if key == "notify_early" and expected:
                assert "về sớm" in notices[0].message
                assert "00:01:13" in notices[0].message
