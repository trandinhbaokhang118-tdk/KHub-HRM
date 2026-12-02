from pathlib import Path
import os, subprocess
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

root = Path.cwd()
source = next(
    line.split("=", 1)[1]
    for line in Path(".env").read_text(encoding="utf-8-sig").splitlines()
    if line.startswith("TEST_DATABASE_URL=")
)
url = make_url(source)
with create_engine(
    url.set(database="postgres"), isolation_level="AUTOCOMMIT"
).connect() as conn:
    if not conn.scalar(
        text("SELECT 1 FROM pg_database WHERE datname='khub_message_unread_test'")
    ):
        conn.execute(text("CREATE DATABASE khub_message_unread_test"))
os.environ["TEST_DATABASE_URL"] = url.set(
    database="khub_message_unread_test"
).render_as_string(hide_password=False)
raise SystemExit(
    subprocess.call(
        [
            str(root / ".venv/Scripts/python.exe"),
            "-m",
            "pytest",
            "backend/tests/test_message_unread.py",
            "-q",
            "--tb=short",
        ],
        env=os.environ,
    )
)
