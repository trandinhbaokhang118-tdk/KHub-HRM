import { CalendarWeekField } from "../CalendarField";

export function WeeklyPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (day: string) => void;
}) {
  return (
    <div className="weekly-picker">
      <CalendarWeekField
        label="Chọn tuần chấm công"
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
