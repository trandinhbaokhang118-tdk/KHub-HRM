from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
import pytest
from conftest import post, assign_all, PASSWORD
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.worker import run_once


def test_auth_logout_password_and_scope(fixture):
    c = fixture["clients"]["alice"]
    assert c.get("/api/v1/employees").status_code == 403
    assert (
        c.post(
            "/api/v1/auth/refresh", headers={"Origin": "https://evil.test"}
        ).status_code
        == 403
    )
    assert c.post("/api/v1/auth/logout").status_code == 200
    assert c.get("/api/v1/me").status_code == 401
    c = fixture["clients"]["bob"]
    r = c.put(
        "/api/v1/auth/password",
        json={
            "current_password": PASSWORD,
            "new_password": "Changed-Test-Password-2026!",
        },
    )
    assert r.status_code == 200
    assert c.get("/api/v1/me").status_code == 401
    assert (
        c.post(
            "/api/v1/auth/login", json={"login": "bob", "password": PASSWORD}
        ).status_code
        == 401
    )


def test_employee_crud_persistence_and_stale(paid_employee_capacity):
    fixture = paid_employee_capacity
    c = fixture["clients"]["manager"]
    rows = c.get("/api/v1/employees").json()["items"]
    assert any(row["account_role"] == "employee" for row in rows)
    assert all(
        row["account_role"] in {None, "owner", "admin", "employee"} for row in rows
    )
    body = {
        "code": "NEW",
        "name": "Nhân viên mới",
        "target_minutes": 600,
        "weekly_minutes": 1200,
        "skills": [{"skill_id": fixture["skill"], "level": 2}],
    }
    r = post(c, "/employees", body)
    assert r.status_code == 201, r.text
    emp = r.json()
    assert c.get("/api/v1/employees?q=NEW").json()["total"] == 1
    assert post(c, "/employees", body).status_code == 409
    updated = {**body, "name": "Đã cập nhật", "version": emp["version"], "active": True}
    assert c.patch("/api/v1/employees/" + emp["id"], json=updated).status_code == 200
    assert c.patch("/api/v1/employees/" + emp["id"], json=updated).status_code == 409
    from zoneinfo import ZoneInfo

    today = m.now().astimezone(ZoneInfo("Asia/Ho_Chi_Minh")).date()
    endpoint = f"/api/v1/employees/{emp['id']}?version=2"
    details = {"leave_date": today.isoformat(), "note": "Synthetic handover"}
    assert (
        fixture["clients"]["alice"]
        .request("DELETE", endpoint, json=details)
        .status_code
        == 403
    )
    tomorrow = (today + timedelta(days=1)).isoformat()
    assert (
        c.request(
            "DELETE", endpoint, json={**details, "leave_date": tomorrow}
        ).status_code
        == 422
    )
    assert c.request("DELETE", endpoint, json=details).status_code == 200
    with SessionLocal() as db:
        profile = db.get(m.Employee, emp["id"]).profile_data
        assert profile["termination_date"] == today.isoformat()
        assert profile["termination_note"] == details["note"]
    assert not c.get("/api/v1/employees?q=NEW").json()["items"][0]["active"]


def test_cross_branch_skill_assignment_and_job_hidden(fixture):
    with SessionLocal.begin() as db:
        other = m.Branch(name="Other")
        db.add(other)
        db.flush()
        skill = m.Skill(branch_id=other.id, name="Secret")
        db.add(skill)
        db.flush()
        sid = skill.id
    c = fixture["clients"]["manager"]
    assert (
        post(
            c,
            "/employees",
            {"code": "BAD", "name": "Bad", "skills": [{"skill_id": sid, "level": 1}]},
        ).status_code
        == 422
    )
    assert (
        post(
            fixture["clients"]["alice"],
            f"/schedules/{fixture['schedule']}/optimization-jobs",
            {"version": 1},
        ).status_code
        == 403
    )


def test_manual_publish_idempotency_and_immutable_history(fixture):
    c = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    assert (
        post(
            c,
            f"/schedules/{fixture['schedule']}/publish",
            {"version": 1, "input_revision": 1},
        ).status_code
        == 422
    )
    for i in range(2):
        assert (
            post(
                c,
                f"/schedules/{fixture['schedule']}/assignments",
                {
                    "version": i + 1,
                    "employee_id": fixture["employees"][i],
                    "requirement_id": fixture["requirements"][i],
                },
            ).status_code
            == 200
        )
    personal = f"/api/v1/me/schedule?pid={fixture['period']}"
    assert alice.get(personal).json() == []
    revision = c.get("/api/v1/me").json()["branch"]["revision"]
    data = {"version": 3, "input_revision": revision}
    first = post(c, f"/schedules/{fixture['schedule']}/publish", data, "same-publish")
    assert first.status_code == 200, first.text
    (published_shift,) = alice.get(personal).json()
    assert published_shift["shift"]["id"] == fixture["shifts"][0]
    assert published_shift["requirement_id"] == fixture["requirements"][0]
    assert (
        post(
            c, f"/schedules/{fixture['schedule']}/publish", data, "same-publish"
        ).json()
        == first.json()
    )
    assert (
        post(
            c,
            f"/schedules/{fixture['schedule']}/publish",
            {**data, "version": 4},
            "same-publish",
        ).status_code
        == 409
    )
    assert len(alice.get("/api/v1/me/schedule").json()) == 1
    assert (
        post(
            c,
            f"/schedules/{fixture['schedule']}/assignments",
            {
                "version": 4,
                "employee_id": fixture["employees"][2],
                "requirement_id": fixture["requirements"][0],
            },
        ).status_code
        == 409
    )
    report = c.get("/api/v1/reports?pid=" + fixture["period"]).json()
    assert report["total_minutes"] == 480 and report["total_assignments"] == 2
    own = alice.get("/api/v1/reports?pid=" + fixture["period"]).json()
    assert len(own["items"]) == 1 and own["total_minutes"] == 240
    with SessionLocal() as db:
        assert (
            db.get(m.Schedule, fixture["schedule"]).publication_snapshot["rest_minutes"]
            == 480
        )


def test_swap_complete_three_actors_and_concurrent_approval(fixture):
    assign_all(fixture)
    manager, alice, bob, eve = [
        fixture["clients"][x] for x in ["manager", "alice", "bob", "eve"]
    ]
    source = alice.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    target = bob.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    created = post(
        alice,
        "/swap-requests",
        {"source_id": source, "target_id": target, "reason": "Đổi thời gian cá nhân"},
    )
    assert created.status_code == 201, created.text
    item = created.json()
    url = "/swap-requests/" + item["id"]
    assert post(eve, url + "/accept", {"version": 1}).status_code == 404
    assert post(manager, url + "/approve", {"version": 1}).status_code == 409
    assert post(bob, url + "/accept", {"version": 1}).status_code == 200
    with ThreadPoolExecutor(2) as pool:
        responses = list(
            pool.map(
                lambda _: post(manager, url + "/approve", {"version": 2}), range(2)
            )
        )
    assert sorted(r.status_code for r in responses) == [200, 409], [
        r.text for r in responses
    ]
    assert (
        alice.get("/api/v1/me/schedule").json()[0]["shift"]["id"]
        == fixture["shifts"][1]
    )
    assert (
        bob.get("/api/v1/me/schedule").json()[0]["shift"]["id"] == fixture["shifts"][0]
    )
    assert manager.get("/api/v1/swap-requests").json()[0]["version"] == 3
    versions = manager.get("/api/v1/periods/" + fixture["period"] + "/schedules").json()
    assert len(versions) == 2 and versions[1]["state"] == "superseded"
    assert (
        manager.get("/api/v1/reports?pid=" + fixture["period"]).json()["total_minutes"]
        == 480
    )


def test_swap_cancel_races_approval(fixture):
    from threading import Barrier

    assign_all(fixture)
    owner, sender, recipient = [fixture["clients"][k] for k in ("manager", "alice", "bob")]
    path = "/api/v1/me/schedule"
    before = [client.get(path).json()[0] for client in (sender, recipient)]
    created = post(
        sender,
        "/swap-requests",
        {
            "source_id": before[0]["assignment_id"],
            "target_id": before[1]["assignment_id"],
            "reason": "Concurrent decision",
        },
    )
    assert created.status_code == 201
    url = "/swap-requests/" + created.json()["id"]
    assert post(recipient, url + "/accept", {"version": 1}).status_code == 200
    barrier = Barrier(2)

    def decide(client, action):
        barrier.wait(timeout=10)
        return post(client, url + action, {"version": 2})

    with ThreadPoolExecutor(2) as pool:
        approve = pool.submit(decide, owner, "/approve")
        cancel = pool.submit(decide, sender, "/cancel")
    assert sorted([approve.result().status_code, cancel.result().status_code]) == [200, 409]
    approved = approve.result().status_code == 200
    for client in (owner, sender, recipient):
        row, = client.get("/api/v1/swap-requests").json()
        assert row["version"] == 3
        assert row["status"] == ("approved" if approved else "cancelled")
    for i, client in enumerate((sender, recipient)):
        shift, = client.get(path).json()
        assert shift["shift"]["id"] == before[1 - i if approved else i]["shift"]["id"]
    assert owner.get("/api/v1/approvals").json()["counts"]["swap"] == 0


def test_swap_invalid_skills_rolls_back(fixture):
    # Both original allocations valid but Alice cannot take Bob's specialist slot.
    with SessionLocal.begin() as db:
        skill = m.Skill(branch_id=fixture["branch"], name="Special")
        db.add(skill)
        db.flush()
        req = db.get(m.Requirement, fixture["requirements"][1])
        req.skills = {skill.id: 1}
        db.add(
            m.EmployeeSkill(
                employee_id=fixture["employees"][1], skill_id=skill.id, level=1
            )
        )
    assign_all(fixture)
    alice, bob, manager = [fixture["clients"][x] for x in ["alice", "bob", "manager"]]
    source = alice.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    target = bob.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    swap = post(
        alice,
        "/swap-requests",
        {"source_id": source, "target_id": target, "reason": "Test invalid swap"},
    ).json()
    assert (
        post(
            bob, "/swap-requests/" + swap["id"] + "/accept", {"version": 1}
        ).status_code
        == 200
    )
    assert (
        post(
            manager, "/swap-requests/" + swap["id"] + "/approve", {"version": 2}
        ).status_code
        == 422
    )
    assert alice.get("/api/v1/me/schedule").json()[0]["assignment_id"] == source
    assert (
        len(manager.get("/api/v1/periods/" + fixture["period"] + "/schedules").json())
        == 1
    )


def test_concurrent_assignments_stale_version(fixture):
    c = fixture["clients"]["manager"]
    with ThreadPoolExecutor(2) as pool:
        responses = list(
            pool.map(
                lambda eid: post(
                    c,
                    f"/schedules/{fixture['schedule']}/assignments",
                    {
                        "version": 1,
                        "employee_id": eid,
                        "requirement_id": fixture["requirements"][0],
                    },
                ),
                fixture["employees"][:2],
            )
        )
    assert sorted(r.status_code for r in responses) == [200, 409]
    assert (
        len(
            c.get("/api/v1/periods/" + fixture["period"] + "/schedules").json()[0][
                "assignments"
            ]
        )
        == 1
    )


def test_overlap_and_missing_availability_rejected(fixture):
    c = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        a = db.get(m.Shift, fixture["shifts"][0])
        b = db.get(m.Shift, fixture["shifts"][1])
        b.start_at = a.start_at + timedelta(hours=2)
        b.end_at = a.end_at + timedelta(hours=2)
    assert (
        post(
            c,
            f"/schedules/{fixture['schedule']}/assignments",
            {
                "version": 1,
                "employee_id": fixture["employees"][0],
                "requirement_id": fixture["requirements"][0],
            },
        ).status_code
        == 200
    )
    assert (
        post(
            c,
            f"/schedules/{fixture['schedule']}/assignments",
            {
                "version": 2,
                "employee_id": fixture["employees"][0],
                "requirement_id": fixture["requirements"][1],
            },
        ).status_code
        == 422
    )
    with SessionLocal.begin() as db:
        db.execute(
            m.Availability.__table__.delete().where(
                m.Availability.employee_id == fixture["employees"][1]
            )
        )
    assert (
        post(
            c,
            f"/schedules/{fixture['schedule']}/assignments",
            {
                "version": 2,
                "employee_id": fixture["employees"][1],
                "requirement_id": fixture["requirements"][1],
            },
        ).status_code
        == 422
    )


def test_availability_deadline_registration_and_revision(fixture):
    alice, manager = fixture["clients"]["alice"], fixture["clients"]["manager"]
    me = alice.get("/api/v1/me").json()
    rev = me["branch"]["revision"]
    shifts = alice.get("/api/v1/periods/" + fixture["period"] + "/shifts").json()
    body = {
        "revision": rev,
        "intervals": [
            {"start_at": shifts[0]["start_at"], "end_at": shifts[0]["end_at"]}
        ],
    }
    assert (
        alice.put(
            "/api/v1/periods/" + fixture["period"] + "/availability/me", json=body
        ).status_code
        == 200
    )
    assert (
        alice.put(
            "/api/v1/periods/" + fixture["period"] + "/availability/me", json=body
        ).status_code
        == 409
    )
    assert (
        post(alice, "/shifts/" + fixture["shifts"][0] + "/registrations/me").status_code
        == 200
    )
    assert (
        post(alice, "/shifts/" + fixture["shifts"][1] + "/registrations/me").status_code
        == 200
    )
    # Direct shift selection also declares availability (employee-app requirement).
    availability = alice.get(
        "/api/v1/periods/" + fixture["period"] + "/availability"
    ).json()
    assert availability
    rev = manager.get("/api/v1/me").json()["branch"]["revision"]
    assert (
        manager.patch(
            "/api/v1/periods/" + fixture["period"],
            json={
                "revision": rev,
                "registration_open": False,
                "deadline": "2030-01-06T12:00:00+07:00",
            },
        ).status_code
        == 200
    )
    assert (
        post(alice, "/shifts/" + fixture["shifts"][0] + "/registrations/me").status_code
        == 409
    )


def test_optimizer_worker_apply_and_stale(fixture):
    c = fixture["clients"]["manager"]
    job = post(
        c, f"/schedules/{fixture['schedule']}/optimization-jobs", {"version": 1}
    ).json()
    assert run_once()
    result = c.get("/api/v1/optimization-jobs/" + job["id"]).json()
    assert result["status"] == "completed" and result["result"]["solver_status"] in [
        "OPTIMAL",
        "FEASIBLE",
    ]
    assert result["result"]["validation"]["violations"] == []
    assert (
        post(
            c, "/optimization-jobs/" + job["id"] + "/apply", {"version": 1}
        ).status_code
        == 200
    )
    assert (
        post(
            c, "/optimization-jobs/" + job["id"] + "/apply", {"version": 1}
        ).status_code
        == 409
    )
    stale = post(
        c, f"/schedules/{fixture['schedule']}/optimization-jobs", {"version": 2}
    ).json()
    post(c, "/skills", {"name": "New input"})
    assert run_once()
    assert c.get("/api/v1/optimization-jobs/" + stale["id"]).json()["status"] == "stale"
    assert (
        post(
            c, "/optimization-jobs/" + stale["id"] + "/apply", {"version": 2}
        ).status_code
        == 409
    )


def test_ai_fallback_only_valid_candidates(fixture):
    c = fixture["clients"]["manager"]
    data = post(
        c,
        "/recommendations",
        {
            "schedule_id": fixture["schedule"],
            "requirement_id": fixture["requirements"][0],
        },
    ).json()
    assert data["mode"] == "fallback" and len(data["candidates"]) == 3
    assert (
        post(
            c,
            f"/schedules/{fixture['schedule']}/assignments",
            {
                "version": 1,
                "employee_id": fixture["employees"][0],
                "requirement_id": fixture["requirements"][0],
            },
        ).status_code
        == 200
    )
    assert (
        post(
            c,
            "/recommendations",
            {
                "schedule_id": fixture["schedule"],
                "requirement_id": fixture["requirements"][0],
            },
        ).json()["candidates"]
        == []
    )


def test_postgres_exclusion_even_if_service_bypassed(fixture):
    assign_all(fixture)
    with SessionLocal() as db:
        current = db.scalar(
            select(m.ActiveAssignment).where(
                m.ActiveAssignment.employee_id == fixture["employees"][0]
            )
        )
        other = db.scalar(
            select(m.Assignment).where(
                m.Assignment.employee_id == fixture["employees"][1]
            )
        )
        db.add(
            m.ActiveAssignment(
                assignment_id=other.id,
                employee_id=current.employee_id,
                period_id=current.period_id,
                branch_id=current.branch_id,
                start_at=current.start_at,
                end_at=current.end_at,
            )
        )
        with pytest.raises(IntegrityError):
            db.flush()
        db.rollback()
