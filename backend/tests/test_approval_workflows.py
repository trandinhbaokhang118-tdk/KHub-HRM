from concurrent.futures import ThreadPoolExecutor
import pytest
from sqlalchemy import select, func, text
from sqlalchemy.exc import DBAPIError
from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post, assign_all
from test_leave import prepare, request as leave_request
from test_staff_tasks import create as create_task

REASON = "Đã kiểm tra độc lập đúng bước và phạm vi được giao"


def delegate(f, who, permissions):
    owner = f["clients"]["manager"]
    response = post(
        owner,
        "/access/roles",
        {"name": "Vai trò duyệt " + who, "permissions": permissions, "reason": REASON},
    )
    assert response.status_code == 201, response.text
    role = response.json()
    uid = f["users"][["manager", "alice", "bob", "eve"].index(who)]
    result = post(
        owner,
        "/access/grants",
        {"role_id": role["id"], "user_id": uid, "reason": REASON},
    )
    assert result.status_code == 201, result.text
    return role


def configure(f, kind, steps=None, version=0, active=True):
    data = {
        "expected_version": version,
        "active": active,
        "reason": REASON,
        "steps": steps
        if steps is not None
        else [
            {"name": "Quản lý kiểm tra", "reviewers": [f["users"][2]]},
            {"name": "Chủ cơ sở quyết định", "reviewers": [f["users"][0]]},
        ],
    }
    response = post(f["clients"]["manager"], "/approval-workflows/" + kind, data)
    assert response.status_code == 201, response.text
    return response.json()


def case(f, kind, oid):
    response = f["clients"]["manager"].get(f"/api/v1/approval-cases/state/{kind}/{oid}")
    assert response.status_code == 200, response.text
    return response.json()


def vote(f, who, path, version, action="approve"):
    return post(
        f["clients"][who],
        path + "/" + action,
        {"version": version}
        if path.startswith("/swap-requests/")
        else {"version": version, "reason": REASON},
    )


def test_leave_two_steps_inbox_exact_step_no_owner_bypass_and_audit(fixture):
    f = fixture
    delegate(f, "bob", ["leave.review"])
    configure(f, "leave")
    kind, start, end = prepare(f)
    response = leave_request(f, kind, start, end)
    assert response.status_code == 201, response.text
    rid = response.json()["id"]
    path = "/leave-requests/" + rid
    assert vote(f, "manager", path, 1).status_code == 403
    assert f["clients"]["manager"].get("/api/v1/approvals").json()["total"] == 0
    assert f["clients"]["bob"].get("/api/v1/approvals").json()["total"] == 1
    first = vote(f, "bob", path, 1)
    assert first.status_code == 200, first.text
    with SessionLocal() as db:
        assert db.get(m.LeaveRequest, rid).status == "pending"
    assert f["clients"]["bob"].get("/api/v1/approvals").json()["total"] == 0
    assert f["clients"]["manager"].get("/api/v1/approvals").json()["total"] == 1
    final = vote(f, "manager", path, 2)
    assert final.status_code == 200, final.text
    result = case(f, "leave", rid)
    assert result["status"] == "approved" and len(result["events"]) == 3
    with SessionLocal() as db:
        assert db.get(m.LeaveRequest, rid).status == "approved"
        with pytest.raises(DBAPIError):
            db.execute(text("UPDATE approval_definitions SET reason='tamper'"))
            db.commit()
        db.rollback()


def test_attendance_no_payable_work_before_final_and_race(fixture):
    f = fixture
    delegate(f, "bob", ["attendance.review"])
    configure(f, "attendance")
    created = post(
        f["clients"]["alice"],
        "/attendance/corrections",
        {
            "start_at": "2025-01-01T08:00:00+07:00",
            "end_at": "2025-01-01T09:00:00+07:00",
            "reason": REASON,
        },
    )
    assert created.status_code == 201, created.text
    rid = created.json()["id"]
    path = "/attendance/corrections/" + rid
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(lambda _: vote(f, "bob", path, 1), range(2)))
    assert sorted(result.status_code for result in responses) == [200, 409]
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 0
        assert db.scalar(select(func.count()).select_from(m.Payroll)) == 0
        employee = db.get(m.Employee, f["employees"][0])
        employee.active = False
        db.commit()
    blocked = vote(f, "manager", path, 2)
    assert blocked.status_code == 409, blocked.text
    unchanged = case(f, "attendance", rid)
    assert unchanged["status"] == "pending" and unchanged["current_step"] == 1
    with SessionLocal() as db:
        db.get(m.Employee, f["employees"][0]).active = True
        db.commit()
    result = vote(f, "manager", path, 2)
    assert result.status_code == 200, result.text
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.ApprovedWork)) == 1


def test_profile_and_task_only_finalize_at_last_step_and_resubmit_cycle(fixture):
    f = fixture
    delegate(f, "bob", ["employees.write", "tasks.review"])
    for kind in ("profile", "task"):
        configure(f, kind)
    response = post(
        f["clients"]["alice"],
        "/profile-requests",
        {"name": "Tên mới hợp lệ", "reason": REASON},
    )
    assert response.status_code == 201, response.text
    rid = response.json()["id"]
    path = "/profile-requests/" + rid
    inbox = f["clients"]["bob"].get("/api/v1/approvals?kind=profile").json()
    assert inbox["counts"]["profile"] == 1
    assert inbox["items"][0]["workflow"]["can_act"] is True
    assert inbox["items"][0]["workflow"]["step"] == 1
    assert vote(f, "bob", path, 1).status_code == 200
    with SessionLocal() as db:
        assert db.get(m.Employee, f["employees"][0]).name == "Alice"
    assert vote(f, "manager", path, 2).status_code == 200
    row = create_task(f["clients"]["manager"], f).json()
    tid = row["id"]
    path = "/staff-tasks/" + tid
    assert (
        f["clients"]["alice"]
        .put("/api/v1" + path + "/progress", json={"version": 1, "done": [True, True]})
        .status_code
        == 200
    )
    assert vote(f, "alice", path, 2, "submit").status_code == 200
    inbox = f["clients"]["bob"].get("/api/v1/approvals?kind=task").json()
    assert inbox["counts"]["task"] == 1
    assert inbox["items"][0]["workflow"]["can_act"] is True
    assert vote(f, "bob", path, 3).status_code == 200
    with SessionLocal() as db:
        assert db.get(m.StaffTask, tid).status == "submitted"
    assert vote(f, "manager", path, 4, "return").status_code == 200
    assert vote(f, "alice", path, 5, "submit").status_code == 200
    result = case(f, "task", tid)
    assert result["cycle"] == 2 and result["current_step"] == 0
    assert vote(f, "bob", path, 6).status_code == 200
    assert vote(f, "manager", path, 7).status_code == 200
    with SessionLocal() as db:
        assert db.get(m.StaffTask, tid).status == "completed"


def test_swap_steps_do_not_publish_intermediate(fixture):
    f = fixture
    delegate(f, "eve", ["swaps.review"])
    configure(
        f,
        "swap",
        [
            {"name": "Quản lý độc lập", "reviewers": [f["users"][3]]},
            {"name": "Chủ cơ sở", "reviewers": [f["users"][0]]},
        ],
    )
    published = assign_all(f)
    source, target = published["assignments"]
    response = post(
        f["clients"]["alice"],
        "/swap-requests",
        {"source_id": source["id"], "target_id": target["id"], "reason": REASON},
    )
    assert response.status_code == 201, response.text
    rid = response.json()["id"]
    path = "/swap-requests/" + rid
    assert vote(f, "bob", path, 1, "accept").status_code == 200
    assert vote(f, "manager", path, 2).status_code == 403
    first = vote(f, "eve", path, 2)
    assert first.status_code == 200, first.text
    with SessionLocal() as db:
        assert db.get(m.Swap, rid).status == "awaiting_manager"
        assert db.scalar(select(func.count()).select_from(m.Schedule)) == 1
    result = vote(f, "manager", path, 3)
    assert result.status_code == 200, result.text
    with SessionLocal() as db:
        assert db.get(m.Swap, rid).status == "approved"


def test_snapshot_reroute_stale_revoke_and_no_completed_reviewer_reuse(fixture):
    f = fixture
    bob_role = delegate(f, "bob", ["leave.review"])
    delegate(f, "eve", ["leave.review"])
    configure(f, "leave")
    kind, start, end = prepare(f)
    rid = leave_request(f, kind, start, end).json()["id"]
    path = "/leave-requests/" + rid
    original = case(f, "leave", rid)
    configure(
        f, "leave", [{"name": "Quy trình mới", "reviewers": [f["users"][3]]}], version=1
    )
    assert case(f, "leave", rid)["steps"] == original["steps"]
    with SessionLocal.begin() as db:
        db.get(m.BranchAccessRole, bob_role["id"]).active = False
    assert vote(f, "bob", path, 1).status_code == 403
    reroute = {
        "version": 1,
        "steps": [
            {"name": "Chủ kiểm tra", "reviewers": [f["users"][0]]},
            {"name": "Quản lý khác", "reviewers": [f["users"][3]]},
        ],
        "reason": REASON,
    }
    result = post(
        f["clients"]["manager"], f"/approval-cases/{original['id']}/reroute", reroute
    )
    assert result.status_code == 200, result.text
    assert vote(f, "manager", path, 1).status_code == 409
    assert vote(f, "manager", path, 2).status_code == 200
    invalid = {
        "version": 3,
        "steps": [{"name": "Không duyệt lại", "reviewers": [f["users"][0]]}],
        "reason": REASON,
    }
    assert (
        post(
            f["clients"]["manager"],
            f"/approval-cases/{original['id']}/reroute",
            invalid,
        ).status_code
        == 422
    )
    assert vote(f, "eve", path, 3).status_code == 200
    outsider = f["clients"]["bob"].get(f"/api/v1/approval-cases/{original['id']}")
    assert outsider.status_code == 404


def test_cancel_and_invalid_or_self_only_configuration(fixture):
    f = fixture
    delegate(f, "bob", ["leave.review"])
    configure(f, "leave")
    kind, start, end = prepare(f)
    rid = leave_request(f, kind, start, end).json()["id"]
    assert vote(f, "alice", "/leave-requests/" + rid, 1, "cancel").status_code == 200
    assert case(f, "leave", rid)["status"] == "cancelled"
    repeated = {
        "expected_version": 1,
        "active": True,
        "reason": REASON,
        "steps": [
            {"name": "Bước một", "reviewers": [f["users"][0]]},
            {"name": "Bước hai", "reviewers": [f["users"][0]]},
        ],
    }
    assert (
        post(f["clients"]["manager"], "/approval-workflows/leave", repeated).status_code
        == 422
    )
    assert f["clients"]["bob"].get("/api/v1/approval-workflows").status_code == 403
