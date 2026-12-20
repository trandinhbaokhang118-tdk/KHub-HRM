from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.task_rules import next_run, run_due_once
from conftest import post


def payload(info):
    return {
        "employee_id": info["employees"][0],
        "title": "Mở quầy theo lịch",
        "description": "Quy tắc kiểm thử",
        "checklist": ["Kiểm tra dụng cụ", "Vệ sinh quầy"],
        "weekdays": [0, 1, 2, 3, 4, 5, 6],
        "run_time": "08:00",
        "due_minutes": 60,
    }


def rule(info, actor="manager"):
    response = post(info["clients"][actor], "/task-rules", payload(info))
    assert response.status_code == 201, response.text
    return response.json()


def make_due(rid, minutes=1):
    with SessionLocal.begin() as db:
        db.get(m.TaskRule, rid).next_run_at = m.now() - timedelta(minutes=minutes)


def test_recurring_photo_requirement(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    data = {**payload(fixture), "require_photo": True}
    row = post(owner, "/task-rules", data).json()
    assert owner.get("/api/v1/task-rules").json()["items"][0]["require_photo"]
    make_due(row["id"])
    assert run_due_once()
    task = alice.get("/api/v1/staff-tasks?mine=true").json()["items"][0]
    assert task["require_photo"]
    path = f"/staff-tasks/{task['id']}"
    assert (
        alice.put(
            f"/api/v1{path}/progress", json={"version": 1, "done": [True, True]}
        ).status_code
        == 200
    )
    assert (
        post(alice, f"{path}/submit", {"version": 2, "reason": "Done now"}).status_code
        == 409
    )
    current = owner.get("/api/v1/task-rules").json()["items"][0]
    updated = owner.put(
        f"/api/v1/task-rules/{row['id']}",
        json={
            **data,
            "active": True,
            "version": current["version"],
            "require_photo": False,
        },
    )
    assert updated.json()["require_photo"] is False
    make_due(row["id"], 5)
    assert run_due_once()
    with SessionLocal() as db:
        assert db.get(m.StaffTask, task["id"]).require_photo
        assert (
            db.scalar(
                select(m.StaffTask).where(m.StaffTask.id != task["id"])
            ).require_photo
            is False
        )


def test_weekday_timezone_and_worker_deduplication(fixture):
    after = datetime(
        2030, 1, 7, 1, tzinfo=timezone.utc
    )  # Monday08HCM: exactly due, nextMonday.
    assert next_run(after, [0], "08:00") == after + timedelta(days=7)
    assert next_run(after - timedelta(seconds=1), [0], "08:00") == after
    row = rule(fixture)
    assert (
        post(
            fixture["clients"]["manager"],
            f"/task-rules/{row['id']}/run",
            {"version": row["version"]},
        ).status_code
        == 409
    )
    make_due(row["id"])
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: run_due_once(), (0, 1)))
    assert sum(bool(result) for result in results) == 1
    assert run_due_once() is False
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.StaffTask)) == 1
        occurrence = db.scalar(select(m.TaskOccurrence))
        assert occurrence.status == "created" and occurrence.task_id
        task = db.get(m.StaffTask, occurrence.task_id)
        assert task.employee_id == fixture["employees"][0]
        assert task.status == "assigned" and not any(
            item["done"] for item in task.checklist
        )
        assert db.get(m.TaskRule, row["id"]).next_run_at > m.now()
    assert (
        fixture["clients"]["alice"].get("/api/v1/staff-tasks?mine=true").json()["total"]
        == 1
    )
    assert (
        fixture["clients"]["bob"].get("/api/v1/staff-tasks?mine=true").json()["total"]
        == 0
    )


def test_revoked_author_pauses_rule_and_skip_missed_run(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    row = rule(fixture, "alice")
    assert owner.put(grant, json={"active": False, "version": 1}).status_code == 200
    make_due(row["id"])
    assert run_due_once() is True
    with SessionLocal() as db:
        assert db.get(m.TaskRule, row["id"]).active is False
        assert db.scalar(select(func.count()).select_from(m.StaffTask)) == 0
    assert alice.get("/api/v1/task-rules").status_code == 403
    current = owner.get("/api/v1/task-rules").json()["items"][0]
    updated = owner.put(
        f"/api/v1/task-rules/{row['id']}",
        json={**payload(fixture), "active": True, "version": current["version"]},
    )
    assert updated.status_code == 200, updated.text
    make_due(row["id"], minutes=61)
    assert run_due_once() is True
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.StaffTask)) == 0
        assert db.scalar(select(m.TaskOccurrence)).status == "skipped"
    assert len(owner.get(f"/api/v1/task-rules/{row['id']}/runs").json()) == 1


def test_rule_scope_even_inactive_and_personal_filter_for_manager(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    row = rule(fixture)
    assert alice.get("/api/v1/task-rules").status_code == 403
    with SessionLocal.begin() as db:
        other = m.Branch(name="Foreign")
        db.add(other)
        db.flush()
        employee = m.Employee(branch_id=other.id, code="PRIVATE", name="Private")
        db.add(employee)
        db.flush()
        eid = employee.id
    forbidden = owner.put(
        f"/api/v1/task-rules/{row['id']}",
        json={**payload(fixture), "employee_id": eid, "active": False, "version": 1},
    )
    assert forbidden.status_code == 404
    assert owner.get("/api/v1/task-rules").json()["items"][0]["name"] == "Alice"
    make_due(row["id"])
    assert run_due_once() is True
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    assert alice.get("/api/v1/staff-tasks?mine=true").json()["total"] == 1
    assert owner.get("/api/v1/staff-tasks?mine=true").status_code == 403
    assert (
        post(owner, "/task-rules", {**payload(fixture), "weekdays": [0, 0]}).status_code
        == 422
    )


def test_department_snapshot_options_and_reminders(fixture):
    from backend.app.task_rules import remind_tasks

    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    with SessionLocal.begin() as db:
        dep = m.Department(
            organization_id=db.get(m.Branch, fixture["branch"]).organization_id,
            name="Counter",
        )
        db.add(dep)
        db.flush()
        for eid in fixture["employees"][:2]:
            db.get(m.Employee, eid).department_id = dep.id
        did = dep.id
    assert alice.get("/api/v1/task-rules/departments").status_code == 403
    group = owner.get("/api/v1/task-rules/departments").json()[0]
    ids = group["employee_ids"]
    assert group["id"] == did and set(ids) == set(fixture["employees"][:2])
    data = payload(fixture)
    data.pop("employee_id")
    data["options"] = {
        "reminder": 15,
        "notify_completion": False,
        "allow_late": False,
        "extra_times": ["16:00"],
    }
    body = {"department_id": did, "employee_ids": ids, "rule": data}
    assert (
        post(
            owner, "/task-rules/department", {**body, "employee_ids": ids[:1]}
        ).status_code
        == 409
    )
    assert (
        post(
            owner, "/task-rules/department", {**body, "department_id": "outside"}
        ).status_code
        == 404
    )
    assert owner.get("/api/v1/task-rules").json()["total"] == 0
    result = post(owner, "/task-rules/department", body)
    assert result.status_code == 201, result.text
    assert result.json()["created"] == 2
    rows = owner.get("/api/v1/task-rules").json()["items"]
    assert len(rows) == 2 and rows[0]["options"]["extra_times"] == ["16:00"]
    make_due(rows[0]["id"], minutes=50)
    assert run_due_once()
    with SessionLocal() as db:
        task = db.scalar(select(m.StaffTask))
        assert (
            not task.notify_completion
            and not task.allow_late
            and task.remind_at < m.now()
        )
    remind_tasks()
    remind_tasks()
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Notification)
                .where(m.Notification.message.like("Sắp đến hạn%"))
            )
            == 1
        )


def test_recurring_time_range_and_presence(fixture):
    from backend.app.task_rules import Options, upcoming

    then = datetime(2026, 12, 20, 2, tzinfo=timezone.utc)
    opt = Options(extra_times=["13:30"], end="2026-12-20")
    assert upcoming(then, [6], "08:00", opt) == then + timedelta(hours=4, minutes=30)
    assert upcoming(then + timedelta(hours=5), [6], "08:00", opt) is None
    owner = fixture["clients"]["manager"]
    for invalid in (
        {"reminder": 60},
        {"extra_times": ["08:00"]},
        {"end": "2000-01-01"},
        {"start": "2027-04-01", "end": "2027-03-31"},
    ):
        assert (
            post(
                owner, "/task-rules", {**payload(fixture), "options": invalid}
            ).status_code
            == 422
        )
    row = post(
        owner, "/task-rules", {**payload(fixture), "options": {"attendance": True}}
    ).json()
    make_due(row["id"])
    assert run_due_once()
    with SessionLocal() as db:
        assert db.scalar(select(m.TaskOccurrence)).status == "skipped"
        assert not db.scalar(select(m.StaffTask))


def test_minimum_camera_photos(fixture):
    from test_private_files import image_body
    from PIL import Image
    from io import BytesIO
    import base64

    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    data = {**payload(fixture), "require_photo": True, "camera_only": True}
    for count in [0, 1.5, 11]:
        assert (
            post(owner, "/task-rules", {**data, "min_photos": count}).status_code == 422
        )
    row = post(owner, "/task-rules", {**data, "min_photos": 2}).json()
    assert row["min_photos"] == 2 and row["camera_only"]
    make_due(row["id"])
    assert run_due_once()
    task = alice.get("/api/v1/staff-tasks?mine=true").json()["items"][0]
    assert task["min_photos"] == 2 and task["camera_only"]
    path = f"/staff-tasks/{task['id']}"
    assert (
        alice.put(
            f"/api/v1{path}/progress", json={"version": 1, "done": [True, True]}
        ).status_code
        == 200
    )
    photo = image_body(2)
    assert post(alice, path + "/files", photo).status_code == 422
    photo["from_camera"] = True
    for _ in range(2):
        assert post(alice, path + "/files", photo).status_code == 201
    submit = {"version": 2, "reason": "Done now"}
    assert post(alice, path + "/submit", submit).status_code == 409
    out = BytesIO()
    Image.new("RGB", (4, 4), "red").save(out, format="PNG")
    photo["content_base64"] = base64.b64encode(out.getvalue()).decode()
    assert post(alice, path + "/files", photo).status_code == 201
    assert post(alice, path + "/submit", submit).status_code == 200


def test_recurring_late_submission_and_preserved_options(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    data = payload(fixture)
    row = post(
        owner,
        "/task-rules",
        {**data, "options": {"allow_late": False, "notify_completion": False}},
    ).json()
    updated = owner.put(
        "/api/v1/task-rules/" + row["id"],
        json={**data, "version": row["version"], "active": True},
    )
    assert updated.json()["options"]["allow_late"] is False
    make_due(row["id"])
    assert run_due_once()
    with SessionLocal.begin() as db:
        task = db.scalar(select(m.StaffTask))
        tid = task.id
        task.due_at = m.now() - timedelta(minutes=1)
        task.checklist = [{**x, "done": True} for x in task.checklist]
    assert (
        post(
            alice, f"/staff-tasks/{tid}/submit", {"version": 1, "reason": "Done"}
        ).status_code
        == 409
    )
    with SessionLocal() as db:
        assert db.get(m.StaffTask, tid).status == "assigned"
