import { CalendarField } from "./CalendarField";
import { CalendarEventMark } from "./CalendarEventMark";
import { calendarEvent } from "./calendar-events";
import { useState } from "react";
import { dayKey } from "./time";
import "./leave-day-picker.css";
export function LeaveDayPicker() {
  const today = dayKey(new Date().toISOString());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [mode, setMode] = useState("days");
  const [days, setDays] = useState<string[]>([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const first = new Date(month + "-01T00:00:00+07:00");
  const count = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(5)),
    0,
  ).getDate();
  const offset = (new Date(first.getTime() + 7 * 3600000).getUTCDay() + 6) % 7;
  const next = (day: string) =>
    dayKey(
      new Date(Date.parse(day + "T00:00:00+07:00") + 86400000).toISOString(),
    );
  const selected =
    mode === "days"
      ? days.map((d) => ({
          start_at: d + "T00:00:00+07:00",
          end_at: next(d) + "T00:00:00+07:00",
        }))
      : start && end
        ? [
            {
              start_at: start + "T00:00:00+07:00",
              end_at: next(end) + "T00:00:00+07:00",
            },
          ]
        : [];
  return (
    <div className="leave-day-picker">
      <div className="leave-picker-modes">
        <button
          type="button"
          aria-pressed={mode === "days"}
          onClick={() => {
            setMode("days");
            setStart("");
            setEnd("");
          }}
        >
          Nhiều ngày rời rạc
        </button>
        <button
          type="button"
          aria-pressed={mode === "range"}
          onClick={() => {
            setMode("range");
            setDays([]);
          }}
        >
          Nghỉ thay kỳ dài
        </button>
      </div>
      <label>
        Tháng{" "}
        <CalendarField
          type="month"
          value={month}
          required
          onChange={(e) => {
            if (e.target.value) setMonth(e.target.value);
          }}
        />
      </label>
      <p>
        {mode === "days"
          ? "Bấm vào từng ngày muốn nghỉ; bấm lại để bỏ chọn."
          : "Bấm ngày bắt đầu, sau đó bấm ngày kết thúc (bao gồm cả hai ngày)."}
      </p>
      <div className="leave-picker-grid">
        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
          <span key={d}>{d}</span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={"blank" + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const d = month + "-" + String(i + 1).padStart(2, "0");
          const active =
            mode === "days"
              ? days.includes(d)
              : !!start && d >= start && d <= (end || start);
          return (
            <div className="leave-picker-day" key={d}>
              <button
                type="button"
                disabled={d <= today}
                aria-label={d}
                aria-pressed={active}
                onClick={() => {
                  if (mode === "days")
                    setDays((old) =>
                      old.includes(d)
                        ? old.filter((x) => x !== d)
                        : [...old, d].sort(),
                    );
                  else if (!start || end) {
                    setStart(d);
                    setEnd("");
                  } else if (d < start) {
                    setStart(d);
                    setEnd(start);
                  } else setEnd(d);
                }}
              >
                {i + 1}
              </button>
              {calendarEvent(d) && (
                <CalendarEventMark name={calendarEvent(d)!} />
              )}
            </div>
          );
        })}
      </div>
      <p role="status">
        {mode === "days"
          ? `Đã chọn ${days.length} ngày`
          : start
            ? `${start} → ${end || "chọn ngày kết thúc"}`
            : "Chưa chọn khoảng nghỉ"}
      </p>
      <input type="hidden" name="intervals" value={JSON.stringify(selected)} />
      <p className="muted">
        Nghỉ trọn ngày theo giờ Việt Nam, chỉ chọn từ ngày mai. Tối đa 31 ngày
        mỗi khoảng; qua năm cần tách đơn.
      </p>
    </div>
  );
}
