from types import SimpleNamespace
from cryptography.fernet import Fernet
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
import pytest
from backend.app import models as m
from backend.app import admin_backup as backup
from backend.app.db import SessionLocal
from backend.app.security import hasher
from backend.tests.conftest import PASSWORD
from backend.tests.test_admin_operations import admin_client


def test_backup_authority_encryption_manifest_and_failure(
    fixture, monkeypatch, tmp_path
):
    admin, uid = admin_client(fixture["branch"])
    with SessionLocal.begin() as db:
        db.get(m.User, uid).password_hash = hasher.hash(PASSWORD)
    monkeypatch.setattr(backup, "BACKUP_ROOT", tmp_path / "backups")
    monkeypatch.setattr(backup, "protect_directory", lambda folder: None)
    from sqlalchemy.engine import make_url

    cipher = Fernet(Fernet.generate_key())
    monkeypatch.setattr(
        backup,
        "provider",
        lambda: (
            make_url("postgresql://readonly:unused@127.0.0.1/test"),
            cipher,
            tmp_path / "pg_dump.exe",
            tmp_path / "pg_restore.exe",
        ),
    )

    def process(args, **kwargs):
        if "--file" in args:
            from pathlib import Path

            Path(args[args.index("--file") + 1]).write_bytes(b"synthetic-test-archive")
        assert not kwargs.get("shell", False)
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr(backup.subprocess, "run", process)
    payload = {"password": PASSWORD, "reason": "Authorized backup test run"}
    assert (
        fixture["clients"]["manager"]
        .post("/api/v1/admin/backups", json=payload)
        .status_code
        == 403
    )
    assert fixture["clients"]["alice"].get("/api/v1/admin/backups").status_code == 403
    assert (
        admin.post(
            "/api/v1/admin/backups", json={**payload, "password": "wrong"}
        ).status_code
        == 403
    )
    assert (
        admin.post(
            "/api/v1/admin/backups", json={**payload, "path": "C:/outside"}
        ).status_code
        == 422
    )
    response = admin.post("/api/v1/admin/backups", json=payload)
    assert response.status_code == 202, response.text
    jid = response.json()["id"]
    manifest = admin.get(f"/api/v1/admin/backups/{jid}/manifest").json()
    assert (
        manifest["status"] == "succeeded"
        and manifest["archive_checked"]
        and manifest["encrypted"]
    )
    assert manifest["restore_verified"] is False
    folder = backup.BACKUP_ROOT / jid
    assert not (folder / "database.dump").exists()
    assert (
        cipher.decrypt((folder / "database.dump.enc").read_bytes())
        == b"synthetic-test-archive"
    )
    assert "database_url" not in str(manifest) and "password" not in str(manifest)
    assert admin.get("/api/v1/admin/backups/not-a-uuid/manifest").status_code == 422
    with pytest.raises(IntegrityError), SessionLocal.begin() as db:
        db.execute(
            text("DELETE FROM admin_backup_events WHERE job_id=:id"), {"id": jid}
        )
    monkeypatch.setattr(
        backup.subprocess, "run", lambda *args, **kwargs: SimpleNamespace(returncode=1)
    )
    second = admin.post("/api/v1/admin/backups", json=payload)
    failed = admin.get(f"/api/v1/admin/backups/{second.json()['id']}/manifest").json()
    assert failed["status"] == "failed" and failed["error_code"] == "dump_failed"
    with SessionLocal() as db:
        assert len(db.scalars(select(backup.BackupJob)).all()) == 2
    admin.close()
