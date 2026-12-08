import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, setActiveBranch } from "./api";
import {
  Clock3,
  Users,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Table2,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { useWorkspace } from "./workspace";
import { Modal } from "./components";
import { clock, date, dayKey, hours } from "./time";
import type { Employee, Requirement, Schedule, Shift } from "./types";
import { ScheduleWeekPicker } from "./ScheduleWeekPicker";
import { weekLabel } from "./schedule-week";
import "./schedule-views.css";

type View = "shift" | "employee" | "timeline";
const views = [
  {
    id: "shift" as const,
    label: "Lịch theo ca",
    message: "Đã chuyển sang lịch theo ca",
    icon: Clock3,
  },
  {
    id: "employee" as const,
    label: "Lịch theo nhân viên",
    message: "Đã chuyển sang lịch theo nhân viên",
    icon: Users,
  },
  {
    id: "timeline" as const,
    label: "Timeline",
    message: "Đã chuyển sang lịch dạng Timeline",
    icon: ArrowRightLeft,
  },
];
const dayMs = 86400000;
function overlap(shift: Shift, start: number, end: number) {
  return Math.max(
    0,
    Math.min(Date.parse(shift.end_at), end) -
      Math.max(Date.parse(shift.start_at), start),
  );
}

export function ScheduleViews({
  shifts,
  employees,
  schedule,
  onChoose,
  showCaption,
}: {
  shifts: Shift[];
  employees: Employee[];
  schedule?: Schedule;
  onChoose: (shift: Shift, req: Requirement) => void;
  showCaption: boolean;
}) {
  const { me, period, periods, selectPeriod } = useWorkspace();
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: me.role === "owner",
  });
  const [view, setView] = useState<View>("shift");
  const [notice, setNotice] = useState("");
  const [overview, setOverview] = useState(false);
  const [adding, setAdding] = useState<{
    day: string;
    employee?: Employee;
  } | null>(null);
  const [transferError, setTransferError] = useState("");
  const [dayIndex, setDayIndex] = useState(() => {
    const today = dayKey(new Date().toISOString());
    if (!period) return 0;
    const offset = Math.floor(
      (Date.parse(today + "T00:00:00+07:00") - Date.parse(period.start_at)) /
        dayMs,
    );
    return offset >= 0 && offset < 7 ? offset : 0;
  });
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [filter, setFilter] = useState({ search: "", department: "" });
  const [detail, setDetail] = useState<{
    shift: Shift;
    employee: Employee;
  } | null>(null);
  const timelineScroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (view !== "timeline" || !period || !timelineScroll.current) return;
    const start = Date.parse(period.start_at) + dayIndex * dayMs;
    const assignedIds = new Set(schedule?.assignments.map((a) => a.shift_id));
    const starts = shifts
      .filter(
        (s) => assignedIds.has(s.id) && overlap(s, start, start + dayMs) > 0,
      )
      .map((s) => Math.max(start, Date.parse(s.start_at)));
    const hour = starts.length ? (Math.min(...starts) - start) / 3600000 : 5;
    timelineScroll.current.scrollLeft = Math.max(0, hour - 1) * 100;
  }, [view, dayIndex, period, shifts, schedule]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  if (!period) return null;
  const weekStart = Date.parse(period.start_at);
  const weekEnd = weekStart + 7 * dayMs;
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(weekStart + i * dayMs).toISOString(),
  );
  const assignments = schedule?.assignments || [];
  const shiftMap = new Map(shifts.map((s) => [s.id, s]));
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  const roster = employees.filter(
    (e) =>
      (!filter.department || e.department_id === filter.department) &&
      normalize(`${e.name} ${e.code}`).includes(
        normalize(filter.search.trim()),
      ),
  );
  const rosterIds = new Set(roster.map((e) => e.id));
  const filtered = !!filter.department || !!filter.search.trim();
  const visibleAssignments = assignments.filter((a) =>
    rosterIds.has(a.employee_id),
  );
  const visibleShifts = shifts.filter(
    (s) => !filtered || visibleAssignments.some((a) => a.shift_id === s.id),
  );
  const departments = [
    ...new Map(
      employees
        .filter((e) => e.department_id)
        .map((e) => [
          e.department_id!,
          e.department_name || "Bộ phận chưa đặt tên",
        ]),
    ).entries(),
  ];
  const totalMinutes = assignments.reduce((sum, a) => {
    const s = shiftMap.get(a.shift_id);
    return sum + (s ? overlap(s, weekStart, weekEnd) / 60000 : 0);
  }, 0);
  const assignedEmployees = new Set(assignments.map((a) => a.employee_id));
  const assignedShifts = new Set(assignments.map((a) => a.shift_id));
  const rows = [...new Set(visibleShifts.map((s) => s.label))];
  const selectedDay = weekStart + dayIndex * dayMs;
  const selectedDayEnd = selectedDay + dayMs;
  function employeeStats(employeeId: string, start = weekStart, end = weekEnd) {
    const assigned = visibleAssignments
      .filter((a) => a.employee_id === employeeId)
      .map((a) => shiftMap.get(a.shift_id))
      .filter((s): s is Shift => !!s && overlap(s, start, end) > 0);
    return {
      count: assigned.length,
      minutes: assigned.reduce(
        (sum, s) => sum + overlap(s, start, end) / 60000,
        0,
      ),
      shifts: assigned,
    };
  }
  function employeeShiftCard(s: Shift, e: Employee) {
    return (
      <button
        className="sw-assignment"
        key={s.id}
        onClick={() => setDetail({ shift: s, employee: e })}
      >
        <strong>{s.label}</strong>
        <span>
          {clock(s.start_at)} – {clock(s.end_at)}
        </span>
        {dayKey(s.start_at) !== dayKey(s.end_at) && (
          <small>
            {date(s.start_at)} → {date(s.end_at)} · qua đêm
          </small>
        )}
      </button>
    );
  }
  function changeDay(delta: number) {
    const next = dayIndex + delta;
    if (next >= 0 && next < 7) setDayIndex(next);
    else {
      const target = new Date(
        weekStart + (next < 0 ? -7 : 7) * dayMs,
      ).toISOString();
      const match = periods?.find((p) => dayKey(p.start_at) === dayKey(target));
      if (match && selectPeriod) selectPeriod(match.id);
    }
  }
  const previousWeek = periods?.find(
    (p) => Date.parse(p.start_at) === weekStart - 7 * dayMs,
  );
  const nextWeek = periods?.find(
    (p) => Date.parse(p.start_at) === weekStart + 7 * dayMs,
  );
  function scheduleText() {
    return [
      ["Nhân viên", "Ca làm", "Bắt đầu (Việt Nam)", "Kết thúc (Việt Nam)"],
      ...visibleAssignments
        .map((a) => {
          const shift = shiftMap.get(a.shift_id);
          return shift
            ? [
                employees.find((e) => e.id === a.employee_id)?.name || "",
                shift.label,
                `${date(shift.start_at)} ${clock(shift.start_at)}`,
                `${date(shift.end_at)} ${clock(shift.end_at)}`,
              ]
            : [];
        })
        .filter((row) => row.length),
    ]
      .map((row) =>
        row.map((value) => value.replace(/[\t\r\n]/g, " ")).join("\t"),
      )
      .join("\n");
  }
  return (
    <section
      className={`schedule-workspace sw-view-${view}`}
      aria-label="Các chế độ lịch làm việc"
    >
      <div className="sw-toolbar">
        <div
          className="sw-view-switch"
          role="group"
          aria-label="Chế độ xem lịch"
        >
          {views.map((v) => (
            <button
              key={v.id}
              aria-label={v.label}
              title={v.label}
              aria-pressed={view === v.id}
              onClick={() => {
                if (view !== v.id) {
                  setView(v.id);
                  setNotice(v.message);
                }
              }}
            >
              <v.icon size={21} />
            </button>
          ))}
        </div>
        <form
          className="sw-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter({ search, department });
          }}
        >
          <ScheduleWeekPicker
            period={period}
            periods={periods || [period]}
            onSelect={(id) => selectPeriod?.(id)}
          />
          {me.role === "owner" && branches.data ? (
            <select
              aria-label="Chi nhánh của lịch"
              value={me.branch.id}
              onChange={(e) => {
                setActiveBranch(e.target.value);
                window.location.assign("/schedule");
              }}
            >
              {!branches.data.some((b) => b.id === me.branch.id) && (
                <option value={me.branch.id}>{me.branch.name}</option>
              )}
              {branches.data
                .filter((b) => b.active || b.id === me.branch.id)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </select>
          ) : (
            <div className="sw-branch" title="Cơ sở đang xem">
              {me.branch.name}
            </div>
          )}
          <select
            aria-label="Lọc bộ phận"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">Tất cả bộ phận</option>
            {departments.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <input
            aria-label="Tìm nhân viên trong lịch"
            placeholder="Tìm nhân viên"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="sw-filter-button" type="submit">
            Lọc
          </button>
          <button
            type="button"
            className="sw-icon-action"
            aria-label="Sao chép lịch đang xem"
            title="Sao chép lịch đang xem"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(scheduleText());
                setTransferError("");
                setNotice("Đã sao chép lịch đang xem");
              } catch {
                setTransferError(
                  "Không sao chép được. Bạn có thể xuất lịch CSV để lưu.",
                );
              }
            }}
          >
            <Copy size={18} />
          </button>
          <button
            type="button"
            className="sw-icon-action"
            aria-label="Xuất lịch CSV"
            title="Xuất lịch CSV mở bằng Excel"
            onClick={() => {
              const csv = scheduleText()
                .split("\n")
                .map((line) =>
                  line
                    .split("\t")
                    .map(
                      (value) =>
                        `"${(/^[=+@-]/.test(value) ? "'" : "") + value.replaceAll('"', '""')}"`,
                    )
                    .join(","),
                )
                .join("\r\n");
              const url = URL.createObjectURL(
                new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = `KHub-lich-${dayKey(period.start_at)}.csv`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            <Table2 size={18} />
          </button>
          {filtered && (
            <button
              type="button"
              className="sw-reset"
              onClick={() => {
                setSearch("");
                setDepartment("");
                setFilter({ search: "", department: "" });
              }}
            >
              Đặt lại
            </button>
          )}
        </form>
        <button
          className="sw-overview-button"
          onClick={() => setOverview(true)}
        >
          <Coins size={19} /> Tổng quan cả tuần
        </button>
      </div>
      {view === "timeline" && (
        <div className="sw-date-strip">
          <button
            className="sw-today"
            onClick={() => {
              const now = dayKey(new Date().toISOString());
              const target = periods?.find(
                (p) => dayKey(p.start_at) <= now && dayKey(p.end_at) > now,
              );
              if (target && target.id !== period.id) selectPeriod?.(target.id);
              else {
                const index = days.findIndex((d) => dayKey(d) === now);
                if (index >= 0) setDayIndex(index);
              }
            }}
          >
            Hôm nay
          </button>
          <button
            aria-label="Ngày trước"
            disabled={dayIndex === 0 && !previousWeek}
            onClick={() => changeDay(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          {days.map((day, i) => (
            <button
              key={day}
              aria-pressed={dayIndex === i}
              className={view !== "timeline" ? "sw-week-day" : ""}
              onClick={() => {
                setDayIndex(i);
                if (view !== "timeline") {
                  setView("timeline");
                  setNotice("Đã chuyển sang lịch dạng Timeline");
                }
              }}
            >
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"][i]} -{" "}
              {dayKey(day).slice(8, 10)}/{dayKey(day).slice(5, 7)}
            </button>
          ))}
          <button
            aria-label="Ngày sau"
            disabled={dayIndex === 6 && !nextWeek}
            onClick={() => changeDay(1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
      {transferError && (
        <p role="alert" className="sw-empty-notice">
          {transferError}
        </p>
      )}
      {!schedule && (
        <p className="sw-empty-notice">
          Chưa có bản lịch. Các ca chưa được phân công.
        </p>
      )}
      {view === "shift" && (
        <div
          className="sw-scroll"
          tabIndex={0}
          role="region"
          aria-label="Lịch theo ca, cuộn ngang để xem cả tuần"
        >
          <table className="sw-week-table">
            <thead>
              <tr>
                <th>
                  <span className="sr-only">Ca làm việc</span>
                </th>
                {days.map((d) => (
                  <th key={d}>
                    {
                      ["T2", "T3", "T4", "T5", "T6", "T7", "CN"][
                        days.indexOf(d)
                      ]
                    }{" "}
                    - {dayKey(d).slice(8, 10)}/{dayKey(d).slice(5, 7)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!rows.length && (
                <tr>
                  <td colSpan={8}>
                    <div className="sw-no-shifts">
                      {filtered ? (
                        "Không có ca phù hợp bộ lọc."
                      ) : (
                        <>
                          Chưa có ca làm việc trong tuần, bạn có thể{" "}
                          <Link to="/shifts">
                            thêm ca hoặc quản lý ca làm việc tại đây
                          </Link>
                          .
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )}
              {rows.map((label) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {days.map((day) => {
                    const start = Date.parse(day);
                    return (
                      <td key={day}>
                        {visibleShifts
                          .filter(
                            (s) =>
                              s.label === label &&
                              overlap(s, start, start + dayMs) > 0,
                          )
                          .map((s) => {
                            const assigned = visibleAssignments.filter(
                              (a) => a.shift_id === s.id,
                            );
                            const required = s.requirements.reduce(
                              (sum, r) => sum + r.headcount,
                              0,
                            );
                            return (
                              <article
                                className={`sw-shift ${assigned.length < required ? "is-short" : ""}`}
                                key={s.id}
                              >
                                <strong>
                                  {clock(s.start_at)} – {clock(s.end_at)}
                                </strong>
                                {dayKey(s.start_at) !== dayKey(s.end_at) && (
                                  <small>
                                    {date(s.start_at)} → {date(s.end_at)} · qua
                                    đêm
                                  </small>
                                )}
                                <small>
                                  {assigned.length}/{required} vị trí
                                  {filtered ? " trong bộ lọc" : ""}
                                </small>
                                <p>
                                  {assigned
                                    .map(
                                      (a) =>
                                        employees.find(
                                          (e) => e.id === a.employee_id,
                                        )?.name || "Nhân viên",
                                    )
                                    .join(", ") || "Chưa phân công"}
                                </p>
                                {s.requirements.map((r) => (
                                  <button
                                    key={r.id}
                                    onClick={() => onChoose(s, r)}
                                  >
                                    {r.label}
                                    <span>
                                      {
                                        assigned.filter(
                                          (a) => a.requirement_id === r.id,
                                        ).length
                                      }
                                      /{r.headcount} ›
                                    </span>
                                  </button>
                                ))}
                              </article>
                            );
                          })}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="sw-extra-row">
                <th scope="row">Ca phát sinh</th>
                {days.map((day) => (
                  <td key={day}>
                    <button
                      className="sw-cell-add"
                      aria-label={`Thêm phân công ngày ${dayKey(day)}`}
                      onClick={() => setAdding({ day })}
                    >
                      <Plus size={18} />
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {view === "employee" && (
        <div
          className="sw-scroll"
          tabIndex={0}
          role="region"
          aria-label="Lịch theo nhân viên, cuộn ngang để xem cả tuần"
        >
          <table className="sw-week-table">
            <thead>
              <tr>
                <th>
                  <span className="sr-only">Nhân viên</span>
                </th>
                {days.map((d) => (
                  <th key={d}>
                    {
                      ["T2", "T3", "T4", "T5", "T6", "T7", "CN"][
                        days.indexOf(d)
                      ]
                    }{" "}
                    - {dayKey(d).slice(8, 10)}/{dayKey(d).slice(5, 7)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roster.map((e) => {
                const stats = employeeStats(e.id);
                return (
                  <tr key={e.id}>
                    <th scope="row">
                      <strong>{e.name}</strong>
                      <small>
                        {stats.count} ca · {hours(stats.minutes)}h
                      </small>
                    </th>
                    {days.map((d) => (
                      <td key={d}>
                        {employeeStats(
                          e.id,
                          Date.parse(d),
                          Date.parse(d) + dayMs,
                        ).shifts.map((s) => employeeShiftCard(s, e))}
                        <button
                          className="sw-cell-add"
                          aria-label={`Thêm phân công cho ${e.name} ngày ${dayKey(d)}`}
                          onClick={() => setAdding({ day: d, employee: e })}
                        >
                          <Plus size={18} />
                        </button>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {roster.length === 0 && (
            <p className="sw-empty-notice">Không có nhân viên phù hợp.</p>
          )}
        </div>
      )}
      {view === "timeline" && (
        <div
          ref={timelineScroll}
          className="sw-scroll"
          tabIndex={0}
          role="region"
          aria-label="Timeline trong ngày, cuộn ngang để xem đủ 24 giờ"
        >
          <table className="sw-timeline">
            <thead>
              <tr>
                <th>
                  <Users size={16} /> Di chuột vào giờ để xem chi tiết
                </th>
                <th>
                  <div className="sw-hours">
                    {Array.from({ length: 24 }, (_, i) => (
                      <span key={i}>{String(i).padStart(2, "0")}:00</span>
                    ))}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {roster.map((e) => {
                const stats = employeeStats(e.id, selectedDay, selectedDayEnd);
                return (
                  <tr key={e.id}>
                    <th scope="row">
                      <strong>{e.name}</strong>
                      <small>
                        {stats.count} ca · {hours(stats.minutes)}h
                      </small>
                    </th>
                    <td>
                      <div
                        className="sw-timeline-track"
                        style={{
                          minHeight: Math.max(
                            76,
                            stats.shifts.length * 42 + 12,
                          ),
                        }}
                      >
                        {stats.shifts.map((s, index) => {
                          const from = Math.max(
                            Date.parse(s.start_at),
                            selectedDay,
                          );
                          const duration = overlap(
                            s,
                            selectedDay,
                            selectedDayEnd,
                          );
                          return (
                            <button
                              key={s.id}
                              className="sw-time-block"
                              style={{
                                left: `${((from - selectedDay) / dayMs) * 100}%`,
                                width: `${(duration / dayMs) * 100}%`,
                                top: 8 + index * 42,
                              }}
                              title={`${e.name} · ${s.label} · ${date(s.start_at)} ${clock(s.start_at)} – ${date(s.end_at)} ${clock(s.end_at)}`}
                              onClick={() =>
                                setDetail({ shift: s, employee: e })
                              }
                            >
                              {s.label} · {clock(s.start_at)}–{clock(s.end_at)}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {roster.length === 0 && (
            <p className="sw-empty-notice">Không có nhân viên phù hợp.</p>
          )}
        </div>
      )}
      {showCaption && (
        <p className="sw-caption">
          Giờ Việt Nam · Giờ phân công theo{" "}
          {schedule?.state === "draft" ? "bản nháp" : "lịch công bố"}, chưa phải
          giờ công tính lương.
        </p>
      )}
      <div className="sw-toast-region" role="status" aria-live="polite">
        {notice && (
          <div className="sw-toast">
            {notice}
            <button
              aria-label="Đóng thông báo chế độ lịch"
              onClick={() => setNotice("")}
            >
              <X size={17} />
            </button>
          </div>
        )}
      </div>
      <Modal
        open={overview}
        className="sw-overview-modal"
        description={null}
        title={`Tổng quan ${weekLabel(dayKey(period.start_at))} (${date(days[0])} – ${date(days[6])})`}
        onClose={() => setOverview(false)}
      >
        <dl className="sw-overview">
          <div>
            <dt>Quỹ lương</dt>
            <dd>
              <Link to="/payroll/company" aria-label="Cấu hình quỹ lương">
                <Settings size={17} />
              </Link>{" "}
              Chưa cấu hình
            </dd>
          </div>
          <div>
            <dt>Tổng lương theo lịch</dt>
            <dd>Chưa có dữ liệu</dd>
          </div>
          <div>
            <dt>Tổng số giờ được xếp lịch</dt>
            <dd>{hours(totalMinutes)}h</dd>
          </div>
          <div>
            <dt>Tổng số giờ được xếp lịch thường</dt>
            <dd>Chưa phân loại</dd>
          </div>
          <div>
            <dt>Tổng số giờ được xếp lịch tăng ca</dt>
            <dd>Chưa phân loại</dd>
          </div>
          <div>
            <dt>Tổng số nhân viên được xếp lịch</dt>
            <dd>{assignedEmployees.size}</dd>
          </div>
          <div>
            <dt>Tổng số ca đã phân công</dt>
            <dd>{assignedShifts.size}</dd>
          </div>
          <div>
            <dt>Tổng số ca đã tạo</dt>
            <dd>{shifts.length}</dd>
          </div>
        </dl>
        <p className="muted">
          Toàn bộ tuần của cơ sở, không áp dụng bộ lọc đang xem. Tổng giờ cộng
          theo từng nhân viên, chỉ lấy phần giao với tuần này. Ca qua đêm được
          tính một lần.
        </p>
      </Modal>
      <Modal
        open={!!adding}
        onClose={() => setAdding(null)}
        title={
          adding?.employee
            ? `Thêm phân công · ${adding.employee.name}`
            : "Thêm phân công"
        }
        description={
          adding
            ? `Ngày ${date(adding.day)} · Chọn ca và vị trí để kiểm tra người phù hợp.`
            : null
        }
      >
        {adding && (
          <div className="sw-add-options">
            {shifts
              .filter(
                (s) =>
                  overlap(
                    s,
                    Date.parse(adding.day),
                    Date.parse(adding.day) + dayMs,
                  ) > 0,
              )
              .map((s) => (
                <div key={s.id}>
                  <strong>
                    {s.label} · {clock(s.start_at)}–{clock(s.end_at)}
                  </strong>
                  {s.requirements.map((r) => (
                    <button
                      className="sw-detail-link"
                      key={r.id}
                      onClick={() => {
                        setAdding(null);
                        onChoose(s, r);
                      }}
                    >
                      {r.label} · Xem nhân viên phù hợp ›
                    </button>
                  ))}
                </div>
              ))}
            {!shifts.some(
              (s) =>
                overlap(
                  s,
                  Date.parse(adding.day),
                  Date.parse(adding.day) + dayMs,
                ) > 0,
            ) && (
              <p>Ngày này chưa có ca. Tạo ca trước khi phân công nhân viên.</p>
            )}
            <Link className="button secondary" to="/shifts">
              Thêm hoặc quản lý ca làm việc
            </Link>
          </div>
        )}
      </Modal>
      <Modal
        open={!!detail}
        title={
          detail
            ? `${detail.employee.name} · ${detail.shift.label}`
            : "Chi tiết ca"
        }
        onClose={() => setDetail(null)}
      >
        {detail && (
          <>
            <p>
              {date(detail.shift.start_at)} {clock(detail.shift.start_at)} →{" "}
              {date(detail.shift.end_at)} {clock(detail.shift.end_at)}
            </p>
            <p>
              Giờ phân công:{" "}
              {hours(
                (Date.parse(detail.shift.end_at) -
                  Date.parse(detail.shift.start_at)) /
                  60000,
              )}
              h
            </p>
            {detail.shift.requirements.map((r) => (
              <button
                className="sw-detail-link"
                key={r.id}
                onClick={() => {
                  const s = detail.shift;
                  setDetail(null);
                  onChoose(s, r);
                }}
              >
                Xem phân công · {r.label} ›
              </button>
            ))}
          </>
        )}
      </Modal>
    </section>
  );
}
