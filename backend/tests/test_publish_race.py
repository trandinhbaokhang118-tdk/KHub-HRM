from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from sqlalchemy import func, select

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def test_publish_race_one_notification_per_account_per_revision(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    sid = fixture["schedule"]
    for version, requirement in enumerate(fixture["requirements"], start=1):
        response = post(
            owner,
            f"/schedules/{sid}/assignments",
            {
                "version": version,
                "employee_id": fixture["employees"][0],
                "requirement_id": requirement,
            },
        )
        assert response.status_code == 200, response.text

    path = f"/periods/{fixture['period']}/schedules"
    for revision in [1, 2]:
        draft = post(owner, path).json()
        sid = draft["id"]
        publish_path = f"/schedules/{sid}/publish"
        payload = {
            "version": draft["version"],
            "input_revision": owner.get("/api/v1/me").json()["branch"]["revision"],
        }
        start = Barrier(2)

        def publish(key):
            start.wait(timeout=10)
            return key, post(owner, publish_path, payload, key)

        keys = [f"publish-{sid}-{i}" for i in range(2)]
        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(publish, keys))
        assert sorted(r.status_code for _, r in results) == [200, 409]
        key, winner = next(pair for pair in results if pair[1].status_code == 200)
        assert post(owner, publish_path, payload, key).json() == winner.json()
        schedules = owner.get("/api/v1" + path).json()
        assert [row["id"] for row in schedules if row["state"] == "published"] == [sid]
        shifts = alice.get("/api/v1/me/schedule").json()
        assert len(shifts) == 2
        assert {item["assignment_id"] for item in shifts} == {
            item["id"] for item in draft["assignments"]
        }
        notices = alice.get("/api/v1/notifications").json()
        assert len(notices) == revision
        assert len({n["event_key"] for n in notices}) == revision
        assert (
            notices[0]["event_key"] == f"schedule-published:{sid}:{fixture['users'][1]}"
        )
        assert fixture["clients"]["bob"].get("/api/v1/notifications").json() == []
        with SessionLocal() as db:
            assert (
                db.scalar(
                    select(func.count())
                    .select_from(m.Audit)
                    .where(
                        m.Audit.action == "schedule.publish", m.Audit.resource_id == sid
                    )
                )
                == 1
            )
