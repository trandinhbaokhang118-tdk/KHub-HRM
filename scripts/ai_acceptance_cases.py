"""Thirty synthetic, explicitly labelled cases; no employee data or training claims."""

from copy import deepcopy


def cases():
    base = {
        "employees": [
            {
                "id": f"e{i}",
                "active": True,
                "skills": {"service": 2},
                "availability": [
                    {
                        "start_at": "2030-01-07T00:00:00Z",
                        "end_at": "2030-01-09T00:00:00Z",
                    }
                ],
                "weekly_minutes": 2400,
                "target_minutes": 1200,
                "preferences": [],
            }
            for i in range(3)
        ],
        "shifts": [
            {
                "id": "s",
                "start_at": "2030-01-07T01:00:00Z",
                "end_at": "2030-01-07T05:00:00Z",
                "requirements": [
                    {
                        "id": "r",
                        "label": "Service",
                        "headcount": 1,
                        "skills": {"service": 1},
                    }
                ],
            }
        ],
        "base": [],
        "locked": [],
        "daily_minutes": 480,
        "rest_minutes": 60,
    }
    for variant in range(3):
        for kind in (
            "all_valid",
            "skill",
            "availability",
            "inactive",
            "leave",
            "weekly",
            "daily",
            "rest",
            "preferred",
            "full",
        ):
            snap = deepcopy(base)
            emp = snap["employees"][variant]
            expected = {"e0", "e1", "e2"}
            assignments = []
            preferred = None
            if kind == "skill":
                emp["skills"] = {}
            elif kind == "availability":
                emp["availability"][0]["end_at"] = "2030-01-07T04:59:00Z"
            elif kind == "inactive":
                emp["active"] = False
            elif kind == "leave":
                emp["leave"] = [
                    {
                        "start_at": "2030-01-07T02:00:00Z",
                        "end_at": "2030-01-07T03:00:00Z",
                    }
                ]
            elif kind == "weekly":
                emp["weekly_minutes"] = 239
            elif kind == "daily":
                snap["daily_minutes"] = 239
                expected = set()
            elif kind == "rest":
                snap["base"] = [
                    {
                        "employee_id": emp["id"],
                        "start_at": "2030-01-07T00:00:00Z",
                        "end_at": "2030-01-07T00:30:00Z",
                    }
                ]
            elif kind == "preferred":
                emp["preferences"] = ["s"]
                preferred = emp["id"]
            elif kind == "full":
                assignments = [
                    {"employee_id": emp["id"], "shift_id": "s", "requirement_id": "r"}
                ]
                expected = set()
            if kind in {"skill", "availability", "inactive", "leave", "weekly", "rest"}:
                expected.remove(emp["id"])
            yield {
                "id": f"{kind}-{variant}",
                "split": "dev" if variant == 0 else "holdout",
                "snapshot": snap,
                "assignments": assignments,
                "requirement_id": "r",
                "expected_ids": sorted(expected),
                "preferred_id": preferred,
            }
