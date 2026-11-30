import base64
from datetime import timedelta
from io import BytesIO
from zipfile import ZipFile
from pathlib import Path
import xml.etree.ElementTree as ET
import pytest
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID
from pypdf import PdfReader
from pyhanko.pdf_utils.reader import PdfFileReader
from pyhanko.sign.validation import validate_pdf_signature
from pyhanko_certvalidator import ValidationContext
from asn1crypto import x509 as asn1x509
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from backend.app import models as m
from backend.app.db import SessionLocal
from conftest import post, PASSWORD
from test_contracts import create_contract, decision


def bundle():
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "KHub TEST ONLY")])
    certificate = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(m.now() - timedelta(days=1))
        .not_valid_after(m.now() + timedelta(days=30))
        .add_extension(x509.BasicConstraints(ca=True, path_length=None), critical=True)
        .add_extension(
            x509.KeyUsage(
                digital_signature=True,
                content_commitment=True,
                key_encipherment=False,
                data_encipherment=False,
                key_agreement=False,
                key_cert_sign=True,
                crl_sign=True,
                encipher_only=False,
                decipher_only=False,
            ),
            critical=True,
        )
        .sign(key, hashes.SHA256())
    )
    raw = pkcs12.serialize_key_and_certificates(
        b"test",
        key,
        certificate,
        None,
        serialization.BestAvailableEncryption(b"test-only-password"),
    )
    return raw, certificate


def configure(owner, raw, version=0):
    return owner.put(
        "/api/v1/signing-certificate",
        json={
            "bundle_base64": base64.b64encode(raw).decode(),
            "certificate_password": "test-only-password",
            "password": PASSWORD,
            "expected_version": version,
            "rights_confirmed": True,
        },
    )


def test_unicode_pdf_docx_and_private_scope(fixture):
    f = fixture
    owner, alice, bob = [f["clients"][key] for key in ("manager", "alice", "bob")]
    row, _ = create_contract(
        f,
        body="Cộng hòa xã hội chủ nghĩa Việt Nam\nĐiều khoản kiểm chứng: Nguyễn Ánh <script>văn bản thuần</script>",
    )
    root = f"/api/v1/contracts/{row['id']}/versions/1"
    assert alice.get(root + "/export/pdf").status_code == 404
    for format in ("pdf", "docx"):
        result = owner.get(root + "/export/" + format)
        assert result.status_code == 200, result.text
        raw = base64.b64decode(result.json()["content_base64"])
        if format == "pdf":
            output = Path(
                "docs/verification/remaining-hrm-2026-11-18/contract-preview.pdf"
            )
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_bytes(raw)
            content = "\n".join(
                page.extract_text() for page in PdfReader(BytesIO(raw)).pages
            )
            assert "Nguyễn Ánh" in content and "Cộng hòa" in content
        else:
            with ZipFile(BytesIO(raw)) as archive:
                content = archive.read("word/document.xml").decode()
                ET.fromstring(content)
                assert "Nguyễn Ánh" in content and "&lt;script&gt;" in content
    assert (
        post(owner, f"/contracts/{row['id']}/publish", decision(1)).status_code == 200
    )
    assert alice.get(root + "/export/pdf").status_code == 200
    assert bob.get(root + "/export/pdf").status_code == 404


def test_encrypted_certificate_pdf_signature_idempotency_and_disable(fixture):
    f = fixture
    owner, alice, bob = [f["clients"][key] for key in ("manager", "alice", "bob")]
    raw, certificate = bundle()
    configured = configure(owner, raw)
    assert configured.status_code == 200, configured.text
    assert configured.json()["version"] == 1 and "bundle" not in configured.text
    assert configure(owner, raw).status_code == 409
    assert alice.get("/api/v1/signing-certificate").status_code == 403
    with SessionLocal() as db:
        stored = db.get(m.BranchSigningCertificate, f["branch"])
        assert stored.encrypted_bundle and stored.encrypted_bundle != raw
        assert b"test-only-password" not in stored.encrypted_bundle
    row, _ = create_contract(f)
    root = f"/contracts/{row['id']}/versions/1"
    data = {
        "password": PASSWORD,
        "version": 1,
        "certificate_version": 1,
        "reason": "Chủ thể ký nội dung đã đối chiếu",
    }
    assert post(owner, root + "/sign", data).status_code == 409
    assert (
        post(owner, f"/contracts/{row['id']}/publish", decision(1)).status_code == 200
    )
    data["version"] = 2
    signed = post(owner, root + "/sign", data)
    assert signed.status_code == 200, signed.text
    assert post(owner, root + "/sign", data).json()["replayed"] is True
    exported = alice.get("/api/v1" + root + "/signed-pdf")
    assert exported.status_code == 200
    document = PdfFileReader(
        BytesIO(base64.b64decode(exported.json()["content_base64"]))
    )
    assert len(document.embedded_signatures) == 1
    trust = asn1x509.Certificate.load(
        certificate.public_bytes(serialization.Encoding.DER)
    )
    result = validate_pdf_signature(
        document.embedded_signatures[0],
        signer_validation_context=ValidationContext(
            trust_roots=[trust], allow_fetching=False
        ),
    )
    assert result.intact and result.valid and result.trusted
    assert bob.get("/api/v1" + root + "/signed-pdf").status_code == 404
    disabled = owner.request(
        "DELETE",
        "/api/v1/signing-certificate",
        json={"version": 1, "password": PASSWORD},
    )
    assert disabled.status_code == 200 and disabled.json()["configured"] is False
    assert alice.get("/api/v1" + root + "/signed-pdf").status_code == 200
    with SessionLocal() as db:
        assert db.get(m.BranchSigningCertificate, f["branch"]).encrypted_bundle is None
        with pytest.raises(DBAPIError):
            db.execute(text("UPDATE signed_contract_pdfs SET sha256='changed'"))
            db.commit()
        db.rollback()


def test_invalid_certificate_and_missing_setup_are_explicit(fixture):
    owner = fixture["clients"]["manager"]
    assert configure(owner, b"not pfx").status_code == 422
    assert owner.get("/api/v1/signing-certificate").json()["configured"] is False
    row, _ = create_contract(fixture)
    post(owner, f"/contracts/{row['id']}/publish", decision(1))
    result = post(
        owner,
        f"/contracts/{row['id']}/versions/1/sign",
        {
            "password": PASSWORD,
            "version": 2,
            "certificate_version": 1,
            "reason": "Kiểm tra cấu hình chưa có",
        },
    )
    assert result.status_code == 409
