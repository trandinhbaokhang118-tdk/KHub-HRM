from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from sqlalchemy import select, func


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
    activity_url = f"/api/v1/employee-records/{eid}/activity"
    assert alice.get(activity_url).status_code == 403
    assert owner.get("/api/v1/employee-records/missing/activity").status_code == 404
    result = owner.get(activity_url).json()
    assert result["items"][0]["label"] == "Cập nhật thông tin công việc"
    assert set(result["items"][0]) == {"id", "label", "section", "created_at"}
    assert owner.get(activity_url + "?page=2").json()["items"] == []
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


def test_approve_matching_name_after_unrelated_profile_update(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    eid = fixture["employees"][0]
    with SessionLocal() as db:
        name = db.get(m.Employee, eid).name
    response = post(
        alice,
        "/profile-requests",
        {
            "name": name,
            "reason": "Confirm current display name",
        },
    )
    assert response.status_code == 201
    rid = response.json()["id"]
    with SessionLocal.begin() as db:
        emp = db.get(m.Employee, eid)
        emp.position = "Updated position"
        emp.version += 1
        current_version = emp.version
        events = db.scalar(select(func.count()).select_from(m.ProfileEvent))
    # A stale request version must still fail even when the name already matches.
    assert (
        post(
            owner,
            f"/profile-requests/{rid}/approve",
            {
                "version": 99,
                "reason": "ok",
            },
        ).status_code
        == 409
    )
    assert (
        post(
            alice,
            f"/profile-requests/{rid}/approve",
            {
                "version": 1,
                "reason": "ok",
            },
        ).status_code
        == 403
    )
    response = post(
        owner,
        f"/profile-requests/{rid}/approve",
        {
            "version": 1,
            "reason": "ok",
        },
    )
    assert response.status_code == 200, response.text
    with SessionLocal() as db:
        emp = db.get(m.Employee, eid)
        request = db.get(m.ProfileRequest, rid)
        assert (emp.name, emp.position, emp.version) == (
            name,
            "Updated position",
            current_version,
        )
        assert request.status == "approved"
        assert request.decision_reason == "ok"
        assert request.decided_by == fixture["users"][0]
        assert db.scalar(select(func.count()).select_from(m.ProfileEvent)) == events
    assert (
        post(
            owner,
            f"/profile-requests/{rid}/approve",
            {
                "version": 1,
                "reason": "ok",
            },
        ).status_code
        == 409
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


def test_additional_profile_form_applies_only_after_approval(fixture):
    alice = fixture["clients"]["alice"]
    owner = fixture["clients"]["manager"]
    bob = fixture["clients"]["bob"]
    changes = {
        "emergency_phone": "0901234567",
        "marital_status": "Chưa kết hôn",
        "ethnicity": "Kinh",
        "religion": "Không theo tôn giáo nào",
    }
    created = post(
        alice,
        "/profile-requests",
        {
            "name": "Ignored name",
            "reason": "Update additional information",
            "additional_changes": changes,
        },
    )
    assert created.status_code == 201, created.text
    rid = created.json()["id"]
    assert (
        alice.get("/api/v1/mobile/own-profile").json()["personal"]["ethnicity"] is None
    )
    assert all(
        item["id"] != rid
        for item in bob.get("/api/v1/profile-requests").json()["items"]
    )
    assert (
        post(
            alice, f"/profile-requests/{rid}/approve", {"version": 1, "reason": "ok"}
        ).status_code
        == 403
    )
    assert (
        post(
            owner, f"/profile-requests/{rid}/approve", {"version": 1, "reason": "ok"}
        ).status_code
        == 200
    )
    profile = alice.get("/api/v1/mobile/own-profile").json()
    assert profile["name"] != "Ignored name"
    assert {k: profile["personal"][k] for k in changes} == changes
