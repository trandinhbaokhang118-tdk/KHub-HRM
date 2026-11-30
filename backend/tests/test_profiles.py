from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal


def test_department_employment_and_profile_history(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    bob = fixture["clients"]["bob"]
    dept = post(owner, "/departments", {"name": "Service"}).json()
    eid = fixture["employees"][0]
    payload = {
        "department_id": dept["id"],
        "employment_status": "probation",
        "position": "Service lead",
        "reason": "Trial appointment",
        "version": 1,
    }
    assert (
        owner.put(f"/api/v1/employees/{eid}/employment", json=payload).status_code
        == 200
    )
    assert (
        owner.put(f"/api/v1/employees/{eid}/employment", json=payload).status_code
        == 409
    )
    assert (
        alice.put(
            f"/api/v1/employees/{eid}/employment", json={**payload, "version": 2}
        ).status_code
        == 403
    )
    assert bob.get(f"/api/v1/employees/{eid}/profile-history").status_code == 404
    history = alice.get(f"/api/v1/employees/{eid}/profile-history").json()
    assert history[0]["before"]["position"] == "Nhân viên"
    assert history[0]["after"]["employment_status"] == "probation"
    with SessionLocal.begin() as db:
        other = m.Organization(owner_id=fixture["users"][2], name="Foreign")
        db.add(other)
        db.flush()
        foreign = m.Department(organization_id=other.id, name="Foreign department")
        db.add(foreign)
        db.flush()
        did = foreign.id
    assert (
        owner.put(
            f"/api/v1/employees/{eid}/employment",
            json={**payload, "department_id": did, "version": 2},
        ).status_code
        == 422
    )


def test_profile_request_review_and_stale_employee(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    bob = fixture["clients"]["bob"]
    request = post(
        alice,
        "/profile-requests",
        {"name": "Alice Updated", "reason": "Correct display name"},
    ).json()
    rid = request["id"]
    assert (
        post(
            alice,
            "/profile-requests",
            {"name": "Duplicate", "reason": "Another change"},
        ).status_code
        == 409
    )
    assert bob.get("/api/v1/profile-requests").json()["total"] == 0
    assert (
        post(
            alice,
            f"/profile-requests/{rid}/approve",
            {"version": 1, "reason": "Self approval"},
        ).status_code
        == 403
    )
    approved = post(
        owner,
        f"/profile-requests/{rid}/approve",
        {"version": 1, "reason": "Identity reviewed"},
    )
    assert approved.status_code == 200, approved.text
    assert alice.get("/api/v1/me").json()["name"] == "Alice Updated"
    assert (
        post(
            owner,
            f"/profile-requests/{rid}/approve",
            {"version": 1, "reason": "Replay"},
        ).status_code
        == 409
    )
    rid = post(
        alice,
        "/profile-requests",
        {"name": "Stale change", "reason": "Request before edit"},
    ).json()["id"]
    with SessionLocal.begin() as db:
        db.get(m.Employee, fixture["employees"][0]).version += 1
    assert (
        post(
            owner,
            f"/profile-requests/{rid}/approve",
            {"version": 1, "reason": "Stale cannot apply"},
        ).status_code
        == 409
    )
    assert (
        post(
            alice,
            f"/profile-requests/{rid}/cancel",
            {"version": 1, "reason": "Submit again later"},
        ).status_code
        == 200
    )
