import base64
from io import BytesIO
from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from sqlalchemy import select, func
from fastapi.testclient import TestClient
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.employee_mobile import run_chat_reminders
from backend.app.main import app
from conftest import post


def group(f):
    r = post(
        f["clients"]["alice"],
        "/mobile/conversations",
        {"members": [f["users"][2]], "group": True, "title": "Nhóm kiểm thử"},
    )
    assert r.status_code == 201, r.text
    return r.json()["id"]


def test_chat_image_scope_idempotency_and_invalid_file(fixture):
    cid = group(fixture)
    alice, bob, eve = [fixture["clients"][x] for x in ["alice", "bob", "eve"]]
    stream = BytesIO()
    Image.new("RGB", (20, 20), "white").save(stream, "PNG")
    body = {
        "kind": "image",
        "body": "Ảnh",
        "filename": "photo.png",
        "content_base64": base64.b64encode(stream.getvalue()).decode(),
        "client_key": "image-test-0001",
    }
    r = post(alice, f"/mobile/conversations/{cid}/messages", body)
    assert r.status_code == 201, r.text
    assert post(alice, f"/mobile/conversations/{cid}/messages", body).json() == r.json()
    mid = r.json()["id"]
    content = bob.get(f"/api/v1/mobile/conversations/{cid}/messages/{mid}/file")
    assert content.status_code == 200 and content.json()["mime"] == "image/jpeg"
    assert (
        eve.get(f"/api/v1/mobile/conversations/{cid}/messages/{mid}/file").status_code
        == 404
    )
    assert (
        TestClient(app)
        .get(f"/api/v1/mobile/conversations/{cid}/messages/{mid}/file")
        .status_code
        == 401
    )
    assert (
        post(
            alice,
            f"/mobile/conversations/{cid}/messages",
            {**body, "filename": "../bad", "client_key": "bad-file-0001"},
        ).status_code
        == 422
    )
    assert (
        post(
            alice,
            f"/mobile/conversations/{cid}/messages",
            {
                **body,
                "content_base64": base64.b64encode(
                    b"<script>alert(1)</script>"
                ).decode(),
                "client_key": "bad-file-0002",
            },
        ).status_code
        == 422
    )


def test_poll_votes_atomic_scope_and_replay(fixture):
    cid = group(fixture)
    alice = fixture["clients"]["alice"]
    bob = fixture["clients"]["bob"]
    body = {
        "kind": "poll",
        "body": "Chọn giờ",
        "options": ["Sáng", "Chiều"],
        "client_key": "poll-test-0001",
    }
    r = post(alice, f"/mobile/conversations/{cid}/messages", body)
    assert r.status_code == 201, r.text
    mid = r.json()["id"]

    def cast(client, option):
        return client.put(
            f"/api/v1/mobile/conversations/{cid}/messages/{mid}/vote",
            json={"option": option},
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = [pool.submit(cast, alice, 0), pool.submit(cast, bob, 1)]
        assert all(x.result().status_code == 200 for x in results)
    rows = alice.get(f"/api/v1/mobile/conversations/{cid}/messages").json()
    assert len(rows[0]["payload"]["votes"]) == 2
    assert cast(fixture["clients"]["eve"], 0).status_code == 404
    assert cast(alice, 3).status_code == 422
    assert post(alice, f"/mobile/conversations/{cid}/messages", body).json() == r.json()


def test_reminder_delivered_once_and_invalid_time(fixture):
    cid = group(fixture)
    client = fixture["clients"]["alice"]
    body = {
        "kind": "reminder",
        "body": "Họp nhóm",
        "due_at": (m.now() + timedelta(hours=1)).isoformat(),
        "client_key": "reminder-test-0001",
    }
    r = post(client, f"/mobile/conversations/{cid}/messages", body)
    assert r.status_code == 201, r.text
    mid = r.json()["id"]
    with SessionLocal.begin() as db:
        row = db.get(m.StaffMessage, mid)
        row.payload = {"due_at": (m.now() - timedelta(seconds=1)).isoformat()}
    run_chat_reminders()
    run_chat_reminders()
    with SessionLocal() as db:
        count = db.scalar(
            select(func.count())
            .select_from(m.Notification)
            .where(m.Notification.message.like("Nhắc hẹn%"))
        )
        assert count == 2
    assert (
        post(
            client,
            f"/mobile/conversations/{cid}/messages",
            {
                **body,
                "client_key": "reminder-test-0002",
                "due_at": "2030-01-01T08:00:00",
            },
        ).status_code
        == 422
    )


def test_single_member_group_and_pdf(fixture):
    from pypdf import PdfWriter

    client = fixture["clients"]["alice"]
    created = post(
        client,
        "/mobile/conversations",
        {"members": [], "group": True, "title": "Nhóm cá nhân"},
    )
    assert created.status_code == 201, created.text
    assert len(created.json()["members"]) == 1
    cid = created.json()["id"]
    stream = BytesIO()
    writer = PdfWriter()
    writer.add_blank_page(width=100, height=100)
    writer.write(stream)
    result = post(
        client,
        f"/mobile/conversations/{cid}/messages",
        {
            "kind": "document",
            "body": "Tài liệu",
            "filename": "guide.pdf",
            "content_base64": base64.b64encode(stream.getvalue()).decode(),
            "client_key": "pdf-document-0001",
        },
    )
    assert result.status_code == 201, result.text
    response = client.get(
        f"/api/v1/mobile/conversations/{cid}/messages/{result.json()['id']}/file"
    )
    assert response.status_code == 200 and response.json()["mime"] == "application/pdf"
