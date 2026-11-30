import pytest
from pydantic import ValidationError
from sqlalchemy import select

from conftest import post
from backend.app import models as m
from backend.app.attendance import Decision as AttendanceDecision
from backend.app.leave import Decision as LeaveDecision
from backend.app.profiles import Decision as ProfileDecision
from backend.app.staff_tasks import Action as TaskDecision
from backend.app.db import SessionLocal


@pytest.mark.parametrize(
    "schema", [AttendanceDecision, LeaveDecision, ProfileDecision, TaskDecision]
)
def test_decision_reason_accepts_short_and_long_text(schema):
    for reason in ("o", "ok", "Đã kiểm tra. " * 1000):
        assert schema(version=1, reason=reason).reason == reason.strip()
    with pytest.raises(ValidationError):
        schema(version=1, reason="   ")


@pytest.mark.parametrize("action,reason", [("approve", "ok"), ("reject", "x" * 6000)])
def test_attendance_decision_persists_full_reason(fixture, action, reason):
    employee = fixture["clients"]["alice"]
    manager = fixture["clients"]["manager"]
    response = post(
        employee,
        "/attendance/corrections",
        {
            "start_at": "2025-01-31T08:00:00+07:00",
            "end_at": "2025-01-31T12:00:00+07:00",
            "reason": "Correction requested by employee.",
        },
    )
    assert response.status_code == 201
    item = response.json()
    response = post(
        manager,
        f"/attendance/corrections/{item['id']}/{action}",
        {
            "version": item["version"],
            "reason": reason,
        },
    )
    assert response.status_code == 200, response.text
    with SessionLocal() as db:
        decision = db.scalar(
            select(m.WorkDecision).where(
                m.WorkDecision.correction_id == item["id"],
                m.WorkDecision.action == action,
            )
        )
        assert decision.reason == reason
