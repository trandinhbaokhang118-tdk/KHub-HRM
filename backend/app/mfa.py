"""RFC6238 TOTP with encrypted seeds and transaction-serialized replay defense."""

import base64
import hashlib
import hmac
import os
from pathlib import Path
import struct
import time
from fastapi import HTTPException
from cryptography.fernet import Fernet, InvalidToken
from .config import ENV


def cipher():
    key = os.getenv("MFA_ENCRYPTION_KEY", "")
    if not key and ENV != "production":
        path = Path(__file__).resolve().parents[2] / ".run" / "mfa.key"
        if path.is_file():
            key = path.read_text().strip()
    try:
        return Fernet(key.encode())
    except (ValueError, TypeError):
        raise HTTPException(
            503, "Chưa cấu hình khóa mã hóa MFA; liên hệ người vận hành."
        ) from None


def code(seed, counter):
    digest = hmac.new(
        base64.b32decode(seed), struct.pack(">Q", counter), hashlib.sha1
    ).digest()
    offset = digest[-1] & 15
    value = (struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF) % 1000000
    return f"{value:06d}"


def consume(user, value):
    try:
        seed = cipher().decrypt(user.mfa_secret.encode()).decode()
    except InvalidToken:
        raise HTTPException(
            503, "Không giải mã được MFA; không bỏ qua xác thực."
        ) from None
    counter = int(time.time()) // 30
    for step in (counter, counter - 1, counter + 1):
        if step > user.mfa_counter and hmac.compare_digest(code(seed, step), value):
            user.mfa_counter = step
            return True
    digest = hashlib.sha256(value.encode()).hexdigest()
    if digest in user.mfa_recovery_hashes:
        user.mfa_recovery_hashes = [x for x in user.mfa_recovery_hashes if x != digest]
        return True
    return False
