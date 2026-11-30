from backend.app import models as m
from backend.app.db import SessionLocal


def test_settings_atomic_snapshot_stale_policy_and_registration(fixture):
    f = fixture
    owner, alice = f["clients"]["manager"], f["clients"]["alice"]
    url = f"/api/v1/settings-snapshot?pid={f['period']}"
    snapshot = owner.get(url).json()
    assert snapshot["policy"]["revision"] == snapshot["registration"]["revision"]
    revision = snapshot["policy"]["revision"]
    response = owner.put("/api/v1/policy", json={"revision": revision, "rest_minutes": 600, "daily_minutes": 480})
    assert response.status_code == 200, response.text
    assert response.json()["revision"] == revision + 1
    stale = owner.put("/api/v1/policy", json={"revision": revision, "rest_minutes": 0, "daily_minutes": 1440})
    assert stale.status_code == 409
    assert owner.patch(f"/api/v1/periods/{f['period']}", json={"revision": revision, "deadline": snapshot["registration"]["deadline"], "registration_open": False}).status_code == 409
    fresh = owner.get(url).json()
    assert fresh["policy"]["rest_minutes"] == 600
    assert fresh["registration"]["registration_open"] is True
    assert fresh["policy"]["revision"] == fresh["registration"]["revision"] == revision + 1
    result = owner.patch(f"/api/v1/periods/{f['period']}", json={"revision": revision + 1, "deadline": fresh["registration"]["deadline"], "registration_open": False})
    assert result.status_code == 200, result.text
    assert result.json()["revision"] == revision + 2
    assert alice.get(url).status_code == 403
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Other settings scope")
        db.add(branch)
        db.flush()
        original = db.get(m.Period, f["period"])
        foreign = m.Period(branch_id=branch.id, start_at=original.start_at, end_at=original.end_at, deadline=original.deadline)
        db.add(foreign)
        db.flush()
        pid = foreign.id
    assert owner.get(f"/api/v1/settings-snapshot?pid={pid}").status_code == 404
    grant = owner.put(f"/api/v1/branches/{f['branch']}/managements/{f['users'][1]}", json={"version": 0, "active": True})
    assert grant.status_code == 200
    assert alice.get(url).status_code == 200
    assert alice.put("/api/v1/policy", json={"revision": revision + 2, "rest_minutes": 0, "daily_minutes": 480}).status_code == 403
