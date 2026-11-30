"""Prepare a local read-only pgAdmin connection without exposing credentials."""

import json
import os
from pathlib import Path
import secrets
import subprocess
import sys

import psycopg
from psycopg import sql
from sqlalchemy import create_engine, inspect
from sqlalchemy.engine import make_url

ROOT = Path(__file__).resolve().parents[1]
ROLE = "khub_pgadmin_readonly"
EXCLUDED = {
    "users",
    "auth_sessions",
    "account_invitations",
    "owner_activations",
    "password_recoveries",
    "idempotency",
    "ai_usage",
    "notifications",
    "branch_signing_certificates",
    "google_identities",
    "google_flows",
    "attendance_faces",
    "attendance_credentials",
    "attendance_challenges",
    "private_files",
    "signed_contract_pdfs",
}


def private_file(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        path.touch(mode=0o600)
    # Apply Windows ACL before putting a password into the file.
    if os.name == "nt":
        script = """$ErrorActionPreference='Stop';$p=$env:KHUB_PGADMIN_PASSFILE;$sid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User;$acl=New-Object System.Security.AccessControl.FileSecurity;$acl.SetOwner($sid);$acl.SetAccessRuleProtection($true,$false);$rule=New-Object System.Security.AccessControl.FileSystemAccessRule($sid,'FullControl','Allow');$acl.AddAccessRule($rule);Set-Acl -LiteralPath $p -AclObject $acl"""
        acl_env = os.environ.copy()
        acl_env["KHUB_PGADMIN_PASSFILE"] = str(path)
        subprocess.run(
            ["pwsh", "-NoProfile", "-Command", script],
            env=acl_env,
            check=True,
            capture_output=True,
        )
    else:
        path.chmod(0o600)
    path.write_text(content, encoding="utf-8")


def pgpass_escape(value):
    return str(value).replace("\\", "\\\\").replace(":", "\\:")


def main():
    for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines():
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key, value)
    runtime = make_url(os.environ["DATABASE_URL"])
    migration = make_url(os.environ["MIGRATION_DATABASE_URL"])
    if (runtime.host, runtime.port, runtime.database) != (
        migration.host,
        migration.port,
        migration.database,
    ):
        raise RuntimeError("Runtime and migration must target the same local database.")
    if runtime.host not in {"127.0.0.1", "localhost"} or runtime.database.endswith(
        "_test"
    ):
        raise RuntimeError("This setup requires the existing local runtime database.")
    credential_file = ROOT / ".run" / "pgadmin-readonly.pgpass"
    docs = ROOT / "docs" / "database"
    evidence = ROOT / "docs" / "verification" / "permissions-pgadmin-2026-11-18"
    docs.mkdir(parents=True, exist_ok=True)
    evidence.mkdir(parents=True, exist_ok=True)
    admin_uri = migration.set(drivername="postgresql").render_as_string(
        hide_password=False
    )
    with psycopg.connect(admin_uri, connect_timeout=5) as conn:
        tables = [
            r[0]
            for r in conn.execute(
                "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"
            )
        ]
        head = conn.execute("SELECT version_num FROM alembic_version").fetchone()[0]
        exists = conn.execute(
            "SELECT 1 FROM pg_roles WHERE rolname=%s", (ROLE,)
        ).fetchone()
        if exists and not credential_file.exists():
            raise RuntimeError(
                "Inspection role exists without its local credential file; refusing to replace it."
            )
        if not exists:
            password = secrets.token_urlsafe(36)
            private_file(
                credential_file,
                ":".join(
                    map(
                        pgpass_escape,
                        [
                            runtime.host,
                            runtime.port or 5432,
                            runtime.database,
                            ROLE,
                            password,
                        ],
                    )
                )
                + "\n",
            )
            conn.execute(
                sql.SQL(
                    "CREATE ROLE {} LOGIN PASSWORD {} NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS"
                ).format(sql.Identifier(ROLE), sql.Literal(password))
            )
        else:
            password = credential_file.read_text().strip().split(":")[-1]
        conn.execute(
            sql.SQL("GRANT CONNECT ON DATABASE {} TO {}").format(
                sql.Identifier(runtime.database), sql.Identifier(ROLE)
            )
        )
        conn.execute(
            sql.SQL("GRANT USAGE ON SCHEMA public TO {}").format(sql.Identifier(ROLE))
        )
        # Refresh only this purpose-specific role; never touch runtime/owner grants.
        conn.execute(
            sql.SQL("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {}").format(
                sql.Identifier(ROLE)
            )
        )
        allowed = [name for name in tables if name not in EXCLUDED]
        for table in allowed:
            conn.execute(
                sql.SQL("GRANT SELECT ON TABLE public.{} TO {}").format(
                    sql.Identifier(table), sql.Identifier(ROLE)
                )
            )
        conn.execute("CREATE SCHEMA IF NOT EXISTS khub_review")
        conn.execute(
            "CREATE OR REPLACE VIEW khub_review.account_roles WITH (security_barrier=true) AS SELECT id, branch_id, role, active FROM public.users"
        )
        conn.execute(
            sql.SQL("GRANT USAGE ON SCHEMA khub_review TO {}").format(
                sql.Identifier(ROLE)
            )
        )
        conn.execute(
            sql.SQL("GRANT SELECT ON khub_review.account_roles TO {}").format(
                sql.Identifier(ROLE)
            )
        )
        conn.execute(
            sql.SQL(
                "ALTER ROLE {} IN DATABASE {} SET default_transaction_read_only=on"
            ).format(sql.Identifier(ROLE), sql.Identifier(runtime.database))
        )
        conn.execute(
            sql.SQL("ALTER ROLE {} IN DATABASE {} SET statement_timeout='15s'").format(
                sql.Identifier(ROLE), sql.Identifier(runtime.database)
            )
        )
        conn.execute(
            sql.SQL(
                "ALTER ROLE {} IN DATABASE {} SET timezone='Asia/Ho_Chi_Minh'"
            ).format(sql.Identifier(ROLE), sql.Identifier(runtime.database))
        )
    viewer = runtime.set(drivername="postgresql", username=ROLE, password=password)
    with psycopg.connect(
        viewer.render_as_string(hide_password=False), connect_timeout=5
    ) as conn:
        facts = conn.execute(
            "SELECT current_user,current_database(),current_setting('transaction_read_only'),current_setting('TimeZone')"
        ).fetchone()
        write = conn.execute(
            "SELECT has_table_privilege(current_user,'public.employees','INSERT,UPDATE,DELETE'),has_schema_privilege(current_user,'public','CREATE'),has_table_privilege(current_user,'public.users','SELECT')"
        ).fetchone()
        assert facts[0] == ROLE and facts[2] == "on" and not any(write)
        role_counts = conn.execute(
            "SELECT role,count(*) FROM khub_review.account_roles GROUP BY role ORDER BY role"
        ).fetchall()
        assert (
            conn.execute("SELECT version_num FROM alembic_version").fetchone()[0]
            == head
        )
    server = {
        "Servers": {
            "1": {
                "Name": "KHub - Database chi doc",
                "Group": "KHub",
                "Host": runtime.host,
                "Port": runtime.port or 5432,
                "MaintenanceDB": runtime.database,
                "Username": ROLE,
                "SSLMode": "prefer",
                "DBRestriction": runtime.database,
                "ConnectionParameters": {
                    "sslmode": "prefer",
                    "connect_timeout": 5,
                    "passfile": credential_file.as_posix(),
                },
                "Comment": "Chi doc database KHub. Khong dung de chay migration hay pytest.",
            }
        }
    }
    (docs / "khub-servers.json").write_text(
        json.dumps(server, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    # Schema only: no table rows, auth credentials or global PostgreSQL roles.
    dump = (
        ROOT
        / ".run"
        / "pgsql"
        / "bin"
        / ("pg_dump.exe" if os.name == "nt" else "pg_dump")
    )
    env = os.environ.copy()
    env["PGPASSWORD"] = migration.password
    subprocess.run(
        [
            str(dump),
            "--host",
            migration.host,
            "--port",
            str(migration.port or 5432),
            "--username",
            migration.username,
            "--dbname",
            migration.database,
            "--schema-only",
            "--no-owner",
            "--no-privileges",
            "--file",
            str(docs / "schema.sql"),
        ],
        env=env,
        check=True,
        capture_output=True,
    )
    engine = create_engine(migration, connect_args={"connect_timeout": 5})
    with engine.connect() as c:
        inspector = inspect(c)
        relations = [
            {"table": table, **fk}
            for table in tables
            for fk in inspector.get_foreign_keys(table, schema="public")
        ]
        core = {
            "users",
            "employees",
            "branches",
            "organizations",
            "branch_ownerships",
            "branch_managements",
            "catalog_entries",
            "departments",
            "branch_access_roles",
            "branch_access_grants",
            "branch_access_events",
        }
        diagram = ["flowchart LR"]
        for fk in relations:
            if fk["table"] in core and fk["referred_table"] in core:
                diagram.append(
                    f'  {fk["table"]} -->|"{", ".join(fk["constrained_columns"])}"| {fk["referred_table"]}'
                )
        (docs / "relationships.mmd").write_text(
            "\n".join(diagram) + "\n", encoding="utf-8"
        )
    engine.dispose()
    result = {
        "database": runtime.database,
        "host": runtime.host,
        "port": runtime.port,
        "migration": head,
        "public_tables": len(tables),
        "foreign_keys": len(relations),
        "viewer": ROLE,
        "read_only": facts[2] == "on",
        "can_write_employees": write[0],
        "can_create_public": write[1],
        "can_read_auth_users": write[2],
        "timezone": facts[3],
        "excluded_auth_tables": sorted(EXCLUDED),
        "app_role_counts": dict(role_counts),
        "schema_contains_rows": False,
    }
    (evidence / "database-check.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (docs / "foreign-keys.json").write_text(
        json.dumps(relations, indent=2), encoding="utf-8"
    )
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Avoid traceback, DSN, SQL password literals and subprocess stderr.
        print("pgAdmin setup failed: " + type(error).__name__, file=sys.stderr)
        sys.exit(1)
