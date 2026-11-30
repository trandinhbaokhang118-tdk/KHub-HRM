from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor
from sqlalchemy import select, func
from conftest import post, assign_all
from backend.app import models as m
from backend.app.db import SessionLocal
from backend.app.mobile_push import cipher, run_push_once, run_shift_reminders


def enroll(fixture, monkeypatch):
    monkeypatch.setenv("FCM_SERVICE_ACCOUNT_FILE", "test-provider-only.json")
    alice = fixture["clients"]["alice"]
    response = post(
        alice, "/notifications/devices", {"platform": "android", "token": "a" * 100}
    )
    assert response.status_code == 200, response.text
    assert "token" not in response.text
    return response.json()["id"]


def test_device_registration_own_scope_and_encryption(fixture, monkeypatch):
    device_id = enroll(fixture, monkeypatch)
    with SessionLocal() as db:
        device = db.get(m.PushDevice, device_id)
        assert device.user_id == fixture["users"][1]
        assert device.token_cipher != "a" * 100
        assert cipher().decrypt(device.token_cipher.encode()).decode() == "a" * 100
    bob = fixture["clients"]["bob"]
    assert bob.delete(f"/api/v1/notifications/devices/{device_id}").status_code == 404
    assert (
        post(
            bob,
            "/notifications/devices",
            {"platform": "ios", "token": "not-a-valid-token" * 4},
        ).status_code
        == 422
    )
    assert (
        fixture["clients"]["alice"]
        .delete(f"/api/v1/notifications/devices/{device_id}")
        .status_code
        == 200
    )


def test_worker_delivers_once_and_revoked_sessions_stop_delivery(fixture, monkeypatch):
    device_id = enroll(fixture, monkeypatch)
    with SessionLocal.begin() as db:
        notice = m.Notification(
            user_id=fixture["users"][1], message="Hồ sơ đã được duyệt."
        )
        db.add(notice)
    calls = []

    def sender(device, notice):
        calls.append((device.id, notice.id))
        return "sent", ""

    assert run_push_once(sender)
    assert not run_push_once(sender)
    assert len(calls) == 1
    with SessionLocal.begin() as db:
        device = db.get(m.PushDevice, device_id)
        db.get(m.AuthSession, device.session_id).revoked = True
        db.add(
            m.Notification(user_id=device.user_id, message="Không gửi sau đăng xuất.")
        )
    assert not run_push_once(sender)
    assert len(calls) == 1


def test_token_switch_does_not_send_previous_users_notices(fixture, monkeypatch):
    device_id = enroll(fixture, monkeypatch)
    with SessionLocal.begin() as db:
        db.add(
            m.Notification(
                user_id=fixture["users"][1], message="Chỉ cho tài khoản trước."
            )
        )
    bob = fixture["clients"]["bob"]
    assert (
        post(
            bob, "/notifications/devices", {"platform": "android", "token": "a" * 100}
        ).status_code
        == 200
    )
    calls = []
    assert not run_push_once(lambda device, notice: calls.append(notice.id))
    assert calls == []
    with SessionLocal() as db:
        assert db.get(m.PushDevice, device_id).user_id == fixture["users"][2]


def test_invalid_provider_token_is_deactivated(fixture, monkeypatch):
    device_id = enroll(fixture, monkeypatch)
    with SessionLocal.begin() as db:
        db.add(m.Notification(user_id=fixture["users"][1], message="Công việc mới."))
    assert run_push_once(lambda device, notice: ("invalid", "fcm_unregistered"))
    with SessionLocal() as db:
        assert not db.get(m.PushDevice, device_id).active
        assert db.scalar(select(m.PushDelivery.status)) == "invalid"


def test_rollback_never_sends_and_concurrent_workers_do_not_double_claim(
    fixture, monkeypatch
):
    enroll(fixture, monkeypatch)
    with SessionLocal() as db:
        db.add(m.Notification(user_id=fixture["users"][1], message="Rollback only."))
        db.flush()
        db.rollback()
    calls = []

    def sender(device, notice):
        calls.append(notice.id)
        return "sent", ""

    assert not run_push_once(sender)
    with SessionLocal.begin() as db:
        db.add(m.Notification(user_id=fixture["users"][1], message="Committed once."))
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(lambda _: run_push_once(sender), range(2)))
    assert len(calls) == 1
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(m.PushDelivery)) == 1


def test_transient_failure_is_queued_for_retry(fixture, monkeypatch):
    enroll(fixture, monkeypatch)
    with SessionLocal.begin() as db:
        db.add(m.Notification(user_id=fixture["users"][1], message="Retry delivery."))
    assert run_push_once(lambda device, notice: ("retry", "fcm_503"))
    with SessionLocal() as db:
        delivery = db.scalar(select(m.PushDelivery))
        assert delivery.status == "queued"
        assert delivery.attempts == 1
        assert delivery.next_attempt_at > m.now()


def test_shift_reminders_only_published_and_deduplicated(fixture, monkeypatch):
    # No published projection means no reminders, even if draft shifts exist.
    with SessionLocal() as db:
        shift = db.get(m.Shift, fixture["shifts"][0])
        start = shift.start_at
    monkeypatch.setattr(m, "now", lambda: start + timedelta(seconds=10))
    run_shift_reminders()
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Notification)
                .where(m.Notification.event_key.is_not(None))
            )
            == 0
        )
    assign_all(fixture)
    run_shift_reminders()
    with SessionLocal() as db:
        count = db.scalar(
            select(func.count())
            .select_from(m.Notification)
            .where(m.Notification.event_key.is_not(None))
        )
        assert count > 0
    run_shift_reminders()
    with SessionLocal() as db:
        assert (
            db.scalar(
                select(func.count())
                .select_from(m.Notification)
                .where(m.Notification.event_key.is_not(None))
            )
            == count
        )
