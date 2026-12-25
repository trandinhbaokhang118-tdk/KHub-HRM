from concurrent.futures import ThreadPoolExecutor

from conftest import post

PATH = "/me/shift-requests"
SPAN = dict(start_at="2030-01-07T07:00:00+07:00", end_at="2030-01-07T11:00:00+07:00")
APPROVE = {"decision": "approved"}


def test_request_review(fixture):
    c = fixture["clients"]
    owner, staff = c["manager"], c["alice"]
    data = dict(**SPAN, requirement_id=fixture["requirements"][0])
    r = post(staff, PATH, data)
    assert r.status_code == 201, r.text
    assert post(staff, PATH, data).status_code == 409
    assert c["bob"].get("/api/v1/me/shift-requests?week=2030-01-07").json() == []
    assert staff.get("/api/v1/shift-requests").status_code == 403
    assert owner.get("/api/v1/shift-requests").json()[0]["id"] == r.json()["id"]
    url = "/shift-requests/" + r.json()["id"] + "/decision"
    assert post(staff, url, APPROVE).status_code == 403
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: post(owner, url, APPROVE), range(2)))
    assert sorted(r.status_code for r in results) == [200, 409], [
        r.text for r in results
    ]
    assert staff.get("/api/v1/me/schedule").json() == []
    assert post(staff, PATH, data).status_code == 409
    r = post(c["bob"], PATH, data)
    assert r.status_code == 201
    other = "/shift-requests/" + r.json()["id"] + "/decision"
    assert post(owner, other, APPROVE).status_code == 422
    assert post(owner, other, {"decision": "rejected"}).json()["status"] == "rejected"
    assert owner.get("/api/v1/shift-requests").json() == []
    pid = fixture["period"]
    draft = owner.get(f"/api/v1/periods/{pid}/schedules").json()[0]
    assert len(draft["assignments"]) == 1
    body = dict(
        version=draft["version"],
        input_revision=owner.get("/api/v1/me").json()["branch"]["revision"],
    )
    assert post(owner, f"/schedules/{draft['id']}/publish", body).status_code == 200
    assert len(staff.get("/api/v1/me/schedule").json()) == 1
    assert c["bob"].get("/api/v1/me/schedule").json() == []


def test_extra_request(fixture):
    c = fixture["clients"]
    owner, staff = c["manager"], c["alice"]
    assert post(staff, PATH, dict(SPAN, employee_id="other")).status_code == 422
    assert post(staff, PATH, dict(SPAN, requirement_id="missing")).status_code == 404
    assert (
        post(
            staff, PATH, dict(start_at="2020-01-01T08:00Z", end_at="2020-01-01T09:00Z")
        ).status_code
        == 422
    )
    r = post(
        staff,
        PATH,
        dict(start_at="2030-01-20T22:00+07:00", end_at="2030-01-21T02:00+07:00"),
    )
    assert r.status_code == 201, r.text
    result = post(owner, "/shift-requests/" + r.json()["id"] + "/decision", APPROVE)
    assert result.status_code == 200, result.text
    pid = result.json()["period_id"]
    draft = owner.get(f"/api/v1/periods/{pid}/schedules").json()[0]
    assert draft["state"] == "draft" and len(draft["assignments"]) == 1
    assert len(staff.get(f"/api/v1/periods/{pid}/availability").json()) == 1
    assert (
        staff.get("/api/v1/me/shift-requests?week=2030-01-14").json()[0]["status"]
        == "approved"
    )


def test_reject_duplicate_scope_and_rollback(fixture):
    from backend.app.db import SessionLocal
    from backend.app import models as m
    from backend.app.swap_events import SwapFeed

    c = fixture["clients"]
    staff, owner = c["alice"], c["manager"]
    proposal = post(staff, PATH, SPAN).json()
    with SessionLocal() as db:
        row = db.get(m.ShiftRequest, proposal["id"])
        emp = db.get(m.Employee, row.employee_id)
        assert SwapFeed().decode(f"shift-request:{row.branch_id}:{emp.user_id}") == (
            "shift-request",
            {("access-owner", row.branch_id), ("access-user", emp.user_id)},
        )
        foreign = m.Branch(name="Separate test scope")
        db.add(foreign)
        db.flush()
        row.branch_id = foreign.id
        db.commit()
    assert owner.get("/api/v1/shift-requests").json() == []
    assert (
        post(
            owner, "/shift-requests/" + proposal["id"] + "/decision", APPROVE
        ).status_code
        == 404
    )
