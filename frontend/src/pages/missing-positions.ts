import type { Schedule, Shift } from "../types";

export function missingPositions(shifts: Shift[], schedule?: Schedule) {
  const assigned = new Map<string, number>();
  for (const { requirement_id: id } of schedule?.assignments ?? []) {
    assigned.set(id, (assigned.get(id) ?? 0) + 1);
  }
  let missing = 0;
  for (const shift of shifts) {
    for (const req of shift.requirements) {
      const needed = schedule?.staffing_overrides?.[req.id] ?? req.headcount;
      missing += Math.max(0, needed - (assigned.get(req.id) ?? 0));
    }
  }
  return missing;
}
