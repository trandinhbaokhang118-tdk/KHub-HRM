import time
from collections import defaultdict
from ortools.sat.python import cp_model
from .domain import eligibility, compatible, buckets, dt, minutes, validate


def week_minutes(snapshot, interval):
    start, end = dt(interval["start_at"]), dt(interval["end_at"])
    if "period_start_at" in snapshot:
        start = max(start, dt(snapshot["period_start_at"]))
        end = min(end, dt(snapshot["period_end_at"]))
    return max(0, minutes(start, end))


def registered_minutes(snapshot, intervals):
    start, end = dt(snapshot["period_start_at"]), dt(snapshot["period_end_at"])
    cursor, total = start, 0
    for interval in sorted(intervals, key=lambda item: dt(item["start_at"])):
        left = max(cursor, dt(interval["start_at"]))
        right = min(end, dt(interval["end_at"]))
        if left < right:
            total += minutes(left, right)
            cursor = right
    return total


def staffing_review(snapshot, proposed=None):
    if "period_start_at" not in snapshot:
        return {}
    shifts = {shift["id"]: shift for shift in snapshot["shifts"]}
    current = snapshot.get("current_assignments", snapshot.get("locked", []))

    def assigned_minutes(assignments):
        totals = defaultdict(int)
        for assignment in snapshot.get("base", []):
            totals[assignment["employee_id"]] += week_minutes(snapshot, assignment)
        for assignment in assignments:
            shift = shifts[assignment["shift_id"]]
            totals[assignment["employee_id"]] += week_minutes(snapshot, shift)
        return totals

    before = assigned_minutes(current)
    after = assigned_minutes(proposed) if proposed is not None else None
    return {
        "current_shortage": validate(snapshot, current)["shortage"],
        "employee_hours": [
            {
                "employee_id": employee["id"],
                "target_minutes": employee["target_minutes"],
                "registered_minutes": registered_minutes(
                    snapshot, employee["availability"]
                ),
                "current_minutes": before[employee["id"]],
                "proposed_minutes": after[employee["id"]]
                if after is not None
                else None,
            }
            for employee in snapshot["employees"]
            if employee["active"]
        ],
    }


def solve(snapshot, timeout=10):
    started = time.monotonic()
    model = cp_model.CpModel()
    emps = {e["id"]: e for e in snapshot["employees"]}
    shifts = snapshot["shifts"]
    req_map = {r["id"]: (s, r) for s in shifts for r in s["requirements"]}
    variables, per_shift, per_emp, records = (
        {},
        defaultdict(list),
        defaultdict(list),
        {},
    )
    for emp in emps.values():
        for shift in shifts:
            base = [
                b for b in snapshot.get("base", []) if b["employee_id"] == emp["id"]
            ]
            if any(not compatible(shift, b, snapshot["rest_minutes"]) for b in base):
                continue
            for req in shift["requirements"]:
                if eligibility(emp, shift, req):
                    continue
                key = (emp["id"], req["id"])
                x = model.new_bool_var(":".join(key))
                variables[key] = x
                records[key] = {
                    "employee_id": emp["id"],
                    "shift_id": shift["id"],
                    "requirement_id": req["id"],
                }
                per_shift[(emp["id"], shift["id"])].append(x)
                per_emp[emp["id"]].append((shift, x))
    for xs in per_shift.values():
        model.add(sum(xs) <= 1)
    slack = []
    for rid, (_, req) in req_map.items():
        total = sum(x for (eid, r), x in variables.items() if r == rid)
        if snapshot.get("diagnostic"):
            u = model.new_int_var(0, req["headcount"], "shortage:" + rid)
            model.add(total + u == req["headcount"])
            slack.append(u)
        else:
            model.add(total == req["headcount"])
    for lock in snapshot.get("locked", []):
        key = (lock["employee_id"], lock["requirement_id"])
        if key not in variables:
            return {
                **staffing_review(snapshot),
                "solver_status": "INFEASIBLE",
                "assignments": [],
                "message": "Phân công khóa không còn hợp lệ.",
                "seconds": time.monotonic() - started,
            }
        model.add(variables[key] == 1)
    normalized = []
    deficits = []
    preferences = []
    for eid, emp in emps.items():
        values = per_emp[eid]
        for i, (a, x) in enumerate(values):
            for b, y in values[i + 1 :]:
                if a["id"] != b["id"] and not compatible(
                    a, b, snapshot["rest_minutes"]
                ):
                    model.add(x + y <= 1)
        base = [b for b in snapshot.get("base", []) if b["employee_id"] == eid]
        for weekly in [False, True]:
            new_buckets = defaultdict(list)
            old_buckets = defaultdict(int)
            for shift, x in values:
                for key, duration in buckets(shift, weekly).items():
                    new_buckets[key].append(duration * x)
            for b in base:
                for key, duration in buckets(b, weekly).items():
                    old_buckets[key] += duration
            limit = emp["weekly_minutes"] if weekly else snapshot["daily_minutes"]
            for key in set(new_buckets) | set(old_buckets):
                model.add(sum(new_buckets[key]) + old_buckets[key] <= limit)
        if values:
            limit = emp["weekly_minutes"] if "period_start_at" in snapshot else 100800
            load = model.new_int_var(0, limit, "load:" + eid)
            carried = (
                sum(week_minutes(snapshot, item) for item in base)
                if "period_start_at" in snapshot
                else 0
            )
            model.add(
                load
                == carried
                + sum(week_minutes(snapshot, shift) * x for shift, x in values)
            )
            target = emp["target_minutes"]
            deficit = model.new_int_var(0, target, "deficit:" + eid)
            model.add_max_equality(deficit, [0, target - load])
            deficits.append(deficit)
            ratio = model.new_int_var(0, 2000000, "ratio:" + eid)
            model.add_division_equality(ratio, load * 1000, target)
            normalized.append(ratio)
            preferences.extend(
                x for shift, x in values if shift["id"] in emp.get("preferences", [])
            )
    fairness = 0
    if normalized:
        high, low = (
            model.new_int_var(0, 2000000, "high"),
            model.new_int_var(0, 2000000, "low"),
        )
        model.add_max_equality(high, normalized)
        model.add_min_equality(low, normalized)
        fairness = high - low
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = timeout
    solver.parameters.num_search_workers = 1
    solver.parameters.random_seed = 42
    if slack:
        model.minimize(sum(slack))
        status = solver.solve(model)
        if status not in [cp_model.OPTIMAL, cp_model.FEASIBLE]:
            return {
                **staffing_review(snapshot),
                "solver_status": solver.status_name(status),
                "assignments": [],
                "seconds": time.monotonic() - started,
            }
        best_shortage = sum(solver.value(u) for u in slack)
        first_status = solver.status_name(status)
        first_assignments = [
            dict(
                records[key],
                locked=any(
                    locked_item["employee_id"] == key[0]
                    and locked_item["requirement_id"] == key[1]
                    for locked_item in snapshot.get("locked", [])
                ),
            )
            for key, x in variables.items()
            if solver.value(x)
        ]
        model.add(sum(slack) == best_shortage)
        remaining = timeout - (time.monotonic() - started)
        if remaining < 0.1:
            return {
                "solver_status": "FEASIBLE",
                **staffing_review(snapshot, first_assignments),
                "coverage_status": first_status,
                "assignments": first_assignments,
                "validation": validate(snapshot, first_assignments),
                "seconds": time.monotonic() - started,
            }
        solver.parameters.max_time_in_seconds = remaining
    tie_break_weight = len(variables) + 1
    model.minimize(
        (sum(deficits) * 2_000_001 + fairness) * tie_break_weight - sum(preferences)
    )
    status = solver.solve(model)
    if status not in [cp_model.OPTIMAL, cp_model.FEASIBLE]:
        if slack:
            return {
                "solver_status": "FEASIBLE",
                **staffing_review(snapshot, first_assignments),
                "coverage_status": first_status,
                "assignments": first_assignments,
                "validation": validate(snapshot, first_assignments),
                "seconds": time.monotonic() - started,
            }
        return {
            **staffing_review(snapshot),
            "solver_status": solver.status_name(status),
            "assignments": [],
            "seconds": time.monotonic() - started,
        }
    output = [
        dict(
            records[key],
            locked=any(
                locked_item["employee_id"] == key[0]
                and locked_item["requirement_id"] == key[1]
                for locked_item in snapshot.get("locked", [])
            ),
        )
        for key, x in variables.items()
        if solver.value(x)
    ]
    checked = validate(snapshot, output)
    if not checked["valid"]:
        return {
            "solver_status": "MODEL_INVALID",
            "assignments": [],
            "validation": checked,
            "seconds": time.monotonic() - started,
        }
    return {
        "solver_status": solver.status_name(status)
        if not slack or first_status == "OPTIMAL"
        else "FEASIBLE",
        **staffing_review(snapshot, output),
        "coverage_status": first_status if slack else "strict",
        "assignments": output,
        "validation": checked,
        "objective": solver.objective_value,
        "best_bound": solver.best_objective_bound,
        "seconds": time.monotonic() - started,
        "config": {"seed": 42, "workers": 1, "timeout": timeout},
    }
