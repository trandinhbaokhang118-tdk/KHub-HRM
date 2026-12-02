"""Configure workspace-local read-only PostgreSQL backup; never print secrets."""

import json
import os
from pathlib import Path
import secrets
import subprocess
import getpass
from cryptography.fernet import Fernet
from sqlalchemy.engine import make_url
from psycopg import connect, sql

root = Path(__file__).resolve().parents[1]
values = dict(
    line.split("=", 1)
    for line in (root / ".env").read_text(encoding="utf-8-sig").splitlines()
    if "=" in line and not line.startswith("#")
)
url = make_url(values["MIGRATION_DATABASE_URL"])
if url.host not in ("localhost", "127.0.0.1"):
    raise SystemExit("Only workspace-local PostgreSQL is supported.")
path = root / ".run/admin-backup-provider.json"


def protect_config():
    if os.name == "nt":
        account = os.environ.get("USERDOMAIN", "") + "\\" + getpass.getuser()
        subprocess.run(
            ["icacls.exe", str(path), "/inheritance:r", "/grant:r", account + ":F"],
            check=True,
            capture_output=True,
            timeout=10,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    else:
        path.chmod(0o600)


if path.exists():
    protect_config()
    existing = json.loads(path.read_text(encoding="utf-8"))
    backup_url = make_url(existing["database_url"])
    if (backup_url.username, backup_url.host, backup_url.port, backup_url.database) != (
        "khub_backup_readonly",
        url.host,
        url.port,
        url.database,
    ):
        raise SystemExit(
            "Existing provider points to a different target; no grants changed."
        )
    with connect(
        url.render_as_string(hide_password=False).replace(
            "postgresql+psycopg://", "postgresql://"
        )
    ) as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT rolsuper OR rolcreatedb OR rolcreaterole FROM pg_roles WHERE rolname='khub_backup_readonly'"
            )
            role = cur.fetchone()
            if role is None or role[0]:
                raise SystemExit(
                    "Backup role is missing or privileged; no grants changed."
                )
            cur.execute(
                "GRANT SELECT ON ALL TABLES IN SCHEMA public TO khub_backup_readonly"
            )
            cur.execute(
                "GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO khub_backup_readonly"
            )
    print("Existing local backup configuration preserved.")
    raise SystemExit(0)
password = secrets.token_urlsafe(40)
with connect(
    url.render_as_string(hide_password=False).replace(
        "postgresql+psycopg://", "postgresql://"
    )
) as conn:
    with conn.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_roles WHERE rolname='khub_backup_readonly'")
        if cur.fetchone():
            raise SystemExit(
                "Backup role already exists without this workspace configuration; no credentials changed."
            )
        cur.execute(
            sql.SQL(
                "CREATE ROLE khub_backup_readonly LOGIN PASSWORD {} NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT"
            ).format(sql.Literal(password))
        )
        cur.execute(
            sql.SQL("GRANT CONNECT ON DATABASE {} TO khub_backup_readonly").format(
                sql.Identifier(url.database)
            )
        )
        cur.execute("GRANT USAGE ON SCHEMA public TO khub_backup_readonly")
        cur.execute(
            "GRANT SELECT ON ALL TABLES IN SCHEMA public TO khub_backup_readonly"
        )
        cur.execute(
            "GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO khub_backup_readonly"
        )
        cur.execute(
            "ALTER ROLE khub_backup_readonly SET default_transaction_read_only = on"
        )
path.parent.mkdir(exist_ok=True)
descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(descriptor, "w", encoding="utf-8") as output:
    json.dump(
        {
            "database_url": url.set(
                username="khub_backup_readonly", password=password
            ).render_as_string(hide_password=False),
            "encryption_key": Fernet.generate_key().decode(),
        },
        output,
    )
protect_config()
print(
    "Local read-only backup provider configured. Separate encryption key preserved in ignored workspace configuration."
)
