from test_domain_solver_ai import simple_snapshot
from scripts.independent_validator import evaluate


def test_independent_evaluator_detects_tampered_solver_output():
    snap = simple_snapshot()
    a = {"employee_id": "e", "shift_id": "s", "requirement_id": "r"}
    assert evaluate(snap, [a]) == {"valid": True, "violations": [], "missing": 1}
    assert not evaluate(snap, [a, a])["valid"]
    snap["employees"][0]["weekly_minutes"] = 120
    assert "weekly cap" in evaluate(snap, [a])["violations"]
    snap["employees"][0]["availability"] = []
    assert "availability" in evaluate(snap, [a])["violations"]
    snap["employees"][0]["skills"] = {}
    assert "skill" in evaluate(snap, [a])["violations"]
