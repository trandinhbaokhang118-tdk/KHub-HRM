"""Fresh isolated Compose release + real PG workflow + non-overwriting restore.

Retains its own containers/volumes for review. Never restarts an existing project.
All generated credentials and raw logs stay in ignored .run.
"""

import hashlib
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import time
from datetime import datetime, timezone

import httpx

ROOT = Path(__file__).resolve().parents[1]


def main():
    prebuilt_web = "--prebuilt-web" in sys.argv
    if prebuilt_web:
        dist = ROOT / "frontend/dist"
        manifest = json.loads(
            (dist / "khub-build-manifest.json").read_text(encoding="utf-8")
        )
        for file, checksum in manifest["sources"].items():
            if hashlib.sha256((ROOT / file).read_bytes()).hexdigest() != checksum:
                raise SystemExit("Source changed after sealed frontend build")
        for file, checksum in manifest["assets"].items():
            if hashlib.sha256((dist / file).read_bytes()).hexdigest() != checksum:
                raise SystemExit("Frontend asset checksum mismatch")
    name = "khub-accept-" + secrets.token_hex(4)
    folder = ROOT / ".run" / name
    folder.mkdir(parents=True)
    report_dir = ROOT / "docs/verification" / name
    report_dir.mkdir(parents=True)
    owner_password, app_password, redis_password = [
        secrets.token_urlsafe(32) for _ in range(3)
    ]
    database = "khub_accept_test"
    port, web_port = 55439, 5189
    environment = {
        "APP_ENV": "development",
        "APP_ORIGIN": f"http://localhost:{web_port}",
        "JWT_SECRET": secrets.token_urlsafe(48),
        "ALLOWED_HOSTS": "localhost,127.0.0.1,testserver,api",
        "DB_APP_PASSWORD": app_password,
        "AI_API_KEY": "",
        "AI_MODEL": "",
        "AI_BASE_URL": "",
        "REDIS_URL": "redis://redis:6379/0",
        "REDIS_USERNAME": "app",
        "REDIS_PASSWORD": redis_password,
        "REDIS_REQUIRED": "true",
        "TRUSTED_PROXY_NETWORKS": "172.31.77.0/24",
        "MFA_ENCRYPTION_KEY": "VFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFQ=",
    }
    app_env = dict(
        environment,
        DATABASE_URL=f"postgresql+psycopg://khub_app:{app_password}@db:5432/{database}",
    )
    owner_env = dict(
        environment,
        DATABASE_URL=f"postgresql+psycopg://khub_owner:{owner_password}@db:5432/{database}",
    )
    backend_build = {"context": str(ROOT), "dockerfile": "backend/Dockerfile"}
    config = {
        "services": {
            "db": {
                "image": "postgres:17.11-alpine@sha256:b0f9560a2de083e2cc7382e75f808c7381a32852a7ec49117deedb300e552b24",
                "environment": {
                    "POSTGRES_USER": "khub_owner",
                    "POSTGRES_PASSWORD": owner_password,
                    "POSTGRES_DB": database,
                },
                "ports": [f"127.0.0.1:{port}:5432"],
                "volumes": ["db:/var/lib/postgresql/data"],
                "healthcheck": {
                    "test": ["CMD-SHELL", f"pg_isready -U khub_owner -d {database}"],
                    "interval": "3s",
                    "timeout": "3s",
                    "retries": 40,
                },
            },
            "redis": {
                "image": "redis:8-alpine@sha256:3811787313eba226a2ef38658c6ccb91cd5e110edc89c37767de373120a0e5a0",
                "user": "redis",
                "environment": {"REDIS_PASSWORD": redis_password},
                "entrypoint": ["sh", "/etc/redis/entrypoint.sh"],
                "volumes": [
                    f"{(ROOT / 'infra/redis.conf').as_posix()}:/etc/redis/redis.conf:ro",
                    f"{(ROOT / 'infra/redis-entrypoint.sh').as_posix()}:/etc/redis/entrypoint.sh:ro",
                ],
            },
            "migrate": {
                "build": backend_build,
                "environment": owner_env,
                "command": ["python", "-m", "backend.app.migrate"],
            },
            "api": {
                "build": backend_build,
                "environment": app_env,
                "healthcheck": {
                    "test": [
                        "CMD",
                        "python",
                        "-c",
                        "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health')",
                    ],
                    "interval": "5s",
                    "timeout": "3s",
                    "retries": 30,
                },
            },
            "worker": {
                "build": backend_build,
                "environment": app_env,
                "command": ["python", "-m", "backend.app.worker"],
            },
            "web": {
                "build": {
                    "context": str(ROOT),
                    "dockerfile": "frontend/Dockerfile.prebuilt"
                    if prebuilt_web
                    else "frontend/Dockerfile",
                    "args": {"NODE_HEAP_MB": "2048"},
                },
                "ports": [f"127.0.0.1:{web_port}:8080"],
            },
        },
        "volumes": {"db": {}},
        "networks": {"default": {"ipam": {"config": [{"subnet": "172.31.77.0/24"}]}}},
    }
    path = folder / "compose.json"
    path.write_text(json.dumps(config, indent=2), encoding="utf-8")
    compose = ["docker", "compose", "-p", name, "-f", str(path)]
    report = {
        "project": name,
        "started_at": datetime.now(timezone.utc).isoformat(),
        "fresh_volume": True,
        "external_deployment": False,
        "frontend_host_compiled": prebuilt_web,
        "steps": [],
        "passed": False,
    }

    def run(label, command, env=None, binary=False):
        print(label, flush=True)
        with (folder / (label + ".log")).open("wb") as log:
            result = subprocess.run(
                command, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT
            )
        report["steps"].append({"step": label, "exit_code": result.returncode})
        if result.returncode:
            raise RuntimeError(label + " failed; inspect local log")

    def sql(query, db=database):
        result = subprocess.run(
            compose
            + [
                "exec",
                "-T",
                "db",
                "psql",
                "-U",
                "khub_owner",
                "-d",
                db,
                "-At",
                "-v",
                "ON_ERROR_STOP=1",
                "-c",
                query,
            ],
            capture_output=True,
            cwd=ROOT,
        )
        if result.returncode:
            raise RuntimeError("SQL verification failed")
        return result.stdout.decode().strip()

    try:
        run("config", compose + ["config", "--quiet"])
        run("backend-build", compose + ["build", "api"])
        run("frontend-build", compose + ["build", "web"])
        run("database-start", compose + ["up", "-d", "--wait", "db", "redis"])
        run("migration-clean", compose + ["run", "--rm", "--no-deps", "migrate"])
        run("migration-repeat", compose + ["run", "--rm", "--no-deps", "migrate"])
        env = dict(
            os.environ,
            TEST_DATABASE_URL=f"postgresql+psycopg://khub_owner:{owner_password}@127.0.0.1:{port}/{database}",
        )
        run(
            "postgres-workflows",
            [
                sys.executable,
                "-m",
                "pytest",
                "backend/tests/test_workflows.py",
                "backend/tests/test_ai_acceptance.py",
                "-q",
                "--tb=short",
                "--junitxml=" + str(report_dir / "pytest.xml"),
            ],
            env=env,
        )
        run("app-start", compose + ["up", "-d", "--wait", "api", "worker", "web"])
        with httpx.Client(
            base_url=f"http://localhost:{web_port}", timeout=15, trust_env=False
        ) as client:
            for _ in range(30):
                try:
                    if client.get("/api/health").status_code == 200:
                        break
                except httpx.HTTPError:
                    pass
                time.sleep(2)
            health = client.get("/api/health")
            assert health.status_code == 200 and health.json()["status"] == "ok"
            assert client.get("/login").status_code == 200
            login = client.post(
                "/api/v1/auth/login",
                json={"login": "manager", "password": "KHub-Test-Password-2026!"},
                headers={"Origin": f"http://localhost:{web_port}", "X-Privacy-Acknowledgement": "2026-12-05.1"},
            )
            assert login.status_code == 200
            headers = {"Authorization": "Bearer " + login.json()["access_token"]}
            assert client.get("/api/v1/me", headers=headers).status_code == 200
            rag = client.post(
                "/api/v1/project-knowledge/query",
                json={"question": "OR-Tools dùng để làm gì?"},
                headers=headers,
            )
            assert rag.status_code == 200 and rag.json()["sources"]
        report["http"] = {
            "health": 200,
            "login_page": 200,
            "synthetic_login": 200,
            "me": 200,
            "knowledge": 200,
        }
        run(
            "backup",
            compose
            + [
                "exec",
                "-T",
                "db",
                "pg_dump",
                "-U",
                "khub_owner",
                "-d",
                database,
                "-Fc",
                "--no-owner",
                "--no-acl",
                "-f",
                "/tmp/acceptance.dump",
            ],
        )
        run(
            "backup-copy",
            compose + ["cp", "db:/tmp/acceptance.dump", str(folder / "database.dump")],
        )
        sql("CREATE DATABASE khub_restore_test", db="postgres")
        run(
            "restore-new-database",
            compose
            + [
                "exec",
                "-T",
                "db",
                "pg_restore",
                "-U",
                "khub_owner",
                "-d",
                "khub_restore_test",
                "--exit-on-error",
                "--no-owner",
                "--no-acl",
                "/tmp/acceptance.dump",
            ],
        )
        tables = sql(
            "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"
        ).splitlines()
        counts = {}
        for table in tables:
            escaped = table.replace('"', '""')
            query = f"SELECT count(*), md5(COALESCE(string_agg(row_to_json(t)::text, chr(10) ORDER BY row_to_json(t)::text),'')) FROM \"{escaped}\" t"
            original, restored = sql(query), sql(query, "khub_restore_test")
            if original != restored:
                raise RuntimeError("Restore content mismatch")
            counts[table] = original
        report["restore"] = {
            "matched_tables": len(tables),
            "all_row_checksums_equal": True,
            "backup_sha256": hashlib.sha256(
                (folder / "database.dump").read_bytes()
            ).hexdigest(),
        }
        report["runtime_role"] = sql(
            "SELECT rolsuper,rolcreatedb,rolcreaterole,has_schema_privilege('khub_app','public','CREATE') FROM pg_roles WHERE rolname='khub_app'"
        )
        assert report["runtime_role"] == "f|f|f|f"
        report["passed"] = True
        print("Release verification passed", flush=True)
    except Exception as error:
        report["error_type"] = type(error).__name__
        print("Verification incomplete: " + type(error).__name__, flush=True)
    finally:
        report["finished_at"] = datetime.now(timezone.utc).isoformat()
        (report_dir / "result.json").write_text(
            json.dumps(report, indent=2), encoding="utf-8"
        )
        print("Evidence: " + str(report_dir / "result.json"), flush=True)
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
