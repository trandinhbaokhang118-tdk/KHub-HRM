import { CalendarWeekField } from "./CalendarField";
import { weekLabel } from "./schedule-week";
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
  const value = dayKey(period.start_at);
  const weeks = new Map(
    periods.map((item) => {
      const start = dayKey(item.start_at);
      return [
        start,
        { label: weekLabel(start), select: () => onSelect(item.id) },
      ];
    }),
  );
  return (
    <div className="sw-week-picker">
      <CalendarWeekField value={value} text={weekLabel(value)} weeks={weeks} />
    </div>
  );
}
