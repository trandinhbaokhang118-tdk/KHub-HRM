"""Run destructive fixtures only in a dedicated position catalog test database."""

from pathlib import Path
import os
import subprocess
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

root = Path(__file__).resolve().parents[1]
source = next(
    line.split("=", 1)[1]
    for line in (root / ".env").read_text(encoding="utf-8-sig").splitlines()
    if line.startswith("TEST_DATABASE_URL=")
)
url = make_url(source)
database = "khub_profile_identity_test"
with create_engine(
    url.set(database="postgres"),
    isolation_level="AUTOCOMMIT",
    connect_args={"connect_timeout": 8},
).connect() as conn:
    if not conn.scalar(
        text("SELECT 1 FROM pg_database WHERE datname=:name"), {"name": database}
    ):
        conn.execute(text("CREATE DATABASE khub_profile_identity_test"))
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
            "backend/tests/test_profile_identity.py",
            "backend/tests/test_account_profile.py",
            "backend/tests/test_employee_records.py",
            "-q",
            "--tb=short",
            "--junitxml=test-results/profile-identity.xml",
            *sys.argv[1:],
        ],
        cwd=root,
        env=env,
    )
)
