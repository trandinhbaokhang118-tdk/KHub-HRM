"""Configure local SMTP interactively; do not print secrets or send mail."""

import getpass
import os
from pathlib import Path
import re
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def configure():
    print("Local SMTP setup. No test email is sent. Use an app password when required.")
    target = input("Environment file [.env]: ").strip() or ".env"
    if target not in {".env", ".env.docker"}:
        raise SystemExit("Only .env or .env.docker in this workspace is allowed.")
    path = ROOT / target
    if not path.exists():
        raise SystemExit(
            "Create the local environment file first; this helper will not create a partial runtime config."
        )
    host = input("SMTP host [smtp.gmail.com]: ").strip() or "smtp.gmail.com"
    security = input("TLS mode [starttls] (starttls/ssl): ").strip() or "starttls"
    if security not in {"starttls", "ssl"} or not re.fullmatch(r"[A-Za-z0-9.-]+", host):
        raise SystemExit("Invalid SMTP host or TLS mode.")
    port = input(f"SMTP port [{465 if security == 'ssl' else 587}]: ").strip() or (
        "465" if security == "ssl" else "587"
    )
    if not port.isdigit() or not 1 <= int(port) <= 65535:
        raise SystemExit("Invalid port.")
    sender = input("Sender email: ").strip()
    username = input("SMTP username [sender email]: ").strip() or sender
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", sender):
        raise SystemExit("Invalid sender email.")
    password = getpass.getpass("SMTP app password (hidden): ")
    if not password or any(c in password for c in "\r\n"):
        raise SystemExit("Invalid password.")
    values = {
        "SMTP_HOST": host,
        "SMTP_PORT": port,
        "SMTP_SECURITY": security,
        "SMTP_FROM": sender,
        "SMTP_USERNAME": username,
        "SMTP_PASSWORD": password,
    }
    if any(any(c in v for c in "\r\n\x00") for v in values.values()):
        raise SystemExit("Invalid multiline configuration.")
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    # Runtime dotenv treats quoted values literally as text; support standard app-password characters.
    if any(c in password for c in "\"'#$\\"):
        raise SystemExit(
            "Use an SMTP app password without shell/dotenv control characters."
        )
    existing = dict(
        line.split("=", 1)
        for line in lines
        if "=" in line and not line.lstrip().startswith("#")
    )
    if not existing.get("MFA_ENCRYPTION_KEY", "").strip():
        answer = (
            input(
                "Missing encryption key. Generate a NEW local key? Only use if no encrypted data must be recovered [y/N]: "
            )
            .strip()
            .lower()
        )
        if answer != "y":
            raise SystemExit(
                "No settings saved. Restore the existing encryption key before enabling mail."
            )
        from cryptography.fernet import Fernet

        values["MFA_ENCRYPTION_KEY"] = Fernet.generate_key().decode()
    found = set()
    result = []
    for line in lines:
        key = (
            line.split("=", 1)[0]
            if "=" in line and not line.lstrip().startswith("#")
            else ""
        )
        if key in values:
            if key not in found:
                result.append(key + "=" + values[key])
                found.add(key)
        else:
            result.append(line)
    result.extend(
        key + "=" + value for key, value in values.items() if key not in found
    )
    fd, temp = tempfile.mkstemp(prefix=".smtp-", dir=ROOT)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write("\n".join(result) + "\n")
        os.replace(temp, path)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)
    print(
        "Saved SMTP settings locally. No email sent. Restart the local API and mail worker to load changes."
    )
    print(
        "For Docker local: powershell -File scripts/docker-local.ps1 up -d --no-deps --force-recreate api worker"
    )


if __name__ == "__main__":
    configure()
