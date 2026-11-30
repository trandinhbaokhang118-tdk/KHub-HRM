from sqlalchemy import delete, select
from backend.app import models as m
from backend.app.db import SessionLocal


def test_direct_registration_and_owner_visibility(fixture):
    f = fixture
    alice = f["clients"]["alice"]
    path = f"/api/v1/shifts/{f['shifts'][0]}/registrations/me"
    with SessionLocal.begin() as db:
        db.execute(delete(m.Availability).where(m.Availability.employee_id == f["employees"][0]))
    assert alice.post(path).status_code == 200
    assert alice.post(path).status_code == 200
    with SessionLocal() as db:
        shift = db.get(m.Shift, f["shifts"][0])
        intervals = db.scalars(select(m.Availability).where(m.Availability.employee_id == f["employees"][0])).all()
        assert len(intervals) == 1
        assert (intervals[0].start_at, intervals[0].end_at) == (shift.start_at, shift.end_at)
    endpoint = f"/api/v1/periods/{f['period']}/registrations"
    assert alice.get(endpoint).status_code == 403
    response = f["clients"]["manager"].get(endpoint)
    assert response.status_code == 200, response.text
    assert response.json()[0]["employee_id"] == f["employees"][0]
    assert alice.delete(path).status_code == 200
    assert f["clients"]["manager"].get(endpoint).json() == []
