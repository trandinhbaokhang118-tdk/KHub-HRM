from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from sqlalchemy import select
from conftest import assign_all
from backend.app import models as m
from backend.app.db import SessionLocal


def test_personal_checkout_plan(fixture, monkeypatch):
    assign_all(fixture)
    owner, alice, bob = (fixture["clients"][k] for k in ("manager", "alice", "bob"))
    with SessionLocal.begin() as db:
        active = db.scalar(
            select(m.ActiveAssignment).where(
                m.ActiveAssignment.employee_id == fixture["employees"][0]
            )
        )
        start, end = active.start_at, active.end_at
        s = m.AttendanceSession(
            branch_id=fixture["branch"],
            employee_id=active.employee_id,
            user_id=fixture["users"][1],
            assignment_id=active.assignment_id,
            start_at=start,
        )
        db.add(s)
        db.flush()
        sid = s.id
    monkeypatch.setattr(m, "now", lambda: start + timedelta(minutes=30))
    url = "/api/v1/checkout-plans"
    listing = url + "?period_id=" + fixture["period"]
    path = url + "/" + sid
    assert owner.get(listing).json()[0]["version"] == 0
    assert owner.get(url + "?period_id=foreign").json() == []
    assert bob.get(listing).status_code == 403
    early = end - timedelta(hours=1)
    data = dict(version=0, reason="Personal leave", end_at=early.isoformat())
    assert alice.put(path, json=data).status_code == 403
    assert owner.put(url + "/foreign", json=data).status_code == 404
    for invalid in [
        start,
        start + timedelta(minutes=20),
        end,
        end + timedelta(minutes=1),
        early.replace(tzinfo=None),
    ]:
        assert (
            owner.put(path, json={**data, "end_at": invalid.isoformat()}).status_code
            == 422
        )
    with ThreadPoolExecutor(2) as pool:
        results = list(
            pool.map(lambda _: owner.put(path, json=data).status_code, range(2))
        )
    assert sorted(results) == [200, 409]
    assert owner.get(listing).json()[0]["version"] == 1
    result = alice.get("/api/v1/attendance-device/status").json()
    assert result["open_session"]["planned_end"]
    assert bob.get("/api/v1/attendance-device/status").json()["open_session"] is None
    with SessionLocal.begin() as db:
        s = db.get(m.AttendanceSession, sid)
        assert s.start_at == start and s.end_at is None and s.status == "open"
        assert db.get(m.Shift, fixture["shifts"][0]).end_at == end
        assert db.scalar(select(m.CheckoutPlan.end_at)) == early
        assert not db.scalar(select(m.WorkCorrection.id))
    data.update(version=1, end_at=end.isoformat())
    assert owner.put(path, json=data).status_code == 200
    with SessionLocal.begin() as db:
        s = db.get(m.AttendanceSession, sid)
        s.end_at = start + timedelta(minutes=31)
        s.status = "abandoned"
        s.version += 1
    assert owner.put(path, json=data).status_code == 404
    assert owner.get(listing).json() == []
