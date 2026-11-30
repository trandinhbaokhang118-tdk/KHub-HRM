from datetime import timedelta
from backend.app import models as m
from backend.app.db import SessionLocal
from sqlalchemy import select, func
from conftest import post


def create(owner, fixture, employee=0):
    return post(
        owner,
        "/staff-tasks",
        {
            "employee_id": fixture["employees"][employee],
            "title": "Clean service counter",
            "due_at": (m.now() + timedelta(days=1)).isoformat(),
            "checklist": ["Clean counter", "Check tools"],
        },
    )


def test_task_workflow_versions_and_privacy(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    bob = fixture["clients"]["bob"]
    item = create(owner, fixture).json()
    tid = item["id"]
    assert bob.get("/api/v1/staff-tasks").json()["total"] == 0
    assert (
        post(
            bob, f"/staff-tasks/{tid}/submit", {"version": 1, "reason": "All done"}
        ).status_code
        == 404
    )
    assert (
        post(
            alice, f"/staff-tasks/{tid}/submit", {"version": 1, "reason": "All done"}
        ).status_code
        == 409
    )
    assert (
        alice.put(
            f"/api/v1/staff-tasks/{tid}/progress",
            json={"version": 1, "done": [True, True]},
        ).status_code
        == 200
    )
    assert (
        alice.put(
            f"/api/v1/staff-tasks/{tid}/progress",
            json={"version": 1, "done": [False, True]},
        ).status_code
        == 409
    )
    assert (
        post(
            alice, f"/staff-tasks/{tid}/submit", {"version": 2, "reason": "All done"}
        ).status_code
        == 200
    )
    assert (
        post(
            alice, f"/staff-tasks/{tid}/approve", {"version": 3, "reason": "Checked"}
        ).status_code
        == 403
    )
    result = post(
        owner,
        f"/staff-tasks/{tid}/approve",
        {"version": 3, "reason": "Counter checked"},
    )
    assert result.status_code == 200
    assert result.json()["status"] == "completed"
    assert len(result.json()["history"]) == 4
    assert (
        post(
            owner, f"/staff-tasks/{tid}/cancel", {"version": 4, "reason": "Cancel now"}
        ).status_code
        == 409
    )


def test_delegate_cannot_approve_own_task_and_return(fixture):
    owner = fixture["clients"]["manager"]
    alice = fixture["clients"]["alice"]
    assert (
        owner.put(
            f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}",
            json={"version": 0, "active": True},
        ).status_code
        == 200
    )
    tid = create(alice, fixture).json()["id"]
    assert (
        alice.put(
            f"/api/v1/staff-tasks/{tid}/progress",
            json={"version": 1, "done": [True, True]},
        ).status_code
        == 200
    )
    assert (
        post(
            alice, f"/staff-tasks/{tid}/submit", {"version": 2, "reason": "Completed"}
        ).status_code
        == 200
    )
    assert (
        post(
            alice, f"/staff-tasks/{tid}/approve", {"version": 3, "reason": "Checked"}
        ).status_code
        == 403
    )
    assert (
        post(
            owner,
            f"/staff-tasks/{tid}/return",
            {"version": 3, "reason": "Please clean again"},
        ).json()["status"]
        == "assigned"
    )
    assert (
        post(
            owner,
            f"/staff-tasks/{tid}/cancel",
            {"version": 4, "reason": "No longer needed"},
        ).json()["status"]
        == "cancelled"
    )


def test_employee_cannot_create_or_spoof_task(fixture):
    alice = fixture["clients"]["alice"]
    assert create(alice, fixture).status_code == 403


def test_directory_filters_dates_count_and_privacy(fixture):
    owner, alice, bob = [fixture["clients"][key] for key in ("manager", "alice", "bob")]
    from datetime import datetime, timezone

    due = datetime.combine(
        (m.now() + timedelta(days=2)).date(),
        datetime.min.time(),
        timezone(timedelta(hours=7)),
    )
    for i in range(31):
        result = post(
            owner,
            "/staff-tasks",
            {
                "employee_id": fixture["employees"][0],
                "title": f"Filter item {i}",
                "due_at": due.isoformat(),
                "checklist": ["Finish"],
                "priority": "high",
            },
        )
        assert result.status_code == 201
    last = post(
        owner,
        "/staff-tasks",
        {
            "employee_id": fixture["employees"][1],
            "title": "Other item",
            "due_at": (due + timedelta(days=1)).isoformat(),
            "checklist": ["Finish"],
            "priority": "low",
        },
    )
    assert last.status_code == 201
    params = {
        "q": "Filter item",
        "priority": "high",
        "due_from": due.date().isoformat(),
        "due_to": due.date().isoformat(),
    }
    result = owner.get("/api/v1/staff-tasks", params=params).json()
    assert result["total"] == 31 and len(result["items"]) == 30
    assert (
        len(
            owner.get("/api/v1/staff-tasks", params={**params, "page": 2}).json()[
                "items"
            ]
        )
        == 1
    )
    assert bob.get("/api/v1/staff-tasks", params=params).json()["total"] == 0
    assert (
        alice.get(
            "/api/v1/staff-tasks", params={"employee_id": fixture["employees"][1]}
        ).json()["total"]
        == 0
    )
    assert (
        owner.get("/api/v1/staff-tasks", params={"priority": "wrong"}).status_code
        == 422
    )
    assert (
        owner.get(
            "/api/v1/staff-tasks",
            params={"due_from": "2027-02-01", "due_to": "2027-01-01"},
        ).status_code
        == 422
    )
    assert owner.get("/api/v1/staff-tasks", params={"q": "%"}).json()["total"] == 0


def test_required_photo_and_completion_notification(fixture):
    from test_private_files import image_body

    owner, alice = [fixture["clients"][key] for key in ("manager", "alice")]
    for notify in (True, False):
        result = post(
            owner,
            "/staff-tasks",
            {
                "employee_id": fixture["employees"][0],
                "title": "Photo completion",
                "due_at": (m.now() + timedelta(days=1)).isoformat(),
                "checklist": ["Finish"],
                "priority": "high",
                "require_photo": True,
                "notify_completion": notify,
            },
        )
        assert result.status_code == 201
        item = result.json()
        assert item["priority"] == "high" and item["require_photo"] is True
        tid = item["id"]
        assert (
            alice.put(
                f"/api/v1/staff-tasks/{tid}/progress",
                json={"version": 1, "done": [True]},
            ).status_code
            == 200
        )
        assert (
            post(
                alice,
                f"/staff-tasks/{tid}/submit",
                {"version": 2, "reason": "Done now"},
            ).status_code
            == 409
        )
        # Expired evidence is inserted with its original immutable expiry.
        with SessionLocal.begin() as db:
            db.add(
                m.PrivateFile(
                    branch_id=fixture["branch"],
                    employee_id=fixture["employees"][0],
                    task_id=tid,
                    created_by=db.get(m.StaffTask, tid).created_by,
                    name="Expired.jpg",
                    mime="image/jpeg",
                    size=3,
                    sha256="a" * 64,
                    data=b"old",
                    expires_at=m.now() - timedelta(seconds=1),
                )
            )
        assert (
            post(
                alice,
                f"/staff-tasks/{tid}/submit",
                {"version": 2, "reason": "Done now"},
            ).status_code
            == 409
        )
        photo = post(alice, f"/staff-tasks/{tid}/files", image_body(2))
        assert photo.status_code == 201
        assert (
            post(
                alice,
                f"/staff-tasks/{tid}/submit",
                {"version": 2, "reason": "Done now"},
            ).status_code
            == 200
        )
        with SessionLocal() as db:
            creator = db.get(m.StaffTask, tid).created_by
            before = db.scalar(
                select(func.count())
                .select_from(m.Notification)
                .where(m.Notification.user_id == creator)
            )
        assert (
            post(
                owner,
                f"/staff-tasks/{tid}/approve",
                {"version": 3, "reason": "Checked now"},
            ).status_code
            == 200
        )
        with SessionLocal() as db:
            after = db.scalar(
                select(func.count())
                .select_from(m.Notification)
                .where(m.Notification.user_id == creator)
            )
        assert after - before == int(notify)
