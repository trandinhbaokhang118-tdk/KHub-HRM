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
