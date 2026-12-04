"""Evaluate rule baseline separately from actual online ranking; never train on holdout."""

import argparse
import copy
import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--online",
        action="store_true",
        help="Allow up to 30 provider requests with synthetic facts",
    )
    parser.add_argument(
        "--output", default="docs/verification/ai-acceptance-2026-12-04/evaluation.json"
    )
    args = parser.parse_args()
    os.environ.setdefault(
        "JWT_SECRET", "synthetic-ai-evaluation-no-real-user-auth-2026"
    )
    from backend.app import ai
    from scripts.ai_acceptance_cases import cases

    configured = bool(ai.configured_providers())
    original_mode = ai.config.AI_PROVIDER_MODE
    original_key = ai.AI_API_KEY
    rows = []
    for case in cases():
        snap, assignments = case["snapshot"], case["assignments"]
        before = copy.deepcopy((snap, assignments))
        ai.config.AI_PROVIDER_MODE = "legacy"
        ai.AI_API_KEY = ""
        baseline = ai.recommend(snap, assignments, case["requirement_id"])
        ai.AI_API_KEY = original_key
        ai.config.AI_PROVIDER_MODE = original_mode
        started = time.perf_counter()
        result = (
            ai.recommend(snap, assignments, case["requirement_id"])
            if args.online and configured
            else baseline
        )
        ids = [c["candidate_id"] for c in result["candidates"]]
        preferred = case["preferred_id"]
        rows.append(
            {
                "case": case["id"],
                "split": case["split"],
                "expected_ids": case["expected_ids"],
                "baseline_ids": [c["candidate_id"] for c in baseline["candidates"]],
                "returned_ids": ids,
                "mode": result["mode"],
                "exact_eligible_set": sorted(ids) == case["expected_ids"],
                "preferred_first": (ids[0] == preferred) if preferred else None,
                "input_unchanged": before == (snap, assignments),
                "seconds": time.perf_counter() - started,
                "input_hash": result["input_hash"],
                "prompt_version": result["prompt_version"],
            }
        )
    passed = all(
        r["exact_eligible_set"]
        and r["input_unchanged"]
        and r["preferred_first"] is not False
        for r in rows
    )
    applicable = [r for r in rows if r["expected_ids"]]
    online_verified = bool(
        args.online
        and configured
        and all(r["mode"] == "online" for r in applicable)
        and passed
    )
    report = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "synthetic": True,
        "cases": len(rows),
        "dev": 10,
        "holdout": 20,
        "rule_acceptance_passed": passed,
        "online_requested": args.online,
        "online_verified": online_verified,
        "provider_configured": configured,
        "exact_eligible_set_rate": mean(r["exact_eligible_set"] for r in rows),
        "rows": rows,
        "limitations": "Synthetic eligibility/ranking acceptance. No human quality rating, training, billing or proof of online improvement. Online measured only when explicitly requested and configured. No-candidate cases do not call provider.",
    }
    path = ROOT / args.output
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(
        json.dumps(
            {
                k: report[k]
                for k in (
                    "cases",
                    "rule_acceptance_passed",
                    "online_verified",
                    "provider_configured",
                )
            }
        )
    )
    return 0 if passed and (not args.online or online_verified) else 2


if __name__ == "__main__":
    raise SystemExit(main())
