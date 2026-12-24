import { CalendarField, CalendarPicker } from "../CalendarField";
import { KnowledgeSupportButton } from "../KnowledgeAssistant";
import { OwnerHomeTotals, OwnerBranchSummary } from "./OwnerBranchSummary";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  RotateCw,
  ChevronRight,
  ClipboardCheck,
  CalendarDays,
  Coffee,
  Store,
  Fingerprint,
  Paintbrush,
} from "lucide-react";
import { api, setActiveBranch } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission, routeAllowed } from "../access";
import { ErrorBox, Loading, Modal } from "../components";
import { dayKey, clock, hours } from "../time";
import type { Schedule, Shift } from "../types";
import type { Task } from "../task-types";
import "./dashboard.css";
import { WifiAttendanceAction } from "./AttendanceWifi";

const attendanceMetrics = [
  ["late", "Đi muộn"],
  ["early", "Về sớm"],
  ["forgot_in", "Quên check-in"],
  ["forgot_out", "Quên check-out"],
  ["leave", "Nghỉ phép"],
  ["absent", "Nghỉ không phép"],
  ["extra", "Ca phát sinh"],
  [
    "duplicate_devices",
    "Trùng thiết bị",
    "Số passkey ghi nhận ở nhiều hồ sơ trong ngày. Passkey không định danh phần cứng.",
  ],
] as const;

type DailyAttendance = Record<(typeof attendanceMetrics)[number][0], number>;

export function Dashboard() {
  const { me, periods } = useWorkspace();
  const location = useLocation();
  const today = dayKey(new Date().toISOString());
  const [draftDay, setDraftDay] = useState(today);
  const [selectedDay, setSelectedDay] = useState(today);
  const [payrollSummaryOpen, setPayrollSummaryOpen] = useState(false);
  const canViewPayroll = routeAllowed(me, "/payroll");
  const canViewWork = hasPermission(me, "attendance.read");
  const attendanceSummary = useQuery({
    queryKey: ["dashboard-attendance", me.branch.id, selectedDay],
    queryFn: () =>
      api<DailyAttendance>(`/attendance/daily-summary?day=${selectedDay}`),
    enabled: canViewWork,
  });
  const period = periods?.find(
    (p) => dayKey(p.start_at) <= selectedDay && dayKey(p.end_at) > selectedDay,
  );
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: me.role === "owner",
  });
  const shifts = useQuery({
    queryKey: ["shifts", period?.id],
    queryFn: () => api<Shift[]>(`/periods/${period!.id}/shifts`),
    enabled: !!period,
  });
  const schedules = useQuery({
    queryKey: ["schedules", period?.id],
    queryFn: () => api<Schedule[]>(`/periods/${period!.id}/schedules`),
    enabled: !!period,
  });
  const tasks = useQuery({
    queryKey: ["dashboard-tasks", me.branch.id, selectedDay],
    queryFn: () =>
      api<{ items: Task[]; total: number }>(
        `/staff-tasks?due_from=${selectedDay}&due_to=${selectedDay}&page=1`,
      ),
    enabled: hasPermission(me, "tasks.read"),
  });
  const work = useQuery({
    queryKey: [
      "dashboard-approved-work",
      me.branch.id,
      selectedDay.slice(0, 7),
    ],
    queryFn: () =>
      api<{
        days: {
          employee_id: string;
          name: string;
          day: string;
          seconds: number;
        }[];
      }>(`/attendance/work?month=${selectedDay.slice(0, 7)}`),
    enabled: canViewWork,
  });
  const current = schedules.data?.find((s) => s.state === "published");
  const start = Date.parse(selectedDay + "T00:00:00+07:00"),
    end = start + 86400000;
  const dayShifts = (shifts.data || []).filter(
    (s) => Date.parse(s.start_at) < end && Date.parse(s.end_at) > start,
  );
  const assigned = (current?.assignments || []).filter((a) =>
    dayShifts.some((s) => s.id === a.shift_id),
  );
  const staffed = dayShifts.filter((s) =>
    assigned.some((a) => a.shift_id === s.id),
  );
  const workDay = work.data?.days.filter((d) => d.day === selectedDay) || [];
  const scheduledMinutes = assigned.reduce((sum, a) => {
    const s = dayShifts.find((s) => s.id === a.shift_id)!;
    return (
      sum +
      (Math.min(Date.parse(s.end_at), end) -
        Math.max(Date.parse(s.start_at), start)) /
        60000
    );
  }, 0);
  const loading = shifts.isLoading || schedules.isLoading;
  const scheduleError = shifts.error || schedules.error;
  function reset() {
    setDraftDay(today);
    setSelectedDay(today);
    if (period) {
      void shifts.refetch();
      void schedules.refetch();
    }
    if (hasPermission(me, "tasks.read")) void tasks.refetch();
    if (canViewWork && selectedDay === today) {
      void work.refetch();
      void attendanceSummary.refetch();
    }
  }
  const attendanceValue = (key: keyof DailyAttendance) =>
    attendanceSummary.isLoading
      ? "…"
      : attendanceSummary.isError
        ? "—"
        : (attendanceSummary.data?.[key] ?? "—");
  const attendanceError = attendanceSummary.error && (
    <ErrorBox
      error={attendanceSummary.error}
      retry={() => void attendanceSummary.refetch()}
    />
  );
  const summary = new URLSearchParams(location.search).get("summary");
  if (
    me.role === "owner" &&
    window.matchMedia("(max-width: 700px)").matches &&
    (summary === "work" || summary === "payroll")
  ) {
    return (
      <OwnerBranchSummary
        kind={summary}
        initialMonth={selectedDay.slice(0, 7)}
      />
    );
  }
  return (
    <div className="owner-dashboard">
      <h1 className="sr-only">Tổng quan</h1>
      {me.role === "owner" && (
        <div className="owner-mobile-home">
          <header className="omh-hero">
            <KnowledgeSupportButton className="khub-guide-owner-home" />
            <h2>Chào buổi sáng</h2>
            <div className="omh-person">
              <span>👤</span>
              <div>
                <strong>{me.name}</strong>
                <p>Chủ thương hiệu</p>
              </div>
            </div>
          </header>
          {location.state?.wifiSaved && (
            <div className="omh-success" role="status">
              <img src="/icons/khub-app.png" alt="" />
              <div>
                <strong>Tạo WiFi chấm công</strong>
                <small>bây giờ</small>
                <p>
                  {me.name} vừa cấu hình WiFi chấm công cho chi nhánh{" "}
                  {me.branch.name}
                </p>
              </div>
            </div>
          )}
          <div className="omh-actions">
            <div>
              <Fingerprint />
              <WifiAttendanceAction />
            </div>
            <Link to="/approvals">
              <Paintbrush /> Yêu cầu chờ duyệt
            </Link>
          </div>
          <section className="omh-overview">
            <div className="omh-filters">
              <label>
                <Store />
                <select
                  aria-label="Cơ sở"
                  value={me.branch.id}
                  onChange={(e) => {
                    setActiveBranch(e.target.value);
                    window.location.assign("/app");
                  }}
                >
                  {(branches.data || [me.branch]).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <CalendarPicker
                label="Chọn ngày tổng quan"
                type="date"
                required
                value={selectedDay}
                commit={(day) => {
                  setSelectedDay(day);
                  setDraftDay(day);
                }}
                trigger={(open, id, expanded) => (
                  <button
                    type="button"
                    className="omh-date"
                    aria-haspopup="dialog"
                    aria-controls={id}
                    aria-expanded={expanded}
                    onClick={() => open()}
                  >
                    <CalendarDays size={16} aria-hidden="true" />
                    <span className="sr-only">Chọn ngày </span>
                    {selectedDay.split("-").reverse().join("/")}
                  </button>
                )}
              />
            </div>
            <div className="omh-title">
              <h3>Tổng quan ngày</h3>
              <Link to="/attendance">Xem chi tiết ›</Link>
            </div>
            {canViewWork && (
              <>
                <div className="omh-metrics">
                  {attendanceMetrics.map(([key, label, hint]) => (
                    <div key={key} title={hint}>
                      <span>{attendanceValue(key)}</span>
                      {label}
                    </div>
                  ))}
                </div>
                {attendanceError}
              </>
            )}
            <div className="omh-task">
              <ClipboardCheck />
              <h3>Công việc</h3>
              <p>
                {tasks.data?.total
                  ? `${tasks.data.total} việc đến hạn`
                  : "Chưa có công việc nào. Cấu hình giao việc tự động để theo dõi tiến độ tại đây"}
              </p>
              <Link to="/tasks/automatic">Cấu hình ngay</Link>
            </div>
          </section>
          <OwnerHomeTotals month={selectedDay.slice(0, 7)} />
        </div>
      )}
      <form
        className="od-filter"
        onSubmit={(e) => {
          e.preventDefault();
          setSelectedDay(draftDay);
        }}
      >
        {branches.data ? (
          <select
            aria-label="Chi nhánh tổng quan"
            value={me.branch.id}
            onChange={(e) => {
              setActiveBranch(e.target.value);
              window.location.assign("/app");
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
          <span className="od-branch-name">{me.branch.name}</span>
        )}
        <CalendarField
          type="date"
          required
          aria-label="Ngày tổng quan"
          value={draftDay}
          onChange={(e) => setDraftDay(e.target.value)}
        />
        <button className="od-primary" type="submit">
          Lọc
        </button>
        <button
          className="od-reset"
          type="button"
          aria-label="Đặt lại tổng quan"
          onClick={reset}
        >
          <RotateCw size={18} />
        </button>
      </form>
      <div className="od-columns">
        <div className="od-left">
          <section className="od-hero">
            <div className="od-hero-data">
              <h2>Tổng ca làm việc</h2>
              <strong className="od-total">
                {loading ? "…" : scheduleError ? "—" : dayShifts.length}
              </strong>
              <div className="od-hero-rule" />
              <p>
                <b>
                  {loading
                    ? "…"
                    : scheduleError
                      ? "—"
                      : new Set(assigned.map((a) => a.employee_id)).size}
                </b>
                Nhân viên được xếp lịch
              </p>
              <p>
                <b>
                  {work.isLoading
                    ? "…"
                    : !work.data || work.error
                      ? "—"
                      : new Set(workDay.map((d) => d.employee_id)).size}
                </b>
                Nhân viên có công đã duyệt
              </p>
            </div>
            <img
              className="od-cafe-art"
              src="/dashboard/cafe-shift-summary.webp"
              alt=""
              width={840}
              height={630}
              decoding="async"
            />
          </section>
          {!!scheduleError && (
            <ErrorBox
              error={scheduleError}
              retry={() => {
                void shifts.refetch();
                void schedules.refetch();
              }}
            />
          )}
          {canViewWork && (
            <>
              <section className="od-metrics" aria-label="Tình trạng chấm công">
                {attendanceMetrics.map(([key, label, hint]) => (
                  <div className="od-metric" key={key} title={hint}>
                    <strong>{attendanceValue(key)}</strong>
                    <span>{label}</span>
                  </div>
                ))}
              </section>
              {attendanceError}
            </>
          )}
        </div>
        <div className="od-right">
          <section className="od-payroll" aria-label="Tổng lương trong ngày">
            <Coffee className="od-payroll-art" size={150} />
            <div>
              <strong>—</strong>
              <span>Lương dự kiến</span>
            </div>
            <div>
              <strong>—</strong>
              <span>Lương đến hiện tại</span>
            </div>
            {canViewPayroll && (
              <button
                className="od-payroll-open"
                type="button"
                aria-label="Mở tóm tắt lương trong ngày"
                aria-haspopup="dialog"
                onClick={() => setPayrollSummaryOpen(true)}
              >
                <ChevronRight size={25} aria-hidden="true" />
              </button>
            )}
            <small>Chưa có dữ liệu lương ngày.</small>
          </section>
          {canViewPayroll && payrollSummaryOpen && (
            <Modal
              open
              title="Tóm tắt lương trong ngày"
              description={null}
              className="od-payroll-summary"
              onClose={() => setPayrollSummaryOpen(false)}
            >
              <p className="od-payroll-summary-note">
                {me.branch.name} · {selectedDay.split("-").reverse().join("/")}
              </p>
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Chi tiết tổng hợp trong ngày"
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Nhân viên</th>
                      <th scope="col">Công đã duyệt</th>
                      <th scope="col">Lương ngày dự kiến</th>
                      <th scope="col">Lương ngày thực nhận</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workDay.map((record, index) => (
                      <tr key={record.employee_id}>
                        <td>{index + 1}</td>
                        <td>{record.name}</td>
                        <td>{hours(record.seconds / 60)} giờ</td>
                        <td>—</td>
                        <td>—</td>
                      </tr>
                    ))}
                    {!workDay.length && (
                      <tr>
                        <td colSpan={5}>
                          {work.isLoading
                            ? "Đang tải công đã duyệt…"
                            : work.error
                              ? "Không tải được công đã duyệt."
                              : !canViewWork
                                ? "Tài khoản chưa có quyền xem công đã duyệt."
                                : "Chưa có công đã duyệt cho ngày này."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="od-payroll-summary-note">
                KHub chưa có số liệu lương theo ngày. Bảng chỉ hiển thị công
                thực đã được duyệt.
              </p>
              <Link className="button secondary" to="/payroll">
                Mở bảng lương theo kỳ
              </Link>
            </Modal>
          )}
          <section className="od-schedule-panel">
            {loading ? (
              <Loading variant="calendar" />
            ) : scheduleError ? (
              <p>Chưa tải được lịch làm việc.</p>
            ) : !staffed.length ? (
              <>
                <img
                  className="od-empty-art"
                  src="/dashboard/cafe-schedule-empty.webp"
                  width={540}
                  height={360}
                  alt=""
                  decoding="async"
                />
                <p>Chưa có lịch công bố</p>
                {routeAllowed(me, "/schedule") && (
                  <Link to="/schedule">
                    Mở lịch làm việc <ChevronRight size={16} />
                  </Link>
                )}
              </>
            ) : (
              <>
                <div className="od-schedule-heading">
                  <h2>Lịch trong ngày</h2>
                  <CalendarDays size={23} />
                </div>
                <p className="od-day-summary">
                  {staffed.length} ca ·{" "}
                  {new Set(assigned.map((a) => a.employee_id)).size} nhân viên ·{" "}
                  {hours(scheduledMinutes)} giờ phân công
                </p>
                <div
                  className="od-shift-list"
                  tabIndex={0}
                  role="region"
                  aria-label="Các ca trong ngày"
                >
                  {staffed.map((s) => (
                    <Link className="od-shift-row" key={s.id} to="/schedule">
                      <span className="od-shift-icon">
                        <CalendarDays size={21} />
                      </span>
                      <span>
                        <strong>{s.label}</strong>
                        <small>
                          {clock(s.start_at)} – {clock(s.end_at)}
                          {dayKey(s.start_at) !== dayKey(s.end_at)
                            ? " · qua đêm"
                            : ""}
                        </small>
                      </span>
                      <b>
                        {assigned.filter((a) => a.shift_id === s.id).length}{" "}
                        người
                      </b>
                      <ChevronRight size={16} />
                    </Link>
                  ))}
                </div>
                <Link className="od-all-schedule" to="/schedule">
                  Xem lịch làm việc <ChevronRight size={16} />
                </Link>
              </>
            )}
          </section>
        </div>
        <section className="od-tasks">
          <ClipboardCheck size={24} aria-hidden="true" />
          <h2>Công việc</h2>
          {!hasPermission(me, "tasks.read") ? (
            <p>Bạn chưa có quyền xem công việc của cơ sở.</p>
          ) : tasks.isLoading ? (
            <Loading />
          ) : tasks.error ? (
            <ErrorBox error={tasks.error} retry={() => tasks.refetch()} />
          ) : !tasks.data?.total ? (
            <p>Chưa có việc đến hạn.</p>
          ) : (
            <>
              <p>{tasks.data.total} công việc đến hạn trong ngày</p>
              <ul tabIndex={0} aria-label="Công việc đến hạn">
                {tasks.data.items.slice(0, 3).map((t) => (
                  <li key={t.id}>
                    {t.title}
                    <span>{t.name}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {routeAllowed(me, "/tasks") && (
            <Link to="/tasks">
              Xem công việc <ChevronRight size={15} />
            </Link>
          )}
          {hasPermission(me, "tasks.automation") && (
            <Link to="/tasks/automatic">
              Cấu hình tự động <ChevronRight size={15} />
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
