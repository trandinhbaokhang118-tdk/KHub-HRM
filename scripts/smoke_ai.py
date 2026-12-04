"""Explicit online smoke with synthetic inputs; never logs API credentials."""

import argparse
import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--online", action="store_true", help="Allow up to three provider requests"
    )
    parser.add_argument("--output", default="docs/verification/ai-online-smoke.json")
    parser.add_argument(
        "--provider", choices=["auto", "gemini", "groq"], default="auto"
    )
    args = parser.parse_args()
    # Use the operator's process environment, not secrets copied into arguments/artifacts.
    dual = os.getenv("AI_PROVIDER_MODE") == "gemini_groq"
    required = (
        ("GEMINI_API_KEY", "GEMINI_MODEL", "GROQ_API_KEY", "GROQ_MODEL")
        if dual
        else ("AI_BASE_URL", "AI_API_KEY", "AI_MODEL")
    )
    missing = [name for name in required if not os.getenv(name)]
    if missing:
        print(
            json.dumps(
                {
                    "status": "not_configured",
                    "missing_names": missing,
                    "online_verified": False,
                }
            )
        )
        return 2
    address = urlsplit(
        "https://generativelanguage.googleapis.com"
        if dual
        else os.environ["AI_BASE_URL"]
    )
    if address.scheme != "https" or address.username or address.password:
        raise SystemExit(
            "Online smoke requires an HTTPS provider URL without embedded credentials"
        )
    if not args.online:
        print(
            json.dumps(
                {"status": "configuration_present_not_called", "online_verified": False}
            )
        )
        return 0
    # Config also requires JWT_SECRET; use an ephemeral synthetic-only value if absent.
    os.environ.setdefault(
        "JWT_SECRET", "synthetic-ai-smoke-no-user-authentication-2026"
    )
    from scripts.benchmark import scenario
    from backend.app import ai

    if args.provider != "auto":
        if not dual:
            raise SystemExit("Named provider smoke requires gemini_groq mode")
        if args.provider == "gemini":
            ai.config.GROQ_API_KEY = ""
        else:
            ai.config.GEMINI_API_KEY = ""
    from backend.app.ai import recommend
    from backend.app.domain import validate

    snap = scenario(12)
    rows = []
    for shift in snap["shifts"][:3]:
        rid = shift["requirements"][0]["id"]
        before = json.dumps(snap, sort_keys=True)
        started = time.perf_counter()
        result = recommend(snap, [], rid)
        valid = all(
            validate(
                snap,
                [
                    dict(
                        employee_id=c["candidate_id"],
                        shift_id=shift["id"],
                        requirement_id=rid,
                    )
                ],
            )["valid"]
            for c in result["candidates"]
        )
        unchanged = before == json.dumps(snap, sort_keys=True)
        rows.append(
            dict(
                mode=result["mode"],
                provider=result.get("provider"),
                seconds=time.perf_counter() - started,
                candidate_count=len(result["candidates"]),
                hard_valid=valid,
                input_unchanged=unchanged,
                prompt_version=result["prompt_version"],
            )
        )
    passed = all(
        r["mode"] == "online"
        and r["hard_valid"]
        and r["input_unchanged"]
        and r["candidate_count"] > 0
        for r in rows
    )
    target = Path(args.output)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(
        json.dumps(
            dict(
                created_at=datetime.now(timezone.utc).isoformat(),
                synthetic=True,
                online_verified=passed,
                rows=rows,
                limitation="Connectivity/contract smoke, not human quality rating or provider billing evaluation",
            ),
            indent=2,
        ),
        encoding="utf-8",
    )
    print(
        json.dumps(
            {"online_verified": passed, "requests": len(rows), "artifact": str(target)}
        )
    )
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
