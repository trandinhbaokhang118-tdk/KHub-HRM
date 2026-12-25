from datetime import datetime, timezone

from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.services import preserve_published
from test_owner_settings import put


def test_publish_one_assignment_after_cutoff(fixture, monkeypatch):
    f = fixture
    manager, alice, bob = (f["clients"][k] for k in ("manager", "alice", "bob"))
    path = f"/schedules/{f['schedule']}"
    empty = post(manager, path + "/validate").json()
    assert not empty["valid"] and empty["violations"][0]["rule"] == "empty"
    assignment = {
        "version": 1,
        "employee_id": f["employees"][0],
        "requirement_id": f["requirements"][0],
    }
    assert post(manager, path + "/assignments", assignment).status_code == 200
    assert put(manager, "scheduling", {"close_sunday": True}).status_code == 200
    monkeypatch.setattr(m, "now", lambda: datetime(2030, 1, 7, tzinfo=timezone.utc))
    check = post(manager, path + "/validate").json()
    assert check["valid"] and check["assigned"] == 1 and check["required"] == 2
    assert check["shortage"][0]["missing"] == 1
    data = {
        "version": 2,
        "input_revision": manager.get("/api/v1/me").json()["branch"]["revision"],
    }
    assert post(alice, path + "/publish", data).status_code == 403
    assert post(manager, path + "/publish", {**data, "version": 1}).status_code == 409
    assert (
        post(manager, path + "/assignments", {**assignment, "version": 2}).status_code
        == 409
    )
    response = post(manager, path + "/publish", data)
    assert response.status_code == 200, response.text
    assert response.json()["state"] == "published"
    assert len(alice.get("/api/v1/me/schedule").json()) == 1
    assert bob.get("/api/v1/me/schedule").json() == []
    with SessionLocal() as db:
        preserve_published(db, db.get(m.Branch, f["branch"]))


def test_partial_publication_rechecks_availability(fixture):
    f = fixture
    manager = f["clients"]["manager"]
    path = f"/schedules/{f['schedule']}"
    assert (
        post(
            manager,
            path + "/assignments",
            {
                "version": 1,
                "employee_id": f["employees"][0],
                "requirement_id": f["requirements"][0],
            },
        ).status_code
        == 200
    )
    with SessionLocal.begin() as db:
        db.query(m.Availability).filter_by(employee_id=f["employees"][0]).delete()
    data = {
        "version": 2,
        "input_revision": manager.get("/api/v1/me").json()["branch"]["revision"],
    }
    assert post(manager, path + "/publish", data).status_code == 422
    assert f["clients"]["alice"].get("/api/v1/me/schedule").json() == []
