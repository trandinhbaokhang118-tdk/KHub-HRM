import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import "./date-input.css";

type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};
const iso = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
function parse(text: string) {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  const value = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : text;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const [y, m, d] = value.split("-").map(Number),
    date = new Date(y, m - 1, d);
  return date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
    ? value
    : "";
}
const display = (value: string) =>
  value ? value.split("-").reverse().join("/") : "";
export function DateInput({
  value,
  defaultValue = "",
  onValueChange,
  name,
  min = "1900-01-01",
  max = "2100-12-31",
  id,
  required,
  disabled,
  ...props
}: Props) {
  const [local, setLocal] = useState(defaultValue);
  const current = value ?? local;
  const [text, setText] = useState(display(current));
  const [open, setOpen] = useState(false);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const initial = (parse(current) || today).split("-").map(Number);
  const [month, setMonth] = useState(initial[1] - 1),
    [year, setYear] = useState(initial[0]);
  const input = useRef<HTMLInputElement>(null),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setText(display(current));
    input.current?.setCustomValidity("");
  }, [current]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function update(textValue: string) {
    setText(textValue);
    const parsed = parse(textValue),
      valid =
        !textValue ||
        (parsed && parsed >= String(min) && parsed <= String(max));
    input.current?.setCustomValidity(
      valid ? "" : "Nhập ngày hợp lệ theo dd/mm/yyyy, trong khoảng cho phép.",
    );
    if (valid) {
      setLocal(parsed);
      onValueChange?.(parsed);
    }
  }
  const offset = (new Date(year, month, 1).getDay() + 6) % 7,
    count = new Date(year, month + 1, 0).getDate();
  const minYear = Number(String(min).slice(0, 4)),
    maxYear = Number(String(max).slice(0, 4));
  function move(delta: number) {
    const d = new Date(year, month + delta, 1);
    if (d.getFullYear() >= minYear && d.getFullYear() <= maxYear) {
      setYear(d.getFullYear());
      setMonth(d.getMonth());
    }
  }
  return (
    <div
      ref={root}
      className="date-input"
      data-date-open={open ? "true" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <input type="hidden" name={name} value={current} disabled={disabled} />
      <div className="date-input-control">
        <input
          {...props}
          id={id}
          ref={input}
          value={text}
          disabled={disabled}
          required={required}
          placeholder={props.placeholder || "dd/mm/yyyy"}
          inputMode="numeric"
          maxLength={10}
          onChange={(e) => update(e.target.value)}
          aria-label={props["aria-label"]}
        />
        <button
          ref={trigger}
          type="button"
          disabled={disabled}
          aria-label="Mở lịch chọn ngày"
          aria-expanded={open}
          onClick={() => {
            if (current) {
              const [y, m] = current.split("-").map(Number);
              setYear(y);
              setMonth(m - 1);
            }
            setOpen(!open);
          }}
        >
          <CalendarDays size={18} />
        </button>
      </div>
      {open && (
        <div
          className="date-input-calendar"
          aria-label="Lịch chọn ngày"
          role="group"
        >
          <div className="date-input-month">
            <button
              type="button"
              aria-label="Tháng trước"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <select
              aria-label="Tháng"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  Tháng {i + 1}
                </option>
              ))}
            </select>
            <select
              aria-label="Năm"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {Array.from({ length: maxYear - minYear + 1 }, (_, i) => (
                <option key={i} value={minYear + i}>
                  {minYear + i}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Tháng sau"
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="date-input-days">
            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const date = iso(year, month, i + 1);
              return (
                <button
                  key={date}
                  type="button"
                  aria-label={display(date)}
                  aria-pressed={current === date}
                  disabled={date < String(min) || date > String(max)}
                  onClick={() => {
                    update(display(date));
                    setOpen(false);
                    input.current?.focus();
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="date-input-actions">
            <button
              type="button"
              disabled={today < String(min) || today > String(max)}
              onClick={() => {
                update(display(today));
                setOpen(false);
              }}
            >
              Hôm nay
            </button>
            {!required && (
              <button
                type="button"
                onClick={() => {
                  update("");
                  setOpen(false);
                }}
              >
                Xóa ngày
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
