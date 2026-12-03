"""Invoked over SSH stdin by configure-sepay-live.ps1. Never prints credentials."""
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
from datetime import datetime, timezone


def main():
    payload = json.load(sys.stdin)
    if set(payload) != {"merchant_id", "merchant_secret", "ipn_secret"}:
        raise SystemExit("Invalid configuration fields")
    if not re.fullmatch(r"SP-LIVE-[A-Za-z0-9]+", payload["merchant_id"]):
        raise SystemExit("Expected LIVE merchant ID")
    if not re.fullmatch(r"spsk_live_[A-Za-z0-9_-]{20,160}", payload["merchant_secret"]):
        raise SystemExit("Expected LIVE merchant secret")
    if not re.fullmatch(r"[A-Za-z0-9+/=]{48,128}", payload["ipn_secret"]):
        raise SystemExit("Invalid IPN secret")
    root = Path("/opt/khub")
    env_file = (root / ".env").resolve(strict=True)
    if not env_file.is_relative_to(root):
        raise SystemExit("Environment file is outside the intended application directory")
    source = env_file.read_text(encoding="utf-8")
    values = {
        "SEPAY_ENVIRONMENT": "production", "SEPAY_PAYMENTS_ENABLED": "false",
        "SEPAY_CARD_ENABLED": "false", "SEPAY_MERCHANT_ID": payload["merchant_id"],
        "SEPAY_MERCHANT_SECRET_KEY": payload["merchant_secret"],
        "SEPAY_IPN_SECRET_KEY": payload["ipn_secret"],
    }
    backup = root / "backups" / ("sepay-config-" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ"))
    backup.mkdir(mode=0o700, parents=True)
    shutil.copyfile(env_file, backup / "server.env")
    os.chmod(backup / "server.env", 0o600)
    lines = [line for line in source.splitlines() if line.split("=", 1)[0].strip() not in values]
    lines += [f"{key}={value}" for key, value in values.items()]
    fd, name = tempfile.mkstemp(prefix=".sepay-env-", dir=env_file.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as output:
            output.write("\n".join(lines) + "\n")
        os.chmod(name, 0o600)
        original = env_file.stat()
        os.chown(name, original.st_uid, original.st_gid)
        os.replace(name, env_file)
    finally:
        if os.path.exists(name):
            os.unlink(name)
    print("LIVE configuration saved. Payments remain disabled pending IPN setup.")


if __name__ == "__main__":
    main()
