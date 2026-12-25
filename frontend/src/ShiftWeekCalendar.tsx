import { DayRequestButton } from "./ShiftRequests";
import type { ComponentProps } from "react";
import { CalendarEventMark } from "./CalendarEventMark";
import { calendarEvent } from "./calendar-events";
import {
  ArrowLeftRight,
  Clock3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { TouchEvent } from "react";
import type { OwnShift, SharedShift } from "./types";
import { Button } from "./components";
import { date, clock, dayKey } from "./time";
import { weekNumber } from "./schedule-week";
import "./shift-week-calendar.css";

export function ShiftWeekCalendar({
  activeAssignmentId,
  shifts,
  selectedDay,
  onSelectDay,
  requestDay,
  requests = [],
  onSwap,
  onPerson,
  sharedPerson,
  title = "Lịch làm việc cá nhân",
  shared = false,
  department = "",
  employee = "",
  sharedShifts = [],
  onOpenFilters,
  filtersActive = false,
}: {
  activeAssignmentId?: string | null;
  shifts: OwnShift[];
  selectedDay: string;
  onSelectDay: (day: string) => void;
  requestDay?: (day: string) => void;
  requests?: ComponentProps<typeof DayRequestButton>["rows"];
  onSwap: (shift: OwnShift) => void;
  onPerson: (
    shift: OwnShift,
    person: { employee_id: string; name: string },
  ) => void;
  sharedPerson?: (person: { employee_id: string; name: string }) => void;
  title?: string;
  shared?: boolean;
  department?: string;
  employee?: string;
  sharedShifts?: SharedShift[];
  onOpenFilters?: () => void;
  filtersActive?: boolean;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = scroll.current;
    const selected = container?.querySelector<HTMLElement>(".is-selected-date");
    if (!container || !selected || container.scrollWidth <= container.clientWidth) return;
    const offset = selected.getBoundingClientRect().left - container.getBoundingClientRect().left;
    container.scrollLeft += offset - (container.clientWidth - selected.clientWidth) / 2;
  }, [selectedDay, shared]);
  const [zoom, setZoom] = useState(1);
  const [pinchDistance, setPinchDistance] = useState<number | null>(null);
  const now = Date.now();
  const startDay = selectedDay;
  const move = (days: number) => onSelectDay(dayKey(new Date(startAtMidnight + days * 86400000).toISOString()));
  const startAtMidnight = new Date(startDay + "T00:00:00+07:00").getTime();
  const startWeekday = (new Date(startDay + "T00:00:00Z").getUTCDay() + 6) % 7;
  const selectedOffset = startWeekday;
  const first = startAtMidnight - startWeekday * 86400000;
  const todayStart = new Date(
    dayKey(new Date(now).toISOString()) + "T00:00:00+07:00",
  ).getTime();
  const currentWeekOffset = Math.floor((todayStart - first) / (7 * 86400000));
  const days = Array.from(
    { length: 7 },
    (_, i) => first + i * 86400000,
  );
  const calendarShifts: OwnShift[] = shared
    ? [...new Map(sharedShifts.map((x) => [x.shift.id, x])).values()].map(
        (x) => ({
          assignment_id: x.assignment_id,
          requirement_id: x.requirement_id,
          shift: x.shift,
          teammates: sharedShifts
            .filter((other) => other.shift.id === x.shift.id)
            .map((other) => ({
              employee_id: other.employee_id,
              name: other.employee_name,
            })),
        }),
      )
    : shifts;
  const totalMinutes = calendarShifts.reduce(
    (sum, s) =>
      sum + (Date.parse(s.shift.end_at) - Date.parse(s.shift.start_at)) / 60000,
    0,
  );
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(
    null,
  );
  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStart || e.changedTouches.length !== 1 || e.touches.length > 0) {
      setTouchStart(null);
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      move((dx < 0 ? 1 : -1) * (shared ? 1 : 7));
    }
    setTouchStart(null);
  };
  return (
    <section className="shift-calendar" aria-label={title}>
      <header className="shift-calendar-toolbar">
        <div>
          <CalendarDays size={20} />
          <strong className="shift-calendar-title">
            {title}
            <span>
              {date(new Date(days[0]).toISOString())} —{" "}
              {date(new Date(days[6]).toISOString())}
            </span>
          </strong>
        </div>
        <span>
          {calendarShifts.length} ca ·{" "}
          {new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(
            totalMinutes / 60,
          )}{" "}
          giờ phân công
        </span>
      </header>
      {shared && (
        <>
          <div className="shared-calendar-filter-bar">
            <button
              className="shared-filter-trigger"
              type="button"
              onClick={onOpenFilters}
              aria-label="Mở bộ lọc"
            >
              <Filter size={24} aria-hidden="true" />
              {filtersActive && <i aria-label="Đang có bộ lọc" />}
            </button>
            <button
              type="button"
              className="shared-filter-chip"
              onClick={onOpenFilters}
            >
              {department || "Tất cả bộ phận"}
            </button>
            <button
              type="button"
              className="shared-filter-chip shared-filter-employee"
              onClick={onOpenFilters}
            >
              Tìm nhân viên: {employee || "Tất cả nhân viên"}
            </button>
          </div>
        </>
      )}
      <p className="shift-calendar-hint">
        {calendarShifts.length
          ? "Giờ Việt Nam · Ca qua đêm hiển thị cả phần tiếp tục ngày hôm sau."
          : "Tuần này chưa có ca đã công bố trong lịch bạn đang xem."}
      </p>
      {!shared && (
        <div className="mobile-week-controls">
          <button
            aria-label="Tuần trước"
            onClick={() => move(-7)}
          >
            <ChevronLeft />
          </button>
          {[-1, 0, 1].map((offset) => {
            const week = offset;
            const weekStart = first + week * 7 * 86400000;
            return (
              <button
                key={offset}
                className={`week-card ${offset === 0 ? "current" : ""}`}
                onClick={() => move(week * 7)}
              >
                <strong>
                  {week === currentWeekOffset
                    ? "Tuần này"
                    : `Tuần ${weekNumber(dayKey(new Date(weekStart).toISOString())).week}`}
                </strong>
                <span>
                  {date(new Date(weekStart).toISOString(), {
                    day: "2-digit",
                    month: "2-digit",
                  })}{" "}
                  -{" "}
                  {date(new Date(weekStart + 6 * 86400000).toISOString(), {
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </span>
              </button>
            );
          })}
          <button
            aria-label="Tuần sau"
            onClick={() => move(7)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <div
        ref={scroll}
        className="shift-calendar-scroll"
        role="region"
        aria-label="Lịch tuần cuộn ngang"
        tabIndex={0}
      >
        {shared && (
          <>
            <div className="mobile-date-strip">
              {Array.from({ length: 7 }, (_, i) => {
                const t = days[i];
                return (
                  <button
                    key={i}
                    className={selectedOffset === i ? "selected" : ""}
                    onClick={() => move(i - selectedOffset)}
                  >
                    <b>
                      {date(new Date(t).toISOString(), { weekday: "short" })}
                    </b>
                    <span>
                      {date(new Date(t).toISOString(), {
                        day: "2-digit",
                        month: "2-digit",
                      })}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="shared-day-heading">
              {date(new Date(days[selectedOffset]).toISOString(), {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </div>
            <h2 className="shared-extra-shifts-heading">Ca phát sinh</h2>
          </>
        )}
        <div
          className={`shift-calendar-grid ${shared ? "is-shared" : ""}`}
          style={{ "--calendar-zoom": zoom } as React.CSSProperties}
          onTouchStart={(e) => {
            if (e.touches.length === 1) {
              setTouchStart({
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
              });
              setPinchDistance(null);
            } else if (e.touches.length === 2) {
              setTouchStart(null);
              setPinchDistance(
                Math.hypot(
                  e.touches[0].clientX - e.touches[1].clientX,
                  e.touches[0].clientY - e.touches[1].clientY,
                ),
              );
            }
          }}
          onTouchEnd={onTouchEnd}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchDistance) {
              const next = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY,
              );
              setZoom((z) =>
                Math.max(
                  0.85,
                  Math.min(1.25, z + (next - pinchDistance) * 0.002),
                ),
              );
              setPinchDistance(next);
            }
          }}
        >
          {(shared ? [days[selectedOffset]] : days).map((day) => {
            const iso = new Date(day).toISOString();
            const canRequest = !shared && requestDay && day + 86400000 > now;
            const today = dayKey(iso) === dayKey(new Date(now).toISOString());
            const entries = calendarShifts
              .filter(
                (s) =>
                  Date.parse(s.shift.start_at) < day + 86400000 &&
                  Date.parse(s.shift.end_at) > day &&
                  (!shared ||
                    !department ||
                    sharedShifts.some(
                      (x) =>
                        x.shift.id === s.shift.id &&
                        x.department_name === department,
                    )),
              )
              .sort(
                (a, b) =>
                  Date.parse(a.shift.start_at) - Date.parse(b.shift.start_at),
              );
            return (
              <section
                className={`shift-calendar-day ${day === startAtMidnight ? "is-selected-date" : ""} ${today ? "is-today" : ""}`}
                key={day}
                data-requestable={canRequest || undefined}
                onClick={canRequest ? (event) => {
                  if (!(event.target as Element).closest("button, a, input, select, [role=button]")) {
                    requestDay(dayKey(iso));
                  }
                } : undefined}
                aria-label={date(iso, {
                  weekday: "long",
                  day: "2-digit",
                  month: "2-digit",
                })}
              >
                <header>
                  <span>{date(iso, { weekday: "short" })}</span>
                  <strong>
                    {date(iso, { day: "2-digit", month: "2-digit" })}
                    {calendarEvent(dayKey(iso)) && (
                      <CalendarEventMark name={calendarEvent(dayKey(iso))!} />
                    )}
                  </strong>
                </header>
                {!shared && (
                  <div className="mobile-personal-summary">
                    <strong>
                      {date(iso, {
                        weekday: "long",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </strong>
                    {today && (
                      <span className="mobile-personal-today">★ Hôm nay</span>
                    )}
                    {entries.length ? (
                      <span>
                        {entries.length} ca đã phân công ·{" "}
                        {entries.map((entry) => entry.shift.label).join(", ")}
                      </span>
                    ) : (
                      <span>Không có lịch</span>
                    )}
                  </div>
                )}
                {canRequest && (
                  <DayRequestButton day={dayKey(iso)} rows={requests} onClick={() => requestDay(dayKey(iso))} />
                )}
                {[
                  { name: "Sáng", from: 0, to: 12, tone: "morning" },
                  { name: "Chiều", from: 12, to: 17, tone: "afternoon" },
                  {
                    name: "Tối",
                    from: 17,
                    // Keep late and overnight work visible on the same day.
                    to: entries.some((s) => Date.parse(s.shift.end_at) > day + 22 * 3600000) ? 24 : 22,
                    tone: "evening",
                  },
                ].map((frame) => {
                  const frameStart = day + frame.from * 3600000;
                  const frameEnd = day + frame.to * 3600000;
                  const frameEntries = entries.filter(
                    (s) =>
                      Date.parse(s.shift.start_at) < frameEnd &&
                      Date.parse(s.shift.end_at) > frameStart,
                  );
                  return (
                    <section
                      className={`shift-session shift-session-${frame.tone}`}
                      key={frame.name}
                      aria-label={`${frame.name} ${date(iso)}`}
                    >
                      <div className="shift-session-heading">
                        <strong>{frame.name}</strong>
                        <span>
                          {String(frame.from).padStart(2, "0")}:00 – {frame.to}
                          :00
                        </span>
                      </div>
                      <div className="shift-calendar-cards">
                        {frameEntries.length ? (
                          frameEntries.map((s) => {
                            const continuation =
                              Date.parse(s.shift.start_at) < frameStart;
                            const current =
                              Date.parse(s.shift.start_at) <= now &&
                              now < Date.parse(s.shift.end_at);
                            return (
                              <article
                                key={s.assignment_id}
                                className={`shift-calendar-card shift-tone-${frame.tone}`}
                              >
                                <span className="shift-calendar-state" data-active={activeAssignmentId === s.assignment_id}>
                                  {activeAssignmentId === s.assignment_id
                                    ? "Đang trong ca"
                                    : current
                                      ? "Đang trong giờ ca"
                                      : Date.parse(s.shift.end_at) <= now
                                        ? "Đã qua giờ ca"
                                        : "Đã phân công"}
                                </span>
                                <h3>{s.shift.label}</h3>
                                <strong>
                                  <Clock3 size={14} />
                                  {clock(
                                    new Date(
                                      Math.max(
                                        Date.parse(s.shift.start_at),
                                        frameStart,
                                      ),
                                    ).toISOString(),
                                  )}{" "}
                                  —{" "}
                                  {Date.parse(s.shift.end_at) >= frameEnd
                                    ? `${frame.to}:00`
                                    : clock(s.shift.end_at)}
                                </strong>
                                {continuation && (
                                  <p>
                                    Tiếp ca từ {date(s.shift.start_at)} ·{" "}
                                    {clock(s.shift.start_at)}
                                  </p>
                                )}
                                {!continuation &&
                                  dayKey(s.shift.start_at) !==
                                    dayKey(s.shift.end_at) && (
                                    <p>
                                      Qua đêm · kết thúc {date(s.shift.end_at)}{" "}
                                      {clock(s.shift.end_at)}
                                    </p>
                                  )}
                                <p>
                                  {s.shift.requirements.find(
                                    (r) => r.id === s.requirement_id,
                                  )?.label || "Vị trí chưa ghi rõ"}
                                </p>
                                {shared ? (
                                  <div className="shift-calendar-people">
                                    <span>Nhân viên trong ca</span>
                                    {sharedShifts
                                      .filter(
                                        (x) =>
                                          x.shift.id === s.shift.id &&
                                          (!department ||
                                            x.department_name === department) &&
                                          (!employee ||
                                            x.employee_name
                                              .toLocaleLowerCase()
                                              .includes(
                                                employee.toLocaleLowerCase(),
                                              )),
                                      )
                                      .map((person) => (
                                        <button
                                          type="button"
                                          key={person.employee_id}
                                          aria-label={`Xem ${person.employee_name}`}
                                          onClick={() =>
                                            sharedPerson?.({
                                              employee_id: person.employee_id,
                                              name: person.employee_name,
                                            })
                                          }
                                        >
                                          <span className="coworker-avatar">
                                            {person.employee_name
                                              .split(/\s+/)
                                              .map((x) => x[0])
                                              .slice(-2)
                                              .join("")}
                                          </span>
                                          <span className="coworker-name">
                                            {person.employee_name}
                                          </span>
                                        </button>
                                      ))}
                                  </div>
                                ) : s.teammates?.length ? (
                                  <div className="shift-calendar-people">
                                    <span>Nhân viên cùng ca</span>
                                    {s.teammates
                                      .filter(
                                        (p) =>
                                          !employee ||
                                          p.name
                                            .toLowerCase()
                                            .includes(employee.toLowerCase()),
                                      )
                                      .map((person) => (
                                        <button
                                          type="button"
                                          key={person.employee_id}
                                          aria-label={`Xem ${person.name}`}
                                          onClick={() => onPerson(s, person)}
                                        >
                                          {shared ? (
                                            <>
                                              <span className="coworker-avatar">
                                                {person.name
                                                  .split(/\s+/)
                                                  .map((x) => x[0])
                                                  .slice(-2)
                                                  .join("")}
                                              </span>
                                              <span className="coworker-name">
                                                {person.name}
                                              </span>
                                            </>
                                          ) : (
                                            <>
                                              <span className="coworker-avatar">
                                                {person.name
                                                  .split(/\s+/)
                                                  .map((x) => x[0])
                                                  .slice(-2)
                                                  .join("")}
                                              </span>
                                              <span className="coworker-name is-personal">
                                                {person.name}
                                              </span>
                                            </>
                                          )}
                                        </button>
                                      ))}
                                  </div>
                                ) : s.coworkers?.length ? (
                                  <p>Cùng ca: {s.coworkers.join(", ")}</p>
                                ) : (
                                  <p className="shift-calendar-no-team">
                                    Chưa có người khác cùng ca.
                                  </p>
                                )}
                                {!shared && !continuation && activeAssignmentId !== s.assignment_id && (
                                  <Button
                                    variant="secondary"
                                    disabled={
                                      Date.parse(s.shift.start_at) <= now
                                    }
                                    onClick={() => onSwap(s)}
                                  >
                                    <ArrowLeftRight size={14} /> Xin đổi ca
                                  </Button>
                                )}
                              </article>
                            );
                          })
                        ) : (
                          <p className="shift-calendar-free">Không có ca</p>
                        )}
                      </div>
                    </section>
                  );
                })}
              </section>
            );
          })}
        </div>
      </div>
      <div className="shift-calendar-legend">
        <span>● Ca sáng</span>
        <span>● Ca chiều</span>
        <span>● Ca tối</span>
        <small>Giờ lịch không phải giờ công thực tế.</small>
      </div>
    </section>
  );
}
