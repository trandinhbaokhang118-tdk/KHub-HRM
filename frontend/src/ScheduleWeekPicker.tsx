import { useRef, useState, useEffect } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import type { Period } from "./types";
import { dayKey } from "./time";

import { weekLabel, weekNumber } from "./schedule-week";

export function ScheduleWeekPicker({
  period,
  periods,
  onSelect,
}: {
  period: Period;
  periods: Period[];
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(
    () => new Date(dayKey(period.start_at).slice(0, 7) + "-01T00:00:00Z"),
  );
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    root.current
      ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus();
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const first = new Date(month);
  first.setUTCDate(1 - ((first.getUTCDay() + 6) % 7));
  function moveMonth(delta: number) {
    setMonth(
      new Date(
        Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + delta, 1),
      ),
    );
  }
  return (
    <div
      className="sw-week-picker"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        className="sw-week-trigger"
        aria-expanded={open}
        aria-label="Chọn tuần làm việc"
        onClick={() => {
          setMonth(
            new Date(dayKey(period.start_at).slice(0, 7) + "-01T00:00:00Z"),
          );
          setOpen(!open);
        }}
      >
        {weekLabel(dayKey(period.start_at))}
        <CalendarDays size={17} />
      </button>
      {open && (
        <div
          className="sw-week-popover"
          role="dialog"
          aria-label="Lọc theo tuần"
        >
          <div className="sw-month-nav">
            <button aria-label="Năm trước" onClick={() => moveMonth(-12)}>
              <ChevronsLeft size={16} />
            </button>
            <button aria-label="Tháng trước" onClick={() => moveMonth(-1)}>
              <ChevronLeft size={16} />
            </button>
            <strong>
              {month.getUTCFullYear()} · Th{month.getUTCMonth() + 1}
            </strong>
            <button aria-label="Tháng sau" onClick={() => moveMonth(1)}>
              <ChevronRight size={16} />
            </button>
            <button aria-label="Năm sau" onClick={() => moveMonth(12)}>
              <ChevronsRight size={16} />
            </button>
          </div>
          <div className="sw-week-labels">
            <span />
            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          {Array.from({ length: 6 }, (_, row) => {
            const start = new Date(first.getTime() + row * 7 * 86400000);
            const key = start.toISOString().slice(0, 10);
            const match = periods.find((p) => dayKey(p.start_at) === key);
            const chosen = dayKey(period.start_at) === key;
            return (
              <button
                key={key}
                className="sw-week-row"
                disabled={!match}
                aria-pressed={chosen}
                aria-label={`${weekLabel(key)} bắt đầu ${key}${match ? "" : ", chưa tạo"}`}
                onClick={() => {
                  if (match) onSelect(match.id);
                  setOpen(false);
                  trigger.current?.focus();
                }}
              >
                <b>{weekNumber(key).week}</b>
                {Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(start.getTime() + i * 86400000);
                  return (
                    <span
                      className={
                        d.getUTCMonth() !== month.getUTCMonth()
                          ? "outside-month"
                          : ""
                      }
                      key={i}
                    >
                      {d.getUTCDate()}
                    </span>
                  );
                })}
              </button>
            );
          })}
          <small>Chỉ chọn được tuần đã tạo trong cơ sở.</small>
        </div>
      )}
    </div>
  );
}
