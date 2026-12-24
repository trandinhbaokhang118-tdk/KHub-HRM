import { Link } from "react-router-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, setActiveBranch } from "./api";
import {
  Clock3,
  Users,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Info,
  Coins,
  Copy,
  Table2,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { useWorkspace } from "./workspace";
import { ErrorBox, Modal } from "./components";
import { clock, date, dayKey, hours, localInput, toISO } from "./time";
import type {
  Assignment,
  Employee,
  Requirement,
  Schedule,
  Shift,
} from "./types";
import { CalendarField } from "./CalendarField";
import { ScheduleCopyDialog } from "./ScheduleCopyDialog";
import { ScheduleWeekPicker } from "./ScheduleWeekPicker";
import { weekLabel } from "./schedule-week";
import "./schedule-views.css";

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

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
  canAddEmployees,
  canAddExtra,
  onExtraSaved,
  canCopy,
  showCaption,
  toolbarActions,
  toolbarFeedback,
}: {
  shifts: Shift[];
  employees: Employee[];
  schedule?: Schedule;
  onChoose: (shift: Shift, req: Requirement) => void;
  showCaption: boolean;
  toolbarActions?: ReactNode;
  toolbarFeedback?: ReactNode;
  canAddEmployees: boolean;
  canAddExtra: boolean;
  canCopy: boolean;
  onExtraSaved: () => Promise<void>;
}) {
  const { me, period, periods, selectPeriod } = useWorkspace();
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: me.role === "owner",
  });
  const openShifts = useQuery({
    queryKey: ["open-shifts", me.branch.id],
    queryFn: () => api<{ shift_id: string; employee_id: string }[]>("/attendance-device/open-shifts"),
    enabled: me.role === "owner" && !!period,
    refetchInterval: 5000,
    refetchOnWindowFocus: "always",
  });
  const activePairs = new Set(
    (me.role === "owner" && !openShifts.isError ? openShifts.data ?? [] : [])
      .map((row) => row.shift_id + ":" + row.employee_id),
  );
  const inShift = (shift: Shift, employeeId: string) =>
    activePairs.has(shift.id + ":" + employeeId);
  const activeLabel = (shift: Shift, employeeId: string) =>
    inShift(shift, employeeId) && <b className="sw-working">Đang trong ca</b>;
  const [view, setView] = useState<View>("shift");
  const [notice, setNotice] = useState("");
  const [copyOpen, setCopyOpen] = useState(false);
  const [overview, setOverview] = useState(false);
  const [adding, setAdding] = useState<{
    day: string;
    employee?: Employee;
  } | null>(null);
  const [extra, setExtra] = useState<{ day: string; shift?: Shift } | null>(
    null,
  );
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
  const employeeNames = new Map(
    employees.map((employee) => [employee.id, employee.name]),
  );
  const showPositions = me.branch.show_positions !== false;
  const assignedPositions = new Map(
    visibleAssignments.map((a) => [
      a.shift_id + ":" + a.employee_id,
      a.requirement_id,
    ]),
  );
  function assignmentCard(shift: Shift, assignment: Assignment) {
    const requirement = shift.requirements.find(
      (item) => item.id === assignment.requirement_id,
    );
    return (
      <button
        type="button"
        className="sw-extra-card"
        key={assignment.id}
        onClick={requirement ? () => onChoose(shift, requirement) : undefined}
        disabled={!requirement}
      >
        <strong>{shift.label}</strong>
        {showPositions && requirement && <small>{requirement.label}</small>}
        <span>
          {clock(shift.start_at)} – {clock(shift.end_at)}
          {dayKey(shift.start_at) !== dayKey(shift.end_at) && " · Qua đêm"}
        </span>
        <small>
          {employeeNames.get(assignment.employee_id) ?? "Nhân viên"}
        </small>
        {activeLabel(shift, assignment.employee_id)}
      </button>
    );
  }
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
  const rows = [
    ...new Set(visibleShifts.filter((s) => !s.is_extra).map((s) => s.label)),
  ];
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
    const roleId = assignedPositions.get(s.id + ":" + e.id);
    const position =
      showPositions && s.requirements.find((r) => r.id === roleId);
    return (
      <button
        className="sw-assignment"
        key={s.id}
        onClick={() => setDetail({ shift: s, employee: e })}
      >
        <strong>{s.label}</strong>
        {activeLabel(s, e.id)}
        {position && <small>{position.label}</small>}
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
      {me.role === "owner" && openShifts.isError && (
        <p role="status">Chưa cập nhật được trạng thái vào ca. Đang thử lại…</p>
      )}
      {copyOpen && (
        <ScheduleCopyDialog
          branchId={me.branch.id}
          initialPeriod={period}
          periods={periods || [period]}
          onClose={() => setCopyOpen(false)}
          onSelect={(id) => selectPeriod?.(id)}
        />
      )}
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
          <div className="sw-filter-actions">
            <input
              aria-label="Tìm nhân viên trong lịch"
              placeholder="Tìm nhân viên"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="sw-filter-button" type="submit">
              Lọc
            </button>
            {canCopy && (
              <button
                type="button"
                className="sw-icon-action"
                aria-label="Sao chép lịch làm việc"
                title="Sao chép lịch làm việc"
                onClick={() => setCopyOpen(true)}
              >
                <Copy size={18} />
              </button>
            )}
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
                  new Blob(["\ufeff" + csv], {
                    type: "text/csv;charset=utf-8",
                  }),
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
          </div>
        </form>
        <button
          className="sw-overview-button"
          aria-label="Tổng quan cả tuần"
          title="Tổng quan cả tuần"
          onClick={() => setOverview(true)}
        >
          <Coins size={19} /> <span>Tổng quan cả tuần</span>
        </button>
        {toolbarActions}
      </div>
      {toolbarFeedback}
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
                              !s.is_extra &&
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
                              <div className="sw-extra-group" key={s.id}>
                                {assigned.map((assignment) =>
                                  assignmentCard(s, assignment),
                                )}
                                {assigned.length < required && (
                                  <article className="sw-shift is-short">
                                    {!assigned.length && (
                                      <strong>
                                        {clock(s.start_at)} – {clock(s.end_at)}
                                        {dayKey(s.start_at) !==
                                          dayKey(s.end_at) && " · Qua đêm"}
                                      </strong>
                                    )}
                                    <small>
                                      {assigned.length}/{required} vị trí
                                      {filtered ? " trong bộ lọc" : ""}
                                    </small>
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
                                )}
                                {canAddEmployees &&
                                  s.requirements.length > 0 && (
                                    <button
                                      type="button"
                                      className="sw-cell-add"
                                      aria-label={`Thêm nhân viên vào ${s.label} ngày ${dayKey(day)}`}
                                      onClick={() =>
                                        setExtra({ day, shift: s })
                                      }
                                    >
                                      <Plus size={18} aria-hidden="true" />
                                    </button>
                                  )}
                              </div>
                            );
                          })}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="sw-extra-row">
                <th scope="row">Ca phát sinh</th>
                {days.map((day) => {
                  const groups = new Map<string, Shift[]>();
                  for (const shift of visibleShifts) {
                    if (
                      !shift.is_extra ||
                      dayKey(shift.start_at) !== dayKey(day)
                    )
                      continue;
                    const key = JSON.stringify([
                      shift.label,
                      shift.start_at,
                      shift.end_at,
                    ]);
                    const group = groups.get(key) ?? [];
                    group.push(shift);
                    groups.set(key, group);
                  }
                  return (
                    <td key={day}>
                      {[...groups.entries()].map(([key, group]) => (
                        <div className="sw-extra-group" key={key}>
                          {group.flatMap((shift) =>
                            visibleAssignments
                              .filter((item) => item.shift_id === shift.id)
                              .map((item) => assignmentCard(shift, item)),
                          )}
                          {canAddEmployees &&
                            group[0].requirements.length > 0 && (
                              <button
                                type="button"
                                className="sw-cell-add"
                                aria-label={`Thêm nhân viên vào ca ${group[0].label} ngày ${dayKey(day)}`}
                                onClick={() =>
                                  setExtra({ day, shift: group[0] })
                                }
                              >
                                <Plus size={18} />
                              </button>
                            )}
                        </div>
                      ))}
                      {canAddExtra && (
                        <button
                          type="button"
                          className="sw-cell-add"
                          aria-label={`Thêm ca phát sinh ngày ${dayKey(day)}`}
                          onClick={() => setExtra({ day })}
                        >
                          <Plus size={18} aria-hidden="true" />
                          {groups.size > 0 && <span>Ca mới</span>}
                        </button>
                      )}
                    </td>
                  );
                })}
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
                              data-active={inShift(s,e.id)}
                              style={{
                                left: `${((from - selectedDay) / dayMs) * 100}%`,
                                width: `${(duration / dayMs) * 100}%`,
                                top: 8 + index * 42,
                              }}
                              title={`${inShift(s,e.id) ? "Đang trong ca · " : ""}${e.name} · ${s.label} · ${date(s.start_at)} ${clock(s.start_at)} – ${date(s.end_at)} ${clock(s.end_at)}`}
                              onClick={() =>
                                setDetail({ shift: s, employee: e })
                              }
                            >
                              {inShift(s,e.id) && "Đang trong ca · "}{s.label} · {clock(s.start_at)}–{clock(s.end_at)}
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
      {extra && (
        <ExtraShiftForm
          day={extra.day}
          shift={extra.shift}
          schedule={schedule}
          periodId={period.id}
          employees={employees}
          assignedIds={
            new Set(
              assignments
                .filter((assignment) => {
                  const shift = shiftMap.get(assignment.shift_id);
                  return (
                    extra.shift &&
                    (shift?.id === extra.shift.id ||
                      (extra.shift.is_extra &&
                        shift?.is_extra &&
                        shift.label === extra.shift.label &&
                        shift.start_at === extra.shift.start_at &&
                        shift.end_at === extra.shift.end_at))
                  );
                })
                .map((assignment) => assignment.employee_id),
            )
          }
          onClose={() => setExtra(null)}
          onSaved={onExtraSaved}
        />
      )}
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
              {activeLabel(detail.shift, detail.employee.id)}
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

function ExtraShiftForm({
  day,
  shift,
  schedule,
  periodId,
  employees,
  assignedIds,
  onClose,
  onSaved,
}: {
  day: string;
  shift?: Shift;
  schedule?: Schedule;
  periodId: string;
  employees: Employee[];
  assignedIds: Set<string>;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [label, setLabel] = useState(shift?.label ?? "");
  const [start, setStart] = useState(
    shift ? localInput(shift.start_at).slice(11) : "",
  );
  const [end, setEnd] = useState(
    shift ? localInput(shift.end_at).slice(11) : "",
  );
  const [requirementId, setRequirementId] = useState(
    shift?.requirements[0]?.id ?? "",
  );
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [overtime, setOvertime] = useState(false);
  const [workTimeMode, setWorkTimeMode] = useState("scheduled");
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const saving = useRef(false);
  const submission = useRef<{ payload: string; key: string } | null>(null);
  const matches = employees.filter(
    (employee) =>
      employee.active &&
      !assignedIds.has(employee.id) &&
      normalize(
        `${employee.name} ${employee.code} ${employee.email ?? ""} ${employee.department_name ?? ""}`,
      ).includes(normalize(search.trim())),
  );
  const allSelected =
    matches.length > 0 &&
    matches.every((employee) => selected.includes(employee.id));
  const selectedOutsideResults = selected.filter(
    (id) => !matches.some((employee) => employee.id === id),
  );
  return (
    <Modal
      open
      title={`${shift ? "Thêm nhân viên vào " + shift.label : "Thêm ca phát sinh"} ${date(day, { weekday: "long" })} - ${date(day, { day: "2-digit", month: "2-digit", year: "numeric" })}`}
      onClose={() => {
        if (!saving.current) onClose();
      }}
      wide
      className="sw-extra-modal"
      description={null}
      dismissible={!pending}
    >
      <form
        className="sw-extra-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (
            saving.current ||
            !selected.length ||
            !label.trim() ||
            (shift && (!schedule || !requirementId))
          )
            return;
          saving.current = true;
          setPending(true);
          setError(null);
          const endDay =
            end <= start
              ? dayKey(new Date(Date.parse(day) + dayMs).toISOString())
              : dayKey(day);
          try {
            const employee_ids = [...selected].sort();
            const body =
              shift && schedule
                ? {
                    version: schedule.version,
                    requirement_id: requirementId,
                    employee_ids,
                  }
                : {
                    label: label.trim(),
                    start_at: toISO(`${dayKey(day)}T${start}`),
                    end_at: toISO(`${endDay}T${end}`),
                    employee_ids,
                    overtime,
                    work_time_mode: workTimeMode,
                  };
            const payload = JSON.stringify(body);
            if (submission.current?.payload !== payload) {
              submission.current = { payload, key: crypto.randomUUID() };
            }
            await api(
              shift && schedule
                ? `/schedules/${schedule.id}/additional-assignments`
                : `/periods/${periodId}/extra-shifts`,
              "POST",
              body,
              true,
              submission.current.key,
            );
            await onSaved();
            onClose();
          } catch (failure) {
            setError(failure);
          } finally {
            saving.current = false;
            setPending(false);
          }
        }}
      >
        <fieldset disabled={pending}>
          <label>
            <span>
              {shift ? "Tên ca" : "Tên ca phát sinh"}{" "}
              <b aria-hidden="true">*</b>
            </span>
            <input
              required
              maxLength={80}
              placeholder="Nhập tên ca"
              value={label}
              readOnly={!!shift}
              onChange={(event) => setLabel(event.target.value)}
            />
          </label>
          <div className="sw-extra-times">
            <label>
              <span>
                Giờ bắt đầu <b aria-hidden="true">*</b>
              </span>
              <CalendarField
                type="time"
                required
                value={start}
                readOnly={!!shift}
                onChange={(event) => setStart(event.target.value)}
              />
            </label>
            <label>
              <span>
                Giờ kết thúc <b aria-hidden="true">*</b>
              </span>
              <CalendarField
                type="time"
                required
                value={end}
                readOnly={!!shift}
                onChange={(event) => setEnd(event.target.value)}
              />
            </label>
          </div>
          {shift && shift.requirements.length > 1 && (
            <label>
              Vị trí
              <select
                value={requirementId}
                onChange={(event) => setRequirementId(event.target.value)}
              >
                {shift.requirements.map((req) => (
                  <option key={req.id} value={req.id}>
                    {req.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {start && end && end < start && (
            <small>Ca kết thúc vào ngày hôm sau.</small>
          )}
          <div
            className="sw-extra-picker"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setPickerOpen(false);
              }
            }}
          >
            <span className="sw-extra-label">Chọn nhân viên</span>
            <div className="sw-extra-picker-anchor">
              <button
                type="button"
                className="sw-extra-picker-trigger"
                aria-expanded={pickerOpen}
                aria-controls={
                  pickerOpen ? "sw-extra-employee-options" : undefined
                }
                aria-label="Chọn nhân viên"
                onClick={() => setPickerOpen(!pickerOpen)}
              >
                <span aria-live="polite">
                  {selected.length
                    ? `Đã chọn ${selected.length} nhân viên`
                    : "Chọn nhân viên"}
                </span>
                <ChevronDown size={17} aria-hidden="true" />
              </button>
              {pickerOpen && (
                <div
                  id="sw-extra-employee-options"
                  className="sw-extra-picker-panel"
                  role="group"
                  aria-label="Danh sách nhân viên"
                >
                  <input
                    type="search"
                    aria-label="Tìm nhân viên"
                    autoComplete="off"
                    value={search}
                    placeholder="Nhập tên, mã hoặc email"
                    onChange={(event) => setSearch(event.target.value)}
                  />
                  <div className="sw-extra-options">
                    {matches.length ? (
                      <>
                        <button
                          type="button"
                          className="sw-extra-select-all"
                          aria-pressed={allSelected}
                          disabled={
                            !allSelected &&
                            selectedOutsideResults.length + matches.length > 50
                          }
                          onClick={() =>
                            setSelected(
                              allSelected
                                ? selectedOutsideResults
                                : [
                                    ...selectedOutsideResults,
                                    ...matches.map((employee) => employee.id),
                                  ],
                            )
                          }
                        >
                          {search.trim()
                            ? "Chọn tất cả kết quả"
                            : "Chọn tất cả"}
                        </button>
                        {matches.map((employee) => (
                          <button
                            type="button"
                            className="sw-extra-employee"
                            key={employee.id}
                            aria-pressed={selected.includes(employee.id)}
                            disabled={
                              selected.length >= 50 &&
                              !selected.includes(employee.id)
                            }
                            onClick={() =>
                              setSelected(
                                selected.includes(employee.id)
                                  ? selected.filter((id) => id !== employee.id)
                                  : [...selected, employee.id],
                              )
                            }
                          >
                            <strong>{employee.name}</strong>
                            <small>
                              {[employee.code, employee.email]
                                .filter(Boolean)
                                .join(" - ")}
                            </small>
                            {employee.department_name && (
                              <small>Bộ phận: {employee.department_name}</small>
                            )}
                          </button>
                        ))}
                      </>
                    ) : (
                      <p>Không có nhân viên phù hợp.</p>
                    )}
                  </div>
                  {selected.length === 50 && (
                    <small>Đã chọn tối đa 50 nhân viên.</small>
                  )}
                </div>
              )}
            </div>
          </div>
          {!shift && (
            <>
              <label className="sw-extra-overtime">
                <input
                  type="checkbox"
                  role="switch"
                  checked={overtime}
                  onChange={(event) => setOvertime(event.target.checked)}
                />
                Tăng ca
              </label>
              <label>
                <span className="sw-extra-work-label">
                  Cách tính giờ làm việc <Info size={15} aria-hidden="true" />
                </span>
                <select
                  value={workTimeMode}
                  onChange={(event) => setWorkTimeMode(event.target.value)}
                  aria-describedby="sw-extra-work-help"
                >
                  <option value="scheduled">Theo ca làm việc</option>
                  <option value="actual">Theo giờ chấm công</option>
                </select>
              </label>
              <small id="sw-extra-work-help">
                Nhân viên cần có giờ rảnh đã đăng ký phủ toàn bộ ca, kể cả khi
                bật Tăng ca. Giờ tính lương lấy từ công thực tế đã duyệt.
              </small>
            </>
          )}
        </fieldset>
        {error != null && <ErrorBox error={error} />}
        <div className="sw-extra-actions">
          <button
            type="button"
            className="button secondary"
            disabled={pending}
            onClick={onClose}
          >
            Quay lại
          </button>
          <button
            type="submit"
            className="button"
            disabled={
              pending ||
              !selected.length ||
              !label.trim() ||
              !start ||
              !end ||
              start === end
            }
          >
            {pending ? "Đang thêm…" : "Thêm"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
