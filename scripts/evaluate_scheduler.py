"""Frozen synthetic dev/holdout evaluation; never represents a real survey."""

import argparse
import copy
import hashlib
import json
import platform
import random
import statistics
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.benchmark import scenario, greedy, metrics
from backend.app.optimizer import solve

SEEDS = {"dev": [101], "holdout": [901, 902]}
VARIANTS = ["balanced", "limited_availability", "skill_shortage", "overnight"]


def dataset(size, variant, seed):
    snap = scenario(size)
    rng = random.Random(seed)
    if variant == "limited_availability":
        for employee in snap["employees"]:
            shifts = [s for s in snap["shifts"] if rng.random() > 0.35]
            employee["availability"] = [
                {"start_at": s["start_at"], "end_at": s["end_at"]} for s in shifts
            ]
    elif variant == "skill_shortage":
        for employee in snap["employees"]:
            if "k2" in employee["skills"]:
                employee["skills"] = {"k0": 2}
    elif variant == "overnight":
        for shift in snap["shifts"]:
            start = datetime.fromisoformat(shift["start_at"]) + timedelta(hours=15)
            shift["start_at"] = start.isoformat()
            shift["end_at"] = (start + timedelta(hours=4)).isoformat()
        # Availability spans the shifted last overnight shift as well.
        for employee in snap["employees"]:
            employee["availability"][0]["end_at"] = "2030-01-16T00:00:00+00:00"
    for employee in snap["employees"]:
        employee["preferences"] = [
            s["id"] for s in snap["shifts"] if rng.random() < 0.2
        ]
    return snap


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="docs/verification/evaluation-2026-11-09")
    parser.add_argument("--sizes", type=int, nargs="+", default=[12, 24])
    parser.add_argument("--repeats", type=int, default=3)
    parser.add_argument("--timeout", type=float, default=3)
    args = parser.parse_args()
    if args.repeats < 2 or args.timeout <= 0 or min(args.sizes) < 3:
        parser.error("Need >=2 repeats, positive timeout, size>=3")
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    manifest, results = [], []
    for split, seeds in SEEDS.items():
        for seed in seeds:
            for size in args.sizes:
                for variant in VARIANTS:
                    case_id = f"{split}-{seed}-{size}-{variant}"
                    snap = dataset(size, variant, seed)
                    raw = json.dumps(
                        snap, sort_keys=True, separators=(",", ":")
                    ).encode()
                    digest = hashlib.sha256(raw).hexdigest()
                    (output / f"{case_id}.json").write_bytes(raw)
                    manifest.append(
                        dict(case=case_id, split=split, seed=seed, sha256=digest)
                    )
                    for repeat in range(args.repeats):
                        for method in ["greedy", "cp-sat"]:
                            started = time.perf_counter()
                            result = (
                                solve(copy.deepcopy(snap), args.timeout)
                                if method == "cp-sat"
                                else {
                                    "assignments": greedy(snap),
                                    "solver_status": "BASELINE",
                                }
                            )
                            measured = time.perf_counter() - started
                            checked = metrics(snap, result["assignments"])
                            if not checked["hard_valid"]:
                                raise RuntimeError(
                                    f"Invalid schedule: {case_id}/{method}"
                                )
                            results.append(
                                dict(
                                    case=case_id,
                                    split=split,
                                    method=method,
                                    repeat=repeat,
                                    wall_seconds=measured,
                                    solver_status=result["solver_status"],
                                    objective=result.get("objective"),
                                    best_bound=result.get("best_bound"),
                                    **checked,
                                )
                            )
                    print(case_id, "verified", flush=True)
    summaries = []
    for split in SEEDS:
        for method in ["greedy", "cp-sat"]:
            rows = [r for r in results if r["split"] == split and r["method"] == method]
            summaries.append(
                dict(
                    split=split,
                    method=method,
                    runs=len(rows),
                    hard_valid=all(r["hard_valid"] for r in rows),
                    median_wall_seconds=statistics.median(
                        r["wall_seconds"] for r in rows
                    ),
                    mean_missing=statistics.mean(r["missing"] for r in rows),
                    mean_load_spread_minutes=statistics.mean(
                        r["load_spread_minutes"] for r in rows
                    ),
                )
            )
    report = dict(
        synthetic=True,
        created_at=datetime.now(timezone.utc).isoformat(),
        python=sys.version.split()[0],
        platform=platform.platform(),
        protocol=dict(
            seeds=SEEDS,
            variants=VARIANTS,
            sizes=args.sizes,
            repeats=args.repeats,
            solver_seed=42,
            workers=1,
            timeout_seconds=args.timeout,
            holdout="Fixed before execution; no tuning in this run",
            fairness="Load spread, not proof of fairness across employees with unequal availability",
            ai_online=False,
        ),
        manifest=manifest,
        results=results,
        summary=summaries,
    )
    (output / "results.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(summaries, indent=2))


if __name__ == "__main__":
    main()
