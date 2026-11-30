"""Verify saved evaluation inputs/results without rerunning the optimizer."""

import argparse
import hashlib
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "directory", nargs="?", default="docs/verification/evaluation-2026-11-09"
    )
    args = parser.parse_args()
    root = Path(args.directory)
    data = json.loads((root / "results.json").read_text(encoding="utf-8"))
    cases = {item["case"]: item for item in data["manifest"]}
    if len(cases) != len(data["manifest"]):
        raise SystemExit("Duplicate case identifiers")
    for case, item in cases.items():
        raw = (root / f"{case}.json").read_bytes()
        if hashlib.sha256(raw).hexdigest() != item["sha256"]:
            raise SystemExit(f"Input checksum mismatch: {case}")
    seen = set()
    for row in data["results"]:
        key = (row["case"], row["method"], row["repeat"])
        if key in seen or row["case"] not in cases or not row["hard_valid"]:
            raise SystemExit("Duplicate/missing/invalid evaluation record")
        if row["split"] != cases[row["case"]]["split"]:
            raise SystemExit("Split mismatch")
        seen.add(key)
    expected = {
        (case, method, repeat)
        for case in cases
        for method in ("greedy", "cp-sat")
        for repeat in range(data["protocol"]["repeats"])
    }
    if seen != expected:
        raise SystemExit("Incomplete run matrix")
    seeds = data["protocol"]["seeds"]
    if set(seeds["dev"]) & set(seeds["holdout"]):
        raise SystemExit("Dev/holdout seeds overlap")
    print(
        json.dumps(
            {
                "cases": len(cases),
                "runs": len(seen),
                "checksums": "verified",
                "matrix": "complete",
                "all_hard_valid": True,
            }
        )
    )


if __name__ == "__main__":
    main()
