from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest
from sqlalchemy import select, text, func
from sqlalchemy.exc import DBAPIError

from backend.app import models as m, services as svc
from backend.app.db import SessionLocal
from backend.app.task_rules import run_due_once
from conftest import post


def test_availability_personal_read_without_schedule_permission(fixture):
    f = fixture
    alice = f["clients"]["alice"]
    response = alice.get(f"/api/v1/periods/{f['period']}/availability")
    assert response.status_code == 200, response.text
    assert {row["employee_id"] for row in response.json()} == {f["employees"][0]}
    assert "schedule.read" not in alice.get("/api/v1/me").json()["permissions"]
    owner = f["clients"]["manager"].get(f"/api/v1/periods/{f['period']}/availability")
    assert owner.status_code == 200
    assert {row["employee_id"] for row in owner.json()} == set(f["employees"])
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Other branch")
        db.add(branch)
        db.flush()
        original = db.get(m.Period, f["period"])
        foreign = m.Period(
            branch_id=branch.id,
            start_at=original.start_at,
            end_at=original.end_at,
            deadline=original.deadline,
        )
        db.add(foreign)
        db.flush()
        foreign_id = foreign.id
    assert alice.get(f"/api/v1/periods/{foreign_id}/availability").status_code == 404


def test_availability_schedule_reader_sees_branch_availability(fixture):
    f = fixture
    grant(f, role(f, ["schedule.read"]))
    response = f["clients"]["alice"].get(f"/api/v1/periods/{f['period']}/availability")
    assert response.status_code == 200, response.text
    assert {row["employee_id"] for row in response.json()} == set(f["employees"])


def departments(f):
    with SessionLocal.begin() as db:
        branch = db.get(m.Branch, f["branch"])
        a, b = [
            m.Department(organization_id=branch.organization_id, name=name)
            for name in ("Pha chế", "Bếp")
        ]
        db.add_all([a, b])
        db.flush()
        for index, eid in enumerate(f["employees"]):
            db.get(m.Employee, eid).department_id = a.id if index == 1 else b.id
        return a.id, b.id


def role(f, permissions, name="Vai trò giới hạn"):
    response = post(
        f["clients"]["manager"],
        "/access/roles",
        {
            "name": name,
            "description": "Quyền theo hành động kiểm chứng",
            "permissions": permissions,
            "reason": "Cấp quyền tối thiểu cho nghiệp vụ",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def grant(f, r, dept=None, replace=False):
    response = post(
        f["clients"]["manager"],
        "/access/grants",
        {
            "role_id": r["id"],
            "user_id": f["users"][1],
            "department_id": dept,
            "replace_legacy": replace,
            "reason": "Giao đúng bộ phận và hành động",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def task(f, eid, title="Việc kiểm thử"):
    response = post(
        f["clients"]["manager"],
        "/staff-tasks",
        {
            "employee_id": eid,
            "title": title,
            "description": "",
            "due_at": (m.now() + timedelta(hours=3)).isoformat(),
            "checklist": ["Kiểm tra quầy"],
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_department_reads_object_checks_inbox_and_personal_fallback(fixture):
    f = fixture
    a, _ = departments(f)
    r = role(f, ["employees.read", "tasks.read", "attendance.review", "leave.review"])
    grant(f, r, a)
    alice = f["clients"]["alice"]
    me = alice.get("/api/v1/me").json()
    assert me["can_manage_branch"] and me["permission_scopes"]["employees.read"] == [a]
    listed = alice.get("/api/v1/employees").json()
    assert listed["total"] == 1 and listed["items"][0]["id"] == f["employees"][1]
    task(f, f["employees"][0], "Việc của chính tôi")
    task(f, f["employees"][1], "Trong phạm vi")
    foreign_task = task(f, f["employees"][2], "Ngoài phạm vi")
    listed = alice.get("/api/v1/staff-tasks").json()
    assert {t["title"] for t in listed["items"]} == {
        "Việc của chính tôi",
        "Trong phạm vi",
    }
    for who in ("alice", "bob", "eve"):
        result = post(
            f["clients"][who],
            "/attendance/corrections",
            {
                "start_at": "2025-01-01T08:00:00+07:00",
                "end_at": "2025-01-01T09:00:00+07:00",
                "reason": "Công đã làm được đề nghị kiểm tra",
            },
        )
        assert result.status_code == 201, result.text
    inbox = alice.get("/api/v1/approvals").json()
    assert inbox["counts"] == {
        "attendance": 1,
        "leave": 0,
        "swap": 0,
        "profile": 0,
        "task": 0,
    }
    assert inbox["items"][0]["name"] == "Bob"
    all_corrections = (
        f["clients"]["manager"].get("/api/v1/attendance/corrections").json()["items"]
    )
    eve = next(x for x in all_corrections if x["name"] == "Eve")
    assert (
        post(
            alice,
            f"/attendance/corrections/{eve['id']}/approve",
            {"version": 1, "reason": "Không được duyệt ngoài bộ phận"},
        ).status_code
        == 404
    )
    bob = inbox["items"][0]
    assert (
        post(
            alice,
            f"/attendance/corrections/{bob['id']}/approve",
            {"version": 1, "reason": "Đã kiểm tra công thực tế độc lập"},
        ).status_code
        == 200
    )
    assert (
        post(
            alice,
            f"/staff-tasks/{foreign_task['id']}/approve",
            {"version": 1, "reason": "Không đủ quyền"},
        ).status_code
        == 403
    )
    for path in (
        "/access/roles",
        "/hr-reports/personnel?month=2025-01",
        "/periods/" + f["period"] + "/schedules",
        "/payroll/company?month=2025-01",
    ):
        assert alice.get("/api/v1" + path).status_code == 403


def test_permission_union_does_not_widen_write_scope(fixture):
    f = fixture
    a, b = departments(f)
    writer = role(f, ["tasks.write"], "Giao việc pha chế")
    reader = role(f, ["tasks.read"], "Xem bếp")
    grant(f, writer, a)
    grant(f, reader, b)
    alice = f["clients"]["alice"]
    assert "employees.read" in alice.get("/api/v1/me").json()["permissions"]
    data = {
        "employee_id": f["employees"][2],
        "title": "Không được giao ngoài phạm vi",
        "description": "",
        "due_at": (m.now() + timedelta(hours=2)).isoformat(),
        "checklist": ["Kiểm tra"],
    }
    assert post(alice, "/staff-tasks", data).status_code == 404
    data["employee_id"] = f["employees"][1]
    assert post(alice, "/staff-tasks", data).status_code == 201
    wide = role(f, ["employees.read"], "Xem rộng không mở quyền ghi")
    grant(f, wide)
    assert alice.get("/api/v1/employees").json()["total"] == 3
    candidates = alice.get("/api/v1/employees?purpose=tasks.write&page_size=1").json()
    assert (
        candidates["total"] == 1 and candidates["items"][0]["id"] == f["employees"][1]
    )
    assert alice.get("/api/v1/employees?purpose=tasks.automation").status_code == 403
    assert alice.get("/api/v1/staff-tasks").json()["total"] == 1
    assert (
        post(
            alice,
            "/access/roles",
            {
                "name": "Tự cấp quyền",
                "permissions": ["tasks.write"],
                "reason": "Không được phép tự cấp",
            },
        ).status_code
        == 403
    )


def test_legacy_replacement_revoke_race_and_immutable_audit(fixture):
    f = fixture
    a, _ = departments(f)
    owner = f["clients"]["manager"]
    alice = f["clients"]["alice"]
    legacy = f"/api/v1/branches/{f['branch']}/managements/{f['users'][1]}"
    assert owner.put(legacy, json={"active": True, "version": 0}).status_code == 200
    r = role(f, ["employees.read"])
    payload = {
        "role_id": r["id"],
        "user_id": f["users"][1],
        "department_id": a,
        "reason": "Thay toàn quyền bằng giới hạn",
    }
    assert post(owner, "/access/grants", payload).status_code == 409
    assert alice.get("/api/v1/employees").json()["total"] == 3
    g = grant(f, r, a, replace=True)
    assert alice.get("/api/v1/me").json()["legacy_management"] is False
    assert alice.get("/api/v1/employees").json()["total"] == 1
    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(
            pool.map(
                lambda _: owner.put(
                    f"/api/v1/access/grants/{g['id']}",
                    json={
                        "version": 1,
                        "active": False,
                        "reason": "Thu hồi theo yêu cầu chủ cơ sở",
                    },
                ),
                range(2),
            )
        )
    assert sorted(x.status_code for x in responses) == [200, 409]
    assert alice.get("/api/v1/employees").status_code == 403
    history = owner.get(f"/api/v1/access/grant/{g['id']}/history").json()
    assert [event["version"] for event in history] == [2, 1]
    with SessionLocal() as db:
        with pytest.raises(DBAPIError):
            db.execute(
                text(
                    "UPDATE branch_access_events SET reason='changed' WHERE entity_id=:id"
                ),
                {"id": g["id"]},
            )
            db.commit()
        db.rollback()


def test_invalid_capabilities_department_binding_and_cross_branch_sql(fixture):
    f = fixture
    a, _ = departments(f)
    owner = f["clients"]["manager"]
    for code in ("payroll.approve", "owner", "admin", "unknown"):
        response = post(
            owner,
            "/access/roles",
            {
                "name": "Không cho phép",
                "permissions": [code],
                "reason": "Quyền không nằm trong danh mục",
            },
        )
        assert response.status_code == 422
    r = role(f, ["schedule.publish"])
    response = post(
        owner,
        "/access/grants",
        {
            "role_id": r["id"],
            "user_id": f["users"][1],
            "department_id": a,
            "reason": "Không thể công bố theo bộ phận",
        },
    )
    assert response.status_code == 422
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Foreign scope")
        db.add(branch)
        db.flush()
        bid = branch.id
        foreign = m.BranchAccessRole(
            branch_id=bid,
            name="Foreign",
            description="",
            permissions=["employees.read"],
        )
        db.add(foreign)
        db.flush()
        rid = foreign.id
    assert (
        owner.put(
            f"/api/v1/access/roles/{rid}",
            json={
                "name": "Foreign changed",
                "description": "",
                "permissions": ["employees.read"],
                "version": 1,
                "active": True,
                "reason": "Không sửa chéo cơ sở",
            },
        ).status_code
        == 404
    )
    with SessionLocal() as db:
        with pytest.raises(DBAPIError):
            db.add(
                m.BranchAccessGrant(
                    branch_id=f["branch"],
                    role_id=rid,
                    user_id=f["users"][1],
                    granted_by=f["users"][0],
                )
            )
            db.commit()
        db.rollback()


def test_permission_rechecked_after_lock_and_worker_scope_live(fixture, monkeypatch):
    f = fixture
    a, b = departments(f)
    alice = f["clients"]["alice"]
    r = role(f, ["tasks.automation"])
    grant(f, r, a)
    result = post(
        alice,
        "/task-rules",
        {
            "employee_id": f["employees"][1],
            "title": "Việc lặp theo bộ phận",
            "description": "",
            "checklist": ["Kiểm tra"],
            "weekdays": [0, 1, 2, 3, 4, 5, 6],
            "run_time": "08:00",
            "due_minutes": 60,
        },
    )
    assert result.status_code == 201, result.text
    rule_id = result.json()["id"]
    with SessionLocal.begin() as db:
        db.get(m.Employee, f["employees"][1]).department_id = b
        db.get(m.TaskRule, rule_id).next_run_at = m.now() - timedelta(seconds=1)
    assert run_due_once()
    with SessionLocal() as db:
        assert db.get(m.TaskRule, rule_id).active is False
        assert db.scalar(select(func.count()).select_from(m.StaffTask)) == 0

    original = svc.lock_branch

    def revoked_between_actor_and_lock(db, user):
        with SessionLocal.begin() as other:
            row = other.get(m.BranchAccessRole, r["id"])
            row.permissions = ["tasks.read"]
            row.version += 1
        return original(db, user)

    monkeypatch.setattr(svc, "lock_branch", revoked_between_actor_and_lock)
    response = post(
        alice,
        "/staff-tasks",
        {
            "employee_id": f["employees"][1],
            "title": "Không ghi sau thu hồi",
            "description": "",
            "due_at": (m.now() + timedelta(hours=1)).isoformat(),
            "checklist": ["Kiểm tra"],
        },
    )
    assert response.status_code == 403, response.text
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.StaffTask)) == 0


def test_session_revoked_between_actor_and_locked_write(fixture, monkeypatch):
    f = fixture
    r = role(f, ["tasks.write"])
    grant(f, r)
    original = svc.lock_branch

    def revoke_session(db, user):
        with SessionLocal.begin() as other:
            for session in other.scalars(
                select(m.AuthSession).where(m.AuthSession.user_id == user.id)
            ).all():
                session.revoked = True
        return original(db, user)

    monkeypatch.setattr(svc, "lock_branch", revoke_session)
    response = post(
        f["clients"]["alice"],
        "/staff-tasks",
        {
            "employee_id": f["employees"][1],
            "title": "Không ghi sau logout",
            "description": "",
            "due_at": (m.now() + timedelta(hours=1)).isoformat(),
            "checklist": ["Kiểm tra"],
        },
    )
    assert response.status_code == 401, response.text
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.StaffTask)) == 0


def test_role_lifecycle_scope_guard_history_and_stale_version(fixture):
    f = fixture
    a, _ = departments(f)
    r = role(f, ["employees.read"])
    grant(f, r, a)
    owner, alice = f["clients"]["manager"], f["clients"]["alice"]
    payload = {
        "name": r["name"],
        "description": "",
        "permissions": ["schedule.read"],
        "version": 1,
        "active": True,
        "reason": "Không mở rộng vai trò bộ phận",
    }
    assert owner.put(f"/api/v1/access/roles/{r['id']}", json=payload).status_code == 409
    payload.update(permissions=["employees.read"], active=False)
    assert owner.put(f"/api/v1/access/roles/{r['id']}", json=payload).status_code == 200
    assert alice.get("/api/v1/employees").status_code == 403
    assert owner.put(f"/api/v1/access/roles/{r['id']}", json=payload).status_code == 409
    payload.update(version=2, active=True)
    assert owner.put(f"/api/v1/access/roles/{r['id']}", json=payload).status_code == 200
    assert alice.get("/api/v1/employees").json()["total"] == 1
    events = owner.get(f"/api/v1/access/role/{r['id']}/history").json()
    assert [event["version"] for event in events] == [3, 2, 1]
    assert all(event["actor_name"] for event in events)
    assert owner.get(f"/api/v1/access/role/{r['id']}/history?page=2").json() == []
    assert alice.get(f"/api/v1/access/role/{r['id']}/history").status_code == 403


def test_invitation_claim_rechecks_exact_issuer_capability_and_department(paid_employee_capacity):
    fixture = paid_employee_capacity
    from fastapi.testclient import TestClient
    from backend.app.main import app
    from backend.app.privacy import POLICY_VERSION

    f = fixture
    a, b = departments(f)
    r = role(f, ["employees.invite", "tasks.read"])
    grant(f, r, a)
    created = post(
        f["clients"]["manager"], "/employees", {"code": "NEW", "name": "New employee"}
    )
    assert created.status_code == 201
    eid = created.json()["id"]
    with SessionLocal.begin() as db:
        db.get(m.Employee, eid).department_id = a
    invited = post(f["clients"]["alice"], f"/employees/{eid}/account-invitation")
    assert invited.status_code == 201
    token = invited.json()["invitation"]
    payload = {
        "invitation": token,
        "login": "new.claim",
        "password": "Registered-Employee-2026!",
    }
    with SessionLocal.begin() as db:
        db.get(m.BranchAccessRole, r["id"]).permissions = ["tasks.read"]
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/auth/register",
            json=payload,
            headers={
                "Origin": "http://localhost:5173",
                "X-Privacy-Acknowledgement": POLICY_VERSION,
            },
        )
        assert response.status_code == 422
        with SessionLocal.begin() as db:
            db.get(m.BranchAccessRole, r["id"]).permissions = [
                "employees.invite",
                "employees.read",
            ]
            db.get(m.Employee, eid).department_id = b
        assert (
            client.post(
                "/api/v1/auth/register",
                json=payload,
                headers={
                    "Origin": "http://localhost:5173",
                    "X-Privacy-Acknowledgement": POLICY_VERSION,
                },
            ).status_code
            == 422
        )
        with SessionLocal.begin() as db:
            db.get(m.Employee, eid).department_id = a
        assert (
            client.post(
                "/api/v1/auth/register",
                json=payload,
                headers={
                    "Origin": "http://localhost:5173",
                    "X-Privacy-Acknowledgement": POLICY_VERSION,
                },
            ).status_code
            == 201
        )


def test_recruitment_read_write_and_hire_are_separate(paid_employee_capacity):
    fixture = paid_employee_capacity
    from test_recruitment import setup_post, applicant, offered, hire_body

    f = fixture
    owner, alice = f["clients"]["manager"], f["clients"]["alice"]
    channel, job = setup_post(f)
    candidate = offered(owner, applicant(owner, job, channel))
    r = role(f, ["recruitment.read"])
    grant(f, r)
    assert alice.get("/api/v1/recruitment/candidates").json()["total"] == 1
    assert (
        post(alice, "/recruitment/channels", {"name": "Forbidden"}).status_code == 403
    )
    path = f"/recruitment/candidates/{candidate['id']}/hire"
    assert post(alice, path, hire_body(candidate, "HIRED")).status_code == 403
    with SessionLocal.begin() as db:
        db.get(m.BranchAccessRole, r["id"]).permissions = [
            "recruitment.read",
            "recruitment.write",
        ]
    assert post(alice, "/recruitment/channels", {"name": "Allowed"}).status_code == 201
    assert post(alice, path, hire_body(candidate, "HIRED")).status_code == 403
    with SessionLocal.begin() as db:
        db.get(m.BranchAccessRole, r["id"]).permissions = [
            "recruitment.read",
            "recruitment.hire",
        ]
    assert (
        post(alice, "/recruitment/channels", {"name": "Forbidden again"}).status_code
        == 403
    )
    assert post(alice, path, hire_body(candidate, "HIRED")).status_code == 200


def test_swap_recipient_can_reject_without_review_capability(fixture):
    from conftest import assign_all

    f = fixture
    published = assign_all(f)
    source, target = published["assignments"]
    created = post(
        f["clients"]["alice"],
        "/swap-requests",
        {
            "source_id": source["id"],
            "target_id": target["id"],
            "reason": "Xin đổi ca kiểm chứng",
        },
    )
    assert created.status_code == 201, created.text
    path = f"/swap-requests/{created.json()['id']}/reject"
    assert post(f["clients"]["eve"], path, {"version": 1}).status_code in (403, 404)
    response = post(f["clients"]["bob"], path, {"version": 1})
    assert response.status_code == 200, response.text


def test_internal_drafting_publishing_and_receipts_separate(fixture):
    from test_internal_posts import create, decision

    f = fixture
    alice = f["clients"]["alice"]
    r = role(f, ["internal.write"])
    grant(f, r)
    row = create(alice)
    path = f"/internal-posts/{row['id']}"
    assert post(alice, path + "/publish", decision(1)).status_code == 403
    with SessionLocal.begin() as db:
        db.get(m.BranchAccessRole, r["id"]).permissions = ["internal.publish"]
    assert (
        alice.put(
            "/api/v1" + path, json={"version": 1, "title": "Blocked", "body": "Blocked"}
        ).status_code
        == 403
    )
    assert post(alice, path + "/publish", decision(1)).status_code == 200
    assert alice.get("/api/v1" + path + "/receipts").status_code == 403
    with SessionLocal.begin() as db:
        db.get(m.BranchAccessRole, r["id"]).permissions = ["internal.receipts"]
    assert alice.get("/api/v1" + path + "/receipts").json()["total"] == 3
    assert (
        post(alice, path + "/archive", {**decision(2), "archived": True}).status_code
        == 403
    )


def test_all_delegated_actions_still_cannot_read_other_finance_or_contracts(fixture):
    from backend.app.authorization import PERMISSIONS
    from test_contracts import create_contract, decision
    from test_payroll_finance import voucher, decide

    f = fixture
    owner, bob = f["clients"]["manager"], f["clients"]["bob"]
    r = role(f, sorted(PERMISSIONS))
    response = post(
        owner,
        "/access/grants",
        {
            "role_id": r["id"],
            "user_id": f["users"][2],
            "reason": "Giao mọi hành động được phép ủy quyền",
        },
    )
    assert response.status_code == 201
    contract, _ = create_contract(f)
    assert (
        post(owner, f"/contracts/{contract['id']}/publish", decision(1)).status_code
        == 200
    )
    assert bob.get("/api/v1/contracts").json()["total"] == 0
    assert (
        bob.get(f"/api/v1/contracts/{contract['id']}/versions/1/export").status_code
        == 404
    )
    credit = voucher(f)
    assert decide(f, credit).status_code == 200
    assert bob.get("/api/v1/payroll/vouchers?month=2025-01").json()["total"] == 0
    for path in (
        "/contract-templates",
        "/payroll/rates",
        "/payroll/outstanding?month=2025-01",
        "/payroll/company?month=2025-01",
        "/payroll-policies",
        "/access/roles",
        "/hr-reports/salary?month=2025-01",
    ):
        assert bob.get("/api/v1" + path).status_code == 403, path
    assert post(bob, "/payroll/vouchers", {}).status_code == 403
    assert post(bob, "/contracts", {}).status_code == 403


def test_legacy_permission_mutation_rechecks_revoked_owner_session(
    fixture, monkeypatch
):
    from backend.app import management

    f = fixture
    original = management.visible
    revoked = False

    def revoke_after_actor(db, user, bid):
        nonlocal revoked
        result = original(db, user, bid)
        if not revoked:
            with SessionLocal.begin() as other:
                for session in other.scalars(
                    select(m.AuthSession).where(m.AuthSession.user_id == user.id)
                ):
                    session.revoked = True
            revoked = True
        return result

    monkeypatch.setattr(management, "visible", revoke_after_actor)
    response = f["clients"]["manager"].put(
        f"/api/v1/branches/{f['branch']}/managements/{f['users'][1]}",
        json={"version": 0, "active": True},
    )
    assert response.status_code == 401, response.text
    with SessionLocal() as db:
        assert db.get(m.BranchManagement, (f["branch"], f["users"][1])) is None


def test_custom_grant_branch_switcher_and_scoped_counts(fixture):
    f = fixture
    a, b = departments(f)
    owner, alice = f["clients"]["manager"], f["clients"]["alice"]
    bid = post(owner, "/branches", {"name": "Cơ sở thứ hai"}).json()["id"]
    with SessionLocal.begin() as db:
        db.add_all(
            [
                m.Employee(
                    branch_id=bid, code="SECOND1", name="Scoped", department_id=a
                ),
                m.Employee(
                    branch_id=bid, code="SECOND2", name="Outside", department_id=b
                ),
            ]
        )
    owner.headers["X-Branch-ID"] = bid
    try:
        r = role(f, ["employees.read"])
        g = grant(f, r, a)
    finally:
        owner.headers.pop("X-Branch-ID")
    listed = alice.get("/api/v1/branches").json()
    assert {row["id"] for row in listed} == {bid, f["branch"]}
    assert next(row["employee_count"] for row in listed if row["id"] == bid) == 1
    assert (
        alice.get("/api/v1/employees", headers={"X-Branch-ID": bid}).json()["total"]
        == 1
    )
    with SessionLocal.begin() as db:
        db.get(m.BranchAccessGrant, g["id"]).active = False
    assert {row["id"] for row in alice.get("/api/v1/branches").json()} == {f["branch"]}
    assert (
        alice.get("/api/v1/employees", headers={"X-Branch-ID": bid}).status_code == 403
    )
