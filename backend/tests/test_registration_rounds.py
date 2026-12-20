from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

from sqlalchemy import select
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.registration_settings import run_registration_reviews
from conftest import post, assign_all


def initial(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    base = f"/registration-settings/{fixture['period']}"
    shift = f"/shifts/{fixture['shifts'][0]}/registrations/me"
    assert post(alice, shift, {}).status_code == 200
    response = post(owner, base + "/review", {})
    assert response.status_code == 200, response.text
    return owner, alice, base, shift


def opening(version=1):
    return dict(version=version, deadline=(m.now() + timedelta(hours=1)).isoformat())


def test_changes_and_published_history(fixture):
    owner, alice, base, shift = initial(fixture)
    assign_all(fixture)

    def published():
        with SessionLocal() as db:
            return (
                db.get(m.Schedule, fixture["schedule"]).publication_snapshot,
                set(db.scalars(select(m.ActiveAssignment.id))),
            )

    before = published()
    assert alice.delete("/api/v1" + shift).status_code == 409
    assert post(alice, base + "/reopen", opening()).status_code == 403
    assert (
        post(
            owner, base + "/reopen", dict(version=1, deadline=m.now().isoformat())
        ).status_code
        == 422
    )
    assert post(owner, base + "/reopen", opening()).status_code == 200
    assert post(owner, base + "/reopen", opening()).status_code == 409
    review = base + "/review"
    token = owner.get("/api/v1" + review).json()["token"]
    assert alice.delete("/api/v1" + shift).is_success
    assert post(
        alice, f"/shifts/{fixture['shifts'][1]}/registrations/me", {}
    ).is_success
    assert post(owner, review, dict(token=token)).status_code == 409
    info = owner.get("/api/v1" + review).json()
    assert info["removed"][0]["shift_id"] == fixture["shifts"][0]
    assert info["added"][0]["shift_id"] == fixture["shifts"][1]
    with ThreadPoolExecutor(2) as pool:
        codes = list(
            pool.map(
                lambda _: post(owner, review, dict(token=info["token"])).status_code,
                range(2),
            )
        )
    assert sorted(codes) == [200, 409]
    assert published() == before
    assert post(owner, base + "/reopen", opening()).status_code == 409
    assert post(owner, base + "/reopen", opening(2)).status_code == 200
    info = owner.get("/api/v1" + review).json()
    assert post(owner, review, dict(token=info["token"])).status_code == 409
    assert post(
        owner, review, dict(token=info["token"], close_unchanged=True)
    ).is_success
    assert owner.get("/api/v1" + review).json()["version"] == 3


def test_removal_and_automatic_deadline(fixture, monkeypatch):
    owner, alice, base, shift = initial(fixture)
    assert post(owner, base + "/reopen", opening()).is_success
    assert alice.delete("/api/v1" + shift).is_success
    review = base + "/review"
    info = owner.get("/api/v1" + review).json()
    assert post(owner, review, dict(token=info["token"])).json()["count"] == 0
    config = owner.get("/api/v1/registration-settings").json()
    assert owner.put(
        "/api/v1/registration-settings",
        json={**config, "enabled": True, "auto_review": True},
    ).is_success
    assert post(owner, base + "/reopen", opening(2)).is_success
    assert post(alice, shift, {}).is_success
    with SessionLocal.begin() as db:
        employee = db.get(m.Employee, fixture["employees"][0])
        employee.target_minutes = employee.weekly_minutes = 120
    run_registration_reviews()
    assert owner.get("/api/v1" + review).json()["reopened"]
    after = m.now() + timedelta(hours=2)
    monkeypatch.setattr(m, "now", lambda: after)
    run_registration_reviews()
    run_registration_reviews()
    info = owner.get("/api/v1" + review).json()
    assert info["reviewed"] and info["version"] == 3
    assert info["history"][-1]["warnings"]
    assert info["history"][-1]["actor_id"] is None


def test_legacy_receipt_and_started_shift(fixture, monkeypatch):
    owner, alice, base, shift = initial(fixture)
    with SessionLocal.begin() as db:
        first = db.get(m.RegistrationReview, fixture["period"])
        ids = [dict(employee_id=fixture["employees"][0], shift_id=fixture["shifts"][0])]
        first.snapshot = ids
        start = db.get(m.Shift, fixture["shifts"][0]).start_at
    assert post(
        owner,
        base + "/reopen",
        dict(version=1, deadline=(start + timedelta(minutes=10)).isoformat()),
    ).is_success
    info = owner.get("/api/v1" + base + "/review").json()
    assert not info["added"] and not info["removed"]
    assert info["history"][0]["added"][0]["label"]
    monkeypatch.setattr(m, "now", lambda: start)
    assert alice.delete("/api/v1" + shift).status_code == 409
    with SessionLocal() as db:
        assert db.get(m.RegistrationReview, fixture["period"]).snapshot == ids
