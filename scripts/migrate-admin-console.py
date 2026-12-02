"""Back up the local workspace DB, then apply the admin console migrations.

The archive contains private data. It stays under ignored .run/backups and is
never returned by an HTTP endpoint. This script never restores a database.
"""

from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import subprocess

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

root = Path(__file__).resolve().parents[1]
os.chdir(root)
for line in (root / ".env").read_text(encoding="utf-8-sig").splitlines():
    if "=" in line and not line.startswith("#"):
        key, value = line.split("=", 1)
        os.environ[key] = value
url = make_url(os.environ["MIGRATION_DATABASE_URL"])
if url.host not in ("localhost", "127.0.0.1"):
    raise SystemExit("This helper only migrates the local workspace database.")
engine = create_engine(url, connect_args={"connect_timeout": 5})
with engine.connect() as connection:
    before = connection.scalar(text("SELECT version_num FROM alembic_version"))
if before == "0059":
    print("Local admin schema already 0059; no migration required.")
    raise SystemExit(0)
stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
destination = root / ".run" / "backups" / f"before-admin-{stamp}"
destination.mkdir(parents=True, exist_ok=False)
archive = destination / "database.dump"
child_env = {**os.environ, "PGPASSWORD": url.password or ""}
dump = subprocess.run(
    [str(root / ".run/pgsql/bin/pg_dump.exe"), "--host", url.host,
     "--port", str(url.port or 5432), "--username", url.username,
     "--dbname", url.database, "--format=custom", "--file", str(archive)],
    env=child_env, capture_output=True, timeout=180,
)
if dump.returncode:
    raise SystemExit("Backup failed; schema was not changed. Inspect local PostgreSQL logs.")
catalog = subprocess.run(
    [str(root / ".run/pgsql/bin/pg_restore.exe"), "--list", str(archive)],
    capture_output=True, timeout=30,
)
if catalog.returncode:
    raise SystemExit("Archive catalog check failed; schema was not changed.")
checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
(destination / "manifest.json").write_text(json.dumps({
    "created_at": stamp, "schema_before": before, "sha256": checksum,
    "catalog_readable": True, "restore_verified": False,
}, indent=2), encoding="utf-8")
child_env["DATABASE_URL"] = os.environ["MIGRATION_DATABASE_URL"]
subprocess.run(
    [str(root / ".venv/Scripts/python.exe"), "-m", "alembic", "-c",
     "backend/alembic.ini", "upgrade", "0059"],
    env=child_env, check=True, timeout=180,
)
with engine.begin() as connection:
    connection.execute(text("GRANT SELECT,INSERT,UPDATE ON platform_settings TO khub_app"))
    connection.execute(text("GRANT SELECT,INSERT ON platform_settings_changes,account_status_changes TO khub_app"))
    connection.execute(text("REVOKE UPDATE,DELETE ON platform_settings_changes,account_status_changes FROM khub_app"))
    after = connection.scalar(text("SELECT version_num FROM alembic_version"))
print(f"Local schema {before} -> {after}; backup catalog/checksum verified. Restore drill not performed.")
