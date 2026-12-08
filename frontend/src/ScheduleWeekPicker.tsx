import { CalendarWeekField } from "./CalendarField";
import { dayKey } from "./time";
import type { Period } from "./types";

export function ScheduleWeekPicker({
  period,
  periods,
  onSelect,
}: {
  period: Period;
  periods: Period[];
  onSelect: (id: string) => void;
}) {
  const ids = new Map(periods.map((item) => [dayKey(item.start_at), item.id]));
  return (
    <div className="sw-week-picker">
      <CalendarWeekField
        value={dayKey(period.start_at)}
        weeks={new Set(ids.keys())}
        onChange={(start) => {
          const id = ids.get(start);
          if (id) onSelect(id);
        }}
      />
    </div>
  );
}
