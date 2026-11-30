from datetime import timedelta

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import assign_all, post


def test_dashboard_sources_and_branch_scope(fixture):
    owner = fixture["clients"]["manager"]
    employee = fixture["clients"]["alice"]
    pid = fixture["period"]
    report_url = f"/api/v1/reports?pid={pid}"
    assert owner.get(report_url).json()["total_minutes"] == 0
    assert owner.get(report_url).json()["published_revision"] is None
    assert len(owner.get(f"/api/v1/periods/{pid}/shifts").json()) == 2
    assign_all(fixture)
    published = owner.get(report_url).json()
    assert published["total_minutes"] == 480
    assert published["total_assignments"] == 2
    assert published["published_revision"] == 1
    own = employee.get(report_url).json()
    assert [row["id"] for row in own["items"]] == [fixture["employees"][0]]
    assert own["total_minutes"] == 240
    # A revision remains a draft and must not alter published report totals.
    response = post(owner, f"/periods/{pid}/schedules")
    assert response.status_code == 201, response.text
    assert response.json()["state"] == "draft"
    assert owner.get(report_url).json() == published
    with SessionLocal.begin() as db:
        source = db.get(m.Period, pid)
        branch = m.Branch(name="Other tenant")
        db.add(branch)
        db.flush()
        period = m.Period(
            branch_id=branch.id,
            start_at=source.start_at,
            end_at=source.end_at,
            deadline=source.start_at - timedelta(days=1),
        )
        db.add(period)
        db.flush()
        foreign_pid = period.id
        foreign_branch = branch.id
    for actor in [owner, employee]:
        for path in [
            f"/reports?pid={foreign_pid}",
            f"/periods/{foreign_pid}/shifts",
            f"/periods/{foreign_pid}/schedules",
        ]:
            expected = 403 if actor is employee and path.endswith("/schedules") else 404
            assert actor.get("/api/v1" + path).status_code == expected
        assert actor.get(report_url, headers={"X-Branch-ID": foreign_branch}).status_code == 403
