"""Reproducible synthetic solver benchmark; no claim about real users."""

import copy
import json
import platform
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.app.optimizer import solve
from backend.app.domain import validate, minutes
from scripts.independent_validator import evaluate


def scenario(n):
    start = datetime(2030, 1, 7, tzinfo=timezone.utc)
    employees = [
        {
            "id": f"e{i}",
            "active": True,
            "skills": {f"k{i % 3}": 2},
            "availability": [
                {
                    "start_at": start.isoformat(),
                    "end_at": (start + timedelta(days=8)).isoformat(),
                }
            ],
            "weekly_minutes": 2400,
            "target_minutes": 1440,
            "preferences": [],
        }
        for i in range(n)
    ]
    shifts = []
    for d in range(7):
        for h in (0, 6, 12):
            sid = f"d{d}h{h}"
            shifts.append(
                {
                    "id": sid,
                    "start_at": (start + timedelta(days=d, hours=h)).isoformat(),
                    "end_at": (start + timedelta(days=d, hours=h + 4)).isoformat(),
                    "requirements": [
                        {
                            "id": f"{sid}k{k}",
                            "label": f"k{k}",
                            "headcount": max(1, n // 12),
                            "skills": {f"k{k}": 1},
                        }
                        for k in range(3)
                    ],
                }
            )
    return {
        "employees": employees,
        "shifts": shifts,
        "base": [],
        "locked": [],
        "daily_minutes": 480,
        "rest_minutes": 480,
        "diagnostic": True,
    }


def greedy(snapshot):
    output = []
    for shift in snapshot["shifts"]:
        for req in shift["requirements"]:
            for _ in range(req["headcount"]):
                for emp in snapshot["employees"]:
                    candidate = {
                        "employee_id": emp["id"],
                        "shift_id": shift["id"],
                        "requirement_id": req["id"],
                    }
                    if validate(snapshot, output + [candidate])["valid"]:
                        output.append(candidate)
                        break
    return output


def metrics(snap, output):
    checked = validate(snap, output)
    independent = evaluate(snap, output)
    if independent["valid"] != checked["valid"] or independent["missing"] != sum(
        x["missing"] for x in checked["shortage"]
    ):
        raise RuntimeError("Shared and independent evaluator disagree")
    shifts = {s["id"]: s for s in snap["shifts"]}
    loads = {e["id"]: 0 for e in snap["employees"]}
    for a in output:
        s = shifts[a["shift_id"]]
        loads[a["employee_id"]] += minutes(s["start_at"], s["end_at"])
    return {
        "hard_valid": independent["valid"],
        "assigned": len(output),
        "missing": sum(x["missing"] for x in checked["shortage"]),
        "load_spread_minutes": max(loads.values()) - min(loads.values()),
    }


def main():
    rows = []
    for n in (12, 24, 48):
        snap = scenario(n)
        started = time.monotonic()
        baseline = greedy(snap)
        rows.append(
            {
                "employees": n,
                "method": "greedy",
                "seconds": time.monotonic() - started,
                **metrics(snap, baseline),
            }
        )
        result = solve(copy.deepcopy(snap), 5)
        rows.append(
            {
                "employees": n,
                "method": "cp-sat",
                "status": result["solver_status"],
                "seconds": result["seconds"],
                **metrics(snap, result["assignments"]),
            }
        )
    path = Path("docs/verification/benchmark.json")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {
                "synthetic": True,
                "seed": 42,
                "workers": 1,
                "timeout_seconds": 5,
                "python": sys.version.split()[0],
                "platform": platform.platform(),
                "results": rows,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf8",
    )
    print(json.dumps(rows, indent=2))


if __name__ == "__main__":
    main()
