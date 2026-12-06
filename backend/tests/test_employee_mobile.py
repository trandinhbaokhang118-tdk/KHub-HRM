from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from fastapi.testclient import TestClient
from sqlalchemy import select
from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.main import app


def test_private_messages_membership_replay_and_notifications(fixture):
    alice, bob, eve = [fixture["clients"][k] for k in ("alice", "bob", "eve")]
    peers = alice.get("/api/v1/mobile/peers")
    assert peers.status_code == 200
    assert any(p["id"] == fixture["users"][2] for p in peers.json())
    payload = dict(members=[fixture["users"][2]], group=False)
    r = post(alice, "/mobile/conversations", payload)
    assert r.status_code == 201, r.text
    cid = r.json()["id"]
    assert post(alice, "/mobile/conversations", payload).json()["id"] == cid
    assert eve.get(f"/api/v1/mobile/conversations/{cid}/messages").status_code == 404
    data = dict(body="A real internal test message.", client_key="mobile-message-0001")
    r = post(alice, f"/mobile/conversations/{cid}/messages", data)
    assert r.status_code == 201, r.text
    assert post(alice, f"/mobile/conversations/{cid}/messages", data).json() == r.json()
    assert (
        post(
            alice,
            f"/mobile/conversations/{cid}/messages",
            {**data, "body": "Different text"},
        ).status_code
        == 409
    )
    assert len(bob.get(f"/api/v1/mobile/conversations/{cid}/messages").json()) == 1
    assert eve.get("/api/v1/mobile/conversations").json() == []
    assert any(
        "tin nhắn" in n["message"] for n in bob.get("/api/v1/notifications").json()
    )
    assert (
        post(
            eve,
            f"/mobile/conversations/{cid}/messages",
            {**data, "client_key": "intrusion-0001"},
        ).status_code
        == 404
    )
    with SessionLocal.begin() as db:
        db.get(m.Employee, fixture["employees"][1]).active = False
    assert bob.get(f"/api/v1/mobile/conversations/{cid}/messages").status_code == 403


def test_request_scope_review_version_and_no_payroll_effect(fixture):
    owner, alice, bob = [fixture["clients"][k] for k in ("manager", "alice", "bob")]
    data = dict(
        kind="advance",
        amount_vnd=100000,
        reason="Request an advance for personal expenses.",
        client_key="advance-request-001",
    )
    r = post(alice, "/mobile/requests", data)
    assert r.status_code == 201, r.text
    rid = r.json()["id"]
    assert post(alice, "/mobile/requests", data).json()["id"] == rid
    assert bob.get("/api/v1/mobile/requests").json() == []
    decision = dict(
        action="approve", version=1, reason="Reviewed and agreed to handle separately."
    )
    assert post(bob, f"/mobile/requests/{rid}/decision", decision).status_code == 403
    assert post(owner, f"/mobile/requests/{rid}/decision", decision).status_code == 200
    assert post(owner, f"/mobile/requests/{rid}/decision", decision).status_code == 409
    own = alice.get("/api/v1/mobile/requests").json()
    assert own[0]["status"] == "approved"
    with SessionLocal() as db:
        assert db.scalar(select(m.PayrollPayment.id)) is None
        assert db.scalar(select(m.WageRate.id)) is None
    assert (
        post(
            alice,
            "/mobile/requests",
            {**data, "client_key": "missing-amount-01", "amount_vnd": None},
        ).status_code
        == 422
    )


def test_request_center_private_service_details_and_validation(fixture):
    alice, bob, owner = [fixture["clients"][k] for k in ("alice", "bob", "manager")]
    data = dict(
        kind="late_arrival",
        reason="I need to report a late arrival for my scheduled shift.",
        details={"day": "2030-01-07", "time": "09:30"},
        client_key="late-arrival-center-01",
    )
    created = post(alice, "/mobile/requests", data)
    assert created.status_code == 201, created.text
    assert created.json()["details"] == data["details"]
    assert post(alice, "/mobile/requests", data).json()["id"] == created.json()["id"]

    own = alice.get("/api/v1/mobile/my-requests")
    assert own.status_code == 200, own.text
    assert any(
        item["id"] == "service:" + created.json()["id"]
        and item["title"] == "Xin đi muộn"
        and item["status"] == "pending"
        for item in own.json()
    )
    assert bob.get("/api/v1/mobile/my-requests").json() == []
    assert owner.get("/api/v1/mobile/my-requests").status_code == 403
    assert (
        post(
            alice,
            "/mobile/requests",
            {
                **data,
                "client_key": "late-arrival-invalid-01",
                "details": {"day": "2030-01-07", "time": "09:30", "extra": "x"},
            },
        ).status_code
        == 422
    )


def test_foreign_peer_rejected_and_wage_history_private(fixture):
    alice = fixture["clients"]["alice"]
    with SessionLocal.begin() as db:
        foreign = m.Branch(name="Another branch")
        db.add(foreign)
        db.flush()
        user = m.User(
            branch_id=foreign.id,
            login="foreign-mobile",
            password_hash="unused",
            role="employee",
            name="Foreign",
        )
        db.add(user)
        db.flush()
        uid = user.id
        db.add(
            m.WageRate(
                branch_id=fixture["branch"],
                employee_id=fixture["employees"][1],
                effective_day="2025-01-01",
                hourly_vnd=50000,
                reason="Bob private wage agreement",
                created_by=fixture["users"][0],
            )
        )
    assert (
        post(
            alice, "/mobile/conversations", dict(members=[uid], group=False)
        ).status_code
        == 422
    )
    assert alice.get("/api/v1/mobile/wage-history").json() == []


def test_send_race_deduplicates(fixture):
    alice = fixture["clients"]["alice"]
    cid = post(
        alice, "/mobile/conversations", dict(members=[fixture["users"][2]])
    ).json()["id"]
    headers = {
        "Authorization": alice.headers["Authorization"],
        "Origin": "http://localhost:5173",
    }

    def send(index):
        with TestClient(app) as client:
            client.headers.update(headers)
            r = post(
                client,
                f"/mobile/conversations/{cid}/messages",
                dict(
                    body="One message under retry.", client_key="parallel-message-001"
                ),
            )
            assert r.status_code == 201, r.text
            return r.json()["id"]

    with ThreadPoolExecutor(max_workers=2) as pool:
        ids = list(pool.map(send, range(2)))
    assert ids[0] == ids[1]
    with SessionLocal() as db:
        assert len(db.scalars(select(m.StaffMessage)).all()) == 1


def test_group_requires_name_and_owner_is_not_implicit_member(fixture):
    alice, owner = [fixture["clients"][k] for k in ("alice", "manager")]
    data = dict(members=[fixture["users"][2]], group=True, title="")
    assert post(alice, "/mobile/conversations", data).status_code == 422
    result = post(alice, "/mobile/conversations", {**data, "title": "Nhóm ca sáng"})
    assert result.status_code == 201, result.text
    cid = result.json()["id"]
    assert result.json()["group"] is True
    assert owner.get(f"/api/v1/mobile/conversations/{cid}/messages").status_code == 404
    assert owner.get("/api/v1/mobile/conversations").json() == []


def test_operations_own_scope_and_published_only(fixture):
    alice, bob, owner = [fixture["clients"][k] for k in ("alice", "bob", "manager")]
    from test_attendance_device import assign_all

    assignment = next(
        a
        for a in assign_all(fixture)["assignments"]
        if a["employee_id"] == fixture["employees"][0]
    )
    with SessionLocal.begin() as db:
        db.add(
            m.Notification(
                user_id=fixture["users"][1], message="Private operational notice"
            )
        )
        db.add(m.Notification(user_id=fixture["users"][2], message="Bob secret notice"))
        postrow = m.InternalPost(
            branch_id=fixture["branch"],
            kind="bulletin",
            latest_revision=2,
            active_revision=1,
            archived=False,
        )
        db.add(postrow)
        db.flush()
        active = m.InternalRevision(
            post_id=postrow.id,
            revision=1,
            title="Published notice",
            body="Owner shared update",
            actor_id=fixture["users"][0],
        )
        draft = m.InternalRevision(
            post_id=postrow.id,
            revision=2,
            title="Private draft",
            body="Never visible",
            actor_id=fixture["users"][0],
        )
        db.add_all([active, draft])
        db.flush()
        db.add(
            m.InternalPublication(revision_id=active.id, actor_id=fixture["users"][0])
        )
        db.add(
            m.AttendanceSession(
                branch_id=fixture["branch"],
                employee_id=fixture["employees"][0],
                user_id=fixture["users"][1],
                assignment_id=assignment["id"],
                start_at=m.now(),
                end_at=m.now() + timedelta(minutes=1),
                status="pending_review",
                version=1,
            )
        )
    r = post(
        alice,
        "/mobile/requests",
        dict(
            kind="feedback",
            reason="Operational feedback from employee",
            client_key="operation-feedback-001",
        ),
    )
    assert r.status_code == 201, r.text
    response = alice.get("/api/v1/mobile/operations")
    assert response.status_code == 200, response.text
    text = response.text
    assert "Private operational notice" in text and "Owner shared update" in text
    assert "Bob secret notice" not in text and "Never visible" not in text
    assert any(x["kind"] == "attendance" for x in response.json())
    owner_items = owner.get("/api/v1/mobile/operations").json()
    assert sum(x["kind"] == "attendance" for x in owner_items) == 2
    assert all("Alice" in x["title"] for x in owner_items if x["kind"] == "attendance")
    assert any(x["kind"] == "request" for x in response.json())
    assert not any(
        x["kind"] == "request" for x in bob.get("/api/v1/mobile/operations").json()
    )
    assert any(x["kind"] == "request" for x in owner_items)


def test_group_privacy_settings_avatar_and_branch_scope(fixture):
    from base64 import b64encode
    from io import BytesIO
    from PIL import Image

    alice, bob, owner, eve = (
        fixture["clients"][name] for name in ("alice", "bob", "manager", "eve")
    )
    directory = alice.get("/api/v1/mobile/peers").json()
    assert any(
        peer["employee_id"] == fixture["employees"][1] and peer["code"]
        for peer in directory
    )
    image = BytesIO()
    Image.new("RGB", (96, 96), "orange").save(image, "PNG")
    avatar = "data:image/png;base64," + b64encode(image.getvalue()).decode()
    payload = {
        "title": "Nhóm kiểm tra",
        "members": [fixture["users"][2]],
        "group": True,
    }
    assert (
        post(
            alice,
            "/mobile/conversations",
            {**payload, "avatar_url": "https://example.test/avatar"},
        ).status_code
        == 422
    )
    response = post(
        alice,
        "/mobile/conversations",
        {**payload, "privacy": "public", "avatar_url": avatar},
    )
    assert response.status_code == 201, response.text
    group = response.json()
    assert group["avatar_url"].startswith("data:image/jpeg;base64,")
    path = f"/api/v1/mobile/conversations/{group['id']}"
    assert any(
        item["id"] == group["id"]
        for item in owner.get("/api/v1/mobile/conversations").json()
    )
    assert owner.get(f"{path}/messages").status_code == 200
    assert eve.get(f"{path}/messages").status_code == 200
    assert (
        eve.get(
            f"{path}/messages", headers={"X-Branch-ID": "foreign-branch"}
        ).status_code
        == 403
    )
    assert (
        post(
            owner,
            f"/mobile/conversations/{group['id']}/messages",
            {
                "body": "Tin từ người chưa được thêm",
                "client_key": "public-group-message",
            },
        ).status_code
        == 201
    )
    assert bob.patch(path, json={"privacy": "private"}).status_code == 403
    response = alice.patch(path, json={"privacy": "private", "avatar_url": None})
    assert response.status_code == 200, response.text
    assert response.json()["avatar_url"] is None
    assert owner.get("/api/v1/mobile/conversations").json() == []
    assert owner.get(f"{path}/messages").status_code == 404
    assert (
        post(
            owner,
            f"/mobile/conversations/{group['id']}/messages",
            {
                "body": "Tin khi đã đóng quyền",
                "client_key": "private-group-rejected",
            },
        ).status_code
        == 404
    )
    assert bob.get(f"{path}/messages").status_code == 200


def test_request_center_filters_old_rows_and_paginates(fixture):
    alice, bob, manager = [fixture["clients"][k] for k in ("alice", "bob", "manager")]
    url = "/api/v1/mobile/my-requests"
    with SessionLocal.begin() as db:
        rows = [
            m.StaffServiceRequest(
                branch_id=fixture["branch"],
                user_id=fixture["users"][1],
                kind="late_arrival",
                reason="Lịch sử yêu cầu đi muộn",
                status="approved" if i == 0 else "pending",
                client_key=f"history-test-{i}",
                created_at=m.now() + timedelta(seconds=i),
            )
            for i in range(62)
        ]
        db.add_all(rows)
        db.flush()
        ids = [f"service:{row.id}" for row in rows]

    legacy = alice.get(url).json()
    assert len(legacy) == 50
    assert all(item["id"] != ids[0] for item in legacy)

    filters = {"kind": "late_arrival", "status": "approved", "page": 1}
    response = alice.get(url, params=filters)
    assert response.status_code == 200, response.text
    assert [item["id"] for item in response.json()["items"]] == ids[:1]
    assert bob.get(url, params=filters).json() == {"items": [], "has_more": False}
    assert manager.get(url, params=filters).status_code == 403

    for page, expected in enumerate((ids[32:62], ids[2:32], ids[1:2]), start=1):
        result = alice.get(url, params={**filters, "status": "pending", "page": page})
        assert result.status_code == 200, result.text
        assert [item["id"] for item in result.json()["items"]] == expected[::-1]
        assert result.json()["has_more"] is (page < 3)
