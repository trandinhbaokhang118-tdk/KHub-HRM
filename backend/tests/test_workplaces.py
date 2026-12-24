from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from sqlalchemy import select
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.security import hash_token
from secrets import token_urlsafe


def invitation(login, company=None):
    raw = token_urlsafe(32)
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Second", organization_id=company)
        db.add(branch)
        db.flush()
        owner = m.User(
            branch_id=branch.id,
            role="owner",
            name="Other",
            login=raw,
            password_hash="!",
        )
        db.add(owner)
        db.flush()
        db.add(m.BranchOwnership(branch_id=branch.id, user_id=owner.id))
        emp = m.Employee(
            branch_id=branch.id,
            code="B",
            name="Second profile",
            profile_data={"email": login},
        )
        db.add(emp)
        db.flush()
        db.add(
            m.AccountInvitation(
                branch_id=branch.id,
                employee_id=emp.id,
                issued_by=owner.id,
                recipient=login,
                token_hash=hash_token(raw),
                expires_at=m.now() + timedelta(minutes=5),
            )
        )
        return {"invitation": raw}, branch.id, emp.id


def test_employee_owner_and_join(fixture):
    c = fixture["clients"]["alice"]
    start = c.get("/api/v1/me").json()
    req, bid, eid = invitation("alice")
    h = {"X-Branch-ID": bid}
    assert c.get("/api/v1/me", headers=h).status_code == 403
    assert (
        fixture["clients"]["bob"].post("/api/v1/workplaces/join", json=req).status_code
        == 422
    )
    with ThreadPoolExecutor(2) as pool:
        rs = list(
            pool.map(lambda _: c.post("/api/v1/workplaces/join", json=req), range(2))
        )
    assert sorted(r.status_code for r in rs) == [201, 422], [r.text for r in rs]
    second = c.get("/api/v1/me", headers=h).json()
    assert second["employee_id"] == eid and second["login"] == "alice"
    assert second["role"] == "employee" and not second["can_manage_branch"]
    company = {"company_name": "Lotus", "owner_name": "Alice"}
    with ThreadPoolExecutor(2) as pool:
        rs = list(
            pool.map(
                lambda _: c.post("/api/v1/workplaces/company", json=company), range(2)
            )
        )
    assert sorted(r.status_code for r in rs) == [201, 409], [r.text for r in rs]
    oid = next(r.json()["id"] for r in rs if r.status_code == 201)
    oh = {"X-Branch-ID": oid}
    assert c.get("/api/v1/me", headers=oh).json()["role"] == "owner"
    second_company = c.post(
        "/api/v1/workplaces/company",
        headers=oh,
        json={**company, "company_name": "Maple"},
    )
    assert second_company.status_code == 201
    other_id = second_company.json()["id"]
    other = {"X-Branch-ID": other_id}
    assert c.get("/api/v1/me", headers=other).json()["role"] == "owner"
    assert (
        c.post(
            "/api/v1/workplaces/company",
            headers=other,
            json={**company, "company_name": "LOTUS"},
        ).status_code
        == 409
    )
    child = c.post("/api/v1/branches", headers=other, json={"name": "Maple West"})
    assert child.status_code == 201
    child_id = child.json()["id"]
    assert {row["id"] for row in c.get("/api/v1/branches", headers=oh).json()} == {oid}
    assert {row["id"] for row in c.get("/api/v1/branches", headers=other).json()} == {
        other_id,
        child_id,
    }
    assert (
        c.get("/api/v1/me", headers={"X-Branch-ID": child_id}).json()["role"] == "owner"
    )
    assert (
        c.post("/api/v1/skills", headers=oh, json={"name": "Chef"}).status_code == 201
    )
    assert c.post("/api/v1/skills", headers=h, json={"name": "Chef"}).status_code == 403
    assert c.get("/api/v1/me").json()["employee_id"] == start["employee_id"]
    assert {r["id"] for r in c.get("/api/v1/workplaces", headers=oh).json()} == {
        start["branch"]["id"],
        bid,
        oid,
        other_id,
        child_id,
    }
    assert fixture["clients"]["bob"].get("/api/v1/me", headers=oh).status_code == 403
    with SessionLocal.begin() as db:
        emp = db.get(m.Employee, eid)
        emp.active = False
    assert c.get("/api/v1/me", headers=h).status_code == 403
    assert c.get("/api/v1/me", headers=oh).status_code == 200
    assert c.post("/api/v1/auth/logout").status_code == 200
    assert c.get("/api/v1/me", headers=oh).status_code == 401


def test_owner_can_work_elsewhere(fixture):
    c = fixture["clients"]["manager"]
    extra = c.post(
        "/api/v1/workplaces/company",
        json={"company_name": "Bamboo", "owner_name": "Manager"},
    )
    assert extra.status_code == 201
    req, bid, eid = invitation("manager")
    assert c.post("/api/v1/workplaces/join", json=req).status_code == 201
    h = {"X-Branch-ID": bid}
    assert c.get("/api/v1/me", headers=h).json()["employee_id"] == eid
    assert c.get("/api/v1/me").json()["role"] == "owner"
    assert c.post("/api/v1/skills", headers=h, json={"name": "Chef"}).status_code == 403
    with SessionLocal() as db:
        profile = db.scalar(
            select(m.User).where(m.User.account_id == fixture["users"][0])
        )
        assert profile and profile.password_hash == "!"


def test_parallel_publication_across_workplaces(fixture):
    from backend.app import services as svc
    from fastapi import HTTPException
    from threading import Barrier

    c = fixture["clients"]["alice"]
    req, bid, eid = invitation("alice")
    assert c.post("/api/v1/workplaces/join", json=req).status_code == 201
    with SessionLocal.begin() as db:

        def add(obj):
            db.add(obj)
            db.flush()
            return obj

        period = db.get(m.Period, fixture["period"])
        other = add(
            m.Period(
                branch_id=bid,
                start_at=period.start_at,
                end_at=period.end_at,
                deadline=period.deadline,
            )
        )
        add(
            m.Availability(
                employee_id=eid,
                period_id=other.id,
                start_at=period.start_at,
                end_at=period.end_at,
            )
        )
        shift = db.get(m.Shift, fixture["shifts"][0])
        new = add(
            m.Shift(
                period_id=other.id,
                label="Same",
                start_at=shift.start_at,
                end_at=shift.end_at,
            )
        )
        job = add(m.Requirement(shift_id=new.id, label="Other", headcount=1, skills={}))
        second = add(m.Schedule(period_id=other.id, revision=1, input_revision=1))
        add(
            m.Assignment(
                schedule_id=second.id,
                employee_id=eid,
                shift_id=new.id,
                requirement_id=job.id,
            )
        )
        for i in range(2):
            add(
                m.Assignment(
                    schedule_id=fixture["schedule"],
                    employee_id=fixture["employees"][i],
                    shift_id=fixture["shifts"][i],
                    requirement_id=fixture["requirements"][i],
                )
            )
        schedules = [fixture["schedule"], second.id]
    barrier = Barrier(2)

    def publish(sid):
        try:
            with SessionLocal.begin() as db:
                schedule = db.get(m.Schedule, sid)
                branch = db.get(
                    m.Branch,
                    db.get(m.Period, schedule.period_id).branch_id,
                    with_for_update=True,
                )
                owner = db.get(m.User, db.get(m.BranchOwnership, branch.id).user_id)
                barrier.wait(timeout=10)
                svc.publish(db, schedule, branch, owner)
                return "published"
        except HTTPException as exc:
            assert "overlap_rest" in str(exc.detail), exc.detail
            return "conflict"

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(publish, schedules)) == ["conflict", "published"]


def test_primary_job_can_end_without_losing_second(fixture):
    from backend.app.workplaces import set_employment_active

    c = fixture["clients"]["alice"]
    req, bid, eid = invitation("alice")
    assert c.post("/api/v1/workplaces/join", json=req).status_code == 201
    with SessionLocal.begin() as db:
        emp = db.get(m.Employee, fixture["employees"][0])
        emp.active = False
        set_employment_active(db, emp)
    assert c.get("/api/v1/me").json()["employee_id"] == eid
    assert (
        c.get("/api/v1/me", headers={"X-Branch-ID": fixture["branch"]}).status_code
        == 403
    )


def test_same_organization_and_recovery_boundary(fixture):
    from conftest import PASSWORD
    from backend.app.attendance_device import open_for_account
    from conftest import assign_all

    alice = fixture["clients"]["alice"]
    owner = fixture["clients"]["manager"]
    assign_all(fixture)
    with SessionLocal.begin() as db:
        org = db.get(m.Branch, fixture["branch"]).organization_id
    req, bid, eid = invitation("alice", org)
    with SessionLocal.begin() as db:
        manager = fixture["users"][0]
        db.get(m.BranchOwnership, bid).user_id = manager
        db.scalar(
            select(m.AccountInvitation).where(m.AccountInvitation.employee_id == eid)
        ).issued_by = manager
    assert alice.post("/api/v1/workplaces/join", json=req).status_code == 201
    extra = owner.post(
        "/api/v1/auth/recovery-grants/" + fixture["users"][1],
        json={"password": PASSWORD, "reason": "Help employee"},
    )
    assert extra.status_code == 403
    with SessionLocal.begin() as db:
        a = db.scalar(
            select(m.ActiveAssignment).where(
                m.ActiveAssignment.employee_id == fixture["employees"][0]
            )
        )
        record = m.AttendanceSession(
            branch_id=a.branch_id,
            employee_id=a.employee_id,
            user_id=fixture["users"][1],
            assignment_id=a.assignment_id,
            start_at=m.now(),
        )
        db.add(record)
        db.flush()
        other = db.get(m.User, db.get(m.Employee, eid).user_id)
        assert open_for_account(db, other).id == record.id
        dup = m.Employee(
            branch_id=bid, name="Duplicate", code="D2", profile_data={"email": "alice"}
        )
        db.add(dup)
        db.flush()
        duplicate = dup.id
    res = owner.post(
        f"/api/v1/employees/{duplicate}/account-invitation",
        headers={"X-Branch-ID": bid},
    )
    assert res.status_code == 409
    assert (
        alice.get("/api/v1/me", headers={"X-Branch-ID": bid}).json()["employee_id"]
        == eid
    )


def test_mobile_request_stays_at_selected_workplace(fixture):
    client = fixture["clients"]["alice"]
    invitation_data, bid, _ = invitation("alice")
    assert client.post("/api/v1/workplaces/join", json=invitation_data).status_code == 201
    headers = {"X-Branch-ID": bid}
    path = "/api/v1/mobile/requests"
    data = dict(kind="feedback", reason="Please check this request", client_key="second-branch")
    assert client.post(path, json=data).status_code == 409
    response = client.post(path, headers=headers, json=data)
    assert response.status_code == 201, response.text
    rid = response.json()["id"]
    assert client.get("/api/v1/me", headers=headers).json()["branch"]["id"] == bid
    assert client.get(path, headers=headers).json()[0]["id"] == rid
    assert client.get(path).json() == []
    assert fixture["clients"]["manager"].get(path).json() == []
    with SessionLocal() as db:
        assert db.get(m.StaffServiceRequest, rid).branch_id == bid
        recipients = db.scalars(
            select(m.Notification.user_id).where(
                m.Notification.event_key.like(f"employee-request:{rid}:%")
            )
        ).all()
        assert recipients == [
            db.scalar(select(m.BranchOwnership.user_id).where(m.BranchOwnership.branch_id == bid))
        ]
