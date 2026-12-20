"""Files never have public URLs. Authorization precedes payload access."""

import base64
import binascii
from datetime import timedelta
from hashlib import sha256
from io import BytesIO
import os
import warnings
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from sqlalchemy import select, func
from PIL import Image, UnidentifiedImageError
from pypdf import PdfReader
from pypdf.generic import IndirectObject, DictionaryObject, ArrayObject
from . import models as m, services as svc
from .authorization import permits_employee
from .contracts import access as contract_access, version_access
from .db import get_db, SessionLocal
from .schemas import Schema
from .security import actor

router = APIRouter(prefix="/api/v1")
MAX_BYTES = 700000
Image.MAX_IMAGE_PIXELS = 16_000_000


class Upload(Schema):
    from_camera: bool = False
    text_limits = {"content_base64": 940000}
    name: str = Field(min_length=1, max_length=160, pattern=r"^[^/\\\x00-\x1f]+$")
    content_base64: str = Field(min_length=4, max_length=940000)
    object_version: int = Field(ge=1)


class Remove(Schema):
    version: int = Field(ge=1)
    reason: str = Field(min_length=5, max_length=500)


def metadata(row):
    return {
        key: getattr(row, key)
        for key in (
            "id",
            "name",
            "mime",
            "size",
            "sha256",
            "version",
            "created_at",
            "expires_at",
            "deleted_at",
        )
    }


def task_access(db, user, tid, write=False):
    task = db.get(m.StaffTask, tid)
    if not task or task.branch_id != user.branch_id:
        raise HTTPException(404, "Không tìm thấy công việc.")
    emp = db.get(m.Employee, task.employee_id)
    own = emp.user_id == user.id
    if write:
        if not own or task.status != "assigned":
            raise HTTPException(
                403, "Chỉ người nhận được thêm ảnh khi việc đang thực hiện."
            )
    elif not own and not permits_employee(db, user, task.branch_id, "tasks.read", emp):
        raise HTTPException(404, "Không tìm thấy công việc.")
    return task


def decode(data, images_only):
    try:
        raw = base64.b64decode(data, validate=True)
    except (ValueError, binascii.Error):
        raise HTTPException(422, "Nội dung base64 không hợp lệ.")
    if not raw or len(raw) > MAX_BYTES:
        raise HTTPException(413, "Tệp tối đa700000bytes.")
    if raw.startswith(b"%PDF-") and not images_only:
        try:
            reader = PdfReader(BytesIO(raw), strict=True)
            if reader.is_encrypted or not 1 <= len(reader.pages) <= 100:
                raise ValueError()
            if sum(len(entries) for entries in reader.xref.values()) > 5000:
                raise ValueError()
            seen = set()
            queue = [(reader.trailer["/Root"], 0)]
            visited = 0
            while queue:
                value, depth = queue.pop()
                visited += 1
                if visited > 10000 or depth > 40:
                    raise ValueError()
                if isinstance(value, IndirectObject):
                    ref = (value.idnum, value.generation)
                    if ref in seen:
                        continue
                    seen.add(ref)
                    value = value.get_object()
                if isinstance(value, DictionaryObject):
                    if set(value) & {
                        "/OpenAction",
                        "/AA",
                        "/A",
                        "/JS",
                        "/JavaScript",
                        "/EmbeddedFiles",
                        "/XFA",
                        "/RichMedia",
                    }:
                        raise ValueError()
                    queue.extend((item, depth + 1) for item in value.values())
                elif isinstance(value, ArrayObject):
                    queue.extend((item, depth + 1) for item in value)
        except Exception:
            raise HTTPException(
                422, "PDF không hợp lệ, bị mã hóa hoặc có nội dung chủ động/đính kèm."
            )
        return raw, "application/pdf"
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(raw)) as picture:
                if (
                    picture.format not in ("JPEG", "PNG")
                    or getattr(picture, "n_frames", 1) != 1
                ):
                    raise ValueError()
                picture.load()
                output = BytesIO()
                picture.convert("RGB").save(output, format="JPEG", quality=85)
                raw = output.getvalue()
    except (
        ValueError,
        OSError,
        UnidentifiedImageError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ):
        raise HTTPException(
            422, "Chỉ nhận ảnh JPEG/PNG tĩnh hợp lệ; hợp đồng có thể kèm PDF."
        )
    if len(raw) > MAX_BYTES:
        raise HTTPException(413, "Ảnh sau xử lý quá700000bytes; hãy giảm kích thước.")
    return raw, "image/jpeg"


def upload(db, user, data, employee_id, task=None, revision=None):
    condition = (
        m.PrivateFile.task_id == task.id
        if task
        else m.PrivateFile.contract_revision_id == revision.id
    )
    alive = m.PrivateFile.deleted_at.is_(None)
    raw, mime = decode(data.content_base64, bool(task))
    digest = sha256(raw).hexdigest()
    duplicate = db.scalar(
        select(m.PrivateFile).where(condition, alive, m.PrivateFile.sha256 == digest)
    )
    if duplicate:
        return metadata(duplicate)
    if (
        db.scalar(
            select(func.count()).select_from(m.PrivateFile).where(condition, alive)
        )
        >= 10
    ):
        raise HTTPException(409, "Mỗi công việc/phiên bản tối đa10tệp chưa xóa.")
    used = db.scalar(
        select(func.coalesce(func.sum(m.PrivateFile.size), 0)).where(
            m.PrivateFile.branch_id == user.branch_id, alive
        )
    )
    if used + MAX_BYTES > 100_000_000:
        raise HTTPException(409, "Cơ sở đã gần đạt hạn mức100MB tệp riêng tư.")
    days = int(os.getenv("PRIVATE_FILE_RETENTION_DAYS", "90"))
    if not 1 <= days <= 3650:
        raise HTTPException(503, "Thời gian lưu tệp phải trong1–3650ngày.")
    name = data.name.rsplit(".", 1)[0][:156] + (
        ".jpg" if mime == "image/jpeg" else ".pdf"
    )
    row = m.PrivateFile(
        branch_id=user.branch_id,
        employee_id=employee_id,
        task_id=task.id if task else None,
        contract_revision_id=revision.id if revision else None,
        created_by=user.id,
        name=name,
        mime=mime,
        size=len(raw),
        sha256=sha256(raw).hexdigest(),
        data=raw,
        expires_at=m.now() + timedelta(days=days),
    )
    db.add(row)
    db.flush()
    svc.audit(db, user, "file.upload", row.id)
    return metadata(row)


@router.get("/staff-tasks/{tid}/files")
def task_files(tid: str, user=Depends(actor), db=Depends(get_db)):
    task_access(db, user, tid)
    return [
        metadata(row)
        for row in db.scalars(
            select(m.PrivateFile)
            .where(m.PrivateFile.task_id == tid)
            .order_by(m.PrivateFile.created_at.desc())
            .limit(100)
        )
    ]


@router.post("/staff-tasks/{tid}/files", status_code=201)
def add_task_file(tid: str, data: Upload, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    task = task_access(db, user, tid, True)
    svc.expected(task.version, data.object_version)
    if task.require_photo and task.camera_only and not data.from_camera:
        raise HTTPException(422, "Công việc này yêu cầu chụp ảnh trực tiếp.")
    return upload(db, user, data, task.employee_id, task=task)


@router.get("/contracts/{cid}/versions/{number}/files")
def contract_files(cid: str, number: int, user=Depends(actor), db=Depends(get_db)):
    contract = contract_access(db, user, cid)
    revision = version_access(db, user, contract, number)
    return [
        metadata(row)
        for row in db.scalars(
            select(m.PrivateFile)
            .where(m.PrivateFile.contract_revision_id == revision.id)
            .order_by(m.PrivateFile.created_at.desc())
            .limit(100)
        )
    ]


@router.post("/contracts/{cid}/versions/{number}/files", status_code=201)
def add_contract_file(
    cid: str, number: int, data: Upload, user=Depends(actor), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    if user.role != "owner":
        raise HTTPException(403, "Chỉ chủ cơ sở thêm tệp hợp đồng.")
    contract = contract_access(db, user, cid)
    svc.expected(contract.version, data.object_version)
    revision = version_access(db, user, contract, number)
    if number != contract.latest_revision or db.scalar(
        select(m.ContractEvent.id).where(
            m.ContractEvent.contract_id == cid,
            m.ContractEvent.revision == number,
            m.ContractEvent.action == "publish",
        )
    ):
        raise HTTPException(
            409, "Thêm tệp vào phiên bản nháp mới nhất trước khi phát hành."
        )
    return upload(db, user, data, contract.employee_id, revision=revision)


def file_access(db, user, fid):
    row = db.get(m.PrivateFile, fid)
    if not row or row.branch_id != user.branch_id:
        raise HTTPException(404, "Không tìm thấy tệp.")
    if row.task_id:
        task_access(db, user, row.task_id)
    else:
        revision = db.get(m.ContractRevision, row.contract_revision_id)
        contract = contract_access(db, user, revision.contract_id)
        version_access(db, user, contract, revision.revision)
    return row


@router.get("/private-files/{fid}/content")
def content(fid: str, user=Depends(actor), db=Depends(get_db)):
    row = file_access(db, user, fid)
    if row.deleted_at or row.expires_at <= m.now():
        raise HTTPException(410, "Tệp đã xóa hoặc hết hạn lưu.")
    svc.audit(db, user, "file.download", row.id)
    return {**metadata(row), "content_base64": base64.b64encode(row.data).decode()}


@router.delete("/private-files/{fid}")
def remove(fid: str, data: Remove, user=Depends(actor), db=Depends(get_db)):
    svc.lock_branch(db, user)
    row = file_access(db, user, fid)
    svc.expected(row.version, data.version)
    if row.deleted_at:
        raise HTTPException(409, "Tệp đã xóa.")
    if user.role != "owner":
        if not row.task_id:
            raise HTTPException(403, "Chỉ chủ cơ sở xóa tệp hợp đồng.")
        task_access(db, user, row.task_id, True)
    elif row.contract_revision_id:
        revision = db.get(m.ContractRevision, row.contract_revision_id)
        if db.scalar(
            select(m.ContractEvent.id).where(
                m.ContractEvent.contract_id == revision.contract_id,
                m.ContractEvent.revision == revision.revision,
                m.ContractEvent.action == "publish",
            )
        ):
            raise HTTPException(
                409,
                "Tệp đã phát hành chỉ được xóa theo chính sách lưu, không sửa bằng chứng thủ công.",
            )
    row.data = None
    row.deleted_at = m.now()
    row.version += 1
    svc.audit(db, user, "file.erase:" + data.reason[:40], row.id)
    return metadata(row)


def purge_expired_once():
    with SessionLocal.begin() as db:
        rows = db.scalars(
            select(m.PrivateFile)
            .where(
                m.PrivateFile.deleted_at.is_(None), m.PrivateFile.expires_at <= m.now()
            )
            .with_for_update(skip_locked=True)
            .limit(100)
        ).all()
        for row in rows:
            row.data = None
            row.deleted_at = m.now()
            row.version += 1
            db.add(
                m.Audit(
                    branch_id=row.branch_id,
                    actor_id=row.created_by,
                    action="file.retention.erase",
                    resource_id=row.id,
                )
            )
        return bool(rows)
