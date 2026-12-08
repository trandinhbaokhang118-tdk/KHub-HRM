from copy import deepcopy

from backend.app.optimizer import solve

from test_domain_solver_ai import simple_snapshot


def test_optimizer_fills_vacancy_for_employee_below_target_with_matching_position():
    snapshot = simple_snapshot()
    snapshot.update(
        period_start_at="2030-01-06T17:00:00Z",
        period_end_at="2030-01-13T17:00:00Z",
        diagnostic=True,
    )
    full = snapshot["employees"][0]
    full.update(id="full", position_id="cashier", target_minutes=240)
    short = deepcopy(full)
    short.update(id="short", target_minutes=600)
    short["availability"] = [
        {"start_at": "2030-01-07T00:00:00Z", "end_at": "2030-01-07T09:00:00Z"},
        {"start_at": "2030-01-07T01:00:00Z", "end_at": "2030-01-07T09:00:00Z"},
    ]
    wrong_role = deepcopy(short)
    wrong_role.update(id="wrong-role", position_id="barista")
    wrong_skill = deepcopy(short)
    wrong_skill.update(id="wrong-skill", skills={})
    snapshot["employees"].extend([short, wrong_role, wrong_skill])
    locked_shift = snapshot["shifts"][0]
    locked_shift["requirements"][0].update(headcount=1, position_id="cashier")
    vacancy = deepcopy(locked_shift)
    vacancy.update(
        id="vacancy",
        start_at="2030-01-07T05:00:00Z",
        end_at="2030-01-07T09:00:00Z",
    )
    vacancy["requirements"][0].update(id="vacant-position", headcount=3)
    snapshot["shifts"].append(vacancy)
    snapshot["locked"] = [
        {"shift_id": "s", "requirement_id": "r", "employee_id": "full", "locked": True}
    ]
    snapshot["current_assignments"] = snapshot["locked"]

    result = solve(snapshot)
    assert result["solver_status"] == "OPTIMAL"
    assert result["current_shortage"][0]["missing"] == 3
    assert result["validation"]["shortage"][0]["missing"] == 1
    assert result["validation"]["valid"]
    assert result["assignments"][0] == snapshot["locked"][0]
    assert {assignment["employee_id"] for assignment in result["assignments"]} == {
        "full",
        "short",
    }
    review = {row["employee_id"]: row for row in result["employee_hours"]}
    assert review["short"]["registered_minutes"] == 540
    assert review["short"]["current_minutes"] == 0
    assert review["short"]["proposed_minutes"] == 240

    vacancy["requirements"][0]["headcount"] = 1
    result = solve(snapshot)
    assert (
        next(row for row in result["assignments"] if row["shift_id"] == "vacancy")[
            "employee_id"
        ]
        == "short"
    )


def test_shift_position_is_branch_scoped_and_checked_on_assignment(fixture):
    from backend.app import models as m
    from backend.app.db import SessionLocal
    from conftest import post

    manager = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        other = m.Branch(name="Other site")
        db.add(other)
        db.flush()
        position = m.CatalogEntry(
            branch_id=fixture["branch"], kind="position", name="Thu ngân"
        )
        foreign = m.CatalogEntry(branch_id=other.id, kind="position", name="Thu ngân")
        db.add_all([position, foreign])
        db.flush()
        db.get(m.Employee, fixture["employees"][1]).position_id = position.id
        position_id, foreign_id = position.id, foreign.id

    path = f"/periods/{fixture['period']}/shifts"
    requirement = {"label": "Quầy thu ngân", "headcount": 1, "position_id": foreign_id}
    payload = {
        "label": "Ca kiểm chứng chức vụ",
        "start_at": "2030-01-07T13:00:00+07:00",
        "end_at": "2030-01-07T14:00:00+07:00",
        "requirements": [requirement],
    }
    assert post(manager, path, payload).status_code == 404
    requirement["position_id"] = position_id
    created = post(manager, path, payload)
    assert created.status_code == 201, created.text
    saved = created.json()["requirements"][0]
    assert saved["position_id"] == position_id

    path = f"/schedules/{fixture['schedule']}/assignments"
    assignment = {"version": 1, "requirement_id": saved["id"]}
    bad = post(manager, path, {**assignment, "employee_id": fixture["employees"][0]})
    assert bad.status_code == 422, bad.text
    assert "Chưa đúng chức vụ yêu cầu" in bad.json()["message"]
    allowed = post(
        manager, path, {**assignment, "employee_id": fixture["employees"][1]}
    )
    assert allowed.status_code == 200, allowed.text
