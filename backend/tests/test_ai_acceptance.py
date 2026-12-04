"""PostgreSQL acceptance for read-only recommendations and complete journeys."""

from sqlalchemy import select
from conftest import post
from backend.app import ai, models as m
from backend.app.db import SessionLocal
from backend.app.worker import run_once


def test_recommendation_rechecks_facts_after_provider(fixture, monkeypatch):
    original = ai.recommend

    def changed(*args, **kwargs):
        result = original(*args, **kwargs)
        with SessionLocal.begin() as db:
            employee = db.get(m.Employee, fixture["employees"][0])
            employee.active = False
        return result

    monkeypatch.setattr(ai, "recommend", changed)
    response = post(
        fixture["clients"]["manager"],
        "/recommendations",
        {
            "schedule_id": fixture["schedule"],
            "requirement_id": fixture["requirements"][0],
        },
    )
    assert response.status_code == 409, response.text
    assert "candidates" not in response.json()


def test_recommendation_rechecks_revoked_session(fixture, monkeypatch):
    original = ai.recommend

    def revoked(*args, **kwargs):
        result = original(*args, **kwargs)
        with SessionLocal.begin() as db:
            sessions = db.scalars(
                select(m.AuthSession).where(
                    m.AuthSession.user_id == fixture["users"][0]
                )
            )
            for session in sessions:
                session.revoked = True
        return result

    monkeypatch.setattr(ai, "recommend", revoked)
    response = post(
        fixture["clients"]["manager"],
        "/recommendations",
        {
            "schedule_id": fixture["schedule"],
            "requirement_id": fixture["requirements"][0],
        },
    )
    assert response.status_code == 401, response.text
    assert "candidates" not in response.json()


def test_registration_ai_manual_solver_publish_swap_report(fixture):
    owner, alice, bob = [fixture["clients"][x] for x in ("manager", "alice", "bob")]
    for client, shift in zip((alice, bob), fixture["shifts"]):
        assert post(client, f"/shifts/{shift}/registrations/me").status_code == 200
    advice = post(
        owner,
        "/recommendations",
        {
            "schedule_id": fixture["schedule"],
            "requirement_id": fixture["requirements"][0],
        },
    )
    assert advice.status_code == 200, advice.text
    assert advice.json()["mode"] == "fallback"
    assert len(advice.json()["input_hash"]) == 64
    assert (
        post(
            alice,
            "/recommendations",
            {
                "schedule_id": fixture["schedule"],
                "requirement_id": fixture["requirements"][0],
            },
        ).status_code
        == 403
    )
    # Advice has no scheduling side effects.
    with SessionLocal() as db:
        assert not list(db.scalars(select(m.Assignment)))
    for i in range(2):
        response = post(
            owner,
            f"/schedules/{fixture['schedule']}/assignments",
            {
                "version": i + 1,
                "employee_id": fixture["employees"][i],
                "requirement_id": fixture["requirements"][i],
            },
        )
        assert response.status_code == 200, response.text
    # Exercise actual CP-SAT/worker with locked manual allocations.
    with SessionLocal.begin() as db:
        for assignment in db.scalars(select(m.Assignment)):
            assignment.locked = True
    job = post(
        owner, f"/schedules/{fixture['schedule']}/optimization-jobs", {"version": 3}
    )
    assert job.status_code == 202, job.text
    assert run_once()
    jid = job.json()["id"]
    result = owner.get(f"/api/v1/optimization-jobs/{jid}").json()
    assert result["status"] == "completed"
    assert result["result"]["validation"]["valid"]
    applied = post(owner, f"/optimization-jobs/{jid}/apply", {"version": 3})
    assert applied.status_code == 200, applied.text
    revision = owner.get("/api/v1/me").json()["branch"]["revision"]
    published = post(
        owner,
        f"/schedules/{fixture['schedule']}/publish",
        {
            "version": applied.json()["version"],
            "input_revision": revision,
        },
    )
    assert published.status_code == 200, published.text
    source = alice.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    target = bob.get("/api/v1/me/schedule").json()[0]["assignment_id"]
    swap = post(
        alice,
        "/swap-requests",
        {
            "source_id": source,
            "target_id": target,
            "reason": "Synthetic acceptance",
        },
    )
    assert swap.status_code == 201, swap.text
    path = f"/swap-requests/{swap.json()['id']}"
    assert post(bob, path + "/accept", {"version": 1}).status_code == 200
    approved = post(owner, path + "/approve", {"version": 2})
    assert approved.status_code == 200, approved.text
    assert (
        alice.get("/api/v1/me/schedule").json()[0]["shift"]["id"]
        == fixture["shifts"][1]
    )
    report = owner.get(f"/api/v1/reports?pid={fixture['period']}").json()
    assert (report["total_assignments"], report["total_minutes"]) == (2, 480)
    own = alice.get(f"/api/v1/reports?pid={fixture['period']}").json()
    assert own["total_minutes"] == 240 and len(own["items"]) == 1
