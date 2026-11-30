"""Apply the workspace schema and narrowly grant the three mobile-service tables."""
from pathlib import Path
import os
import subprocess
from sqlalchemy import create_engine, text

root = Path(__file__).resolve().parents[1]
os.chdir(root)
for line in (root / ".env").read_text(encoding="utf-8-sig").splitlines():
    if "=" in line and not line.startswith("#"):
        key, value = line.split("=", 1)
        os.environ[key] = value
os.environ["DATABASE_URL"] = os.environ["MIGRATION_DATABASE_URL"]
subprocess.run([str(root / ".venv/Scripts/python.exe"), "-m", "alembic", "-c", "backend/alembic.ini", "upgrade", "0044"], check=True, env=os.environ)
with create_engine(os.environ["DATABASE_URL"]).begin() as conn:
    conn.execute(text("GRANT SELECT, INSERT ON staff_conversations, staff_messages TO khub_app"))
    conn.execute(text("GRANT SELECT, INSERT, UPDATE ON staff_service_requests TO khub_app"))
print("Mobile service schema 0044 and runtime grants applied; no demo messages or money records created.")
