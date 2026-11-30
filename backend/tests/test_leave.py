from datetime import timedelta
from backend.app import models as m, services as svc
from backend.app.db import SessionLocal
from backend.app.domain import eligibility
from conftest import post, assign_all


def prepare(fixture):
    owner = fixture["clients"]["manager"]
    kind = post(
        owner, "/leave-types", {"name": "Nghỉ cá nhân", "annual_minutes": 480}
    ).json()["id"]
    with SessionLocal() as db:
        shift = db.get(m.Shift, fixture["shifts"][0])
        start, end = shift.start_at, shift.end_at
    return kind, start, end


def request(fixture, kind, start, end):
    return post(
        fixture["clients"]["alice"],
        "/leave-requests",
        {
            "type_id": kind,
            "start_at": start.isoformat(),
            "end_at": end.isoformat(),
            "reason": "Việc cá nhân",
        },
    )


def test_leave_approval_updates_eligibility_and_quota(fixture):
    kind, start, end = prepare(fixture)
    item = request(fixture, kind, start, end)
    assert item.status_code == 201, item.text
    rid = item.json()["id"]
    owner = fixture["clients"]["manager"]
    assert (
        post(
            owner,
            f"/leave-requests/{rid}/approve",
            {"version": 1, "reason": "Đồng ý nghỉ"},
        ).status_code
        == 200
    )
    assert (
        post(
            owner,
            f"/leave-requests/{rid}/approve",
            {"version": 1, "reason": "Đồng ý nghỉ"},
        ).status_code
        == 409
    )
    with SessionLocal() as db:
        snap = svc.snapshot(
            db, db.get(m.Period, fixture["period"]), db.get(m.Branch, fixture["branch"])
        )
        alice = next(e for e in snap["employees"] if e["id"] == fixture["employees"][0])
        shift = snap["shifts"][0]
        assert "Đã duyệt nghỉ phép trong ca" in eligibility(
            alice, shift, shift["requirements"][0]
        )
    invalid = post(
        owner,
        f"/schedules/{fixture['schedule']}/assignments",
        {
            "version": 1,
            "employee_id": fixture["employees"][0],
            "requirement_id": fixture["requirements"][0],
        },
    )
    assert invalid.status_code == 422, invalid.text
    balance = (
        fixture["clients"]["alice"]
        .get(f"/api/v1/leave-balances/me?year={start.year}")
        .json()[0]
    )
    assert balance["used_minutes"] == 240
    assert (
        request(
            fixture, kind, start + timedelta(days=3), end + timedelta(days=3, hours=1)
        ).status_code
        == 422
    )
    assert fixture["clients"]["bob"].get("/api/v1/leave-requests").json()["total"] == 0
    assert (
        post(
            fixture["clients"]["bob"],
            f"/leave-requests/{rid}/approve",
            {"version": 2, "reason": "Không được"},
        ).status_code
        == 403
    )


def test_leave_cannot_break_published_schedule(fixture):
    assign_all(fixture)
    kind, start, end = prepare(fixture)
    rid = request(fixture, kind, start, end).json()["id"]
    response = post(
        fixture["clients"]["manager"],
        f"/leave-requests/{rid}/approve",
        {"version": 1, "reason": "Đồng ý nghỉ"},
    )
    assert response.status_code == 409
    assert (
        fixture["clients"]["alice"]
        .get("/api/v1/leave-requests")
        .json()["items"][0]["status"]
        == "pending"
    )


def test_delegate_cannot_self_approve_and_employee_cannot_spoof(fixture):
    kind, start, end = prepare(fixture)
    rid = request(fixture, kind, start, end).json()["id"]
    owner = fixture["clients"]["manager"]
    assert (
        owner.put(
            f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}",
            json={"active": True, "version": 0},
        ).status_code
        == 200
    )
    alice = fixture["clients"]["alice"]
    assert (
        post(
            alice,
            f"/leave-requests/{rid}/approve",
            {"version": 1, "reason": "Tự duyệt"},
        ).status_code
        == 403
    )
    assert post(alice, "/leave-types", {"name": "Tự thêm"}).status_code == 403
    assert request(fixture, kind, start, end).status_code == 409
    assert (
        post(
            alice,
            "/leave-requests",
            {
                "type_id": kind,
                "start_at": start.isoformat(),
                "end_at": end.isoformat(),
                "reason": "Giả danh",
                "employee_id": fixture["employees"][1],
            },
        ).status_code
        == 422
    )
