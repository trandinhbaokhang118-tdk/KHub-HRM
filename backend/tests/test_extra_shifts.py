from conftest import post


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
    draft = manager.get(f"/api/v1{period_path}/schedules").json()[0]
    assert sorted(
        assignment["employee_id"] for assignment in draft["assignments"]
    ) == sorted(employees)
