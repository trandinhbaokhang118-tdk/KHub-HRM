# ruff: noqa: E402
# The isolated database and test secrets must be configured before importing the app.
import os

import sys

import subprocess

from datetime import datetime, timedelta, timezone

from pathlib import Path

import pytest

from sqlalchemy import text

from fastapi.testclient import TestClient


# Only the isolated test URL may be read from local configuration.
test_database_url = os.environ.get("TEST_DATABASE_URL")
if not test_database_url:
    local_env = Path(__file__).resolve().parents[2] / ".env"
    if local_env.exists():
        test_database_url = next(
            (
                line.split("=", 1)[1]
                for line in local_env.read_text(encoding="utf-8-sig").splitlines()
                if line.startswith("TEST_DATABASE_URL=")
            ),
            None,
        )
if not test_database_url:
    raise RuntimeError("Set TEST_DATABASE_URL to a dedicated database ending in _test.")
os.environ["DATABASE_URL"] = test_database_url
if not os.environ["DATABASE_URL"].split("?")[0].endswith("_test"):
    raise RuntimeError("Tests require an isolated database whose name ends with _test.")

os.environ["JWT_SECRET"] = "test-only-secret-not-for-production-2026-khub"

os.environ["APP_ENV"] = "development"
os.environ["REDIS_URL"] = ""
os.environ["REDIS_REQUIRED"] = "false"
os.environ["APP_ORIGIN"] = "http://localhost:5173"

os.environ["AI_API_KEY"] = ""

os.environ["MFA_ENCRYPTION_KEY"] = "VFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFQ="

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from backend.app import models as m

from backend.app.db import SessionLocal, engine

from backend.app.security import hasher

from backend.app.main import app

from backend.app.api import attempts


PASSWORD = "KHub-Test-Password-2026!"


def enroll_mfa(client):
    import time

    from backend.app.mfa import code

    seed = post(client, "/auth/mfa/setup", {"password": PASSWORD}).json()["secret"]

    response = post(
        client, "/auth/mfa/confirm", {"otp": code(seed, int(time.time()) // 30)}
    )

    assert response.status_code == 200, response.text

    return seed, response.json()["recovery_codes"]


@pytest.fixture(scope="session", autouse=True)
def migrate():
    subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            "backend/alembic.ini",
            "upgrade",
            "head",
        ],
        check=True,
    )


@pytest.fixture
def fixture():
    attempts.clear()

    tables = ",".join('"' + t.name + '"' for t in m.Base.metadata.sorted_tables)

    with engine.begin() as conn:
        conn.execute(text("TRUNCATE " + tables + " CASCADE"))

    with SessionLocal.begin() as db:
        branch = m.Branch(name="Test Coffee", rest_minutes=480, daily_minutes=480)

        db.add(branch)

        db.flush()

        db.add(m.PayrollAccess(branch_id=branch.id, plan_name="Test paid", expires_at=datetime.now(timezone.utc) + timedelta(days=30)))

        users = [
            m.User(
                branch_id=branch.id,
                login=login,
                password_hash=hasher.hash(PASSWORD),
                role=role,
                name=name,
            )
            for login, role, name in [
                ("manager", "owner", "Manager"),
                ("alice", "employee", "Alice"),
                ("bob", "employee", "Bob"),
                ("eve", "employee", "Eve"),
            ]
        ]

        db.add_all(users)

        db.flush()

        db.add(m.BranchOwnership(branch_id=branch.id, user_id=users[0].id))

        org = m.Organization(owner_id=users[0].id, name="Test business")

        db.add(org)

        db.flush()

        branch.organization_id = org.id

        skill = m.Skill(branch_id=branch.id, name="Phục vụ")

        db.add(skill)

        db.flush()

        start = datetime(2030, 1, 7, tzinfo=timezone(timedelta(hours=7)))

        period = m.Period(
            branch_id=branch.id,
            start_at=start,
            end_at=start + timedelta(days=7),
            deadline=start - timedelta(days=1),
        )

        db.add(period)

        db.flush()

        emps = []

        for i, user in enumerate(users[1:]):
            emp = m.Employee(
                branch_id=branch.id,
                user_id=user.id,
                code=f"T{i}",
                name=user.name,
                weekly_minutes=2400,
                target_minutes=960,
            )

            db.add(emp)

            db.flush()

            emps.append(emp)

            db.add(m.EmployeeSkill(employee_id=emp.id, skill_id=skill.id, level=2))

            db.add(
                m.Availability(
                    employee_id=emp.id,
                    period_id=period.id,
                    start_at=start,
                    end_at=start + timedelta(days=7),
                )
            )

        shifts = []

        reqs = []

        for i in range(2):
            shift = m.Shift(
                period_id=period.id,
                label=f"Ca {i}",
                start_at=start + timedelta(days=i, hours=7),
                end_at=start + timedelta(days=i, hours=11),
            )

            db.add(shift)

            db.flush()

            shifts.append(shift)

            req = m.Requirement(
                shift_id=shift.id, label="Phục vụ", headcount=1, skills={skill.id: 1}
            )

            db.add(req)

            db.flush()

            reqs.append(req)

        schedule = m.Schedule(
            period_id=period.id, revision=1, input_revision=branch.revision
        )

        db.add(schedule)

        db.flush()

        info = {
            "branch": branch.id,
            "period": period.id,
            "employees": [e.id for e in emps],
            "users": [u.id for u in users],
            "skill": skill.id,
            "shifts": [x.id for x in shifts],
            "requirements": [r.id for r in reqs],
            "schedule": schedule.id,
        }

    clients = {}

    for login in ["manager", "alice", "bob", "eve"]:
        client = TestClient(app, headers={"X-Privacy-Acknowledgement": "2026-12-05.1"})

        r = client.post(
            "/api/v1/auth/login", json={"login": login, "password": PASSWORD}
        )

        assert r.status_code == 200, r.text

        client.headers["Authorization"] = "Bearer " + r.json()["access_token"]

        client.headers["Origin"] = "http://localhost:5173"

        clients[login] = client

    info["clients"] = clients

    yield info

    for client in clients.values():
        client.close()


def post(client, path, body=None, key=None):
    from uuid import uuid4

    return client.post(
        "/api/v1" + path, json=body, headers={"Idempotency-Key": key or str(uuid4()), "X-Privacy-Acknowledgement": "2026-12-05.1"}
    )


def assign_all(info):
    c = info["clients"]["manager"]

    for i in range(2):
        r = post(
            c,
            f"/schedules/{info['schedule']}/assignments",
            {
                "version": i + 1,
                "employee_id": info["employees"][i],
                "requirement_id": info["requirements"][i],
            },
        )

        assert r.status_code == 200, r.text

    revision = c.get("/api/v1/me").json()["branch"]["revision"]

    r = post(
        c,
        f"/schedules/{info['schedule']}/publish",
        {"version": 3, "input_revision": revision},
    )

    assert r.status_code == 200, r.text

    return r.json()


@pytest.fixture(autouse=True)
def isolated_mfa_pause(monkeypatch, tmp_path):
    # A local development pause must never silently disable MFA in the suite.
    from backend.app import config

    monkeypatch.setattr(config, "MFA_PAUSE_FILE", tmp_path / "mfa-login-paused")


@pytest.fixture
def paid_employee_capacity(fixture):
    """Existing employee-management scenarios exercise a subscribed branch."""
    with SessionLocal.begin() as db:
        db.add(
            m.BranchSubscription(
                branch_id=fixture["branch"],
                environment="production",
                plan_code="khmax",
                expires_at=m.now() + timedelta(days=30),
            )
        )
    return fixture
