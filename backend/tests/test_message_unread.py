from conftest import post
from backend.app import models as m
from backend.app.db import SessionLocal


def test_unread_total_receipts_scope_and_no_double_count(fixture):
    a, b, e = [fixture["clients"][key] for key in ("alice", "bob", "eve")]
    cid = post(
        a, "/mobile/conversations", {"members": [fixture["users"][2]], "group": False}
    ).json()["id"]
    mid = post(
        a,
        f"/mobile/conversations/{cid}/messages",
        {"body": "Test message", "client_key": "unread-test-message-01"},
    ).json()["id"]
    counts = b.get("/api/v1/mobile/message-unread").json()
    assert counts["chat"] == 1
    assert counts["operations"] == 0
    assert counts["total"] == 1
    assert a.get("/api/v1/mobile/message-unread").json()["chat"] == 0
    assert e.get("/api/v1/mobile/message-unread").json()["chat"] == 0
    assert (
        post(e, f"/mobile/conversations/{cid}/read", {"message_ids": [mid]}).status_code
        == 404
    )
    assert (
        post(
            b, f"/mobile/conversations/{cid}/read", {"message_ids": ["foreign"]}
        ).status_code
        == 422
    )
    # Fetch is read-only; only explicit receipt reduces unread.
    assert b.get(f"/api/v1/mobile/conversations/{cid}/messages").status_code == 200
    assert b.get("/api/v1/mobile/message-unread").json()["chat"] == 1
    for _ in range(2):
        assert (
            post(
                b, f"/mobile/conversations/{cid}/read", {"message_ids": [mid]}
            ).status_code
            == 200
        )
    assert b.get("/api/v1/mobile/message-unread").json()["total"] == 0
    with SessionLocal.begin() as db:
        db.add(m.Notification(user_id=fixture["users"][2], message="Operations test"))
    assert b.get("/api/v1/mobile/message-unread").json() == {
        "chat": 0,
        "operations": 1,
        "total": 1,
    }
    assert b.patch("/api/v1/notifications/read-all").status_code == 200
    assert b.get("/api/v1/mobile/message-unread").json()["total"] == 0
