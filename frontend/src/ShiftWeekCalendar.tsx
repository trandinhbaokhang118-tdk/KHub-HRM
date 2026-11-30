import { CalendarEventMark } from "./CalendarEventMark";
import { calendarEvent } from "./calendar-events";
import { ArrowLeftRight, Clock3, CalendarDays } from "lucide-react";
import type { OwnShift } from "./types";
import { Button } from "./components";
import { date, clock, dayKey } from "./time";
import "./shift-week-calendar.css";

export function ShiftWeekCalendar({
  shifts,
  startAt,
  onSwap,
  onPerson,
}: {
  shifts: OwnShift[];
  startAt?: string;
  onSwap: (shift: OwnShift) => void;
  onPerson: (
    shift: OwnShift,
    person: { employee_id: string; name: string },
  ) => void;
}) {
  const now = Date.now();
  const startDay = dayKey(
    startAt || shifts[0]?.shift.start_at || new Date().toISOString(),
  );
  const first = new Date(startDay + "T00:00:00+07:00").getTime();
  const days = Array.from({ length: 7 }, (_, i) => first + i * 86400000);
  const totalMinutes = shifts.reduce(
    (sum, s) =>
      sum + (Date.parse(s.shift.end_at) - Date.parse(s.shift.start_at)) / 60000,
    0,
  );
  return (
    <section
      className="shift-calendar"
      aria-label="Thời khóa biểu ca làm theo tuần"
    >
      <header className="shift-calendar-toolbar">
        <div>
          <CalendarDays size={20} />
          <strong>
            {date(new Date(first).toISOString())} —{" "}
            {date(new Date(first + 6 * 86400000).toISOString())}
          </strong>
        </div>
        <span>
          {shifts.length} ca ·{" "}
          {new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(
            totalMinutes / 60,
          )}{" "}
          giờ phân công
        </span>
      </header>
      <p className="shift-calendar-hint">
        Chọn tuần ở header để đổi lịch. Giờ Việt Nam · Ca qua đêm hiển thị cả
        phần tiếp tục ngày hôm sau.
      </p>
      <div
        className="shift-calendar-scroll"
        role="region"
        aria-label="Lịch tuần cuộn ngang"
        tabIndex={0}
      >
        <div className="shift-calendar-grid">
          {days.map((day) => {
            const iso = new Date(day).toISOString();
            const today = dayKey(iso) === dayKey(new Date(now).toISOString());
            const entries = shifts
              .filter(
                (s) =>
                  Date.parse(s.shift.start_at) < day + 86400000 &&
                  Date.parse(s.shift.end_at) > day,
              )
              .sort(
                (a, b) =>
                  Date.parse(a.shift.start_at) - Date.parse(b.shift.start_at),
              );
            return (
              <section
                className={`shift-calendar-day ${today ? "is-today" : ""}`}
                key={day}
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
                {[
                  { name: "Sáng", from: 0, to: 12, tone: "morning" },
                  { name: "Chiều", from: 12, to: 18, tone: "afternoon" },
                  { name: "Tối", from: 18, to: 24, tone: "evening" },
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
                                <span className="shift-calendar-state">
                                  {current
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
                                {s.teammates?.length ? (
                                  <div className="shift-calendar-people">
                                    <span>Nhân viên cùng ca</span>
                                    {s.teammates.map((person) => (
                                      <button
                                        type="button"
                                        key={person.employee_id}
                                        onClick={() => onPerson(s, person)}
                                      >
                                        {person.name} ↗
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
                                {!continuation && (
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
