import { CalendarField } from "../CalendarField";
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

function CafeScene() {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      aria-hidden="true"
      className="od-cafe-art"
    >
      <ellipse cx="216" cy="227" rx="170" ry="26" fill="#a0cedf" />
      <>
        <path
          d="M40 210V80a52 52 0 0 1 104 0v130M270 210V80a52 52 0 0 1 104 0v130"
          fill="#e1f4fa"
          stroke="#9dd7e9"
          strokeWidth="6"
        />
        <path
          d="M92 29v181M40 105h104M322 29v181M270 105h104"
          stroke="#a6dcea"
          strokeWidth="4"
        />
        <path d="M112 0v29m96-29v29m97-29v29" stroke="#8191a5" />
        <path
          d="m91 33 21-14 21 14m54 0 21-14 21 14m55 0 21-14 21 14"
          fill="#68788d"
        />
      </>

      <path d="M97 199h236v15H97z" fill="#819bbd" />
      <path d="M118 214v32m191-32v32" stroke="#778db0" strokeWidth="10" />
      <>
        <path d="M181 194v-75q0-24 26-24h20q25 0 25 24v75" fill="#fcfcfd" />
        <path d="m198 100 19 26 19-26 8 94h-53z" fill="#3d4d69" />
        <circle cx="218" cy="77" r="20" fill="#f2c4ad" />
        <path d="M198 74q-3-31 24-22l13 16-14-4-4 14-9-6z" fill="#66546a" />
        <path
          d="M188 119 160 145l-34-15m120-10 24 25 35-20"
          stroke="#f4c9b0"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M106 126h42M286 121h47"
          stroke="#637994"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M111 123a16 16 0 0 1 32 0" fill="#b0bdcc" />
        <path d="M294 118q14-22 31 0" fill="#f3bf77" />
        <path d="M191 166h57v32h-57z" fill="#ba8e7a" />
        <path d="M194 205v41m47-41v41" stroke="#46546e" strokeWidth="11" />
        <path
          d="M53 222q-17-45-21-68m21 55 14-35m-22 4-20-20"
          stroke="#69ac9f"
          strokeWidth="8"
        />
        <path
          d="M369 223q6-42 23-69m-20 43-15-25"
          stroke="#69ac9f"
          strokeWidth="8"
        />
      </>
    </svg>
  );
}

export function Dashboard() {
  const { me, periods } = useWorkspace();
  const location = useLocation();
  const today = dayKey(new Date().toISOString());
  const [draftDay, setDraftDay] = useState(today);
  const [selectedDay, setSelectedDay] = useState(today);
  const [payrollSummaryOpen, setPayrollSummaryOpen] = useState(false);
  const canViewPayroll = routeAllowed(me, "/payroll");
  const canViewWork = hasPermission(me, "attendance.read");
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
    if (hasPermission(me, "attendance.read")) void work.refetch();
  }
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
              <label>
                <CalendarDays />
                <CalendarField
                  aria-label="Ngày"
                  type="date"
                  value={selectedDay}
                  onChange={(e) => {
                    setSelectedDay(e.target.value);
                    setDraftDay(e.target.value);
                  }}
                />
              </label>
            </div>
            <div className="omh-title">
              <h3>Tổng quan ngày</h3>
              <Link to="/attendance">Xem chi tiết ›</Link>
            </div>
            <div className="omh-metrics">
              {[
                "Đi muộn",
                "Về sớm",
                "Quên check-in",
                "Quên check-out",
                "Nghỉ phép",
                "Nghỉ không phép",
                "Ca phát sinh so với kế hoạch",
              ].map((label) => (
                <div key={label}>
                  <span>—</span>
                  {label}
                </div>
              ))}
            </div>
            <div className="omh-task">
              <ClipboardCheck />
              <h3>Công việc</h3>
              <p>
                {tasks.data?.total
                  ? `${tasks.data.total} công việc đến hạn trong ngày`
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
            <CafeScene />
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
          <section className="od-metrics" aria-label="Tình trạng chấm công">
            {[
              "Đi muộn",
              "Về sớm",
              "Quên check-in",
              "Quên check-out",
              "Nghỉ phép",
              "Nghỉ không phép",
              "Ca phát sinh",
              "Trùng thiết bị",
            ].map((label) => (
              <div className="od-metric" key={label}>
                <strong>—</strong>
                <span>{label}</span>
              </div>
            ))}
          </section>
          <p className="od-data-note">
            Các chỉ số chấm công chưa có dữ liệu tổng hợp để xác định theo ngày.
          </p>
          <section className="od-tasks">
            <ClipboardCheck size={40} />
            <h2>Công việc</h2>
            {!hasPermission(me, "tasks.read") ? (
              <p>Bạn chưa có quyền xem công việc của cơ sở.</p>
            ) : tasks.isLoading ? (
              <Loading />
            ) : tasks.error ? (
              <ErrorBox error={tasks.error} retry={() => tasks.refetch()} />
            ) : !tasks.data?.total ? (
              <p>Chưa có công việc đến hạn trong ngày này.</p>
            ) : (
              <>
                <p>{tasks.data.total} công việc đến hạn trong ngày</p>
                <ul>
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
                Xem danh sách công việc <ChevronRight size={15} />
              </Link>
            )}
            {hasPermission(me, "tasks.automation") && (
              <Link to="/tasks/automatic">
                Cấu hình giao việc tự động <ChevronRight size={15} />
              </Link>
            )}
          </section>
        </div>
        <div className="od-right">
          <section className="od-payroll" aria-label="Tổng lương trong ngày">
            <Coffee className="od-payroll-art" size={150} />
            <div>
              <strong>—</strong>
              <span>Tổng lương ngày dự kiến</span>
            </div>
            <div>
              <strong>—</strong>
              <span>Tổng lương ngày tới thời điểm hiện tại</span>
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
            <small>
              Chưa có dữ liệu lương theo ngày. Giờ phân công chưa phải giờ công
              tính lương.
            </small>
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
                <p>
                  {selectedDay === today ? "Hôm nay" : "Ngày đã chọn"} chưa có
                  lịch làm việc được công bố
                </p>
                {routeAllowed(me, "/schedule") && (
                  <Link to="/schedule">
                    Mở lịch làm việc <ChevronRight size={16} />
                  </Link>
                )}
              </>
            ) : (
              <>
                <div className="od-schedule-heading">
                  <h2>Lịch làm việc trong ngày</h2>
                  <CalendarDays size={23} />
                </div>
                <p className="od-day-summary">
                  {staffed.length} ca ·{" "}
                  {new Set(assigned.map((a) => a.employee_id)).size} nhân viên ·{" "}
                  {hours(scheduledMinutes)} giờ phân công
                </p>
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
                      {assigned.filter((a) => a.shift_id === s.id).length} người
                    </b>
                    <ChevronRight size={16} />
                  </Link>
                ))}
                <Link className="od-all-schedule" to="/schedule">
                  Xem lịch làm việc <ChevronRight size={16} />
                </Link>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
