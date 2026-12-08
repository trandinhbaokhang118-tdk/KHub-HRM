from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

from conftest import post
from sqlalchemy import select

from backend.app import models as m
from backend.app.db import SessionLocal


def test_extra_shift_reports_missing_availability_and_accepts_covered_hours(fixture):
    manager = fixture["clients"]["manager"]
    covered_id, employee_id = fixture["employees"][:2]
    period = fixture["period"]
    path = f"/periods/{period}/extra-shifts"
    start_at = "2030-01-09T05:30:00+07:00"
    end_at = "2030-01-09T10:00:00+07:00"
    payload = {
        "label": "Bếp",
        "start_at": start_at,
        "end_at": end_at,
        "employee_ids": [covered_id, employee_id],
        "overtime": True,
        "work_time_mode": "actual",
    }
    with SessionLocal.begin() as db:
        employee_name = db.get(m.Employee, employee_id).name
        availability = db.scalar(
            select(m.Availability).filter_by(employee_id=employee_id, period_id=period)
        )
        availability.start_at = datetime.fromisoformat("2030-01-09T06:00:00+07:00")
        availability.end_at = datetime.fromisoformat(end_at)

    rejected = post(manager, path, payload)
    assert rejected.status_code == 422, rejected.text
    assert f"{employee_name} chưa có giờ rảnh" in rejected.json()["message"]
    assert "09/01/2030 05:30–10:00" in rejected.json()["message"]
    assert "Giờ rảnh đã lưu: 09/01 06:00–09/01 10:00." in rejected.json()["message"]
    no_registration = post(
        manager,
        path,
        {
            **payload,
            "start_at": "2030-01-10T13:00:00+07:00",
            "end_at": "2030-01-10T17:00:00+07:00",
        },
    )
    assert no_registration.status_code == 422, no_registration.text
    assert (
        "Chưa có giờ rảnh đã lưu trong ngày của ca."
        in no_registration.json()["message"]
    )
    shifts_path = f"/api/v1/periods/{period}/shifts"
    assert not any(shift["is_extra"] for shift in manager.get(shifts_path).json())

    with SessionLocal.begin() as db:
        db.add(
            m.Availability(
                employee_id=employee_id,
                period_id=period,
                start_at=datetime.fromisoformat(start_at),
                end_at=datetime.fromisoformat("2030-01-09T06:00:00+07:00"),
            )
        )

    accepted = post(manager, path, payload)
    assert accepted.status_code == 201, accepted.text
    assert accepted.json()["settings"]["overtime"] is True


def test_extra_shift_multi_assign_retry_and_rollback(fixture):
    manager = fixture["clients"]["manager"]
    employees = fixture["employees"]
    period_path = f"/periods/{fixture['period']}"
    path = f"{period_path}/extra-shifts"
    payload = {
        "label": "Ca hỗ trợ",
        "start_at": "2030-01-07T13:00:00+07:00",
        "end_at": "2030-01-07T13:30:00+07:00",
        "employee_ids": employees[:2],
        "overtime": True,
        "work_time_mode": "actual",
    }
    assert post(fixture["clients"]["alice"], path, payload).status_code == 403
    first = post(manager, path, payload, key="initial-extra")
    assert first.status_code == 201, first.text
    assert first.json()["is_extra"] is True
    assert post(manager, path, payload, key="initial-extra").json() == first.json()
    overlap = post(
        manager, path, {**payload, "employee_ids": [employees[0], employees[2]]}
    )
    assert overlap.status_code == 422, overlap.text
    extra = post(manager, path, {**payload, "employee_ids": employees[2:]})
    assert extra.status_code == 201, extra.text
    shifts = manager.get(f"/api/v1{period_path}/shifts").json()
    assert sum(shift["is_extra"] for shift in shifts) == 2
    saved = next(shift for shift in shifts if shift["id"] == first.json()["id"])
    assert saved["settings"] == {"overtime": True, "work_time_mode": "actual"}
    draft = manager.get(f"/api/v1{period_path}/schedules").json()[0]
    assert sorted(
        assignment["employee_id"] for assignment in draft["assignments"]
    ) == sorted(employees)


def test_add_employee_to_existing_extra_shift(fixture):
    manager = fixture["clients"]["manager"]
    employees = fixture["employees"]
    period = f"/periods/{fixture['period']}"
    shift = post(
        manager,
        f"{period}/extra-shifts",
        {
            "label": "Ca hỗ trợ",
            "start_at": "2030-01-07T13:00:00+07:00",
            "end_at": "2030-01-07T13:30:00+07:00",
            "employee_ids": employees[:2],
        },
    ).json()
    req = shift["requirements"][0]["id"]
    draft = manager.get(f"/api/v1{period}/schedules").json()[0]
    path = f"/schedules/{draft['id']}/additional-assignments"
    payload = {
        "version": draft["version"],
        "requirement_id": req,
        "employee_ids": [employees[2]],
    }
    assert post(fixture["clients"]["alice"], path, payload).status_code == 403
    duplicate = post(manager, path, {**payload, "employee_ids": employees})
    assert duplicate.status_code == 422
    keys = ["add-third-a", "add-third-b"]
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(lambda key: post(manager, path, payload, key), keys))
    assert sorted(response.status_code for response in responses) == [200, 409]
    winner = next(
        i for i, response in enumerate(responses) if response.status_code == 200
    )
    result = responses[winner]
    assert post(manager, path, payload, keys[winner]).json() == result.json()
    assert post(manager, path, payload, "stale-extra").status_code == 409
    assert result.json()["staffing_overrides"] == {req: 3}
    assert {a["shift_id"] for a in result.json()["assignments"]} == {shift["id"]}
    assert len(result.json()["assignments"]) == 3


def test_adjust_regular_shift_without_changing_published_staffing(fixture):
    manager = fixture["clients"]["manager"]
    employees = fixture["employees"]
    requirements = fixture["requirements"]
    period = f"/periods/{fixture['period']}"
    original = f"/schedules/{fixture['schedule']}"
    for index in range(2):
        response = post(
            manager,
            f"{original}/assignments",
            {
                "version": index + 1,
                "employee_id": employees[index],
                "requirement_id": requirements[index],
            },
        )
        assert response.status_code == 200, response.text
    revision = manager.get("/api/v1/me").json()["branch"]["revision"]
    published = post(
        manager, f"{original}/publish", {"version": 3, "input_revision": revision}
    )
    assert published.status_code == 200, published.text
    payload = {
        "version": 1,
        "requirement_id": requirements[0],
        "employee_ids": [employees[2]],
    }
    assert (
        post(manager, f"{original}/additional-assignments", payload).status_code == 409
    )
    draft = post(manager, f"{period}/schedules").json()
    path = f"/schedules/{draft['id']}/additional-assignments"
    changed = post(manager, path, payload)
    assert changed.status_code == 200, changed.text
    assert changed.json()["staffing_overrides"] == {requirements[0]: 2}
    extra = post(
        manager,
        f"{period}/extra-shifts",
        {
            "label": "Ca hỗ trợ",
            "start_at": "2030-01-09T13:00:00+07:00",
            "end_at": "2030-01-09T13:30:00+07:00",
            "employee_ids": [employees[2]],
        },
    )
    assert extra.status_code == 201, extra.text
    assert post(manager, f"{original}/validate").json()["valid"] is True
    assert post(manager, f"/schedules/{draft['id']}/validate").json()["valid"] is True
    versions = manager.get(f"/api/v1{period}/schedules").json()
    assert next(s for s in versions if s["state"] == "published") == published.json()
