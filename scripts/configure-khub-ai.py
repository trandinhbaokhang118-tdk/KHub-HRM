"""Interactive local provider setup; never echo keys or copy unrelated secrets."""

import argparse
import getpass
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=["native", "docker"], default="docker")
    parser.add_argument(
        "--smoke",
        action="store_true",
        help="Make up to three synthetic requests per configured provider after saving",
    )
    parser.add_argument(
        "--dual", action="store_true", help="Configure Gemini primary and Groq backup"
    )
    args = parser.parse_args()
    target = ROOT / (".env.docker" if args.target == "docker" else ".env")
    if not target.is_file():
        raise SystemExit(
            "Create the existing environment file first; this helper never invents DB settings."
        )
    ignored = subprocess.run(["git", "check-ignore", "-q", str(target)], cwd=ROOT)
    if ignored.returncode != 0:
        raise SystemExit(
            "Refusing to write credentials into a file not ignored by Git."
        )
    if args.dual:
        values = {"AI_PROVIDER_MODE": "gemini_groq"}
        for name in ("GEMINI", "GROQ"):
            default_model = (
                "gemini-3.5-flash-lite" if name == "GEMINI" else "openai/gpt-oss-20b"
            )
            model = (
                input(name + " model ID [" + default_model + "]: ").strip()
                or default_model
            )
            key = getpass.getpass(name + " API key (hidden): ").strip()
            if not re.fullmatch(r"[A-Za-z0-9_./:@+\-]{1,200}", model):
                raise SystemExit("Invalid model identifier; nothing saved.")
            if not key or any(
                c.isspace() or ord(c) < 32 or c in chr(34) + chr(39) + "$#" for c in key
            ):
                raise SystemExit("Invalid key; nothing saved.")
            values[name + "_MODEL"] = model
            values[name + "_API_KEY"] = key
    else:
        base = (
            input("Provider base URL (HTTPS, including /v1 if required): ")
            .strip()
            .rstrip("/")
        )
        parsed = urlsplit(base)
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.username
            or parsed.password
            or parsed.query
            or parsed.fragment
            or any(c.isspace() for c in base)
            or parsed.path.endswith("/chat/completions")
        ):
            raise SystemExit(
                "Use an HTTPS base URL, not the chat/completions endpoint or embedded credentials."
            )
        model = input("Provider model identifier: ").strip()
        key = getpass.getpass("API key (hidden, never paste in chat): ").strip()
        if not re.fullmatch(r"[A-Za-z0-9_./:@+\-]{1,200}", model):
            raise SystemExit("Invalid model identifier.")
        if not key or any(
            c.isspace() or ord(c) < 32 or c in chr(34) + chr(39) + "$#" for c in key
        ):
            raise SystemExit(
                "Unsupported key characters; use provider-issued key without quotes."
            )
        values = {
            "AI_PROVIDER_MODE": "legacy",
            "AI_BASE_URL": base,
            "AI_MODEL": model,
            "AI_API_KEY": key,
        }
    text = target.read_text(encoding="utf-8-sig")
    for name, value in values.items():
        # Single quotes preserve literal dotenv values. Provider values are not shell code.
        line = name + "=" + chr(39) + value + chr(39)
        pattern = r"(?m)^" + name + r"=.*$"
        if re.search(pattern, text):
            text = re.sub(pattern, lambda match: line, text)
        else:
            text = text.rstrip() + "\n" + line + "\n"
    with target.open("w", encoding="utf-8", newline="") as handle:
        handle.write(text)
    if os.name != "nt":
        target.chmod(0o600)
    print("Saved AI settings to the ignored environment file. No service restarted.")
    if args.smoke:
        env = dict(os.environ, **values)
        smoke_failed = False
        for provider in ["gemini", "groq"] if args.dual else ["auto"]:
            result = subprocess.call(
                [
                    sys.executable,
                    str(ROOT / "scripts/smoke_ai.py"),
                    "--online",
                    "--provider",
                    provider,
                    "--output",
                    "docs/verification/ai-smoke-" + provider + ".json",
                ],
                cwd=ROOT,
                env=env,
            )
            if result:
                smoke_failed = True
        return 1 if smoke_failed else 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
