import { useEffect, useId, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ArrowDown, ArrowUp, CalendarDays, Clock3 } from "lucide-react";
import { weekLabel } from "./schedule-week";
import { dayKey } from "./time";
import { clock12, clock24 } from "./pages/shift-time";
import "./calendar-field.css";

const DAY = 86400000;
const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const pad = (value: number) => String(value).padStart(2, "0");
const keyOf = (value: Date) => value.toISOString().slice(0, 10);
const today = () => dayKey(new Date().toISOString());
const dateOf = (value: string) => new Date(value + "T00:00:00Z");
const hours = Array.from({ length: 12 }, (_, i) => pad(i + 1));
const minutes = Array.from({ length: 60 }, (_, i) => pad(i));

export function CalendarPicker({
  label,
  trigger,
  value,
  type,
  min,
  max,
  required,
  commit,
  weeks,
}: {
  label: string;
  trigger: (
    open: (currentValue?: string) => void,
    id: string,
    expanded: boolean,
  ) => ReactNode;
  value: string;
  type: "date" | "time" | "month" | "datetime-local" | "week";
  min?: string;
  max?: string;
  required?: boolean;
  commit: (value: string) => void;
  weeks?: ReadonlySet<string>;
}) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [month, setMonth] = useState(today().slice(0, 7));
  const [year, monthNumber] = month.split("-").map(Number);
  const minYear = Number(min?.slice(0, 4)) || Math.min(1900, year);
  const maxYear = Number(max?.slice(0, 4)) || Math.max(2100, year);
  const first = dateOf(month + "-01");
  const firstDay = first.getTime() - ((first.getUTCDay() + 6) % 7) * DAY;
  const hasTime = type === "time" || type === "datetime-local";
  const [selectedDay, setSelectedDay] = useState("");
  const picked = useRef(false);
  const [time, setTime] = useState("00:00");
  const [hour, minute] = time.split(":");
  const [displayTime, period] = clock12(time).split(" ");
  const displayHour = displayTime.slice(0, 2);
  const inRange = (next: string) =>
    (!min || next >= min) && (!max || next <= max);

  function open(currentValue = value) {
    const popup = panel.current;
    const anchor = root.current?.getBoundingClientRect();
    if (!popup || !anchor) return;
    if (popup.matches(":popover-open")) {
      popup.hidePopover();
      return;
    }
    setMonth(
      (type !== "time" && currentValue ? currentValue : today()).slice(0, 7),
    );
    setSelectedDay(
      type === "datetime-local"
        ? currentValue.slice(0, 10) || today()
        : currentValue,
    );
    setTime(
      (type === "time" ? currentValue : currentValue.slice(11)).slice(0, 5) ||
        "00:00",
    );
    picked.current = false;
    popup.showPopover();
    const width = popup.offsetWidth;
    popup.style.left =
      Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8)) + "px";
    const below = window.innerHeight - anchor.bottom;
    const above = anchor.top;
    popup.style.top = "";
    popup.style.bottom = "";
    if (hasTime && Math.max(above, below) < (type === "time" ? 272 : 620)) {
      popup.style.top = "50dvh";
      popup.style.translate = "0 -50%";
      popup.style.maxHeight = "calc(100dvh - 16px)";
      return;
    }
    popup.style.translate = "";
    if (below < (type === "time" ? 272 : 390) && above > below) {
      popup.style.bottom = window.innerHeight - anchor.top + 4 + "px";
      popup.style.maxHeight = Math.max(80, above - 12) + "px";
    } else {
      popup.style.top = anchor.bottom + 4 + "px";
      popup.style.maxHeight = Math.max(80, below - 12) + "px";
    }
  }

  function finish(next: string) {
    picked.current = false;
    commit(next);
    panel.current?.hidePopover();
    root.current?.querySelector("button")?.focus();
  }

  function chooseDay(next: string) {
    if (type === "datetime-local") setSelectedDay(next);
    else finish(next);
  }

  function move(delta: number) {
    const next = new Date(first);
    next.setUTCMonth(first.getUTCMonth() + delta);
    if (next.getUTCFullYear() >= minYear && next.getUTCFullYear() <= maxYear)
      setMonth(keyOf(next).slice(0, 7));
  }

  const current = today();
  const timeValue = type === "time" ? time : selectedDay + "T" + time;

  return (
    <span
      className="calendar-field"
      ref={root}
      data-date-open={expanded ? "true" : undefined}
      onKeyDown={(event) => {
        if (
          event.key !== "Escape" ||
          !panel.current?.matches(":popover-open") ||
          panel.current.querySelector("select:open")
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        picked.current = false;
        panel.current.hidePopover();
        root.current?.querySelector("button")?.focus();
      }}
    >
      {trigger(open, id, expanded)}
      <div
        id={id}
        ref={panel}
        popover="auto"
        role="dialog"
        aria-label={label}
        className="calendar-field-panel"
        data-picker={type}
        onBeforeToggle={(event) => {
          if (event.newState === "closed" && picked.current) {
            picked.current = false;
            if (timeValue !== value && inRange(timeValue)) commit(timeValue);
          }
        }}
        onToggle={(event) =>
          setExpanded(event.currentTarget.matches(":popover-open"))
        }
      >
        {type !== "time" && (
          <div className="calendar-field-dates">
            <div className="calendar-field-heading">
              {type !== "month" && (
                <select
                  aria-label="Tháng"
                  value={monthNumber}
                  onChange={(event) =>
                    setMonth(year + "-" + pad(Number(event.target.value)))
                  }
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index} value={index + 1}>
                      Tháng {index + 1}
                    </option>
                  ))}
                </select>
              )}
              <select
                aria-label="Năm"
                value={year}
                onChange={(event) =>
                  setMonth(event.target.value + "-" + pad(monthNumber))
                }
              >
                {Array.from(
                  { length: Math.max(0, maxYear - minYear + 1) },
                  (_, index) => {
                    const option = minYear + index;
                    return <option key={option}>{option}</option>;
                  },
                )}
              </select>
              <button
                type="button"
                aria-label={type === "month" ? "Năm trước" : "Tháng trước"}
                onClick={() => move(type === "month" ? -12 : -1)}
              >
                <ArrowUp size={19} />
              </button>
              <button
                type="button"
                aria-label={type === "month" ? "Năm sau" : "Tháng sau"}
                onClick={() => move(type === "month" ? 12 : 1)}
              >
                <ArrowDown size={19} />
              </button>
            </div>
            {type === "month" ? (
              <div className="calendar-field-months">
                {Array.from({ length: 12 }, (_, index) => {
                  const next = year + "-" + pad(index + 1);
                  return (
                    <button
                      key={next}
                      type="button"
                      disabled={!inRange(next)}
                      aria-pressed={value === next}
                      onClick={() => finish(next)}
                    >
                      Tháng {index + 1}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="calendar-field-days">
                {weekdays.map((day) => (
                  <span key={day}>{day}</span>
                ))}
                {Array.from({ length: 6 }, (_, row) => {
                  const start = keyOf(new Date(firstDay + row * 7 * DAY));
                  const days = Array.from({ length: 7 }, (_, column) =>
                    keyOf(new Date(firstDay + (row * 7 + column) * DAY)),
                  );
                  if (type === "week") {
                    const available = !weeks || weeks.has(start);
                    return (
                      <button
                        key={start}
                        type="button"
                        className="calendar-field-week"
                        disabled={!available}
                        aria-pressed={value === start}
                        aria-label={
                          available
                            ? weekLabel(start) + ", bắt đầu " + start
                            : "Tuần chưa tạo, " + start
                        }
                        onClick={() => finish(start)}
                      >
                        {days.map((day) => (
                          <span key={day} data-outside={!day.startsWith(month)}>
                            {Number(day.slice(8))}
                          </span>
                        ))}
                      </button>
                    );
                  }
                  return days.map((day) => (
                    <button
                      key={day}
                      type="button"
                      aria-label={day.split("-").reverse().join("/")}
                      aria-current={day === current ? "date" : undefined}
                      aria-pressed={selectedDay === day}
                      data-outside={!day.startsWith(month)}
                      disabled={
                        type === "datetime-local"
                          ? (!!min && day < min.slice(0, 10)) ||
                            (!!max && day > max.slice(0, 10))
                          : !inRange(day)
                      }
                      onClick={() => chooseDay(day)}
                    >
                      {Number(day.slice(8))}
                    </button>
                  ));
                })}
              </div>
            )}
          </div>
        )}
        {hasTime && (
          <div className="calendar-field-time">
            {[
              {
                label: "Giờ",
                value: displayHour,
                options: hours,
                choose: (next: string) =>
                  setTime(clock24(next + ":" + minute + " " + period)),
              },
              {
                label: "Phút",
                value: minute,
                options: minutes,
                choose: (next: string) => setTime(hour + ":" + next),
              },
              {
                label: "AM/PM",
                value: period,
                options: ["AM", "PM"],
                choose: (next: string) =>
                  setTime(clock24(displayTime + " " + next)),
              },
            ].map(({ label, value, options, choose }) => (
              <fieldset key={label}>
                <legend>{label}</legend>
                <div
                  className="calendar-field-time-options"
                  ref={(list) => {
                    if (expanded && list) {
                      const selected = list.querySelector<HTMLElement>(
                        "[data-selected=true]",
                      );
                      if (selected)
                        list.scrollTop =
                          selected.offsetTop -
                          (list.clientHeight - selected.offsetHeight) / 2;
                    }
                  }}
                >
                  {options.map((option) => {
                    return (
                      <label key={option} data-selected={option === value}>
                        <input
                          type="radio"
                          form={id + "-time-options"}
                          name={id + label}
                          checked={option === value}
                          onClick={() => {
                            picked.current = true;
                          }}
                          onChange={() => {
                            picked.current = true;
                            choose(option);
                          }}
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        {weeks ? (
          <small>Chỉ chọn được tuần đã tạo trong cơ sở.</small>
        ) : (
          type !== "week" && (
            <div className="calendar-field-footer">
              {!required && (
                <button type="button" onClick={() => finish("")}>
                  Xóa
                </button>
              )}
              {hasTime ? (
                <button
                  type="button"
                  className="calendar-field-apply"
                  disabled={!inRange(timeValue)}
                  onClick={() => finish(timeValue)}
                >
                  Áp dụng
                </button>
              ) : (
                <button
                  type="button"
                  disabled={
                    !inRange(type === "month" ? current.slice(0, 7) : current)
                  }
                  onClick={() =>
                    finish(type === "month" ? current.slice(0, 7) : current)
                  }
                >
                  {type === "month" ? "Tháng này" : "Hôm nay"}
                </button>
              )}
            </div>
          )
        )}
      </div>
    </span>
  );
}

type FieldProps = Omit<ComponentPropsWithoutRef<"input">, "type"> & {
  type: "date" | "time" | "month" | "datetime-local";
};

export function CalendarField({ type, ...props }: FieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [uncontrolled, setUncontrolled] = useState(() =>
    String(props.defaultValue ?? ""),
  );
  const value = String(props.value ?? uncontrolled);
  const timed = type === "time" || type === "datetime-local";
  const [day, time] = type === "time" ? ["", value] : value.split("T");
  const formatted =
    timed && time
      ? (day ? day.split("-").reverse().join("/") + " · " : "") + clock12(time)
      : "";
  useEffect(() => {
    const form = input.current?.form;
    if (!timed || !form || props.value !== undefined) return;
    const reset = () =>
      queueMicrotask(() => setUncontrolled(input.current?.value ?? ""));
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [timed, props.value]);
  const label =
    type === "time"
      ? "Chọn giờ"
      : type === "month"
        ? "Chọn tháng"
        : type === "date"
          ? "Chọn ngày"
          : "Chọn ngày và giờ";
  const Icon = type === "time" ? Clock3 : CalendarDays;
  if (props.readOnly && !timed) return <input type={type} {...props} />;
  return (
    <CalendarPicker
      label={label}
      value={value}
      type={type}
      min={String(props.min ?? "")}
      max={String(props.max ?? "")}
      required={props.required}
      commit={(next) => {
        const control = input.current;
        if (!control) return;
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )?.set?.call(control, next);
        control.dispatchEvent(new Event("input", { bubbles: true }));
        control.dispatchEvent(new Event("change", { bubbles: true }));
        setUncontrolled(control.value);
      }}
      trigger={(open, id, expanded) => (
        <>
          {timed && (
            <button
              type="button"
              id={props.id}
              className="calendar-clock-trigger"
              aria-label={props["aria-label"]}
              aria-haspopup="dialog"
              aria-controls={id}
              aria-expanded={expanded}
              aria-describedby={props["aria-describedby"]}
              disabled={props.disabled || props.readOnly}
              onClick={() => open(input.current?.value)}
            >
              <span>
                {formatted ||
                  (type === "time" ? "hh:mm AM/PM" : "Chọn ngày và giờ AM/PM")}
              </span>
              <Icon size={16} aria-hidden="true" />
            </button>
          )}
          <input
            {...props}
            {...(timed && {
              id: undefined,
              className: "calendar-clock-value",
              tabIndex: -1,
              "aria-hidden": true,
              onInvalid: (event) => {
                event.preventDefault();
                const field = event.currentTarget;
                const first = field.form?.querySelector(
                  "input:invalid, select:invalid, textarea:invalid",
                );
                if (first && first !== field) return;
                if (!expanded) open(field.value);
              },
            })}
            ref={input}
            type={type}
            lang="vi"
            onChange={(event) => {
              setUncontrolled(event.target.value);
              props.onChange?.(event);
            }}
          />
          {!timed && (
            <button
              type="button"
              className="calendar-field-icon"
              aria-label={
                props["aria-label"]
                  ? label + " — " + props["aria-label"]
                  : label
              }
              aria-expanded={expanded}
              aria-controls={id}
              aria-haspopup="dialog"
              disabled={props.disabled}
              onClick={() => {
                open(input.current?.value);
              }}
            >
              <Icon size={16} />
            </button>
          )}
        </>
      )}
    />
  );
}

export function CalendarWeekField({
  value,
  label = "Chọn tuần làm việc",
  weeks,
  onChange,
}: {
  value: string;
  label?: string;
  weeks?: ReadonlySet<string>;
  onChange: (start: string) => void;
}) {
  return (
    <CalendarPicker
      label={label}
      value={value}
      type="week"
      weeks={weeks}
      commit={onChange}
      trigger={(open, id, expanded) => (
        <button
          type="button"
          className="calendar-field-week-trigger"
          aria-label={label}
          aria-controls={id}
          aria-haspopup="dialog"
          aria-expanded={expanded}
          onClick={() => open()}
        >
          {weekLabel(value)}
          <CalendarDays size={16} />
        </button>
      )}
    />
  );
}
