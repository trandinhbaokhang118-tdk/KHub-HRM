from concurrent.futures import ThreadPoolExecutor

from sqlalchemy import func, select

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post


def setup_post(info, slots=2):
    owner = info["clients"]["manager"]
    channel = post(owner, "/recruitment/channels", {"name": "Giới thiệu"})
    assert channel.status_code == 201, channel.text
    job = post(
        owner,
        "/recruitment/posts",
        {
            "title": "Tuyển phục vụ",
            "position": "Phục vụ",
            "slots": slots,
            "status": "open",
        },
    )
    assert job.status_code == 201, job.text
    return channel.json(), job.json()


def applicant(owner, job, channel, suffix="one"):
    result = post(
        owner,
        "/recruitment/candidates",
        {
            "name": "Ứng viên kiểm thử",
            "email": f"{suffix}@example.test",
            "post_id": job["id"],
            "channel_id": channel["id"],
        },
    )
    assert result.status_code == 201, result.text
    return result.json()


def offered(owner, row):
    for state in ("interview", "offered"):
        result = post(
            owner,
            f"/recruitment/candidates/{row['id']}/transition",
            {
                "version": row["version"],
                "status": state,
                "reason": "Đã kiểm tra hồ sơ tuyển dụng",
            },
        )
        assert result.status_code == 200, result.text
        row = result.json()
    return row


def hire_body(row, code):
    return {
        "version": row["version"],
        "code": code,
        "target_minutes": 1440,
        "weekly_minutes": 2400,
        "reason": "Ứng viên đồng ý nhận việc",
    }


def test_pipeline_hire_history_stale_and_duplicate_rollback(paid_employee_capacity):
    fixture = paid_employee_capacity
    owner = fixture["clients"]["manager"]
    channel, job = setup_post(fixture)
    candidate = applicant(owner, job, channel)
    duplicate = post(
        owner,
        "/recruitment/candidates",
        {"name": "Duplicate", "email": "ONE@EXAMPLE.TEST", "post_id": job["id"]},
    )
    assert duplicate.status_code == 409
    assert (
        post(
            owner,
            f"/recruitment/candidates/{candidate['id']}/hire",
            hire_body(candidate, "HIRED"),
        ).status_code
        == 409
    )
    row = offered(owner, candidate)
    url = f"/recruitment/candidates/{row['id']}/hire"
    # Existing employee code must roll the whole conversion back.
    assert post(owner, url, hire_body(row, "T0")).status_code == 409
    before = owner.get(f"/api/v1/recruitment/candidates/{row['id']}").json()
    assert before["status"] == "offered" and before["employee_id"] is None
    hired = post(owner, url, hire_body(row, "HIRED"))
    assert hired.status_code == 200, hired.text
    assert hired.json()["status"] == "hired"
    assert post(owner, url, hire_body(row, "SECOND")).status_code == 409
    with SessionLocal() as db:
        emp = db.get(m.Employee, hired.json()["employee_id"])
        assert emp.name == candidate["name"] and emp.position == job["position"]
        assert emp.branch_id == fixture["branch"] and emp.user_id is None
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Employee)
                .where(m.Employee.code == "SECOND")
            )
            == 0
        )
    detail = owner.get(f"/api/v1/recruitment/candidates/{row['id']}").json()
    assert [event["action"] for event in detail["history"]] == [
        "applied",
        "interview",
        "offered",
        "hired",
    ]
    assert (
        owner.get("/api/v1/recruitment/candidates?status=hired&q=one").json()["total"]
        == 1
    )
    assert (
        owner.get("/api/v1/recruitment/candidates?status=applied").json()["total"] == 0
    )


def test_scope_grant_revocation_closed_post_and_archived_channel(fixture):
    owner, alice = fixture["clients"]["manager"], fixture["clients"]["alice"]
    channel, job = setup_post(fixture)
    row = applicant(owner, job, channel)
    for path in ("/channels", "/posts", "/candidates", f"/candidates/{row['id']}"):
        assert alice.get("/api/v1/recruitment" + path).status_code == 403
    assert (
        owner.put(
            f"/api/v1/recruitment/channels/{channel['id']}",
            json={"version": 1, "name": channel["name"], "active": False},
        ).status_code
        == 200
    )
    blocked = post(
        owner,
        "/recruitment/candidates",
        {"name": "Blocked", "post_id": job["id"], "channel_id": channel["id"]},
    )
    assert blocked.status_code == 422
    # Historical source remains editable without silently clearing it.
    edited = owner.put(
        f"/api/v1/recruitment/candidates/{row['id']}",
        json={
            "version": 1,
            "name": row["name"],
            "email": row["email"],
            "channel_id": channel["id"],
            "notes": "Đã kiểm tra",
        },
    )
    assert edited.status_code == 200
    closed = owner.put(
        f"/api/v1/recruitment/posts/{job['id']}",
        json={
            "version": 1,
            "title": job["title"],
            "position": job["position"],
            "slots": 2,
            "status": "closed",
        },
    )
    assert closed.status_code == 200
    assert (
        post(
            owner,
            f"/recruitment/candidates/{row['id']}/transition",
            {"version": 2, "status": "interview", "reason": "Kiểm tra"},
        ).status_code
        == 409
    )
    assert (
        post(
            owner,
            f"/recruitment/candidates/{row['id']}/transition",
            {"version": 2, "status": "rejected", "reason": "Tin đã đóng"},
        ).status_code
        == 200
    )
    with SessionLocal.begin() as db:
        foreign = m.Branch(name="Private")
        db.add(foreign)
        db.flush()
        secret = m.RecruitmentChannel(branch_id=foreign.id, name="Secret")
        db.add(secret)
        db.flush()
        foreign_channel = secret.id
    assert (
        owner.put(
            f"/api/v1/recruitment/channels/{foreign_channel}",
            json={"name": "Bad", "active": True, "version": 1},
        ).status_code
        == 404
    )
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    assert alice.get("/api/v1/recruitment/posts").status_code == 200
    assert owner.put(grant, json={"active": False, "version": 1}).status_code == 200
    assert alice.get("/api/v1/recruitment/posts").status_code == 403


def test_competing_hires_cannot_exceed_slots(paid_employee_capacity):
    fixture = paid_employee_capacity
    owner = fixture["clients"]["manager"]
    channel, job = setup_post(fixture, slots=1)
    applicants = [
        offered(owner, applicant(owner, job, channel, suffix))
        for suffix in ("one", "two")
    ]

    def hire(index):
        row = applicants[index]
        return post(
            owner,
            f"/recruitment/candidates/{row['id']}/hire",
            hire_body(row, f"HIRE{index}"),
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(hire, (0, 1))) == [200, 409]
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Candidate)
                .where(m.Candidate.status == "hired")
            )
            == 1
        )
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Employee)
                .where(m.Employee.code.in_(["HIRE0", "HIRE1"]))
            )
            == 1
        )


def test_post_soft_delete_scope_version_and_candidate_history(fixture):
    owner = fixture["clients"]["manager"]
    channel, job = setup_post(fixture)
    candidate = applicant(owner, job, channel)
    url = f"/recruitment/posts/{job['id']}/delete"
    assert post(fixture["clients"]["alice"], url, {"version": 1}).status_code == 403
    assert post(owner, url, {"version": 2}).status_code == 409
    result = post(owner, url, {"version": 1})
    assert result.status_code == 200, result.text
    assert result.json()["deleted"] is True
    assert owner.get("/api/v1/recruitment/posts").json()["total"] == 0
    deleted = owner.get("/api/v1/recruitment/posts?deleted=true").json()
    assert deleted["total"] == 1 and deleted["items"][0]["id"] == job["id"]
    assert deleted["items"][0]["candidate_count"] == 1
    assert (
        owner.get(f"/api/v1/recruitment/candidates/{candidate['id']}").status_code
        == 200
    )
    assert (
        post(
            owner,
            "/recruitment/candidates",
            {"name": "Another candidate", "post_id": job["id"]},
        ).status_code
        == 409
    )
    assert post(owner, url, {"version": 1}).status_code == 409
    assert (
        owner.put(
            f"/api/v1/recruitment/posts/{job['id']}",
            json={
                "title": job["title"],
                "position": job["position"],
                "slots": 2,
                "status": "open",
                "version": 2,
            },
        ).status_code
        == 409
    )
    with SessionLocal.begin() as db:
        branch = m.Branch(name="Other branch")
        db.add(branch)
        db.flush()
        foreign = m.RecruitmentPost(
            branch_id=branch.id, title="Private post", position="Staff"
        )
        db.add(foreign)
        db.flush()
        foreign_id = foreign.id
    assert (
        post(
            owner, f"/recruitment/posts/{foreign_id}/delete", {"version": 1}
        ).status_code
        == 404
    )
