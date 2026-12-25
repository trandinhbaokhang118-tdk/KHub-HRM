"""Install the local lecturer views. No migrations, seed or production connection."""

import json
import re
import runpy
import secrets
from pathlib import Path

import psycopg
from psycopg import sql
from sqlalchemy.engine import make_url

ROOT = Path(__file__).resolve().parents[1]
ROLE = "khub_lecturer"
FOLDER = ROOT / "docs/database/review"
PASSFILE = ROOT / ".run/khub-lecturer.pgpass"
SERVER = ROOT / ".run/khub-lecturer.json"
TOOLS = runpy.run_path(str(ROOT / "scripts/setup-pgadmin.py"))


def main():
    env = dict(
        line.split("=", 1)
        for line in (ROOT / ".env").read_text(encoding="utf-8-sig").splitlines()
        if "=" in line and not line.startswith("#")
    )
    url = make_url(env["MIGRATION_DATABASE_URL"])
    host, port = url.host, url.port or 5432
    if host not in {"localhost", "127.0.0.1"} or url.database != "khub" or url.query:
        raise RuntimeError("Only a local khub database is supported")
    ddl = (FOLDER / "install.sql").read_text(encoding="utf-8-sig")
    names = re.findall(r'CREATE OR REPLACE VIEW khub_review."([a-z_0-9]+)"', ddl)
    if len(set(names)) != 14:
        raise RuntimeError("Expected 14 views")
    target = dict(host=host, port=port, dbname="khub", user=ROLE, connect_timeout=5)
    with psycopg.connect(
        **dict(target, user=url.username, password=url.password)
    ) as db:
        role = db.execute(
            "SELECT rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole "
            "OR rolreplication OR rolbypassrls OR rolinherit), "
            "shobj_description(oid,'pg_authid') FROM pg_roles WHERE rolname=%s",
            (ROLE,),
        ).fetchone()
        if role and (
            role != (True, "KHub local lecturer views") or not PASSFILE.exists()
        ):
            raise RuntimeError("Unmanaged role or missing local passfile")
        if not role:
            password = secrets.token_urlsafe(36)
            record = ":".join(
                map(TOOLS["pgpass_escape"], [host, port, "khub", ROLE, password])
            )
            TOOLS["private_file"](PASSFILE, record + "\n")
            db.execute(
                sql.SQL(
                    "CREATE ROLE khub_lecturer LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE "
                    "NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD {}"
                ).format(sql.Literal(password))
            )
            db.execute("COMMENT ON ROLE khub_lecturer IS 'KHub local lecturer views'")
        if db.execute(
            "SELECT 1 FROM pg_auth_members WHERE member='khub_lecturer'::regrole"
        ).fetchone():
            raise RuntimeError("Unexpected inherited roles")
        db.execute(ddl)
        db.execute("GRANT CONNECT ON DATABASE khub TO khub_lecturer")
        db.execute("GRANT USAGE ON SCHEMA khub_review TO khub_lecturer")
        db.execute("ALTER ROLE khub_lecturer SET default_transaction_read_only=on")
        db.execute(
            "ALTER ROLE khub_lecturer IN DATABASE khub SET search_path=pg_catalog,khub_review"
        )
        db.execute(
            "ALTER ROLE khub_lecturer IN DATABASE khub SET statement_timeout='30s'"
        )
        for name in names:
            view = sql.Identifier("khub_review", name)
            db.execute(sql.SQL("REVOKE ALL ON {} FROM PUBLIC").format(view))
            db.execute(sql.SQL("GRANT SELECT ON {} TO khub_lecturer").format(view))
        db.execute("SET LOCAL ROLE khub_lecturer")
        allowed = db.execute("""
            SELECT n.nspname,c.relname,
                   has_table_privilege(c.oid,'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
                   OR has_any_column_privilege(c.oid,'INSERT,UPDATE,REFERENCES')
            FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
            WHERE n.nspname IN ('public','khub_review') AND c.relkind IN ('r','v','m','p','f')
            AND (has_any_column_privilege(c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
                 OR has_table_privilege(c.oid,'DELETE,TRUNCATE,TRIGGER'))
        """).fetchall()
        if set(allowed) != {("khub_review", name, False) for name in names}:
            raise RuntimeError("Unexpected relation privileges")
        if db.execute("""SELECT 1 FROM pg_namespace WHERE nspname IN ('public','khub_review')
                         AND has_schema_privilege(oid,'CREATE')""").fetchone():
            raise RuntimeError("Unexpected schema privileges")
        for name in names:
            db.execute(
                sql.SQL("SELECT * FROM {}").format(sql.Identifier("khub_review", name))
            ).fetchall()
    with psycopg.connect(**target, passfile=str(PASSFILE), autocommit=True) as reader:
        assert reader.execute("SHOW transaction_read_only").fetchone()[0] == "on"
        for name in names:
            rows = reader.execute(
                sql.SQL("SELECT * FROM {}").format(sql.Identifier("khub_review", name))
            ).fetchall()
            print(name, len(rows))
        # Exercise ACLs even with the session default switched off. Never commit test writes.
        for statement in [
            "SELECT * FROM public.users LIMIT 0",
            "SELECT * FROM public.employees LIMIT 0",
            "SELECT * FROM public.payrolls LIMIT 0",
            "SELECT * FROM khub_review.account_roles LIMIT 0",
            "UPDATE public.employees SET active=false WHERE false",
            "CREATE TABLE khub_review.lecturer_write_probe(id int)",
            "CREATE TABLE public.lecturer_write_probe(id int)",
        ]:
            reader.execute("BEGIN READ WRITE")
            try:
                reader.execute(statement)
                raise RuntimeError("Unexpected access: " + statement)
            except psycopg.errors.InsufficientPrivilege:
                print("denied", statement)
            finally:
                reader.execute("ROLLBACK")
        results = reader.execute(
            (FOLDER / "REVIEW.sql").read_text(encoding="utf-8-sig")
        )
        statements = 0
        while True:
            results.fetchall()
            statements += 1
            if not results.nextset():
                break
        if statements != 18:
            raise RuntimeError("Unexpected number of review queries")
        print("Review statements checked:", statements)
    server = dict(
        Name="KHub - Giang vien (14 views)",
        Group="KHub",
        Host=host,
        Port=port,
        MaintenanceDB="khub",
        DBRestriction="khub",
        Username=ROLE,
        SSLMode="prefer",
        ConnectionParameters=dict(
            sslmode="prefer", connect_timeout=5, passfile=PASSFILE.as_posix()
        ),
    )
    SERVER.write_text(
        json.dumps({"Servers": {"1": server}}, indent=2), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
