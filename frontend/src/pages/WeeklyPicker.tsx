import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { weekLabel } from "../schedule-week";
import { monday, addDay } from "./weekly-dates";
export function WeeklyPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [month, setMonth] = useState(value.slice(0, 7) + "-01");
  const start = monday(month);
  function move(n: number) {
    const d = new Date(month + "T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(d.toISOString().slice(0, 10));
  }
  return (
    <div
      className="weekly-picker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label="Chọn tuần chấm công"
        aria-expanded={open}
        onClick={() => {
          setMonth(value.slice(0, 7) + "-01");
          setOpen(!open);
        }}
      >
        {weekLabel(value)}
        <CalendarDays size={17} />
      </button>
      {open && (
        <div className="weekly-options">
          <div className="weekly-nav">
            <button
              type="button"
              aria-label="Tháng trước"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <strong>
              Tháng {Number(month.slice(5, 7))}/{month.slice(0, 4)}
            </strong>
            <button
              type="button"
              aria-label="Tháng sau"
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          {Array.from({ length: 6 }, (_, i) => addDay(start, i * 7)).map(
            (day) => (
              <button
                type="button"
                key={day}
                aria-pressed={day === value}
                onClick={() => {
                  onChange(day);
                  setOpen(false);
                }}
              >
                <span>{weekLabel(day)}</span>
                <small>
                  {day.slice(8)}/{day.slice(5, 7)} — {addDay(day, 6).slice(8)}/
                  {addDay(day, 6).slice(5, 7)}
                </small>
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
