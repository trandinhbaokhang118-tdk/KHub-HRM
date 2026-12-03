"""Release migration and least-privilege runtime role provisioning."""

import os
import sys
import re
import subprocess
from psycopg import connect, sql
from .config import DATABASE_URL


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    password = os.environ.get("DB_APP_PASSWORD", "")
    if not re.fullmatch(r"[A-Za-z0-9_-]{24,128}", password):
        raise SystemExit("DB_APP_PASSWORD cần >=24 ký tự URL-safe (chữ/số/-/_).")
    with connect(
        DATABASE_URL.replace("postgresql+psycopg://", "postgresql://")
    ) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_roles WHERE rolname='khub_app'")
            verb = "ALTER" if cur.fetchone() else "CREATE"
            cur.execute(
                sql.SQL(
                    verb
                    + " ROLE khub_app LOGIN PASSWORD {} NOSUPERUSER NOCREATEDB NOCREATEROLE"
                ).format(sql.Literal(password))
            )
    # Migrations can grant privileges to the runtime role. Commit its creation
    # before Alembic opens a separate connection on a fresh installation.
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
    with connect(
        DATABASE_URL.replace("postgresql+psycopg://", "postgresql://")
    ) as conn:
        with conn.cursor() as cur:
            cur.execute("REVOKE CREATE ON SCHEMA public FROM PUBLIC")
            cur.execute("GRANT USAGE ON SCHEMA public TO khub_app")
            cur.execute(
                "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO khub_app"
            )
            cur.execute(
                "GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO khub_app"
            )
            cur.execute(
                "REVOKE INSERT, UPDATE, DELETE ON alembic_version FROM khub_app"
            )
    print("Migration và quyền runtime đã được cập nhật.")


if __name__ == "__main__":
    main()
