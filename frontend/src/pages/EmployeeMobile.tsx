import { KnowledgeSupportButton } from "../KnowledgeAssistant";
import { useBranchGreeting, DEFAULT_GREETING } from "../branch-greeting";
import { MessageUnreadBadge } from "../MessageUnreadBadge";
import { useAppUpdate } from "../pwa";
import { localText } from "../locale-labels";
import { useEffect, useState, type ComponentType } from "react";
import {
  Link,
  Navigate,
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Coffee,
  FileText,
  Fingerprint,
  Grid2X2,
  Home,
  MapPin,
  MessageCircle,
  ShieldCheck,
  UserRound,
  WalletCards,
  Search,
  List,
  Headphones,
  ImagePlus,
  Camera,
} from "lucide-react";
import { api } from "../api";
import { useLocale } from "../locale";
import { useWorkspace } from "../workspace";
import { Avatar, Badge, ErrorBox, Loading, Modal } from "../components";
import { MobileAccount } from "./MobileAccount";
import {
  AttendanceCapture,
  AttendanceSessionHistory,
  type AttendanceDeviceStatus,
} from "../AttendanceDevice";
import { AttendanceCalendar } from "./AttendanceCalendar";
import { AttendancePage } from "./Attendance";
import type { OwnShift } from "../types";
import type { Task } from "../task-types";
import { clock, date, dayKey } from "../time";
import "./employee-mobile.css";

const formatHours = (seconds: number) =>
  (seconds / 3600).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
function useLocalClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function EmployeeBottomNav() {
  const { locale } = useLocale();
  const waitingUpdate = useAppUpdate();
  const t = (vi: string, en: string) => localText(locale, vi, en);
  const { me } = useWorkspace();
  useEffect(() => {
    document.documentElement.dataset.hrmNav =
      localStorage.getItem(`khub-mobile-nav:${me.id}`) || "standard";
    return () => {
      delete document.documentElement.dataset.hrmNav;
    };
  }, [me.id]);
  return (
    <nav className="hrm-bottom-nav" aria-label="Điều hướng Khub HRM">
      {[
        ["/employee", t("Trang chủ", "Home"), Home],
        ["/employee/work", t("Tác vụ", "Tasks"), Grid2X2],
        ["/employee/messages", t("Tin nhắn", "Messages"), MessageCircle],
        ["/employee/account", t("Tài khoản", "Account"), UserRound],
      ].map(([path, label, Icon]) => {
        const NavIcon = Icon as typeof Home;
        return (
          <NavLink key={String(path)} end to={String(path)}>
            <span className="hrm-nav-icon mobile-message-icon">
              <NavIcon size={21} />
              {path === "/employee/messages" && <MessageUnreadBadge />}
              {path === "/employee/account" && waitingUpdate && (
                <>
                  <i className="hrm-update-dot" aria-hidden="true" />
                  <span className="sr-only">
                    {t(
                      "Ứng dụng có phiên bản mới",
                      "A new version is available",
                    )}
                  </span>
                </>
              )}
            </span>
            <span>{String(label)}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function PhoneHomeCover({
  userId,
  name,
  branch,
}: {
  userId: string;
  name: string;
  branch: string;
}) {
  const key = `khub-home-cover:${userId}`;
  const avatarKey = `khub-home-avatar:${userId}`;
  const readImage = (storageKey: string) => {
    try {
      return localStorage.getItem(storageKey) || "";
    } catch {
      return "";
    }
  };
  const imagesKey = `khub-home-images:${userId}`;
  const [images, setImages] = useState<{ avatar: string; cover: string }>(
    () => {
      try {
        const saved = JSON.parse(readImage(imagesKey) || "null");
        if (
          typeof saved?.avatar === "string" &&
          typeof saved?.cover === "string"
        )
          return saved;
      } catch {
        // Fall back to the previously saved images.
      }
      return { avatar: readImage(avatarKey), cover: readImage(key) };
    },
  );
  const { avatar, cover } = images;
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      {cover && <img className="phone-custom-cover" src={cover} alt="" />}
      <div className="phone-home-person">
        <button
          type="button"
          className="phone-avatar-edit"
          aria-label="Đổi ảnh đại diện hoặc ảnh bìa"
          onClick={() => {
            setError("");
            setEditing(true);
          }}
        >
          {avatar ? (
            <img className="avatar" src={avatar} alt="" />
          ) : (
            <Avatar name={name} />
          )}
          <span className="phone-avatar-camera" aria-hidden="true">
            <Camera size={13} />
          </span>
        </button>
        <div>
          <strong>{name}</strong>
          <span>{branch}</span>
        </div>
      </div>
      <Modal
        open={editing}
        title="Ảnh trang chủ"
        hideHeader
        focusContainerOnOpen
        className="phone-image-sheet"
        description={null}
        onClose={() => {
          if (!busy) setEditing(false);
        }}
      >
        <div className="phone-image-options">
          {(["avatar", "cover"] as const).map((kind) => (
            <label key={kind} className="phone-cover-picker">
              <ImagePlus size={19} aria-hidden="true" />
              {kind === "avatar" ? "Đổi ảnh đại diện" : "Đổi ảnh bìa"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={async (event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (!file) return;
                  setError("");
                  if (
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      file.type,
                    ) ||
                    file.size > 10 * 1024 * 1024
                  ) {
                    setError("Chọn ảnh JPG, PNG hoặc WebP tối đa 10 MB.");
                    return;
                  }
                  setBusy(true);
                  try {
                    const bitmap = await createImageBitmap(file);
                    const scale = Math.min(
                      1,
                      (kind === "avatar" ? 384 : 1280) /
                        Math.max(bitmap.width, bitmap.height),
                    );
                    const canvas = document.createElement("canvas");
                    canvas.width = Math.max(
                      1,
                      Math.round(bitmap.width * scale),
                    );
                    canvas.height = Math.max(
                      1,
                      Math.round(bitmap.height * scale),
                    );
                    try {
                      const context = canvas.getContext("2d");
                      if (!context) throw new Error("Canvas unavailable");
                      context.drawImage(
                        bitmap,
                        0,
                        0,
                        canvas.width,
                        canvas.height,
                      );
                    } finally {
                      bitmap.close();
                    }
                    const data = canvas.toDataURL("image/jpeg", 0.85);
                    const next = { ...images, [kind]: data };
                    try {
                      localStorage.setItem(imagesKey, JSON.stringify(next));
                      // Keep the legacy per-image key in sync so account views
                      // from an older mounted bundle cannot show a stale avatar.
                      if (kind === "avatar") {
                        localStorage.setItem(avatarKey, data);
                      } else {
                        localStorage.setItem(key, data);
                      }
                      window.dispatchEvent(
                        new CustomEvent("khub-home-images-change", {
                          detail: { userId },
                        }),
                      );
                    } catch {
                      setError(
                        "Chưa lưu được ảnh trên thiết bị. Bạn thử lại nhé.",
                      );
                      return;
                    }
                    setImages(next);
                    setEditing(false);
                  } catch {
                    setError("Không mở được ảnh. Hãy thử một ảnh khác.");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
      </Modal>
    </>
  );
}

export function MobileEmployeeHome() {
  const { locale } = useLocale();
  const { me } = useWorkspace();
  const branchGreeting = useBranchGreeting(me.branch.id);
  const now = useLocalClock();
  const [clockSheet, setClockSheet] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const clockMode = params.get("clock");
  const fromLink = clockMode === "open" || clockMode === "qr";
  const month = dayKey(now.toISOString()).slice(0, 7);
  const [yearPart, monthPart] = month.split("-");
  const monthEnd = new Date(
    Date.UTC(Number(yearPart), Number(monthPart), 0),
  ).getUTCDate();
  const payPeriod = `01/${monthPart}–${String(monthEnd).padStart(2, "0")}/${monthPart}`;
  const status = useQuery({
    queryKey: ["attendance-device-status", me.branch.id],
    queryFn: () => api<AttendanceDeviceStatus>("/attendance-device/status"),
    enabled: !!me.employee_id,
    refetchInterval: 10000,
    refetchOnWindowFocus: "always",
  });
  const schedule = useQuery({
    queryKey: ["employee-home-schedule", me.branch.id],
    queryFn: () => api<OwnShift[]>("/me/schedule"),
    enabled: !!me.employee_id,
    refetchInterval: 60000,
  });
  const work = useQuery({
    queryKey: ["approved-work", month],
    queryFn: () => api<{ seconds: number }>(`/attendance/work?month=${month}`),
    enabled: !!me.employee_id,
  });
  const payslips = useQuery({
    queryKey: ["employee-home-payroll", me.branch.id, month],
    queryFn: () =>
      api<{ items: { total_vnd: number }[]; total: number }>(
        `/payroll?month=${month}&status=approved`,
      ),
    enabled: !!me.employee_id,
  });
  const bulletins = useQuery({
    queryKey: ["employee-home-bulletins", me.branch.id],
    queryFn: () =>
      api<{ items: unknown[]; total: number }>(
        "/internal-posts?kind=bulletin&page=1",
      ),
  });
  const tasks = useQuery({
    queryKey: ["hrm-home-tasks", me.branch.id],
    queryFn: () =>
      api<{ items: Task[]; total: number }>(
        "/staff-tasks?mine=true&status=assigned&page=1",
      ),
    enabled: !!me.employee_id,
    refetchInterval: 30_000,
  });
  const open = status.data?.open_session;
  const inShift = (s: OwnShift) =>
    !!open && (open.assignment_id === s.assignment_id || status.data?.open_shift_id === s.shift.id);
  const shifts = [...(schedule.data || [])]
    .filter((s) => inShift(s) || Date.parse(s.shift.end_at) > now.getTime())
    .sort(
      (a, b) => Date.parse(a.shift.start_at) - Date.parse(b.shift.start_at),
    );
  const next = shifts.find(inShift) || shifts[0];
  const greetingHour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Asia/Ho_Chi_Minh",
    }).format(now),
  );
  const phase =
    greetingHour < 5 || greetingHour >= 18
      ? "night"
      : greetingHour < 11
        ? "morning"
        : greetingHour < 14
          ? "noon"
          : "afternoon";
  const greeting = (
    locale === "en"
      ? {
          morning: "Good morning",
          noon: "Good afternoon",
          afternoon: "Good afternoon",
          night: "Good evening",
        }
      : {
          morning: "Chào buổi sáng",
          noon: "Chào buổi trưa",
          afternoon: "Chào buổi chiều",
          night: "Chào buổi tối",
        }
  )[phase];
  return (
    <div className="hrm-page hrm-home">
      <AttendanceCapture
        directQR={clockMode === "qr"}
        homeSheetOpen={clockSheet || fromLink}
        onHomeSheetClose={() => {
          setClockSheet(false);
          if (fromLink) navigate("/employee", { replace: true });
        }}
      />
      <div className="phone-home">
        <header className="phone-home-hero" data-phase={phase}>
          <div className="phone-landscape" aria-hidden="true">
            <i className="phone-sun" />
            <i className="phone-hill hill-one" />
            <i className="phone-hill hill-two" />
            <i className="phone-tree tree-one" />
            <i className="phone-tree tree-two" />
          </div>
          <div className="khub-guide-home-heading">
            <h1>{greeting}</h1>
            <KnowledgeSupportButton />
          </div>
          <PhoneHomeCover
            key={me.id}
            userId={me.id}
            name={me.name}
            branch={me.branch.name}
          />
          <p>{branchGreeting.data?.message ?? DEFAULT_GREETING}</p>
        </header>
        <button
          type="button"
          className="phone-clock-button"
          onClick={() => setClockSheet(true)}
        >
          <span className="phone-clock-icon">
            <Fingerprint size={34} />
          </span>
          <span>
            <strong>{open ? "Check-out ca làm việc" : "Chấm công"}</strong>
            <small>
              {status.isLoading
                ? "Đang tải trạng thái…"
                : status.error
                  ? "Chưa tải được trạng thái · mở để thử lại"
                  : open
                    ? open.planned_end ? `Vào ${clock(open.start_at)} · Tan ca ${clock(open.planned_end)}` : `Vào lúc ${clock(open.start_at)}`
                    : "Sẵn sàng bắt đầu ca làm!"}
            </small>
          </span>
        </button>
        <nav className="phone-home-grid" aria-label="Chức năng trang chủ">
          <Link to="/my-schedule">
            <span className="phone-tile-icon schedule">
              <CalendarDays />
            </span>
            <strong>Lịch làm việc</strong>
            <small>{open ? "Đang trong ca" : "Đổi ca / Nhờ làm thay"}</small>
          </Link>
          <Link to="/employee/request-center">
            <span className="phone-tile-icon requests">
              <ClipboardCheck />
            </span>
            <strong>Yêu cầu</strong>
            <small>Tạo và quản lý yêu cầu</small>
          </Link>
          <Link to="/employee/pay">
            <span className="phone-tile-icon pay">
              <WalletCards />
            </span>
            <strong>
              Kỳ lương{" "}
              <small className="phone-tile-period">({payPeriod})</small>
            </strong>
            <small>
              {payslips.isLoading
                ? "Đang tải lương…"
                : payslips.error
                  ? "Chưa tải được kỳ lương"
                  : payslips.data?.items.length
                    ? `${payslips.data.items
                        .reduce((sum, item) => sum + item.total_vnd, 0)
                        .toLocaleString("vi-VN")} đ`
                    : "Chưa có phiếu lương"}
            </small>
          </Link>
          <Link to="/internal/bulletins">
            <span className="phone-tile-icon news">
              <FileText />
            </span>
            <strong>Bảng tin</strong>
            <small>
              {bulletins.isLoading
                ? "Đang tải bản tin…"
                : bulletins.error
                  ? "Chưa tải được bản tin"
                  : bulletins.data?.total
                    ? `Đang có ${bulletins.data.total} tin tức`
                    : "Chưa có tin mới"}
            </small>
          </Link>
        </nav>
        {!schedule.error && shifts.length > 0 && (
          <section className="phone-home-shifts" aria-label="Ca làm việc">
            <div className="phone-home-shift-list">
              {shifts.map((item) => {
                const { assignment_id, shift } = item;
                return (
                <Link to="/my-schedule" key={assignment_id}>
                  <strong>
                    {shift.label}: {clock(shift.start_at)} –{" "}
                    {clock(shift.end_at)}
                  </strong>
                  <small>
                    {date(shift.start_at)}
                    {dayKey(shift.start_at) !== dayKey(shift.end_at) &&
                      ` → ${date(shift.end_at)}`}
                  </small>
                  {open && inShift(item) && (
                    <b className="phone-shift-active">
                      Đang trong ca · Vào lúc {clock(open.start_at)}
                      {open.planned_end && ` · Được về ${clock(open.planned_end)} ngày ${date(open.planned_end)}`}
                    </b>
                  )}
                </Link>
                );
              })}
            </div>
          </section>
        )}
        <section className="phone-home-tasks">
          <div>
            <h2>Công việc cần làm</h2>
            <Link to="/tasks/mine">
              Xem tất cả <ChevronRight size={17} />
            </Link>
          </div>
          <Link className="phone-task-preview" to="/tasks/mine">
            <ClipboardCheck size={32} />
            <span>
              <strong>
                {tasks.isLoading
                  ? "Đang tải công việc…"
                  : tasks.error
                    ? "Chưa tải được công việc"
                    : tasks.data?.items.length
                      ? tasks.data.items[0].title
                      : "Chưa có công việc cần làm"}
              </strong>
              <small>
                {tasks.error
                  ? "Nhấn để thử lại"
                  : tasks.data?.items.length
                    ? `${tasks.data.total} công việc đang chờ`
                    : "Bạn đã sẵn sàng cho ngày mới"}
              </small>
            </span>
          </Link>
        </section>
      </div>
      <header className="hrm-greeting">
        <div>
          <p>{greeting}</p>
          <h1>{me.name}</h1>
        </div>
        <Avatar name={me.name} />
      </header>
      <section className="hrm-clock-card" aria-label="Chấm công hôm nay">
        <div className="hrm-clock-date">
          <span>
            {date(now.toISOString(), {
              weekday: "long",
              day: "2-digit",
              month: "2-digit",
            })}
          </span>
          <Coffee size={23} />
        </div>
        <div className="hrm-clock-time">
          {clock(now.toISOString())}
          <span>Giờ trên thiết bị · Việt Nam</span>
        </div>
        <div className="hrm-clock-state">
          {status.isLoading ? (
            "Đang tải trạng thái chấm công…"
          ) : status.error ? (
            "Chưa tải được trạng thái chấm công"
          ) : !me.employee_id ? (
            "Tài khoản chưa có hồ sơ nhân viên"
          ) : open ? (
            <>
              <i />
              Đã vào ca lúc {clock(open.start_at)}
              {open.planned_end && <strong> · Tan ca {clock(open.planned_end)} ngày {date(open.planned_end)}</strong>}
            </>
          ) : (
            <>
              <i className="is-idle" />
              Bạn chưa có phiên chấm công đang mở
            </>
          )}
        </div>
        <Link className="hrm-clock-action" to="/employee?clock=open">
          <Fingerprint size={24} />
          <span>
            {open ? "Chấm công ra ca" : "Chấm công vào ca"}
            <small>
              {open
                ? "Hoàn tất ca làm và gửi đối chiếu"
                : "Xác minh để bắt đầu ca làm"}
            </small>
          </span>
          <ArrowRight size={21} />
        </Link>
        <p className="hrm-branch">
          <MapPin size={14} />
          {me.branch.name}
        </p>
      </section>
      {status.error && (
        <ErrorBox error={status.error} retry={() => status.refetch()} />
      )}
      <nav className="hrm-quick-links" aria-label="Thao tác nhanh">
        {[
          ["/attendance?tab=calendar", "Bảng công", CalendarDays],
          ["/attendance?tab=requests", "Bổ sung công", Clock3],
          ["/leave", "Xin nghỉ", CalendarPlus],
          ["/payroll", "Phiếu lương", WalletCards],
        ].map(([path, label, Icon]) => {
          const I = Icon as typeof Home;
          return (
            <Link to={String(path)} key={String(path)}>
              <I size={21} />
              <span>{String(label)}</span>
            </Link>
          );
        })}
      </nav>
      <div className="hrm-home-columns">
        <section className="hrm-card">
          <div className="hrm-section-title">
            <h2>Ca làm của bạn</h2>
            <Link to="/my-schedule">
              Xem lịch <ChevronRight size={15} />
            </Link>
          </div>
          {schedule.isLoading ? (
            <Loading label="Đang tải ca làm…" />
          ) : schedule.error ? (
            <ErrorBox error={schedule.error} retry={() => schedule.refetch()} />
          ) : next ? (
            <>
              <Badge tone="green">
                {inShift(next)
                  ? "Đang trong ca"
                  : Date.parse(next.shift.start_at) <= now.getTime()
                    ? "Đang trong giờ ca"
                    : "Ca sắp tới"}
              </Badge>
              <h3>{next.shift.label}</h3>
              <div className="hrm-shift-time">
                <strong>{clock(next.shift.start_at)}</strong>
                <span>→</span>
                <strong>{clock(next.shift.end_at)}</strong>
              </div>
              <p>
                {date(next.shift.start_at)} → {date(next.shift.end_at)}
              </p>
              <p className="hrm-muted">
                {open && inShift(next) ? `Vào ca lúc ${clock(open.start_at)}` : "Lịch đã công bố"}
              </p>
              {!!next.coworkers?.length && (
                <div className="hrm-coworkers">
                  <span>Cùng ca</span>
                  {next.coworkers.map((name, i) => (
                    <span key={i}>{name}</span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="hrm-empty">
              <CalendarDays size={28} />
              <h3>Chưa có ca sắp tới</h3>
              <p>Khi lịch được công bố, ca làm của bạn sẽ xuất hiện ở đây.</p>
              <Link to="/availability">
                Đăng ký ca làm <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </section>
        <section className="hrm-card hrm-month-summary">
          <div>
            <span>CÔNG ĐÃ DUYỆT</span>
            <h2>
              Tháng {month.slice(5)}/{month.slice(0, 4)}
            </h2>
          </div>
          {work.isLoading ? (
            <Loading label="Đang tải công đã duyệt…" />
          ) : work.error ? (
            <ErrorBox error={work.error} retry={() => work.refetch()} />
          ) : (
            <strong>
              {work.data ? formatHours(work.data.seconds) : "—"}
              <small> giờ</small>
            </strong>
          )}
          <p>Chỉ cộng thời gian đã được quản lý duyệt.</p>
          <Link to="/attendance?tab=calendar">
            Xem bảng công <ArrowRight size={15} />
          </Link>
        </section>
      </div>
      <section className="hrm-card">
        <div className="hrm-section-title">
          <h2>Việc cần làm</h2>
          <Link to="/tasks/mine">
            Xem tất cả <ChevronRight size={15} />
          </Link>
        </div>
        {tasks.isLoading ? (
          <Loading label="Đang tải công việc…" />
        ) : tasks.error ? (
          <ErrorBox error={tasks.error} retry={() => tasks.refetch()} />
        ) : !tasks.data?.items.length ? (
          <div className="hrm-empty hrm-empty-inline">
            <ClipboardCheck size={27} />
            <div>
              <h3>Chưa có việc cần thực hiện</h3>
              <p>Công việc được giao sẽ xuất hiện tại đây.</p>
            </div>
          </div>
        ) : (
          tasks.data.items.slice(0, 3).map((task) => (
            <Link className="hrm-task-row" to="/tasks/mine" key={task.id}>
              <span
                className={
                  task.overdue ? "hrm-task-dot overdue" : "hrm-task-dot"
                }
              >
                <Check size={16} />
              </span>
              <span>
                <strong>{task.title}</strong>
                <small>
                  Hạn {date(task.due_at)} · {clock(task.due_at)}
                  {task.overdue ? " · Quá hạn" : ""}
                </small>
              </span>
              <ChevronRight size={17} />
            </Link>
          ))
        )}
      </section>
    </div>
  );
}

type Utility = {
  to: string;
  label: string;
  detail: string;
  icon: ComponentType<{ size?: number }>;
};
const utilityGroups: { title: string; items: Utility[] }[] = [
  {
    title: "Lịch làm việc",
    items: [
      {
        to: "/my-schedule",
        label: "Lịch làm việc chung",
        detail: "Ca đã công bố",
        icon: CalendarDays,
      },
      {
        to: "/availability",
        label: "Đăng ký lịch làm việc",
        detail: "Chọn ca phù hợp",
        icon: CalendarPlus,
      },
    ],
  },
  {
    title: "Chấm công",
    items: [
      {
        to: "/employee?clock=open",
        label: "Chấm công",
        detail: "Vào và ra ca",
        icon: Fingerprint,
      },
      {
        to: "/attendance?tab=calendar",
        label: "Bảng chấm công",
        detail: "Công đã duyệt",
        icon: CalendarDays,
      },
      {
        to: "/employee/history",
        label: "Lịch sử chấm công",
        detail: "Chi tiết vào và ra",
        icon: Clock3,
      },
    ],
  },
  {
    title: "Lương",
    items: [
      {
        to: "/employee/pay",
        label: "Lương của tôi",
        detail: "Đơn giá và lịch sử",
        icon: WalletCards,
      },
      {
        to: "/payroll",
        label: "Phiếu lương",
        detail: "Xem lương cá nhân",
        icon: FileText,
      },
    ],
  },
  {
    title: "Công việc",
    items: [
      {
        to: "/tasks/mine",
        label: "Công việc được giao",
        detail: "Việc được giao",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    title: "Thông tin",
    items: [
      {
        to: "/internal/bulletins",
        label: "Bảng tin",
        detail: "Cập nhật từ cơ sở",
        icon: Bell,
      },
      {
        to: "/internal/policies",
        label: "Nội quy",
        detail: "Quy định làm việc",
        icon: ShieldCheck,
      },
      {
        to: "/contracts",
        label: "Hợp đồng",
        detail: "Tài liệu đã phát hành",
        icon: FileText,
      },
      {
        to: "/employee/messages",
        label: "Tin nhắn",
        detail: "Cá nhân và nhóm",
        icon: MessageCircle,
      },
      {
        to: "/notifications",
        label: "Thông báo",
        detail: "Kết quả và nhắc việc",
        icon: Bell,
      },
    ],
  },
];
export function EmployeeUtilities() {
  const [view, setView] = useState(() =>
    localStorage.getItem("khub-task-view") === "list" ? "list" : "grid",
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [support, setSupport] = useState(false);
  const normalize = (s: string) =>
    s
      .toLocaleLowerCase("vi")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  const groups = utilityGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((x) =>
        normalize(`${g.title} ${x.label} ${x.detail}`).includes(
          normalize(search.trim()),
        ),
      ),
    }))
    .filter((g) => g.items.length);
  return (
    <div
      className={`hrm-page hrm-task-hub ${view === "list" ? "is-list-view" : "is-grid-view"}`}
    >
      <header className="hrm-task-header">
        <h1>Tác vụ</h1>
        <div>
          <button
            type="button"
            aria-label="Tìm kiếm tác vụ"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen(!searchOpen)}
          >
            <Search size={21} />
          </button>
          <button
            type="button"
            aria-label={
              view === "grid" ? "Xem danh sách tổng quát" : "Xem dạng ô"
            }
            onClick={() => {
              const next = view === "grid" ? "list" : "grid";
              setView(next);
              localStorage.setItem("khub-task-view", next);
            }}
          >
            {view === "grid" ? <List size={21} /> : <Grid2X2 size={21} />}
          </button>
          <span className="hrm-task-header-capsule">
            <button
              type="button"
              aria-label="Hỗ trợ tác vụ"
              onClick={() => setSupport(true)}
            >
              <Headphones size={21} />
            </button>
            <Link to="/employee" aria-label="Về trang chủ">
              <Home size={21} />
            </Link>
          </span>
        </div>
      </header>
      {searchOpen && (
        <div className="hrm-task-search">
          <input
            autoFocus
            aria-label="Nhập tên tác vụ"
            placeholder="Tìm tác vụ…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" onClick={() => setSearch("")}>
              Xóa
            </button>
          )}
        </div>
      )}
      {!groups.length && (
        <p className="hrm-card" role="status">
          Không có tác vụ phù hợp.
        </p>
      )}
      {groups.map((g) => (
        <section className="hrm-card hrm-task-group" key={g.title}>
          <h2>{g.title}</h2>
          <div className="hrm-utility-grid">
            {g.items.map((x) => (
              <Link to={x.to} key={x.to}>
                <span className="hrm-utility-icon">
                  <x.icon size={22} />
                </span>
                <strong>{x.label}</strong>
              </Link>
            ))}
          </div>
        </section>
      ))}
      <Modal
        open={support}
        title="Hỗ trợ tác vụ"
        onClose={() => setSupport(false)}
      >
        <p>
          Dùng nút cạnh tìm kiếm để chuyển giữa dạng ô và danh sách. Các tác vụ
          mở chức năng tương ứng của tài khoản.
        </p>
        <Link to="/employee/requests" onClick={() => setSupport(false)}>
          Gửi góp ý hoặc báo lỗi cho cơ sở
        </Link>
      </Modal>
    </div>
  );
}

export function EmployeeMobileAccount({ onLogout }: { onLogout: () => void }) {
  return <MobileAccount onLogout={onLogout} />;
}

export function EmployeeMobileAttendance() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const requested = params.get("tab");
  const tab =
    requested === "calendar" || requested === "requests" ? requested : "clock";
  const { hash } = useLocation();
  if (tab === "clock")
    return (
      <Navigate
        replace
        to={{
          pathname: "/employee",
          search:
            requested === "qr" || hash.includes("clock=")
              ? "?clock=qr"
              : "?clock=open",
          hash,
        }}
      />
    );
  return (
    <div className="hrm-page hrm-attendance">
      <header className="hrm-page-title">
        <h1>
          {tab === "calendar" ? "Bảng chấm công" : "Yêu cầu bổ sung công"}
        </h1>
      </header>
      <nav className="hrm-segmented" aria-label="Chế độ chấm công">
        {[
          ["calendar", "Bảng công"],
          ["requests", "Yêu cầu"],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            aria-pressed={tab === value}
            onClick={() => setParams({ tab: value })}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === "calendar" ? (
        <>
          <AttendanceCalendar />
          <AttendanceSessionHistory />
        </>
      ) : (
        <AttendancePage
          autoCreate={params.get("create") === "1"}
          onCreated={
            params.get("center") === "1"
              ? () => navigate("/employee/request-center")
              : undefined
          }
          onCancel={
            params.get("center") === "1"
              ? () => navigate("/employee/request-center")
              : undefined
          }
        />
      )}
    </div>
  );
}
