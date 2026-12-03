"""Run destructive fixtures only in a dedicated registration test database."""

from pathlib import Path
import os
import subprocess
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

root = Path(__file__).resolve().parents[1]
source = next(
    line.split("=", 1)[1]
    for line in (root / ".env").read_text(encoding="utf-8-sig").splitlines()
    if line.startswith("TEST_DATABASE_URL=")
)
url = make_url(source)
database = "khub_registration_test"
with create_engine(
    url.set(database="postgres"),
    isolation_level="AUTOCOMMIT",
    connect_args={"connect_timeout": 8},
).connect() as conn:
    if not conn.scalar(
        text("SELECT 1 FROM pg_database WHERE datname=:name"), {"name": database}
    ):
        conn.execute(text("CREATE DATABASE khub_registration_test"))
env = dict(
    os.environ,
    TEST_DATABASE_URL=url.set(database=database).render_as_string(hide_password=False),
)
raise SystemExit(
    subprocess.call(
        [
            str(root / ".venv/Scripts/python.exe"),
            "-m",
            "pytest",
            "backend/tests/test_registration_configuration.py",
            "backend/tests/test_weekly_operations.py",
            "-q",
            "--tb=short",
            "--junitxml=test-results/registration-configuration.xml",
        ],
        cwd=root,
        env=env,
    )
)
