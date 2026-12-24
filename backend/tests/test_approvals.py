from datetime import datetime, timedelta, timezone

from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import assign_all, post


def test_swap_list_pagination(fixture):
    _, _, swap, _ = seed_requests(fixture)
    owner = fixture["clients"]["manager"]
    first = owner.get("/api/v1/swap-requests?page=1&page_size=1")
    assert first.status_code == 200
    assert [row["id"] for row in first.json()] == [swap["id"]]
    assert owner.get("/api/v1/swap-requests?page=2&page_size=1").json() == []
    assert owner.get("/api/v1/swap-requests?page=0").status_code == 422
    assert owner.get("/api/v1/swap-requests?page_size=101").status_code == 422


def seed_requests(info):
    owner, alice, bob = [info["clients"][name] for name in ("manager", "alice", "bob")]
    kind = post(owner, "/leave-types", {"name": "Nghỉ riêng"})
    assert kind.status_code == 201, kind.text
    leave = post(
        alice,
        "/leave-requests",
        {
            "type_id": kind.json()["id"],
            "start_at": "2030-02-01T01:00:00Z",
            "end_at": "2030-02-01T05:00:00Z",
            "reason": "Việc gia đình cần nghỉ",
        },
    )
    assert leave.status_code == 201, leave.text
    work = post(
        bob,
        "/attendance/corrections",
        {
            "start_at": "2025-02-01T01:00:00Z",
            "end_at": "2025-02-01T05:00:00Z",
            "reason": "Quên chấm công, đã có người chứng kiến",
        },
    )
    assert work.status_code == 201, work.text
    published = assign_all(info)
    assignments = {a["employee_id"]: a["id"] for a in published["assignments"]}
    swap = post(
        alice,
        "/swap-requests",
        {
            "source_id": assignments[info["employees"][0]],
            "target_id": assignments[info["employees"][1]],
            "reason": "Xin đổi ca làm việc",
        },
    )
    assert swap.status_code == 201, swap.text
    return leave.json(), work.json(), swap.json(), kind.json()


def test_inbox_filters_decisions_and_live_permissions(fixture):
    owner, alice, bob = [
        fixture["clients"][name] for name in ("manager", "alice", "bob")
    ]
    leave, work, swap, _ = seed_requests(fixture)
    url = "/api/v1/approvals"
    assert alice.get(url).status_code == 403
    # Awaiting recipient is not yet a manager decision.
    rows = owner.get(url).json()
    assert rows["counts"] == {
        "leave": 1,
        "attendance": 1,
        "swap": 0,
        "profile": 0,
        "task": 0,
    }
    accepted = post(bob, f"/swap-requests/{swap['id']}/accept", {"version": 1})
    assert accepted.status_code == 200, accepted.text
    rows = owner.get(url).json()
    assert rows["total"] == 3
    assert rows["category_counts"] == {"leave_day": 1, "attendance": 1, "swap": 1}
    filtered = owner.get(url + "?category=leave_day&q=Alice&page_size=20")
    assert filtered.status_code == 200, filtered.text
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["category"] == "leave_day"
    assert filtered.json()["page_size"] == 20
    assert owner.get(url + "?category=leave_day&q=Bob").json()["total"] == 0
    assert owner.get(url + "?q=%25").json()["total"] == 0
    assert owner.get(url + "?category=unknown").status_code == 422
    assert owner.get(url + "?page_size=101").status_code == 422
    assert rows["counts"] == {
        "leave": 1,
        "attendance": 1,
        "swap": 1,
        "profile": 0,
        "task": 0,
    }
    swap_row = next(x for x in rows["items"] if x["kind"] == "swap")
    assert swap_row["recipient_name"] == "Bob"
    assert swap_row["target_start_at"] and swap_row["target_end_at"]
    for kind in ("leave", "attendance", "swap"):
        response = owner.get(url + f"?kind={kind}")
        assert response.status_code == 200, response.text
        assert response.json()["total"] == 1
        assert {row["kind"] for row in response.json()["items"]} == {kind}
    assert owner.get(url + "?kind=invalid").status_code == 422
    assert owner.get(url + "?page=0").status_code == 422
    grant_url = (
        f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][1]}"
    )
    assert owner.put(grant_url, json={"active": True, "version": 0}).status_code == 200
    # Alice's own leave and her swap must be excluded even as a manager.
    delegated = alice.get(url).json()
    assert delegated["counts"] == {
        "leave": 0,
        "attendance": 1,
        "swap": 0,
        "profile": 0,
        "task": 0,
    }
    denied = post(
        alice,
        f"/leave-requests/{leave['id']}/approve",
        {"version": 1, "reason": "Kiểm tra yêu cầu của chính mình"},
    )
    assert denied.status_code == 403
    approved = post(
        owner,
        f"/attendance/corrections/{work['id']}/approve",
        {"version": 1, "reason": "Đã đối chiếu công thực và bằng chứng"},
    )
    assert approved.status_code == 200, approved.text
    assert owner.get(url).json()["counts"]["attendance"] == 0
    history = owner.get(url + "?category=attendance&status=approved&q=Bob")
    assert history.status_code == 200, history.text
    assert [(row["id"], row["status"]) for row in history.json()["items"]] == [
        (work["id"], "approved")
    ]
    assert history.json()["counts"]["attendance"] == 0
    assert owner.get(url + "?status=unknown").status_code == 422
    assert owner.get(url + "?category=attendance&status=rejected").json()["total"] == 0
    rejected = post(
        owner,
        f"/leave-requests/{leave['id']}/reject",
        {"version": 1, "reason": "Đã đối chiếu lịch làm việc"},
    )
    assert rejected.status_code == 200, rejected.text
    rejected_rows = owner.get(url + "?category=leave_day&status=rejected").json()
    assert [(row["id"], row["status"]) for row in rejected_rows["items"]] == [
        (leave["id"], "rejected")
    ]
    assert {
        row["status"] for row in owner.get(url + "?status=all").json()["items"]
    } == {"pending", "approved", "rejected"}
    assert alice.get(url + "?category=leave_day&status=rejected").json()["total"] == 0
    with SessionLocal.begin() as db:
        db.get(m.Swap, swap["id"]).status = "cancelled"
    cancelled_rows = owner.get(url + "?category=swap&status=cancelled").json()
    assert [
        (row["id"], row["status"], row["workflow"]) for row in cancelled_rows["items"]
    ] == [(swap["id"], "cancelled", None)]
    assert cancelled_rows["counts"]["swap"] == 0
    assert alice.get(url + "?category=swap&status=cancelled").json()["total"] == 0
    duplicate = post(
        owner,
        f"/attendance/corrections/{work['id']}/approve",
        {"version": 1, "reason": "Đã đối chiếu công thực và bằng chứng"},
    )
    assert duplicate.status_code == 409
    assert owner.put(grant_url, json={"active": False, "version": 1}).status_code == 200
    assert alice.get(url).status_code == 403


def test_inbox_pagination_scope_and_status(fixture):
    owner = fixture["clients"]["manager"]
    with SessionLocal.begin() as db:
        start = db.get(m.Period, fixture["period"]).end_at + timedelta(days=30)
        kind = m.LeaveType(branch_id=fixture["branch"], name="Pagination")
        other = m.Branch(name="Other tenant")
        db.add_all([kind, other])
        db.flush()
        foreign_branch = other.id
        other_kind = m.LeaveType(branch_id=other.id, name="Private type")
        other_emp = m.Employee(
            branch_id=other.id, name="Private employee", code="PRIVATE"
        )
        db.add_all([other_kind, other_emp])
        db.flush()
        for index in range(32):
            db.add(
                m.LeaveRequest(
                    branch_id=fixture["branch"],
                    employee_id=fixture["employees"][0],
                    type_id=kind.id,
                    start_at=start + timedelta(days=index),
                    end_at=start + timedelta(days=index, hours=1),
                    minutes=60,
                    year=2030,
                    paid=False,
                    reason="Pagination test",
                    status="pending" if index < 31 else "rejected",
                )
            )
        db.add(
            m.LeaveRequest(
                branch_id=other.id,
                employee_id=other_emp.id,
                type_id=other_kind.id,
                start_at=start,
                end_at=start + timedelta(hours=1),
                minutes=60,
                year=2030,
                paid=False,
                reason="Private request",
            )
        )
    first = owner.get("/api/v1/approvals").json()
    second = owner.get("/api/v1/approvals?page=2").json()
    assert first["total"] == second["total"] == 31
    assert len(first["items"]) == 30 and len(second["items"]) == 1
    assert not ({x["id"] for x in first["items"]} & {x["id"] for x in second["items"]})
    assert all(
        x["name"] != "Private employee" for x in first["items"] + second["items"]
    )
    assert (
        owner.get(
            "/api/v1/approvals", headers={"X-Branch-ID": foreign_branch}
        ).status_code
        == 403
    )
    with SessionLocal.begin() as db:
        db.get(m.User, fixture["users"][3]).role = "admin"
    assert fixture["clients"]["eve"].get("/api/v1/approvals").status_code == 403


def test_inbox_created_date_filter_hcm(fixture):
    from datetime import datetime, timezone

    owner = fixture["clients"]["manager"]
    leave, work, _, _ = seed_requests(fixture)
    with SessionLocal.begin() as db:
        db.get(m.LeaveRequest, leave["id"]).created_at = datetime(
            2030, 1, 1, 16, 59, tzinfo=timezone.utc
        )
        db.get(m.WorkCorrection, work["id"]).created_at = datetime(
            2030, 1, 1, 17, 0, tzinfo=timezone.utc
        )
    url = "/api/v1/approvals"
    result = owner.get(url + "?date_from=2030-01-02&date_to=2030-01-02")
    assert result.status_code == 200, result.text
    assert result.json()["total"] == 1
    assert result.json()["items"][0]["id"] == work["id"]
    assert result.json()["counts"]["leave"] == 1
    assert (
        owner.get(url + "?date_from=2030-01-03&date_to=2030-01-02").status_code == 422
    )


def test_early_departure_inbox(fixture):
    owner, alice = [fixture["clients"][k] for k in ("manager", "alice")]
    bob = fixture["clients"]["bob"]
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][2]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    url = "/api/v1/approvals?category=early"
    reason = "Xin về sớm để đón con"
    for action in ("approve", "reject"):
        response = post(
            alice,
            "/mobile/requests",
            dict(
                kind="early_departure",
                details={"day": "2030-02-01", "time": "16:30"},
                reason=reason,
                client_key="early-request-" + action,
            ),
        )
        assert response.status_code == 201, response.text
        rid = response.json()["id"]
        inbox = owner.get(url).json()
        assert inbox["category_counts"]["early"] == inbox["total"] == 1
        assert bob.get(url).json()["total"] == 0
        (item,) = inbox["items"]
        assert item["id"] == rid and item["reason"] == reason
        assert item["kind"] == "early" and item["workflow"] is None
        assert item["start_at"] == item["end_at"]
        assert datetime.fromisoformat(item["start_at"]) == datetime(
            2030, 2, 1, 9, 30, tzinfo=timezone.utc
        )
        decision = dict(action=action, version=item["version"], reason="Đã kiểm tra đơn")
        path = f"/mobile/requests/{rid}/decision"
        assert post(bob, path, decision).status_code == 403
        assert post(owner, path, decision).status_code == 200
        assert post(owner, path, decision).status_code == 409
        assert owner.get(url).json()["total"] == 0
        status = "approved" if action == "approve" else "rejected"
        assert owner.get(url + "&status=" + status).json()["items"][0]["id"] == rid
        assert next(
            row["status"] for row in alice.get("/api/v1/mobile/requests").json()
            if row["id"] == rid
        ) == status


def test_owner_mobile_requests_inbox(fixture):
    owner, alice, bob = [fixture["clients"][k] for k in ("manager", "alice", "bob")]
    grant = f"/api/v1/branches/{fixture['branch']}/managements/{fixture['users'][2]}"
    assert owner.put(grant, json={"active": True, "version": 0}).status_code == 200
    for i, (kind, details) in enumerate([
        ("late_arrival", {"time": "09:30"}),
        ("late_arrival", {"time": "09:45"}),
        ("early_departure", {"time": "16:00"}),
        ("shift_cover", {"shift": "Ca sáng", "colleague": "Đồng nghiệp"}),
    ]):
        response = post(alice, "/mobile/requests", dict(
            kind=kind, details={"day": "2030-02-01", **details},
            reason="Đơn kiểm tra từ điện thoại", client_key=f"mobile-inbox-{i}",
        ))
        assert response.status_code == 201, response.text
    url = "/api/v1/approvals"
    inbox = owner.get(url).json()
    assert inbox["total"] == 4
    assert inbox["category_counts"] == {"early": 1, "late": 2, "cover": 1}
    assert bob.get(url).json()["total"] == 0
    assert owner.get(url + "?category=late").json()["total"] == 2
    (row,) = owner.get(url + "?category=cover").json()["items"]
    assert row["label"] == "Ca sáng" and row["recipient_name"] == "Đồng nghiệp"
    assert row["workflow"] is None
    decision = dict(action="approve", version=row["version"], reason="Đã kiểm tra yêu cầu")
    path = f"/mobile/requests/{row['id']}/decision"
    assert post(bob, path, decision).status_code == 403
    assert post(owner, path, decision).status_code == 200
    assert post(owner, path, decision).status_code == 409
    assert owner.get(url).json()["total"] == 3


def test_owner_service_categories_and_decisions(fixture):
    owner, alice, bob = [fixture["clients"][k] for k in ("manager", "alice", "bob")]
    url = "/api/v1/approvals"
    day = "2030-03-04"
    for category, kind, details, amount, label in [
        ("outside", "leave_workplace", {"day": day, "start_time": "13:15", "end_time": "14:20"}, None, "Xin ra ngoài trong ca"),
        ("rotate", "shift_rotation", {"day": day, "shift": "Ca tối"}, None, "Ca tối"),
        ("advance", "advance", {}, 250000, "250.000 đ"),
        ("salary", "salary_review", {}, None, "Điều chỉnh lương"),
        ("salary", "salary_review", {}, 15000000, "15.000.000 đ"),
        ("position", "position_review", {"position": "Trưởng ca"}, None, "Trưởng ca"),
    ]:
        req = dict(kind=kind, details=details, amount_vnd=amount,
                   reason="Nội dung đề nghị kiểm thử", client_key=f"review-{kind}-{amount}")
        created = post(alice, "/mobile/requests", req)
        assert created.status_code == 201, created.text
        rid = created.json()["id"]
        result = owner.get(url, params={"category": category}).json()
        assert result["total"] == result["category_counts"][category] == 1
        item, = result["items"]
        assert item["id"] == rid and item["kind"] == category and item["label"] == label
        if category == "outside":
            assert datetime.fromisoformat(item["end_at"]) - datetime.fromisoformat(item["start_at"]) == timedelta(minutes=65)
        path = f"/mobile/requests/{rid}/decision"
        data = dict(action="approve" if amount is None else "reject", version=item["version"], reason="Đã xem xét đề nghị")
        assert post(bob, path, data).status_code == 403
        assert post(owner, path, data).status_code == 200
        assert post(owner, path, data).status_code == 409
        history = alice.get("/api/v1/mobile/my-requests").json()
        assert next(r["status"] for r in history if r["id"] == "service:" + rid) == ("approved" if amount is None else "rejected")
        assert owner.get(url, params={"category": category}).json()["total"] == 0
