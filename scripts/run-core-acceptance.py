"""Create a NEW disposable *_test database; never truncate an existing project DB."""

import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from psycopg import sql

ROOT = Path(__file__).resolve().parents[1]


def main():
    values = {}
    if (ROOT / ".env").exists():
        values = dict(
            line.split("=", 1)
            for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines()
            if "=" in line and not line.lstrip().startswith("#")
        )
    source = os.getenv("TEST_DATABASE_URL") or values.get("TEST_DATABASE_URL")
    if not source:
        raise SystemExit("TEST_DATABASE_URL is required; runtime URL is never used.")
    url = make_url(source)
    if (
        url.drivername != "postgresql+psycopg"
        or not (url.database or "").endswith("_test")
        or url.query
    ):
        raise SystemExit("Refusing non-isolated test configuration")
    database = "khub_core_" + uuid4().hex[:12] + "_test"
    admin = create_engine(
        url.set(database="postgres"),
        isolation_level="AUTOCOMMIT",
        connect_args={"connect_timeout": 8},
    )
    with admin.connect() as conn:
        conn.connection.driver_connection.execute(
            sql.SQL("CREATE DATABASE {}").format(sql.Identifier(database))
        )
    admin.dispose()
    env = dict(
        os.environ,
        TEST_DATABASE_URL=url.set(database=database).render_as_string(
            hide_password=False
        ),
    )
    destination = ROOT / "docs/verification/core-acceptance-2026-12-04"
    destination.mkdir(parents=True, exist_ok=True)
    started = datetime.now(timezone.utc).isoformat()
    suites = sys.argv[1:] or [
        "backend/tests/test_ai_acceptance.py",
        "backend/tests/test_project_knowledge.py",
        "backend/tests/test_workflows.py",
        "backend/tests/test_branch_scope.py",
        "backend/tests/test_database_security.py",
        "backend/tests/test_domain_solver_ai.py",
        "backend/tests/test_registration_configuration.py",
    ]
    result = subprocess.call(
        [
            sys.executable,
            "-m",
            "pytest",
            *suites,
            "-q",
            "--tb=short",
            "--junitxml=" + str(destination / "pytest.xml"),
        ],
        cwd=ROOT,
        env=env,
    )
    (destination / "result.json").write_text(
        json.dumps(
            {
                "started_at": started,
                "finished_at": datetime.now(timezone.utc).isoformat(),
                "database": database,
                "fresh_database": True,
                "pytest_exit_code": result,
                "suites": suites,
                "retained_for_inspection": True,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    return result


if __name__ == "__main__":
    raise SystemExit(main())
