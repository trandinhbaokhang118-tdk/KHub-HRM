from concurrent.futures import ThreadPoolExecutor

from sqlalchemy import func, select

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import assign_all, post


def test_clear_draft_is_atomic_and_keeps_published_schedule(fixture):
    assign_all(fixture)
    owner = fixture["clients"]["manager"]
    path = f"/periods/{fixture['period']}/schedules"
    published = owner.get("/api/v1" + path).json()[0]
    original = f"/api/v1/schedules/{published['id']}/assignments"
    assert (
        owner.delete(original, params={"version": published["version"]}).status_code
        == 409
    )
    draft = post(owner, path).json()
    sid = draft["id"]
    url = f"/api/v1/schedules/{sid}/assignments"
    assert len(draft["assignments"]) == 2
    with SessionLocal.begin() as db:
        db.get(m.Assignment, draft["assignments"][0]["id"]).locked = True
    assert fixture["clients"]["alice"].delete(url + "?version=1").status_code == 403
    assert owner.delete(url + "?version=2").status_code == 409
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda _: owner.delete(url + "?version=1"), range(2)))
    assert sorted(r.status_code for r in results) == [200, 409]
    assert next(r for r in results if r.status_code == 200).json() == {
        "removed": 2,
        "version": 2,
    }
    assert owner.delete(url + "?version=2").json() == {"removed": 0, "version": 2}
    cleared, live = owner.get("/api/v1" + path).json()
    assert cleared["assignments"] == [] and live == published
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.ActiveAssignment)) == 2
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Audit)
                .where(
                    m.Audit.resource_id == sid, m.Audit.action == "assignment.clear:2"
                )
            )
            == 1
        )
    response = post(
        owner,
        f"/schedules/{sid}/assignments",
        {
            "version": 2,
            "employee_id": fixture["employees"][0],
            "requirement_id": fixture["requirements"][0],
        },
    )
    assert response.status_code == 200, response.text


def test_clear_and_publish_same_draft(fixture):
    assign_all(fixture)
    owner = fixture["clients"]["manager"]
    path = f"/periods/{fixture['period']}/schedules"
    original = owner.get("/api/v1" + path).json()[0]
    draft = post(owner, path).json()
    sid = draft["id"]
    version = draft["version"]
    revision = owner.get("/api/v1/me").json()["branch"]["revision"]
    with ThreadPoolExecutor(2) as pool:
        clear = pool.submit(
            owner.delete, f"/api/v1/schedules/{sid}/assignments?version={version}"
        )
        publish = pool.submit(
            post,
            owner,
            f"/schedules/{sid}/publish",
            {"version": version, "input_revision": revision},
        )
        assert sorted([clear.result().status_code, publish.result().status_code]) == [
            200,
            409,
        ]
    latest, previous = owner.get("/api/v1" + path).json()
    assert latest["version"] == version + 1
    if publish.result().status_code == 200:
        assert latest["state"] == "published" and previous["state"] == "superseded"
        assert latest["assignments"] == draft["assignments"]
        live = latest
    else:
        assert latest["state"] == "draft" and not latest["assignments"]
        assert previous == original
        live = previous
    active = [
        item["assignment_id"]
        for user in ("alice", "bob")
        for item in fixture["clients"][user].get("/api/v1/me/schedule").json()
    ]
    assert len(active) == len(set(active)) == 2
    assert set(active) == {item["id"] for item in live["assignments"]}
