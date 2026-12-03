"""Controlled local backup jobs. Never accept paths/SQL or return archive data."""

from datetime import datetime, timedelta
from hashlib import sha256
import getpass
import os
import json
from pathlib import Path
import subprocess
from uuid import UUID

from cryptography.fernet import Fernet
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import Field
from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    select,
    text,
)
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Mapped, mapped_column

from . import models as m
from .admin_operations import platform_admin
from .config import ENV, mfa_login_required
from .db import Base, SessionLocal, get_db
from .schemas import Schema
from .security import require_live_session, verify_password
from .rate_limit import auth_limit

router = APIRouter(prefix="/api/v1/admin/backups", tags=["Platform backup"])
ROOT = Path(__file__).resolve().parents[2]
BACKUP_ROOT = ROOT / ".run" / "admin-backups"
MAX_ARCHIVE_BYTES = 256 * 1024 * 1024


def protect_directory(folder):
    if os.name == "nt":
        account = os.environ.get("USERDOMAIN", "") + "\\" + getpass.getuser()
        result = subprocess.run(
            [
                "icacls.exe",
                str(folder),
                "/inheritance:r",
                "/grant:r",
                account + ":(OI)(CI)F",
            ],
            capture_output=True,
            timeout=10,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
        if result.returncode:
            raise RuntimeError("backup_failed")
    else:
        folder.chmod(0o700)


class BackupJob(m.Identity, Base):
    __tablename__ = "admin_backup_jobs"
    actor_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    session_id: Mapped[str] = mapped_column(ForeignKey("auth_sessions.id"))
    status: Mapped[str] = mapped_column(String(20), default="queued")
    reason: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=m.now)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    size_bytes: Mapped[int | None] = mapped_column(Integer)
    checksum: Mapped[str | None] = mapped_column(String(64))
    archive_checked: Mapped[bool] = mapped_column(Boolean, default=False)
    error_code: Mapped[str | None] = mapped_column(String(40))


class BackupEvent(m.Identity, Base):
    __tablename__ = "admin_backup_events"
    job_id: Mapped[str] = mapped_column(ForeignKey("admin_backup_jobs.id"))
    state: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=m.now)


def provider():
    """Configuration only; do not leak credentials, locations, or key bytes."""
    if ENV != "development":
        return None
    try:
        local = ROOT / ".run" / "admin-backup-provider.json"
        config = (
            json.loads(local.read_text(encoding="utf-8")) if local.is_file() else {}
        )
        value = os.environ.get("BACKUP_DATABASE_URL") or config.get("database_url", "")
        url = make_url(value)
        cipher = Fernet(
            (
                os.environ.get("BACKUP_ENCRYPTION_KEY")
                or config.get("encryption_key", "")
            ).encode()
        )
        if (
            url.get_backend_name() != "postgresql"
            or url.host not in ("localhost", "127.0.0.1")
            or not url.database
            or not url.username
            or url.query
        ):
            return None
        tools = ROOT / ".run" / "pgsql" / "bin"
        dump, restore = tools / "pg_dump.exe", tools / "pg_restore.exe"
        if not dump.is_file() or not restore.is_file():
            return None
        return url, cipher, dump, restore
    except (ValueError, TypeError, OSError):
        return None


def metadata(job):
    return {
        "id": job.id,
        "status": job.status,
        "reason": job.reason,
        "created_at": job.created_at,
        "finished_at": job.finished_at,
        "size_bytes": job.size_bytes,
        "sha256": job.checksum,
        "archive_checked": job.archive_checked,
        "encrypted": job.status == "succeeded",
        "restore_verified": False,
        "error_code": job.error_code,
    }


@router.get("")
def list_backups(user=Depends(platform_admin), db=Depends(get_db)):
    configured = provider() is not None
    rows = db.scalars(select(BackupJob).order_by(BackupJob.created_at.desc()).limit(30))
    return {
        "provider": {
            "configured": configured,
            "reason": "ready" if configured else "local_provider_not_configured",
        },
        "items": [metadata(row) for row in rows],
    }


class CreateBackup(Schema):
    password: str = Field(min_length=1, max_length=128)
    reason: str = Field(min_length=10, max_length=300)


@router.post("", status_code=202)
def create_backup(
    data: CreateBackup,
    background: BackgroundTasks,
    request: Request,
    user=Depends(platform_admin),
    db=Depends(get_db),
):
    auth_limit(request, "admin-backup-confirm", user.id)
    # Serialize enqueue across API replicas; no user-controlled lock or filesystem path.
    db.execute(text("SELECT pg_advisory_xact_lock(74520320)"))
    live = db.scalar(
        select(m.User)
        .where(m.User.id == user.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if not live or not live.active or live.role != "admin":
        raise HTTPException(403, "Quyền quản trị đã thay đổi.")
    require_live_session(db, user)
    if not verify_password(live.password_hash, data.password):
        raise HTTPException(403, "Mật khẩu xác nhận không đúng.")
    if provider() is None:
        raise HTTPException(
            503, "Chưa cấu hình dịch vụ backup local và khóa mã hóa riêng."
        )
    # A server crash can leave a job active. Mark it failed after the bounded lease.
    active = db.scalars(
        select(BackupJob).where(BackupJob.status.in_(("queued", "running")))
    ).all()
    for old in active:
        if old.created_at > m.now() - timedelta(minutes=15):
            raise HTTPException(409, "Đã có tác vụ backup đang xử lý.")
        old.status, old.error_code, old.finished_at = "failed", "lease_expired", m.now()
        db.add(BackupEvent(job_id=old.id, state="failed"))
    db.flush()
    job = BackupJob(actor_id=user.id, session_id=user._session_id, reason=data.reason)
    db.add(job)
    db.flush()
    db.add(BackupEvent(job_id=job.id, state="queued"))
    db.add(
        m.Audit(
            branch_id=user.branch_id,
            actor_id=user.id,
            action="backup.create",
            resource_id=job.id,
        )
    )
    # Commit the durable job before BackgroundTasks starts using its own connection.
    db.commit()
    background.add_task(run_backup, job.id)
    return metadata(job)


@router.get("/{job_id}/manifest")
def manifest(job_id: UUID, user=Depends(platform_admin), db=Depends(get_db)):
    job = db.get(BackupJob, str(job_id))
    if not job:
        raise HTTPException(404, "Không tìm thấy bản sao lưu.")
    events = db.scalars(
        select(BackupEvent)
        .where(BackupEvent.job_id == job.id)
        .order_by(BackupEvent.created_at)
    )
    return {
        **metadata(job),
        "events": [{"state": e.state, "created_at": e.created_at} for e in events],
    }


def run_backup(job_id):
    """Bounded local task; all errors become generic codes, never SQL/credential output."""
    plain = None
    artifact = None
    try:
        with SessionLocal.begin() as db:
            job = db.scalar(
                select(BackupJob).where(BackupJob.id == job_id).with_for_update()
            )
            if not job or job.status != "queued":
                return
            actor = db.get(m.User, job.actor_id)
            session = db.get(m.AuthSession, job.session_id)
            if (
                not actor
                or not actor.active
                or actor.role != "admin"
                or not session
                or session.revoked
                or session.expires_at <= m.now()
                or (
                    mfa_login_required("admin")
                    and (not actor.mfa_secret or not session.mfa_verified)
                )
            ):
                job.status, job.error_code, job.finished_at = (
                    "failed",
                    "authority_changed",
                    m.now(),
                )
                db.add(BackupEvent(job_id=job.id, state="failed"))
                return
            job.status = "running"
            db.add(BackupEvent(job_id=job.id, state="running"))
        configured = provider()
        if configured is None:
            raise RuntimeError("provider_unavailable")
        url, cipher, dump, restore = configured
        # No shell, URI/password argument, or request-supplied executable.
        BACKUP_ROOT.mkdir(parents=True, exist_ok=True, mode=0o700)
        protect_directory(BACKUP_ROOT)
        folder = BACKUP_ROOT / str(UUID(job_id))
        folder.mkdir(mode=0o700)
        plain = folder / "database.dump"
        artifact = folder / "database.dump.enc"
        env = {**os.environ, "PGPASSWORD": url.password or "", "PGCONNECT_TIMEOUT": "5"}
        flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
        result = subprocess.run(
            [
                str(dump),
                "--host",
                url.host,
                "--port",
                str(url.port or 5432),
                "--username",
                url.username,
                "--dbname",
                url.database,
                "--format=custom",
                "--file",
                str(plain),
            ],
            env=env,
            capture_output=True,
            timeout=180,
            creationflags=flags,
        )
        if result.returncode:
            raise RuntimeError("dump_failed")
        if not plain.is_file() or plain.stat().st_size > MAX_ARCHIVE_BYTES:
            raise RuntimeError("archive_size_limit")
        checked = subprocess.run(
            [str(restore), "--list", str(plain)],
            capture_output=True,
            timeout=30,
            creationflags=flags,
        )
        if checked.returncode:
            raise RuntimeError("catalog_failed")
        artifact.write_bytes(cipher.encrypt(plain.read_bytes()))
        digest = sha256(artifact.read_bytes()).hexdigest()
        size = artifact.stat().st_size
        with SessionLocal.begin() as db:
            job = db.get(BackupJob, job_id)
            actor = db.get(m.User, job.actor_id)
            session = db.get(m.AuthSession, job.session_id)
            if (
                not actor
                or not actor.active
                or actor.role != "admin"
                or not session
                or session.revoked
                or session.expires_at <= m.now()
                or (
                    mfa_login_required("admin")
                    and (not actor.mfa_secret or not session.mfa_verified)
                )
            ):
                raise RuntimeError("authority_changed")
            job.status, job.finished_at = "succeeded", m.now()
            job.checksum, job.size_bytes, job.archive_checked = digest, size, True
            db.add(BackupEvent(job_id=job.id, state="succeeded"))
    except Exception as error:
        allowed = {
            "provider_unavailable",
            "dump_failed",
            "archive_size_limit",
            "catalog_failed",
            "authority_changed",
        }
        code = (
            str(error)
            if isinstance(error, RuntimeError) and str(error) in allowed
            else "backup_failed"
        )
        with SessionLocal.begin() as db:
            job = db.get(BackupJob, job_id)
            if job:
                job.status, job.error_code, job.finished_at = "failed", code, m.now()
                db.add(BackupEvent(job_id=job.id, state="failed"))
        if (
            artifact
            and artifact.is_file()
            and artifact.parent.parent.resolve() == BACKUP_ROOT.resolve()
        ):
            artifact.unlink()
    finally:
        # Computed targets are fixed children of BACKUP_ROOT; never recursive deletion.
        if (
            plain
            and plain.is_file()
            and plain.parent.parent.resolve() == BACKUP_ROOT.resolve()
        ):
            plain.unlink()
