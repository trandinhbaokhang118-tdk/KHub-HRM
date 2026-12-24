"""Unicode exports and cryptographic signing; legal identity is operator verified."""

import base64
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.serialization import pkcs12
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from pyhanko.sign import signers
from pyhanko.pdf_utils.incremental_writer import IncrementalPdfFileWriter
from . import models as m, services as svc
from .db import get_db
from .schemas import Schema
from .security import actor, owner, verify_password
from .mfa import cipher
from .contracts import access, version_access

router = APIRouter(prefix="/api/v1")


class CertificateInput(Schema):
    text_limits = {"bundle_base64": 800000}
    bundle_base64: str = Field(min_length=20, max_length=800000)
    certificate_password: str = Field(max_length=256)
    password: str = Field(min_length=1, max_length=128)
    expected_version: int = Field(ge=0)
    rights_confirmed: bool


class SignInput(Schema):
    password: str = Field(min_length=1, max_length=128)
    version: int = Field(ge=1)
    certificate_version: int = Field(ge=1)
    reason: str = Field(min_length=5, max_length=500)


class DisableInput(Schema):
    password: str = Field(min_length=1, max_length=128)
    version: int = Field(ge=1)


def cert_metadata(row):
    return {
        "configured": bool(row and row.encrypted_bundle),
        "version": row.version if row else 0,
        "subject": row.subject if row else "",
        "fingerprint": row.fingerprint if row else "",
        "not_after": row.not_after if row else None,
    }


def prove_password(user, value):
    if not verify_password(getattr(user, "_identity", user).password_hash, value):
        raise HTTPException(401, "Mật khẩu xác nhận không đúng.")


@router.get("/signing-certificate")
def certificate(user=Depends(owner), db=Depends(get_db)):
    return cert_metadata(db.get(m.BranchSigningCertificate, user.branch_id))


@router.put("/signing-certificate")
def configure(data: CertificateInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    prove_password(user, data.password)
    if not data.rights_confirmed:
        raise HTTPException(422, "Cần xác nhận quyền sử dụng chứng thư.")
    row = db.get(m.BranchSigningCertificate, user.branch_id)
    svc.expected(row.version if row else 0, data.expected_version)
    try:
        raw = base64.b64decode(data.bundle_base64, validate=True)
        if len(raw) > 600000:
            raise ValueError()
        key, cert, chain = pkcs12.load_key_and_certificates(
            raw, data.certificate_password.encode() or None
        )
        if (
            key is None
            or cert is None
            or not cert.not_valid_before_utc <= m.now() < cert.not_valid_after_utc
        ):
            raise ValueError()
        try:
            usage = cert.extensions.get_extension_for_class(x509.KeyUsage).value
            if not usage.digital_signature and not usage.content_commitment:
                raise ValueError()
        except x509.ExtensionNotFound:
            pass
    except Exception:
        raise HTTPException(
            422,
            "PKCS12 không hợp lệ, thiếu khóa ký, sai mật khẩu hoặc chứng thư ngoài hiệu lực.",
        ) from None
    bundle = cipher().encrypt(
        json.dumps(
            {"pfx": data.bundle_base64, "password": data.certificate_password}
        ).encode()
    )
    if not row:
        row = m.BranchSigningCertificate(branch_id=user.branch_id, version=0)
        db.add(row)
    row.encrypted_bundle = bundle
    row.fingerprint = cert.fingerprint(hashes.SHA256()).hex()
    row.subject = cert.subject.rfc4514_string()[:500]
    row.not_after = cert.not_valid_after_utc
    row.updated_by = user.id
    row.version += 1
    svc.audit(db, user, "certificate.configure", user.branch_id)
    db.flush()
    return cert_metadata(row)


@router.delete("/signing-certificate")
def disable(data: DisableInput, user=Depends(owner), db=Depends(get_db)):
    svc.lock_branch(db, user)
    prove_password(user, data.password)
    row = db.get(m.BranchSigningCertificate, user.branch_id)
    if not row:
        raise HTTPException(404, "Chưa có chứng thư.")
    svc.expected(row.version, data.version)
    row.encrypted_bundle = None
    row.version += 1
    svc.audit(db, user, "certificate.disable", user.branch_id)
    return cert_metadata(row)


def font_name():
    if "KHubUnicode" not in pdfmetrics.getRegisteredFontNames():
        candidates = [
            os.getenv("PDF_FONT_PATH", ""),
            "C:/Windows/Fonts/arial.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
        path = next((p for p in candidates if p and Path(p).is_file()), None)
        if not path:
            raise HTTPException(503, "Thiếu fontPDFUnicode; cấu hình PDF_FONT_PATH.")
        pdfmetrics.registerFont(TTFont("KHubUnicode", path))
    return "KHubUnicode"


def document_lines(db, contract, revision):
    employee = db.get(m.Employee, contract.employee_id)

    def local(dt):
        return dt.astimezone(ZoneInfo("Asia/Ho_Chi_Minh")).strftime("%d/%m/%Y %H:%M")

    return [
        revision.title,
        f"Nhân viên: {employee.name} · {employee.code}",
        f"Phiên bản {revision.revision} · Hiệu lực {local(revision.start_at)} → {local(revision.end_at) if revision.end_at else 'Không xác định ngày kết thúc'}",
        "",
        *revision.body.splitlines(),
        "",
        f"SHA-256 nội dung: {sha256(revision.body.encode()).hexdigest()}",
    ]


def make_pdf(db, contract, revision):
    font = font_name()
    styles = getSampleStyleSheet()
    for style in styles.byName.values():
        style.fontName = font
        style.fontSize = 10
        style.leading = 15
    styles["Title"].fontSize = 16
    styles["Title"].leading = 22
    styles["Title"].alignment = TA_CENTER
    output = BytesIO()
    story = []
    for index, line in enumerate(document_lines(db, contract, revision)):
        story.append(
            Paragraph(
                escape(line) if line else "&#160;",
                styles["Title"] if index == 0 else styles["BodyText"],
            )
        )
        story.append(Spacer(1, 5))
    doc = SimpleDocTemplate(
        output,
        pagesize=A4,
        rightMargin=48,
        leftMargin=48,
        topMargin=45,
        bottomMargin=45,
        title=revision.title,
        author="KHub",
    )
    doc.build(story)
    return output.getvalue()


def make_docx(db, contract, revision):
    paragraphs = "".join(
        f'<w:p><w:r><w:t xml:space="preserve">{escape(line)}</w:t></w:r></w:p>'
        for line in document_lines(db, contract, revision)
    )
    output = BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED) as archive:
        archive.writestr(
            "[Content_Types].xml",
            '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        )
        archive.writestr(
            "_rels/.rels",
            '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        )
        archive.writestr(
            "word/document.xml",
            f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>{paragraphs}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>',
        )
    return output.getvalue()


def artifact(raw, cid, number, format):
    return {
        "filename": f"khub-contract-{cid}-v{number}.{format}",
        "mime": "application/pdf"
        if format == "pdf"
        else "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "sha256": sha256(raw).hexdigest(),
        "content_base64": base64.b64encode(raw).decode(),
    }


@router.get("/contracts/{cid}/versions/{number}/export/{format}")
def export(cid: str, number: int, format: str, user=Depends(actor), db=Depends(get_db)):
    contract = access(db, user, cid)
    revision = version_access(db, user, contract, number)
    if format not in ("pdf", "docx"):
        raise HTTPException(404, "Định dạng không hỗ trợ.")
    raw = (
        make_pdf(db, contract, revision)
        if format == "pdf"
        else make_docx(db, contract, revision)
    )
    svc.audit(db, user, "contract.export." + format, revision.id)
    return artifact(raw, cid, number, format)


@router.get("/contracts/{cid}/versions/{number}/signed-pdf")
def signed(cid: str, number: int, user=Depends(actor), db=Depends(get_db)):
    contract = access(db, user, cid)
    revision = version_access(db, user, contract, number)
    row = db.get(m.SignedContractPdf, revision.id)
    if not row:
        raise HTTPException(404, "Phiên bản chưa có PDF ký số.")
    svc.audit(db, user, "contract.signed.download", revision.id)
    return {
        **artifact(row.data, cid, number, "pdf"),
        "certificate_fingerprint": row.certificate_fingerprint,
        "signed_at": row.created_at,
    }


@router.post("/contracts/{cid}/versions/{number}/sign")
def sign(
    cid: str, number: int, data: SignInput, user=Depends(owner), db=Depends(get_db)
):
    svc.lock_branch(db, user)
    prove_password(user, data.password)
    contract = access(db, user, cid)
    revision = version_access(db, user, contract, number)
    svc.expected(contract.version, data.version)
    if contract.ended or contract.active_revision != number:
        raise HTTPException(
            409, "Chỉ ký phiên bản đang phát hành có hiệu lực trong hồ sơ."
        )
    existing = db.get(m.SignedContractPdf, revision.id)
    if existing:
        return {"signed": True, "sha256": existing.sha256, "replayed": True}
    cert = db.get(m.BranchSigningCertificate, user.branch_id)
    if not cert or not cert.encrypted_bundle:
        raise HTTPException(409, "Cấu hình chứng thư ký số của cơ sở trước.")
    svc.expected(cert.version, data.certificate_version)
    if cert.not_after <= m.now():
        raise HTTPException(409, "Chứng thư đã hết hạn.")
    try:
        bundle = json.loads(cipher().decrypt(cert.encrypted_bundle))
        signer = signers.SimpleSigner.load_pkcs12_data(
            base64.b64decode(bundle["pfx"]),
            other_certs=[],
            passphrase=bundle["password"].encode() or None,
        )
        if not signer:
            raise ValueError()
        output = BytesIO()
        signers.PdfSigner(
            signers.PdfSignatureMetadata(
                field_name="KHubOwnerSignature", reason=data.reason
            ),
            signer=signer,
        ).sign_pdf(
            IncrementalPdfFileWriter(BytesIO(make_pdf(db, contract, revision))),
            output=output,
        )
        raw = output.getvalue()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            503, "Không thể ký PDF; kiểm tra chứng thư và khóa mã hóa."
        ) from None
    if len(raw) > 5_000_000:
        raise HTTPException(413, "PDF ký vượt5MB.")
    row = m.SignedContractPdf(
        revision_id=revision.id,
        branch_id=user.branch_id,
        actor_id=user.id,
        certificate_fingerprint=cert.fingerprint,
        sha256=sha256(raw).hexdigest(),
        data=raw,
    )
    db.add(row)
    svc.audit(db, user, "contract.pdf.sign", revision.id)
    db.flush()
    return {"signed": True, "sha256": row.sha256, "replayed": False}
