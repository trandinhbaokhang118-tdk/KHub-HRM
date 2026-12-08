from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

from sqlalchemy import select

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def test_copy_schedule_filters_extra_checks_availability_and_replays(fixture):
    manager = fixture["clients"]["manager"]
    source = fixture["period"]
    alice, bob, _ = fixture["employees"]
    with SessionLocal.begin() as db:
        period = db.get(m.Period, source)
        start = period.end_at
        good = m.Period(
            branch_id=period.branch_id,
            start_at=start,
            end_at=start + timedelta(days=7),
            deadline=start,
        )
        invalid = m.Period(
            branch_id=period.branch_id,
            start_at=good.end_at,
            end_at=good.end_at + timedelta(days=7),
            deadline=good.end_at,
        )
        wrong_branch = m.Branch(name="Cơ sở khác")
        db.add_all([good, invalid, wrong_branch])
        db.flush()
        foreign = m.Period(
            branch_id=wrong_branch.id,
            start_at=start,
            end_at=good.end_at,
            deadline=start,
        )
        department = m.Department(
            organization_id=db.get(m.Branch, period.branch_id).organization_id,
            name="Phục vụ",
        )
        db.add_all([department, foreign])
        db.flush()
        db.get(m.Employee, alice).department_id = department.id
        db.add_all(
            m.Availability(
                employee_id=employee,
                period_id=good.id,
                start_at=start,
                end_at=good.end_at,
            )
            for employee in (alice, bob)
        )
        good_id, invalid_id, department_id, foreign_id = (
            good.id,
            invalid.id,
            department.id,
            foreign.id,
        )

    for index, employee in enumerate((alice, bob)):
        response = post(
            manager,
            f"/schedules/{fixture['schedule']}/assignments",
            {
                "version": index + 1,
                "employee_id": employee,
                "requirement_id": fixture["requirements"][index],
            },
        )
        assert response.status_code == 200, response.text
    extra = post(
        manager,
        f"/periods/{source}/extra-shifts",
        {
            "label": "Hỗ trợ qua đêm",
            "start_at": "2030-01-09T23:00:00+07:00",
            "end_at": "2030-01-10T01:00:00+07:00",
            "employee_ids": [alice],
            "overtime": True,
        },
    )
    assert extra.status_code == 201, extra.text

    payload = {"source_period_id": source, "department_id": department_id}
    path = f"/periods/{good_id}/copy-schedule"
    assert post(fixture["clients"]["alice"], path, payload).status_code == 403
    assert (
        post(manager, f"/periods/{foreign_id}/copy-schedule", payload).status_code
        == 404
    )
    assert post(manager, f"/periods/{source}/copy-schedule", payload).status_code == 422
    rejected = post(
        manager,
        f"/periods/{invalid_id}/copy-schedule",
        {**payload, "include_extra": True},
    )
    assert rejected.status_code == 422, rejected.text
    assert manager.get(f"/api/v1/periods/{invalid_id}/schedules").json() == []
    assert manager.get(f"/api/v1/periods/{invalid_id}/shifts").json() == []

    first = post(manager, path, payload, "copy-regular")
    assert first.status_code == 201, first.text
    assert first.json()["copied_assignments"] == first.json()["created_shifts"] == 1
    assert post(manager, path, payload, "copy-regular").json() == first.json()
    extras_payload = {**payload, "include_extra": True}
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(
            pool.map(
                lambda key: post(manager, path, extras_payload, key),
                ("copy-extra-a", "copy-extra-b"),
            )
        )
    assert [item.status_code for item in responses] == [201, 201]
    assert sorted(item.json()["copied_assignments"] for item in responses) == [0, 1]
    with SessionLocal() as db:
        draft = db.get(m.Schedule, first.json()["schedule_id"])
        assert draft.state == "draft"
        rows = db.scalars(
            select(m.Assignment).where(m.Assignment.schedule_id == draft.id)
        ).all()
        assert {row.employee_id for row in rows} == {alice}
        assert len(rows) == 2
        shifts = db.scalars(select(m.Shift).where(m.Shift.period_id == good_id)).all()
        overnight = next(shift for shift in shifts if shift.is_extra)
        expected = db.get(m.Shift, extra.json()["id"])
        assert overnight.start_at - expected.start_at == timedelta(days=7)
        assert overnight.end_at - expected.end_at == timedelta(days=7)
        assert overnight.settings["overtime"] is True
