from conftest import assign_all


def test_employee_home_uses_published_schedule_and_private_notices(fixture):
    alice = fixture["clients"]["alice"]
    bob = fixture["clients"]["bob"]
    assert alice.get("/api/v1/me/schedule").json() == []
    assign_all(fixture)
    response = alice.get("/api/v1/me/schedule")
    assert response.status_code == 200, response.text
    assert len(response.json()) == 1
    row = response.json()[0]
    assert "coworkers" in row
    assert all(isinstance(name, str) for name in row["coworkers"])
    assert set(row) == {
        "assignment_id",
        "shift",
        "requirement_id",
        "coworkers",
        "teammates",
    }
    notices = alice.get("/api/v1/notifications").json()
    assert notices
    assert bob.patch(f"/api/v1/notifications/{notices[0]['id']}").status_code == 404


def test_coworker_buttons_only_reveal_same_active_shift(fixture):
    from conftest import post
    from backend.app import models as m
    from backend.app.db import SessionLocal

    f = fixture
    owner = f["clients"]["manager"]
    with SessionLocal.begin() as db:
        db.get(m.Requirement, f["requirements"][0]).headcount = 2
    for version, employee, requirement in [(1, 0, 0), (2, 1, 0), (3, 2, 1)]:
        response = post(
            owner,
            f"/schedules/{f['schedule']}/assignments",
            {
                "version": version,
                "employee_id": f["employees"][employee],
                "requirement_id": f["requirements"][requirement],
            },
        )
        assert response.status_code == 200, response.text
    revision = owner.get("/api/v1/me").json()["branch"]["revision"]
    response = post(
        owner,
        f"/schedules/{f['schedule']}/publish",
        {"version": 4, "input_revision": revision},
    )
    assert response.status_code == 200, response.text
    alice = f["clients"]["alice"]
    row = alice.get("/api/v1/me/schedule").json()[0]
    assert row["teammates"] == [{"employee_id": f["employees"][1], "name": "Bob"}]
    assert f["employees"][2] not in str(row["teammates"])
    options = alice.get(f"/api/v1/periods/{f['period']}/swap-options").json()
    assert {option["employee_id"] for option in options} == set(f["employees"][1:])


def test_shared_schedule_is_published_branch_scoped_and_minimal(fixture):
    from conftest import post
    from backend.app import models as m
    from backend.app.db import SessionLocal

    f = fixture
    owner = f["clients"]["manager"]
    with SessionLocal.begin() as db:
        for requirement_id in f["requirements"]:
            db.get(m.Requirement, requirement_id).headcount = 2
        branch = db.get(m.Branch, f["branch"])
        department = m.Department(
            organization_id=branch.organization_id, name="Phục vụ"
        )
        db.add(department)
        db.flush()
        db.get(m.Employee, f["employees"][1]).department_id = department.id

    for version, employee_index, requirement_index in [
        (1, 0, 0),
        (2, 1, 0),
        (3, 0, 1),
        (4, 1, 1),
    ]:
        response = post(
            owner,
            f"/schedules/{f['schedule']}/assignments",
            {
                "version": version,
                "employee_id": f["employees"][employee_index],
                "requirement_id": f["requirements"][requirement_index],
            },
        )
        assert response.status_code == 200, response.text
    revision = owner.get("/api/v1/me").json()["branch"]["revision"]
    response = post(
        owner,
        f"/schedules/{f['schedule']}/publish",
        {"version": 5, "input_revision": revision},
    )
    assert response.status_code == 200, response.text

    alice = f["clients"]["alice"]
    rows = alice.get(f"/api/v1/me/schedule/shared?pid={f['period']}").json()
    assert {row["employee_id"] for row in rows} == set(f["employees"][:2])
    assert all(
        row["department_name"] in {"Phục vụ", "Chưa phân bộ phận"} for row in rows
    )
    assert all(
        set(row)
        == {
            "assignment_id",
            "employee_id",
            "employee_name",
            "department_id",
            "department_name",
            "requirement_id",
            "shift",
        }
        for row in rows
    )
    assert alice.get("/api/v1/me/schedule/shared?pid=foreign-period").status_code == 404
