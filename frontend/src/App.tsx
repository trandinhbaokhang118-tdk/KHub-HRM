import {QrCode} from "lucide-react";
import {OwnerClock} from "./ClockManagement";
import "./catalog-layout.css";
import "./session-notice.css";
import { PrivacyConsentHost } from "./PrivacyConsent";
import {
  KnowledgeAssistant,
  KnowledgeSupportButton,
} from "./KnowledgeAssistant";
import { OwnerWifiSetupGate } from "./pages/AttendanceWifi";

import { MessageUnreadBadge } from "./MessageUnreadBadge";
import {
  ArrowLeft,
  Building2,
  Home,
  LayoutGrid,
  MessageCircle,
  UserRound,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import { Capacitor } from "@capacitor/core";
import { AccessError } from "./pages/AccessError";
import {
  EmployeeMessages,
  EmployeeServiceRequests,
  EmployeeAttendanceHistory,
  EmployeePayHub,
} from "./pages/EmployeeServices";
import {
  MobileEmployeeHome,
  EmployeeBottomNav,
  EmployeeUtilities,
  EmployeeMobileAccount,
  EmployeeMobileAttendance,
} from "./pages/EmployeeMobile";
import { EmployeeBackButton } from "./EmployeeBackButton";
import { useSwapUpdates } from "./useSwapUpdates";
import { MobileLiveNotices } from "./MobileLiveNotices";
import { EmployeeRequestCenter } from "./pages/EmployeeRequestCenter";
const ProjectKnowledge = lazy(() =>
  import("./pages/ProjectKnowledge").then((m) => ({
    default: m.ProjectKnowledge,
  })),
);
const AccountSecurityPage = lazy(() =>
  import("./pages/AccountSecurity").then((m) => ({
    default: m.AccountSecurityPage,
  })),
);
import { BrandPage } from "./pages/BrandPage";
import { EmployeeAccountMenu, LogoutControl } from "./AccountMenu";
import { HeaderTools } from "./HeaderTools";
function DashboardLoadFailure() {
  useEffect(() => {
    // A WebView left open across releases can request a retired JS chunk.
    // Reload the document once, then let the user decide when to retry.
    if (!navigator.onLine) return;
    try {
      const key = "khub-dashboard-reload";
      const now = Date.now();
      if (now - Number(sessionStorage.getItem(key)) < 60_000) return;
      sessionStorage.setItem(key, String(now));
    } catch {
      // Without session storage we cannot guard against a reload loop.
      return;
    }
    window.location.reload();
  }, []);

  return (
    <section className="khub-access-error" role="alert">
      <div className="khub-access-error-card">
        <h1>Chưa tải được trang Tổng quan</h1>
        <p>Kiểm tra kết nối mạng rồi tải lại để mở phiên bản mới nhất.</p>
        <div className="khub-access-error-actions">
          <button type="button" onClick={() => window.location.reload()}>
            Tải lại
          </button>
        </div>
      </div>
    </section>
  );
}

const Dashboard = lazy(() =>
  import("./pages/Dashboard").then(
    (m) => ({ default: m.Dashboard }),
    () => ({ default: DashboardLoadFailure }),
  ),
);
import {
  useApprovalSummary,
  visibleApprovalCategories,
} from "./approval-categories";
import { EmployeeNotifications } from "./pages/EmployeeHome";
import { AdminWorkspace } from "./admin/AdminWorkspace";
import { BrandLogo, BrandMark } from "./Brand";
import { ConnectionStatus } from "./MobileApp";

import {
  BrowserRouter,
  Link,
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CalendarClock,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Bell,
  Settings,
  Menu,
  ChevronRight,
  CalendarOff,
  ClipboardCheck,
  Network,
  ContactRound,
  Clock3,
  WalletCards,
  CalendarPlus,
  CheckCheck,
  FileText,
} from "lucide-react";
import {
  api,
  ApiError,
  refreshSession,
  loadWorkspace,
  setToken,
  setActiveBranch,
} from "./api";
import type { Me, Period, Notice, ApprovalInbox } from "./types";
import { ErrorBox, Form, Loading, Modal } from "./components";
import { NoticeDetail } from "./pages/NoticeDetail";
import "./pages/mobile-company.css";
import "./pages/account-type.css";
import { date, clock } from "./time";
const EmployeesPage = lazy(() =>
  import("./pages/Employees").then((m) => ({ default: m.EmployeesPage })),
);
const SchedulePage = lazy(() =>
  import("./pages/Schedule").then((m) => ({ default: m.SchedulePage })),
);
const ShiftsPage = lazy(() =>
  import("./pages/Schedule").then((m) => ({ default: m.ShiftsPage })),
);
const AvailabilityPage = lazy(() =>
  import("./pages/Employee").then((m) => ({ default: m.AvailabilityPage })),
);
const MySchedulePage = lazy(() =>
  import("./pages/Employee").then((m) => ({ default: m.MySchedulePage })),
);
const SwapsPage = lazy(() =>
  import("./pages/Employee").then((m) => ({ default: m.SwapsPage })),
);
const ReportsPage = lazy(() =>
  import("./pages/Reports").then((m) => ({ default: m.ReportsPage })),
);
const SettingsPage = lazy(() =>
  import("./pages/Reports").then((m) => ({ default: m.SettingsPage })),
);
const AttendanceWifiPage = lazy(() =>
  import("./pages/AttendanceWifi").then((m) => ({
    default: m.AttendanceWifiPage,
  })),
);
import {stopBackground} from "./ios-presence";
import { PresenceWatch } from "./PresenceWatch";
import { WorkspaceContext, useWorkspace } from "./workspace";
const AuthPage = lazy(() =>
  import("./pages/Auth").then((module) => ({ default: module.AuthPage })),
);
const PublicPage = lazy(() =>
  import("./pages/Public").then((module) => ({ default: module.PublicPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import("./pages/PrivacyPolicy").then((module) => ({
    default: module.PrivacyPolicyPage,
  })),
);
import { CoffeeLoading, WelcomeTransition } from "./experience";
const BranchesPage = lazy(() =>
  import("./pages/Branches").then((m) => ({ default: m.BranchesPage })),
);
const SubscriptionPage = lazy(() =>
  import("./pages/Subscription").then((m) => ({ default: m.SubscriptionPage })),
);
const LeavePage = lazy(() =>
  import("./pages/Leave").then((m) => ({ default: m.LeavePage })),
);
import { registrationLink } from "./registration-link";
import { attendanceLink } from "./attendance-link";
const TasksPage = lazy(() =>
  import("./pages/Tasks").then((m) => ({ default: m.TasksPage })),
);
const TaskRulesPage = lazy(() =>
  import("./pages/TaskRules").then((m) => ({ default: m.TaskRulesPage })),
);
const BranchMessagePage = lazy(() =>
  import("./pages/BranchMessage").then((m) => ({
    default: m.BranchMessagePage,
  })),
);
const InternalPostsPage = lazy(() =>
  import("./pages/InternalPosts").then((m) => ({
    default: m.InternalPostsPage,
  })),
);
const OrganizationsPage = lazy(() =>
  import("./pages/Organizations").then((m) => ({
    default: m.OrganizationsPage,
  })),
);
const PersonalProfilePage = lazy(() =>
  import("./pages/PersonalProfile").then((m) => ({
    default: m.PersonalProfilePage,
  })),
);
const ProfilesPage = lazy(() =>
  import("./pages/Profiles").then((m) => ({ default: m.ProfilesPage })),
);
const AttendanceCalendar = lazy(() =>
  import("./pages/AttendanceCalendar").then((m) => ({
    default: m.AttendanceCalendar,
  })),
);
const RegistrationReview = lazy(() =>
  import("./pages/RegistrationReview").then((m) => ({
    default: m.RegistrationReview,
  })),
);
const PayrollPage = lazy(() =>
  import("./pages/Payroll").then((m) => ({ default: m.PayrollPage })),
);
const HrReportsPage = lazy(() =>
  import("./pages/HrReports").then((m) => ({ default: m.HrReportsPage })),
);
const PayrollPolicyPage = lazy(() =>
  import("./pages/PayrollPolicy").then((m) => ({
    default: m.PayrollPolicyPage,
  })),
);
const CatalogPage = lazy(() =>
  import("./pages/Catalog").then((m) => ({ default: m.CatalogPage })),
);
const ApprovalWorkflowPage = lazy(() =>
  import("./pages/Catalog").then((m) => ({ default: m.ApprovalWorkflowPage })),
);
import { catalogLinks } from "./catalog-links";
import {
  hasPermission,
  hasAnyPermission,
  routeAllowed,
  wholeBranchPermission,
} from "./access";
const AccessRolesPage = lazy(() =>
  import("./pages/AccessRoles").then((m) => ({ default: m.AccessRolesPage })),
);
import { payrollPolicyLinks } from "./payroll-policy-links";
import { reportLinks } from "./report-links";
const CompanyPayrollPage = lazy(() =>
  import("./pages/PayrollFinance").then((m) => ({
    default: m.CompanyPayrollPage,
  })),
);
const KpiPage = lazy(() =>
  import("./pages/PayrollFinance").then((m) => ({ default: m.KpiPage })),
);
const PayrollVouchersPage = lazy(() =>
  import("./pages/PayrollFinance").then((m) => ({
    default: m.PayrollVouchersPage,
  })),
);
const IncidentsPage = lazy(() =>
  import("./pages/Incidents").then((m) => ({ default: m.IncidentsPage })),
);
const ApprovalsPage = lazy(() =>
  import("./pages/Approvals").then((m) => ({ default: m.ApprovalsPage })),
);
const ContractTemplatesPage = lazy(() =>
  import("./pages/Contracts").then((m) => ({
    default: m.ContractTemplatesPage,
  })),
);
const ContractDirectory = lazy(() =>
  import("./pages/ContractDirectory").then((m) => ({
    default: m.ContractDirectory,
  })),
);
const ContractsPage = lazy(() =>
  import("./pages/Contracts").then((m) => ({ default: m.ContractsPage })),
);
const CandidatesPage = lazy(() =>
  import("./pages/Recruitment").then((m) => ({ default: m.CandidatesPage })),
);
const RecruitmentChannelsPage = lazy(() =>
  import("./pages/Recruitment").then((m) => ({
    default: m.RecruitmentChannelsPage,
  })),
);
const RecruitmentPostsPage = lazy(() =>
  import("./pages/Recruitment").then((m) => ({
    default: m.RecruitmentPostsPage,
  })),
);

function noticeIcon(topic: string) {
  if (/wifi|wi-fi|thiết bị|device/.test(topic)) return Network;
  if (/chấm công|bổ sung công|đi muộn|về sớm|attendance|outside/.test(topic))
    return Clock3;
  if (/hồ sơ|profile|nhân viên mới|chức vụ|position|new_employee/.test(topic))
    return ContactRound;
  if (/lương|salary|advance|payroll/.test(topic)) return WalletCards;
  if (/nghỉ|đổi ca|lịch|leave|swap|shift/.test(topic)) return CalendarDays;
  if (/công việc|task/.test(topic)) return ClipboardCheck;
  if (/yêu cầu|employee-request/.test(topic)) return FileText;
  return Bell;
}

function Notifications() {
  const { me } = useWorkspace();
  const approvalSummary = useApprovalSummary();
  const categories = visibleApprovalCategories(me);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"system" | "requests">("system");
  const [readError, setReadError] = useState<unknown>(null);
  const [readMessage, setReadMessage] = useState("");
  const [opened, setOpened] = useState<Notice | null>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const [reading, setReading] = useState<string | null>(null);
  const readingRef = useRef(false);
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || opened) return;
    const dismiss = (e: PointerEvent) => {
      if (!region.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        bell.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open, opened]);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<Notice[]>("/notifications"),
    refetchInterval: 15000,
  });
  const unread = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => api<number>("/notifications/unread-count"),
    refetchInterval: 15000,
  });
  const count = unread.data ?? query.data?.filter((n) => !n.read).length ?? 0;
  const pending = categories.filter(
    (category) =>
      (approvalSummary.data?.category_counts?.[category.id] || 0) > 0,
  );
  const notices = (query.data ?? []).filter((notice) => {
    const employeeRequest =
      notice.event_key?.startsWith("employee-request:") ||
      notice.message.endsWith(
        "gửi yêu cầu nhân viên mới. Mở Tiện ích nhân viên để xử lý.",
      );
    return tab === "requests" ? employeeRequest : !employeeRequest;
  });
  async function markRead(id?: string) {
    if (readingRef.current) return;
    readingRef.current = true;
    setReading(id ?? "all");
    setReadError(null);
    setReadMessage("");
    try {
      const result = await api<{ ok: boolean; updated?: number }>(
        `/notifications/${id ?? "read-all"}`,
        "PATCH",
      );
      if (!id) {
        setReadMessage(
          result.updated === 0
            ? "Không có thông báo chưa đọc."
            : "Đã đánh dấu tất cả thông báo là đã đọc.",
        );
      }
      await Promise.all([
        client.invalidateQueries({ queryKey: ["notifications"] }),
        client.invalidateQueries({ queryKey: ["mobile-operations"] }),
        client.invalidateQueries({ queryKey: ["message-unread"] }),
      ]);
    } catch (error) {
      setReadError(error);
    } finally {
      readingRef.current = false;
      setReading(null);
    }
  }

  return (
    <div className="notifications" ref={region}>
      <button
        className="icon-button notice-button"
        ref={bell}
        aria-label="Thông báo"
        aria-expanded={open}
        onClick={() => {
          setReadMessage("");
          setReadError(null);
          setOpen(!open);
        }}
      >
        <Bell size={20} />
        {count > 0 && (
          <span className="brand-count" aria-label={count + " chưa đọc"}>
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      {open && (
        <div className="notification-popover">
          <div className="notification-heading">
            <h3>Thông báo</h3>
            <button
              type="button"
              className="notification-read-all"
              aria-label="Đánh dấu tất cả đã đọc"
              title="Đánh dấu tất cả đã đọc"
              disabled={reading !== null || query.isLoading || !!query.error}
              aria-busy={reading === "all"}
              onClick={() => void markRead()}
            >
              <CheckCheck size={20} aria-hidden="true" />
            </button>
          </div>
          <div
            className="notification-tabs"
            data-active={tab}
            role="group"
            aria-label="Loại thông báo"
          >
            <button
              type="button"
              aria-pressed={tab === "system"}
              onClick={() => setTab("system")}
            >
              Hệ thống
            </button>
            <button
              type="button"
              aria-pressed={tab === "requests"}
              onClick={() => setTab("requests")}
            >
              Yêu cầu nhân viên
            </button>
          </div>
          {tab === "requests" &&
            pending.map((category) => {
              const Icon = noticeIcon(
                `${category.id} ${category.label.toLocaleLowerCase("vi")}`,
              );
              return (
                <NavLink
                  className="notification-row"
                  key={category.id}
                  to={`/approvals?category=${category.id}`}
                  onClick={() => setOpen(false)}
                >
                  <span className="notification-row-icon">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <span className="notification-row-copy">
                    <strong>{category.label}</strong>
                    <small>
                      {approvalSummary.data?.category_counts?.[category.id]} yêu
                      cầu chờ duyệt
                    </small>
                  </span>
                </NavLink>
              );
            })}
          {tab === "requests" && approvalSummary.error && (
            <ErrorBox
              error={approvalSummary.error}
              retry={() => approvalSummary.refetch()}
            />
          )}
          {readMessage && <p role="status">{readMessage}</p>}
          {!!readError && !opened && <ErrorBox error={readError} />}
          {query.isLoading ? (
            <Loading variant="list" label="Đang tải thông báo…" />
          ) : query.error ? (
            <ErrorBox error={query.error} retry={() => query.refetch()} />
          ) : !notices.length ? (
            tab === "system" || (!pending.length && !approvalSummary.error) ? (
              <p className="notification-empty">
                {tab === "system"
                  ? "Chưa có thông báo hệ thống."
                  : "Chưa có yêu cầu nhân viên."}
              </p>
            ) : null
          ) : (
            notices.map((notice) => {
              const Icon = noticeIcon(
                `${notice.event_key ?? ""} ${notice.message}`.toLocaleLowerCase(
                  "vi",
                ),
              );
              return (
                <button
                  type="button"
                  className={`notification-row ${notice.read ? "" : "unread"}`}
                  key={notice.id}
                  aria-disabled={reading !== null}
                  aria-busy={reading === notice.id}
                  onClick={() => {
                    if (readingRef.current) return;
                    setReadError(null);
                    setReadMessage("");
                    setOpened(notice);
                    if (!notice.read) void markRead(notice.id);
                  }}
                >
                  <span className="notification-row-icon">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <span className="notification-row-copy">
                    <span>{notice.message}</span>
                    <small>
                      {date(notice.created_at)} · {clock(notice.created_at)}
                    </small>
                  </span>
                </button>
              );
            })
          )}
          <Modal
            open={opened !== null}
            title="Nội dung thông báo"
            description={null}
            backLabel="Quay lại thông báo"
            onClose={() => setOpened(null)}
          >
            {opened && (
              <>
                {!!readError && (
                  <ErrorBox
                    error={readError}
                    retry={() => void markRead(opened.id)}
                  />
                )}
                <NoticeDetail
                  body={opened.message}
                  createdAt={opened.created_at}
                />
              </>
            )}
          </Modal>
        </div>
      )}
    </div>
  );
}

function SidebarGroup({
  onNavigate,
  active,
  id,
  label,
  icon,
  links,
}: {
  onNavigate: () => void;
  active: boolean;
  id: string;
  label: string;
  icon: ReactNode;
  links: { path: string; label: string }[];
}) {
  const [open, setOpen] = useState(active);
  const [flyout, setFlyout] = useState<number | null>(null);
  useEffect(() => {
    const closeOtherGroup = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) {
        setOpen(false);
        setFlyout(null);
      }
    };
    window.addEventListener("khub-sidebar-group-open", closeOtherGroup);
    if (active) {
      window.dispatchEvent(
        new CustomEvent("khub-sidebar-group-open", { detail: id }),
      );
    }
    return () =>
      window.removeEventListener("khub-sidebar-group-open", closeOtherGroup);
  }, [active, id]);
  const reveal = (element: HTMLElement) => {
    if (element.closest(".sidebar-collapsed")) {
      setFlyout(
        Math.max(
          8,
          Math.min(
            element.getBoundingClientRect().top,
            window.innerHeight - (visibleLinks.length + 1) * 48 - 16,
          ),
        ),
      );
    }
  };
  const { me } = useWorkspace();
  const visibleLinks = links.filter(
    (link) =>
      routeAllowed(me, link.path) &&
      (link.path !== "/tasks" || hasPermission(me, "tasks.read")),
  );
  if (!visibleLinks.length) return null;
  return (
    <div
      className="sidebar-group"
      onMouseEnter={(e) => reveal(e.currentTarget)}
      onMouseLeave={() => setFlyout(null)}
      onFocus={(e) => reveal(e.currentTarget)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFlyout(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setFlyout(null);
          e.currentTarget.querySelector("button")?.focus();
        }
      }}
    >
      <button
        type="button"
        className={`nav-group-toggle ${active ? "selected" : ""}`}
        aria-expanded={open || flyout !== null}
        aria-controls={id}
        aria-label={label}
        onClick={() => {
          if (!open)
            window.dispatchEvent(
              new CustomEvent("khub-sidebar-group-open", { detail: id }),
            );
          setOpen(!open);
        }}
      >
        {icon}
        <span>{label}</span>
        <ChevronRight size={16} className={open ? "expanded" : ""} />
      </button>
      <div
        id={id}
        className={`nav-group-children ${flyout !== null ? "sidebar-flyout" : ""}`}
        style={flyout !== null ? { top: flyout } : undefined}
        hidden={!open && flyout === null}
      >
        {flyout !== null && <div className="sidebar-flyout-title">{label}</div>}
        {visibleLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end
            onClick={() => {
              setFlyout(null);
              onNavigate();
            }}
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

function EmployeeWorkspace({ me, onLogout }: { me: Me; onLogout: () => void }) {
  const managed = useRef(me.can_manage_branch);
  const lostManagement = managed.current && !me.can_manage_branch;
  const { pathname } = useLocation();
  useEffect(() => {
    managed.current = me.can_manage_branch;
  }, [me.can_manage_branch]);
  if (lostManagement && pathname !== "/employee")
    return <Navigate to="/employee" replace />;
  return <Shell key={me.can_manage_branch ? "manager" : "employee"} me={me} onLogout={onLogout} />;
}

function Shell({ me, onLogout }: { me: Me; onLogout: () => void }) {
  useEffect(() => {
    let saved = "white";
    try {
      saved =
        localStorage.getItem(`khub-mobile-appearance:${me.id}`) || "white";
    } catch {
      /* Keep the default when storage is unavailable. */
    }
    document.documentElement.dataset.hrmAppearance =
      saved === "black" ? "black" : "white";
    return () => {
      delete document.documentElement.dataset.hrmAppearance;
    };
  }, [me.id]);

  const client = useQueryClient(),
    location = useLocation();
  const [menu, setMenu] = useState(false),
    [selected, setSelected] = useState(
      registrationLink(window.location.href)?.periodId || "",
    );
  const [collapsed, setCollapsed] = useState(false);
  useSwapUpdates(me);
  const approvalSummary = useQuery({
    queryKey: ["approvals", "summary", me.branch.id],
    queryFn: () => api<ApprovalInbox>("/approvals?page_size=1"),
    enabled: me.can_manage_branch && routeAllowed(me, "/approvals"),
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu) return;
    sidebar.current?.querySelector<HTMLElement>("a,button")?.focus();
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        menuButton.current?.focus();
      }
      if (e.key === "Tab") {
        const nodes = Array.from(
          sidebar.current?.querySelectorAll<HTMLElement>(
            "a,button:not(:disabled),select:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex]",
          ) || [],
        );
        const visible = nodes.filter(
          (node) => node.getClientRects().length > 0,
        );
        const first = visible[0],
          last = visible[visible.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("keydown", keyboard);
      document.body.style.overflow = previousOverflow;
    };
  }, [menu]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 701px)");
    const close = () => {
      if (desktop.matches) setMenu(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);
  const periods = useQuery({
    queryKey: ["periods"],
    queryFn: () => api<Period[]>("/periods"),
    refetchInterval: location.pathname === "/my-schedule" ? 15000 : false,
  });
  const period =
    periods.data?.find((p) => p.id === selected) || periods.data?.[0];
  const invalidRegistrationLink =
    !!registrationLink(window.location.href) &&
    !!periods.data &&
    !periods.data.some((p) => p.id === selected);
  const refresh = async () => {
    await client.invalidateQueries();
  };
  const items = me.can_manage_branch
    ? ([
        ["/app", "Tổng quan", LayoutDashboard],
        ["/approvals", "Yêu cầu chờ duyệt", Clock3],
        ["/employees", "Nhân viên", Users],
        ["/recruitment/posts", "Tuyển dụng", ContactRound],
        [
          "/contracts",
          me.role === "owner" ? "Hợp đồng" : "Hợp đồng của tôi",
          ClipboardCheck,
        ],
        ["/schedule", "Lịch làm việc", CalendarDays],
        ["/attendance", "Bảng chấm công", Clock3],
        ["/attendance-qr", "Điểm danh nhân viên", QrCode],
        ["/tasks", "Công việc", ClipboardCheck],
        ["/internal/bulletins", "Truyền thông nội bộ", Bell],
        [
          "/payroll",
          me.role === "owner" ? "Lương" : "Lương của tôi",
          WalletCards,
        ],
        ["/reports", "Thống kê", ChartNoAxesCombined],
        ...(me.role === "owner"
          ? [
              [
                "/payroll-config/allowance",
                "Cấu hình tính lương",
                WalletCards,
              ] as const,
            ]
          : []),
        ["/catalog/positions", "Danh mục", Network],
      ] as const)
    : ([
        ["/app", "Hôm nay", LayoutDashboard],
        ["/my-schedule", "Lịch của tôi", CalendarDays],
        ["/notifications", "Thông báo", Bell],
        ["/availability", "Đăng ký ca", CalendarPlus],
        ["/swaps", "Đổi ca", ArrowLeftRight],
        ["/leave", "Nghỉ phép", CalendarOff],
        ["/attendance", "Bảng chấm công của tôi", Clock3],
        ["/payroll", "Lương của tôi", WalletCards],
        ["/tasks", "Công việc của tôi", ClipboardCheck],
        ["/internal/bulletins", "Truyền thông nội bộ", Bell],
        ["/incidents", "Sự cố và giải trình", ClipboardCheck],
        ["/profiles", "Hồ sơ của tôi", ContactRound],
        ["/contracts", "Hợp đồng của tôi", ClipboardCheck],
        ["/reports", "Giờ phân công", ChartNoAxesCombined],
      ] as const);
  return (
    <WorkspaceContext.Provider
      value={{
        me,
        period,
        refresh,
        periods: periods.data,
        selectPeriod: setSelected,
      }}
    >
      <div
        className={`app-shell ${["/employee/account", "/account/security", "/notifications", "/internal/bulletins"].includes(location.pathname) && me.can_manage_branch ? "manager-account-shell" : ""} ${me.can_manage_branch ? "owner-shell" : ""} ${collapsed ? "sidebar-collapsed" : ""} ${me.role === "employee" && !me.can_manage_branch ? "employee-shell" : ""}`}
      >
        {me.role==="employee"&&me.employee_id&&<PresenceWatch key={me.id+me.branch.id}/>}
        <OwnerWifiSetupGate key={me.branch.id} />
        <a className="skip-link" href="#main">
          Bỏ qua điều hướng
        </a>
        {me.role === "employee" && (
          <MobileLiveNotices key={`${me.id}:${me.branch.id}`} />
        )}
        {me.role === "employee" && !me.can_manage_branch && (
          <header className="employee-app-header">
            <div className="employee-app-brand">
              <BrandMark size={30} />
              <div>
                <strong>Khub HRM</strong>
                <span>{me.branch.name}</span>
              </div>
            </div>
            <nav aria-label="Điều hướng ứng dụng nhân viên">
              <NavLink end to="/employee">
                Hôm nay
              </NavLink>
              <NavLink to="/employee/work">Tiện ích</NavLink>
              <NavLink to="/attendance">Chấm công</NavLink>
              <NavLink to="/my-schedule">Lịch làm</NavLink>
              <NavLink to="/employee/messages">Tin nhắn</NavLink>
            </nav>
            <div className="topbar-actions employee-header-tools">
              <KnowledgeSupportButton />
              <Notifications />
              <EmployeeAccountMenu
                name={me.name}
                login={me.login}
                onLogout={onLogout}
              />
            </div>
          </header>
        )}
        {me.role === "employee" && !me.can_manage_branch && (
          <EmployeeBottomNav />
        )}
        <aside
          id="workspace-navigation"
          aria-label="Điều hướng công việc"
          ref={sidebar}
          className={`sidebar ${menu ? "open" : ""}`}
        >
          <button
            className="icon-button mobile-menu-close"
            aria-label="Đóng điều hướng"
            onClick={() => {
              setMenu(false);
              menuButton.current?.focus();
            }}
          >
            ×
          </button>
          <NavLink
            to="/app"
            className="brand"
            aria-label="KHub — không gian làm việc"
            onClick={() => setMenu(false)}
          >
            {collapsed ? <BrandMark size={36} /> : <BrandLogo />}
          </NavLink>
          <nav>
            {items
              .filter(([path]) => routeAllowed(me, path))
              .filter(
                ([path]) =>
                  !["/branches", "/organization"].includes(path) ||
                  me.role === "owner",
              )
              .map(([path, label, Icon]) =>
                path === "/employees" ? (
                  <SidebarGroup
                    id="employee-subnavigation"
                    label="Nhân viên"
                    icon={<Users size={20} />}
                    links={[
                      {
                        path: "/employees/invitations",
                        label: "Mời nhân viên",
                      },
                      { path: "/employees", label: "Danh sách nhân viên" },
                    ]}
                    key={
                      location.pathname.startsWith("/employees")
                        ? "employees-active"
                        : "employees"
                    }
                    active={location.pathname.startsWith("/employees")}
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/recruitment/posts" ? (
                  <SidebarGroup
                    id="recruitment-subnavigation"
                    label="Tuyển dụng"
                    icon={<ContactRound size={20} />}
                    links={[
                      { path: "/recruitment/posts", label: "Tin tuyển dụng" },
                      { path: "/recruitment/candidates", label: "Ứng viên" },
                      {
                        path: "/recruitment/channels",
                        label: "Kênh tuyển dụng",
                      },
                    ]}
                    active={location.pathname.startsWith("/recruitment/")}
                    key={
                      location.pathname.startsWith("/recruitment/")
                        ? "recruitment-active"
                        : "recruitment"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/catalog/positions" ? (
                  <SidebarGroup
                    id="catalog-subnavigation"
                    label="Danh mục"
                    icon={<Network size={20} />}
                    links={catalogLinks.filter(
                      (link) =>
                        me.role === "owner" ||
                        ![
                          "/catalog/branches",
                          "/catalog/departments",
                          "/catalog/leave-types",
                          "/catalog/approval-workflow",
                        ].includes(link.path),
                    )}
                    active={location.pathname.startsWith("/catalog/")}
                    key={
                      location.pathname.startsWith("/catalog/")
                        ? "catalog-active"
                        : "catalog"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/payroll-config/allowance" ? (
                  <SidebarGroup
                    id="payroll-config-subnavigation"
                    label="Cấu hình tính lương"
                    icon={<WalletCards size={20} />}
                    links={payrollPolicyLinks}
                    active={location.pathname.startsWith("/payroll-config/")}
                    key={
                      location.pathname.startsWith("/payroll-config/")
                        ? "payroll-config-active"
                        : "payroll-config"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/reports" && me.can_manage_branch ? (
                  <SidebarGroup
                    id="reports-subnavigation"
                    label="Báo cáo"
                    icon={<ChartNoAxesCombined size={20} />}
                    links={reportLinks.filter(
                      (link) => !link.financial || me.role === "owner",
                    )}
                    active={location.pathname.startsWith("/reports")}
                    key={
                      location.pathname.startsWith("/reports")
                        ? "reports-active"
                        : "reports"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/payroll" ? (
                  <SidebarGroup
                    id="payroll-subnavigation"
                    label={me.role === "owner" ? "Lương" : "Lương của tôi"}
                    icon={<WalletCards size={20} />}
                    links={[
                      {
                        path: "/payroll",
                        label:
                          me.role === "owner"
                            ? "Bảng lương theo chi nhánh"
                            : "Bảng lương của tôi",
                      },
                      ...(me.role === "owner"
                        ? [
                            {
                              path: "/payroll/company",
                              label: "Bảng lương theo công ty",
                            },
                            {
                              path: "/payroll/outstanding",
                              label: "Lương đang giữ",
                            },
                          ]
                        : []),
                      { path: "/payroll/credits", label: "Phiếu cộng tiền" },
                      { path: "/payroll/deductions", label: "Phiếu trừ tiền" },
                      { path: "/payroll/kpi", label: "Đánh giá KPI" },
                      {
                        path: "/payroll/performance",
                        label: "Thưởng hiệu suất",
                      },
                      { path: "/payroll/insurance", label: "Chi phí bảo hiểm" },
                    ]}
                    active={location.pathname.startsWith("/payroll")}
                    key={
                      location.pathname.startsWith("/payroll")
                        ? "payroll-active"
                        : "payroll"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/internal/bulletins" ? (
                  <SidebarGroup
                    id="internal-subnavigation"
                    label="Truyền thông nội bộ"
                    icon={<Bell size={20} />}
                    links={[
                      { path: "/internal/bulletins", label: "Tin tức" },
                      { path: "/internal/announcements", label: "Thông báo" },
                      { path: "/internal/messages", label: "Thông điệp" },
                      {
                        path: "/internal/policies",
                        label: "Nội quy",
                      },
                    ]}
                    active={location.pathname.startsWith("/internal/")}
                    key={
                      location.pathname.startsWith("/internal/")
                        ? "internal-active"
                        : "internal"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/tasks" && me.can_manage_branch ? (
                  <SidebarGroup
                    id="tasks-subnavigation"
                    label="Công việc"
                    icon={<ClipboardCheck size={20} />}
                    links={[
                      { path: "/tasks", label: "Danh sách công việc" },
                      { path: "/tasks/mine", label: "Công việc cá nhân" },
                      { path: "/tasks/automatic", label: "Giao việc tự động" },
                    ]}
                    active={location.pathname.startsWith("/tasks")}
                    key={
                      location.pathname.startsWith("/tasks")
                        ? "tasks-active"
                        : "tasks"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/schedule" ? (
                  <SidebarGroup
                    id="schedule-subnavigation"
                    label="Lịch làm việc"
                    icon={<CalendarDays size={20} />}
                    links={[
                      { path: "/schedule", label: "Lịch làm việc" },
                      {
                        path: "/schedule/review",
                        label: "Duyệt lịch làm việc",
                      },
                      {
                        path: "/schedule/automatic",
                        label: "Xếp lịch làm việc tự động",
                      },
                    ]}
                    active={location.pathname.startsWith("/schedule")}
                    key={
                      location.pathname.startsWith("/schedule")
                        ? "schedule-active"
                        : "schedule"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : path === "/contracts" && me.role === "owner" ? (
                  <SidebarGroup
                    id="contracts-subnavigation"
                    label="Hợp đồng"
                    icon={<ClipboardCheck size={20} />}
                    links={[
                      {
                        path: "/contract-templates",
                        label: "Mẫu hợp đồng, phụ lục",
                      },
                      { path: "/contracts", label: "Hợp đồng lao động" },
                    ]}
                    active={["/contracts", "/contract-templates"].includes(
                      location.pathname,
                    )}
                    key={
                      ["/contracts", "/contract-templates"].includes(
                        location.pathname,
                      )
                        ? "contracts-active"
                        : "contracts"
                    }
                    onNavigate={() => setMenu(false)}
                  />
                ) : (
                  <NavLink
                    key={path}
                    to={path}
                    end={path === "/app"}
                    title={label}
                    onClick={() => setMenu(false)}
                  >
                    <Icon size={20} />
                    <span>{label}</span>
                    {path === "/approvals" &&
                      (approvalSummary.data?.total || 0) > 0 && (
                        <i
                          className="approval-dot"
                          aria-label={`${approvalSummary.data?.total} yêu cầu chờ duyệt`}
                        >
                          {approvalSummary.data?.total}
                        </i>
                      )}
                  </NavLink>
                ),
              )}
          </nav>
          {me.can_manage_branch && me.role === "employee" && me.employee_id && (
            <nav aria-label="Lịch cá nhân">
              <div className="nav-label">LỊCH CÁ NHÂN</div>
              <NavLink to="/my-schedule" onClick={() => setMenu(false)}>
                <CalendarDays size={20} />
                <span>Lịch của tôi</span>
              </NavLink>
              <NavLink to="/availability" onClick={() => setMenu(false)}>
                <CalendarClock size={20} />
                <span>Đăng ký ca</span>
              </NavLink>
            </nav>
          )}
          <div className="sidebar-bottom">
            <NavLink
              to="/settings"
              title="Cài đặt"
              onClick={() => setMenu(false)}
            >
              <Settings size={19} /> <span>Cài đặt</span>
            </NavLink>
          </div>
        </aside>
        {menu && (
          <button
            className="sidebar-scrim"
            aria-label="Đóng điều hướng"
            onClick={() => setMenu(false)}
          />
        )}
        <div className="app-content">
          <header className="topbar">
            <div>
              <button
                className="icon-button sidebar-desktop-toggle"
                aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
                aria-expanded={!collapsed}
                aria-controls="workspace-navigation"
                onClick={() => setCollapsed(!collapsed)}
              >
                <Menu size={20} />
              </button>
              <button
                className="icon-button menu-toggle"
                ref={menuButton}
                aria-label="Mở điều hướng"
                aria-expanded={menu}
                aria-controls="workspace-navigation"
                onClick={() => setMenu(!menu)}
              >
                <Menu />
              </button>
              <span
                className={`breadcrumb${location.pathname === "/payroll" && me.role === "owner" ? " payroll-branch-title" : ""}`}
              >
                <strong>
                  {(location.pathname.startsWith("/branches/") &&
                  location.pathname.endsWith("/subscription")
                    ? "Gói dịch vụ KHub"
                    : null) ||
                    catalogLinks.find((link) => link.path === location.pathname)
                      ?.label ||
                    payrollPolicyLinks.find(
                      (link) => link.path === location.pathname,
                    )?.label ||
                    reportLinks.find((link) => link.path === location.pathname)
                      ?.label ||
                    (
                      {
                        "/internal/bulletins": "Tin tức",
                        "/internal/announcements": "Thông báo",
                        "/employee/messages": "Tin nhắn",
                        "/internal/messages": "Thông điệp",
                        "/payroll":
                          me.role === "owner"
                            ? "Bảng lương theo chi nhánh"
                            : "Lương của tôi",
                        "/payroll/company": "Bảng lương theo công ty",
                        "/payroll/outstanding": "Lương còn phải trả",
                        "/payroll/credits": "Phiếu cộng tiền",
                        "/payroll/deductions": "Phiếu trừ tiền",
                        "/payroll/kpi": "Đánh giá KPI",
                        "/payroll/performance": "Thưởng hiệu suất",
                        "/payroll/insurance": "Chi phí bảo hiểm",
                        "/branches": "Chi nhánh",
                        "/organization": "Doanh nghiệp",
                        "/profiles": "Hồ sơ nhân viên",
                        "/account/security": "Bảo mật tài khoản",
                        "/referral/overview": "Giới thiệu và nhận thưởng",
                        "/license-history": "Lịch sử mua bản quyền",
                        "/activity-log": "Lịch sử thao tác",
                        "/account/profile": "Thông tin cá nhân",
                        "/shifts": "Ca làm việc",
                        "/swaps": "Yêu cầu đổi ca",
                        "/leave": "Nghỉ phép",
                        "/incidents": "Sự cố và giải trình",
                      } as Record<string, string>
                    )[location.pathname] ||
                    (location.pathname === "/employees/invitations"
                      ? "Mời nhân viên"
                      : location.pathname === "/contract-templates"
                        ? "Mẫu hợp đồng, phụ lục"
                        : location.pathname === "/internal/policies"
                          ? "Nội quy"
                          : location.pathname === "/tasks/mine"
                            ? "Công việc cá nhân"
                            : location.pathname === "/tasks/automatic"
                              ? "Giao việc tự động"
                              : location.pathname === "/schedule/review"
                                ? "Duyệt lịch làm việc"
                                : location.pathname === "/schedule/automatic"
                                  ? "Xếp lịch làm việc tự động"
                                  : location.pathname ===
                                      "/recruitment/candidates"
                                    ? "Ứng viên"
                                    : location.pathname ===
                                        "/recruitment/channels"
                                      ? "Kênh tuyển dụng"
                                      : items.find(
                                          ([path]) =>
                                            path === location.pathname,
                                        )?.[1]) ||
                    "Cài đặt"}
                </strong>
              </span>
            </div>
            <HeaderTools />
            <div className="topbar-actions">
              <KnowledgeSupportButton className="khub-guide-mobile-header" />
              <Notifications />
              <EmployeeAccountMenu
                name={me.name}
                login={me.login}
                onLogout={onLogout}
              />
            </div>
          </header>
          <main id="main" className="main-content">
            {[
              "/account/security",
              "/notifications",
              "/internal/bulletins",
            ].includes(location.pathname) && (
              <header className="mobile-account-route-header">
                <Link to="/employee/account" aria-label="Quay lại Tài khoản">
                  <ArrowLeft size={23} />
                </Link>
                <h1>
                  {
                    {
                      "/account/security": "Bảo mật tài khoản",
                      "/notifications": "Thông báo",
                      "/internal/bulletins": "Tin tức",
                      "/internal/announcements": "Thông báo",
                      "/internal/messages": "Thông điệp",
                    }[location.pathname]
                  }
                </h1>
                <Link
                  to={me.can_manage_branch ? "/app" : "/employee"}
                  aria-label="Về trang chủ"
                >
                  <Home size={23} />
                </Link>
              </header>
            )}
            {me.role === "employee" &&
              !me.can_manage_branch &&
              ![
                "/app",
                "/employee",
                "/employee/work",
                "/employee/messages",
                "/employee/account",
                "/account/security",
                "/notifications",
                "/internal/bulletins",
                "/employee/request-center",
                "/my-schedule",
                "/tasks/mine",
              ].includes(location.pathname.replace(/\/$/, "")) && (
                <div className="employee-route-back">
                  <EmployeeBackButton />
                </div>
              )}
            {me.role === "employee" && !!me.access_roles?.length && (
              <p className="muted" role="status" style={{ overflowWrap: "anywhere" }}>
                Vai trò tại {me.branch.name} · <strong>{me.access_roles.join(", ")}</strong>
              </p>
            )}
            {periods.isLoading ? (
              <Loading variant="dashboard" label="Đang tải tuần làm việc…" />
            ) : periods.error ? (
              <ErrorBox error={periods.error} retry={() => periods.refetch()} />
            ) : invalidRegistrationLink ? (
              <ErrorBox
                error={
                  new Error(
                    "Đợt đăng ký trong QR không thuộc cơ sở đang chọn hoặc không còn khả dụng.",
                  )
                }
              />
            ) : (
              <div
                data-catalog={
                  location.pathname.startsWith("/catalog/")
                    ? location.pathname.split("/")[2]
                    : undefined
                }
                className={`route-scene ${/^\/(employees|recruitment|contracts|contract-templates|tasks|payroll|payroll-config|catalog|reports|internal|incidents)(\/|$)/.test(location.pathname) ? "sidebar-list-page" : ""}`}
                key={location.pathname}
              >
                {me.role === "owner" &&
                  me.branch.onboarding_pending &&
                  location.pathname !== "/branches" &&
                  !(me.has_work_profiles && location.pathname === "/employee/account" &&
                    ["switch-company", "company", "company-create", "company-join"].includes(new URLSearchParams(location.search).get("view") ?? "")) && (
                    <Navigate to="/branches" replace />
                  )}
                <Suspense fallback={<Loading label="Đang mở nội dung…" />}>
                  {!routeAllowed(me, location.pathname) ? (
                    <Navigate
                      to={
                        location.pathname.startsWith("/tasks/")
                          ? "/tasks/mine"
                          : "/app"
                      }
                      replace
                    />
                  ) : (
                    <Routes>
                      <Route
                        path="/branches"
                        element={
                          me.role === "owner" ? (
                            <BranchesPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/employee"
                        element={
                          me.role === "employee" && !me.can_manage_branch ? (
                            <MobileEmployeeHome />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/employee/messages"
                        element={
                          <EmployeeMessages
                            key={
                              location.state?.messageEntry
                                ? location.key
                                : "messages"
                            }
                          />
                        }
                      />
                      <Route
                        path="/employee/requests"
                        element={
                          me.role === "owner" || me.can_manage_branch ? (
                            <Navigate to="/approvals" replace />
                          ) : (
                            <EmployeeServiceRequests />
                          )
                        }
                      />
                      <Route
                        path="/employee/request-center"
                        element={
                          me.role === "employee" && !me.can_manage_branch ? (
                            <EmployeeRequestCenter />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/employee/history"
                        element={<EmployeeAttendanceHistory />}
                      />
                      <Route
                        path="/employee/pay"
                        element={<EmployeePayHub />}
                      />
                      <Route
                        path="/employee/work"
                        element={
                          me.role === "employee" && !me.can_manage_branch ? (
                            <EmployeeUtilities />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/employee/account"
                        element={
                          me.role !== "admin" ? (
                            <EmployeeMobileAccount onLogout={onLogout} />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/notifications"
                        element={<EmployeeNotifications />}
                      />
                      <Route
                        path="/app"
                        element={
                          me.role === "owner" ||
                          (wholeBranchPermission(me, "employees.read") &&
                            hasPermission(me, "reports.read") &&
                            hasPermission(me, "schedule.read") &&
                            hasAnyPermission(
                              me,
                              "attendance.review",
                              "leave.review",
                              "swaps.review",
                              "tasks.review",
                              "employees.write",
                            )) ? (
                            <Dashboard />
                          ) : me.can_manage_branch ? (
                            <MySchedulePage />
                          ) : (
                            <Navigate to="/employee" replace />
                          )
                        }
                      />
                      <Route
                        path="/employees"
                        element={
                          me.can_manage_branch ? (
                            <EmployeesPage />
                          ) : (
                            <Navigate to="/app" />
                          )
                        }
                      />
                      <Route
                        path="/shifts"
                        element={
                          me.can_manage_branch ? (
                            <ShiftsPage key={me.branch.id} />
                          ) : (
                            <Navigate to="/app" />
                          )
                        }
                      />
                      <Route
                        path="/schedule"
                        element={
                          me.can_manage_branch ? (
                            <SchedulePage key={period?.id || "no-period"} />
                          ) : (
                            <Navigate to="/app" />
                          )
                        }
                      />
                      <Route
                        path="/availability"
                        element={
                          me.employee_id ? (
                            <AvailabilityPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/my-schedule"
                        element={
                          me.employee_id ? (
                            <MySchedulePage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route path="/swaps" element={<SwapsPage />} />
                      <Route
                        path="/internal/bulletins"
                        element={
                          <InternalPostsPage key="bulletin" kind="bulletin" />
                        }
                      />
                      <Route
                        path="/internal/announcements"
                        element={
                          <InternalPostsPage
                            key="announcement"
                            kind="announcement"
                          />
                        }
                      />
                      <Route
                        path="/internal/messages"
                        element={<BranchMessagePage />}
                      />
                      <Route
                        path="/internal/policies"
                        element={
                          <InternalPostsPage key="policy" kind="policy" />
                        }
                      />
                      <Route
                        path="/schedule/review"
                        element={
                          me.can_manage_branch ? (
                            me.role === "owner" ? (
                              <RegistrationReview />
                            ) : (
                              <SchedulePage
                                mode="review"
                                key={`review:${period?.id || "none"}`}
                              />
                            )
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/schedule/automatic"
                        element={
                          me.can_manage_branch ? (
                            <SchedulePage
                              mode="automatic"
                              key={`automatic:${period?.id || "none"}`}
                            />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/contracts"
                        element={
                          me.role === "owner" ? (
                            <ContractDirectory />
                          ) : (
                            <ContractsPage />
                          )
                        }
                      />
                      <Route
                        path="/contract-templates"
                        element={
                          me.role === "owner" ? (
                            <ContractTemplatesPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/recruitment/posts"
                        element={
                          me.can_manage_branch ? (
                            <RecruitmentPostsPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/recruitment/candidates"
                        element={
                          me.can_manage_branch ? (
                            <CandidatesPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/recruitment/channels"
                        element={
                          me.can_manage_branch ? (
                            <RecruitmentChannelsPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/employees/invitations"
                        element={
                          me.can_manage_branch ? (
                            <EmployeesPage key="invitations" invitationsOnly />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/approvals"
                        element={
                          me.can_manage_branch ? (
                            <ApprovalsPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route path="/leave" element={<LeavePage />} />
                      <Route
                        path="/tasks"
                        element={
                          hasPermission(me, "tasks.read") ? (
                            <TasksPage />
                          ) : (
                            <Navigate to="/tasks/mine" replace />
                          )
                        }
                      />
                      <Route path="/tasks/mine" element={<TasksPage mine />} />
                      <Route
                        path="/tasks/automatic"
                        element={
                          me.can_manage_branch ? (
                            <TaskRulesPage />
                          ) : (
                            <Navigate to="/tasks/mine" replace />
                          )
                        }
                      />
                      <Route path="/incidents" element={<IncidentsPage />} />
                      <Route path="/profiles" element={<ProfilesPage />} />
                      <Route
                        path="/account/profile"
                        element={<PersonalProfilePage />}
                      />
                      <Route
                        path="/account/security"
                        element={<AccountSecurityPage />}
                      />
                      <Route path="/attendance-qr" element={me.role==="owner"?<OwnerClock/>:<Navigate to="/attendance" replace/>}/>
                      <Route
                        path="/attendance"
                        element={
                          me.role === "employee" && !me.can_manage_branch ? (
                            <EmployeeMobileAttendance />
                          ) : (
                            <AttendanceCalendar />
                          )
                        }
                      />
                      <Route path="/payroll" element={<PayrollPage />} />
                      <Route
                        path="/payroll/company"
                        element={
                          me.role === "owner" ? (
                            <CompanyPayrollPage />
                          ) : (
                            <Navigate to="/payroll" replace />
                          )
                        }
                      />
                      <Route
                        path="/payroll/outstanding"
                        element={
                          me.role === "owner" ? (
                            <PayrollPage outstanding />
                          ) : (
                            <Navigate to="/payroll" replace />
                          )
                        }
                      />
                      <Route
                        path="/payroll/credits"
                        element={
                          <PayrollVouchersPage key="credit" kind="credit" />
                        }
                      />
                      <Route
                        path="/payroll/deductions"
                        element={
                          <PayrollVouchersPage key="debit" kind="debit" />
                        }
                      />
                      <Route
                        path="/payroll/performance"
                        element={
                          <PayrollVouchersPage
                            key="performance"
                            kind="performance"
                          />
                        }
                      />
                      <Route
                        path="/payroll/insurance"
                        element={
                          <PayrollVouchersPage
                            key="insurance"
                            kind="insurance"
                          />
                        }
                      />
                      <Route path="/payroll/kpi" element={<KpiPage />} />
                      <Route
                        path="/organization"
                        element={
                          me.role === "owner" ? (
                            <OrganizationsPage />
                          ) : (
                            <Navigate to="/app" />
                          )
                        }
                      />
                      <Route path="/reports" element={<ReportsPage />} />
                      <Route
                        path="/catalog/branches"
                        element={
                          me.role === "owner" ? (
                            <BranchesPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      {[
                        "/referral/overview",
                        "/license-history",
                        "/activity-log",
                      ].map((path) => (
                        <Route
                          key={path}
                          path={path}
                          element={
                            me.role === "owner" ? (
                              <BrandPage key={path} path={path} />
                            ) : (
                              <Navigate to="/app" replace />
                            )
                          }
                        />
                      ))}
                      <Route
                        path="/branches/:branchId/subscription"
                        element={
                          me.role === "owner" ? (
                            <SubscriptionPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/shifts"
                        element={
                          me.can_manage_branch ? (
                            <ShiftsPage key={me.branch.id} />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/departments"
                        element={
                          me.role === "owner" ? (
                            <CatalogPage key="department" kind="department" />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/leave-types"
                        element={
                          me.role === "owner" ? (
                            <CatalogPage key="leave" kind="leave" />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/positions"
                        element={
                          me.can_manage_branch ? (
                            <CatalogPage key="position" kind="position" />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/levels"
                        element={
                          me.can_manage_branch ? (
                            <CatalogPage key="level" kind="level" />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/areas"
                        element={
                          me.can_manage_branch ? (
                            <CatalogPage key="area" kind="area" />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/permissions"
                        element={
                          me.role === "owner" ? (
                            <AccessRolesPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route
                        path="/catalog/approval-workflow"
                        element={
                          me.role === "owner" ? (
                            <ApprovalWorkflowPage />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      {payrollPolicyLinks.map((link) => (
                        <Route
                          key={link.kind}
                          path={link.path}
                          element={
                            me.role === "owner" ? (
                              <PayrollPolicyPage
                                key={link.kind}
                                kind={link.kind}
                              />
                            ) : (
                              <Navigate to="/payroll" replace />
                            )
                          }
                        />
                      ))}
                      {reportLinks.map((link) => (
                        <Route
                          key={link.kind}
                          path={link.path}
                          element={
                            me.can_manage_branch &&
                            (!link.financial || me.role === "owner") ? (
                              <HrReportsPage key={link.kind} kind={link.kind} />
                            ) : (
                              <Navigate to="/reports" replace />
                            )
                          }
                        />
                      ))}
                      <Route
                        path="/settings"
                        element={
                          <SettingsPage key={period?.id || "no-period"} />
                        }
                      />
                      <Route
                        path="/settings/wifi"
                        element={
                          me.role === "owner" ? (
                            <AttendanceWifiPage />
                          ) : (
                            <Navigate to="/settings" replace />
                          )
                        }
                      />
                      <Route
                        path="/project-knowledge"
                        element={
                          me.role === "owner" ? (
                            <ProjectKnowledge me={me} />
                          ) : (
                            <Navigate to="/app" replace />
                          )
                        }
                      />
                      <Route path="*" element={<AccessError />} />
                    </Routes>
                  )}
                </Suspense>
              </div>
            )}
          </main>
        </div>
        {me.can_manage_branch && (
          <nav className="owner-bottom-nav" aria-label="Điều hướng chủ cơ sở">
            <NavLink to="/app" end>
              <Home />
              Trang chủ
            </NavLink>
            <NavLink to="/tasks">
              <LayoutGrid />
              Tác vụ
            </NavLink>
            <NavLink to="/employee/messages">
              <span className="mobile-message-icon">
                <MessageCircle />
                <MessageUnreadBadge />
              </span>
              Tin nhắn
            </NavLink>
            <NavLink to="/employee/account">
              <UserRound />
              Tài khoản
            </NavLink>
          </nav>
        )}
      </div>
    </WorkspaceContext.Provider>
  );
}

function AccountType({
  google,
  onLogin,
}: {
  google: boolean;
  onLogin: () => void;
}) {
  const [choice, setChoice] = useState("");
  const navigate = useNavigate();
  const { hash } = useLocation();
  return (
    <main className="kh-account-type">
      <header className="kh-company-hero">
        <strong>KHub HRM</strong>
        <p>Quản lý đội ngũ và lịch làm việc của bạn</p>
      </header>
      <div className="kh-company-body">
        <Link className="public-text-link" to={{ pathname: "/login", hash }}>
          <ArrowLeft size={16} aria-hidden="true" /> Quay lại đăng nhập
        </Link>
        <h1>Bắt đầu với KHub</h1>
        <Form
          label="Tiếp tục"
          disabled={!choice}
          onSubmit={async () => {
            if (choice === "join") {
              navigate({ pathname: "/register-employee", hash });
            } else if (google) {
              const result = await api<{ access_token: string }>(
                "/auth/google/company",
                "POST",
                {},
              );
              setToken(result.access_token);
              setActiveBranch("");
              onLogin();
              navigate("/branches", { replace: true });
            } else {
              navigate({ pathname: "/register", hash });
            }
          }}
        >
          <fieldset>
            <legend>Bạn muốn bắt đầu theo cách nào?</legend>
            <label>
              <Building2 size={22} aria-hidden="true" />
              <span>
                <strong>Tạo công ty mới</strong>
                <small>Thiết lập công ty để bắt đầu quản lý đội ngũ.</small>
              </span>
              <input
                type="radio"
                name="company"
                checked={choice === "create"}
                onChange={() => setChoice("create")}
              />
            </label>
            <label>
              <Users size={22} aria-hidden="true" />
              <span>
                <strong>Gia nhập công ty</strong>
                <small>
                  Dùng mã lời mời do chủ thương hiệu hoặc người quản lý gửi.
                </small>
              </span>
              <input
                type="radio"
                name="company"
                checked={choice === "join"}
                onChange={() => setChoice("join")}
              />
            </label>
          </fieldset>
        </Form>
      </div>
    </main>
  );
}

function PublicGateway({
  ready,
  authenticated,
  sessionError,
  onRetrySession,
  onLogin,
  children,
}: {
  ready: boolean;
  authenticated: boolean;
  sessionError: ApiError | null;
  onRetrySession: () => void;
  onLogin: () => void;
  children: ReactNode;
}) {
  const { pathname, hash, search, state } = useLocation();
  const allowRegistration =
    pathname === "/register-employee" ||
    (pathname === "/register" && state?.companyFlow === true);
  const pages: Record<string, "landing" | "contact" | "about" | "help"> = {
    "/": "landing",
    "/quan-ly-nhan-su-khub": "landing",
    "/contact": "contact",
    "/about": "about",
    "/help": "help",
  };
  const modes: Record<string, "login" | "register" | "forgot" | "activate"> = {
    "/login": "login",
    "/register": "register",
    "/register-employee": "register",
    "/forgot-password": "forgot",
    "/activate-owner": "activate",
  };
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const titles: Record<string, string> = {
      "/": "Quản lý đội ngũ F&B",
      "/quan-ly-nhan-su-khub": "Phần mềm quản lý nhân sự Khub",
      "/login": "Đăng nhập",
      "/register": "Đăng ký chủ cơ sở",
      "/register-employee": "Đăng ký nhân viên",
      "/forgot-password": "Khôi phục mật khẩu",
      "/activate-owner": "Kích hoạt chủ doanh nghiệp",
      "/contact": "Liên hệ",
      "/about": "Về KHub",
      "/help": "Hướng dẫn",
      "/privacy": "Chính sách bảo mật",
    };
    document.title = `${titles[pathname] || "Không gian làm việc"} · KHub`;
  }, [pathname]);
  if (pathname === "/privacy")
    return (
      <Suspense fallback={<CoffeeLoading full />}>
        <PrivacyPolicyPage />
      </Suspense>
    );
  if (
    pathname === "/maintenance" ||
    import.meta.env.VITE_KHUB_MAINTENANCE === "1"
  )
    return (
      <AccessError
        status={503}
        maintenance
        onRetry={() => window.location.assign("/app")}
      />
    );
  const installedApp =
    Capacitor.isNativePlatform() ||
    window.matchMedia("(display-mode: standalone)").matches;
  if (
    installedApp &&
    (pages[pathname] === "landing" || pathname === "/welcome")
  )
    return <Navigate to={`/login${search}${hash}`} replace />;
  if (pathname === "/" || pathname === "/welcome")
    return <Navigate to={`/quan-ly-nhan-su-khub${search}${hash}`} replace />;
  if (pages[pathname])
    return (
      <Suspense fallback={<CoffeeLoading full />}>
        <PublicPage key={pathname} page={pages[pathname]} />
      </Suspense>
    );
  if (
    /^\/(?:login|register(?:-employee)?|forgot-password|activate-owner)\//.test(
      pathname,
    )
  )
    return <AccessError />;
  if (!ready) return <CoffeeLoading full />;
  if (!authenticated && sessionError)
    return (
      <AccessError status={sessionError.status} onRetry={onRetrySession} />
    );
  if (!authenticated && pathname === "/select-account-type")
    return (
      <AccountType
        google={new URLSearchParams(search).get("google") === "1"}
        onLogin={onLogin}
      />
    );
  if (modes[pathname] && authenticated && !allowRegistration) {
    const link = registrationLink(
      `${window.location.origin}/availability${hash}`,
    );
    const attendance = attendanceLink(
      `${window.location.origin}/attendance${hash}`,
    );
    return (
      <Navigate
        to={
          link
            ? `/availability${hash}`
            : attendance
              ? `/attendance${hash}`
              : "/app"
        }
        replace
      />
    );
  }
  if (!authenticated || allowRegistration)
    return (
      <Suspense fallback={<CoffeeLoading full />}>
        <AuthPage
          key={pathname}
          employeeRegistration={pathname === "/register-employee"}
          signedIn={authenticated}
          mode={modes[pathname] || "login"}
          onLogin={onLogin}
        />
      </Suspense>
    );
  return <>{children}</>;
}

export default function App() {
  const client = useQueryClient();
  const [ready, setReady] = useState(false),
    [authenticated, setAuthenticated] = useState(false),
    [welcome, setWelcome] = useState(false);
  const [sessionError, setSessionError] = useState<ApiError | null>(null);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!welcome) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dismiss = () => setWelcome(false);
    if (reduced.matches) {
      const timer = window.setTimeout(dismiss, 0);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(dismiss, 1800);
    reduced.addEventListener("change", dismiss);
    return () => {
      window.clearTimeout(timer);
      reduced.removeEventListener("change", dismiss);
    };
  }, [welcome]);
  useEffect(() => {
    let live = true;
    const link =
      registrationLink(window.location.href) ||
      attendanceLink(window.location.href);
    if (link) setActiveBranch(link.branchId);
    refreshSession(true)
      .then((ok) => {
        if (live) {
          setSessionError(null);
          setAuthenticated(ok);
        }
      })
      .catch((error: unknown) => {
        if (live)
          setSessionError(
            error instanceof ApiError
              ? error
              : new ApiError("Chưa thể làm mới phiên.", 0),
          );
      })
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [sessionAttempt]);
  useEffect(() => {
    const expire = () => {
      setExpired(true);
      setToken("");
      setAuthenticated(false);
      setActiveBranch("");
      setWelcome(false);
      client.clear();
    };
    window.addEventListener("khub-session-expired", expire);
    return () => window.removeEventListener("khub-session-expired", expire);
  }, [client]);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => loadWorkspace<Me>(),
    enabled: authenticated,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const previousPermissions = useRef<string | null>(null);
  const transientProfileError =
    me.error instanceof ApiError &&
    (me.error.status === 0 ||
      me.error.status === 429 ||
      me.error.status >= 500);
  useEffect(() => {
    if (!me.data) return;
    const snapshot = JSON.stringify([
      me.data.id,
      me.data.branch.id,
      me.data.role,
      me.data.permissions,
      me.data.permission_scopes,
      me.data.legacy_management,
    ]);
    if (
      previousPermissions.current &&
      previousPermissions.current !== snapshot
    ) {
      void client.invalidateQueries({ queryKey: ["branches"] });
      client.removeQueries({
        predicate: (query) =>
          !["me", "branches", "periods"].includes(String(query.queryKey[0])),
      });
    }
    previousPermissions.current = snapshot;
  }, [me.data, client]);
  useEffect(() => {
    const refreshPermissions = () => {
      if (authenticated) void client.invalidateQueries({ queryKey: ["me"] });
    };
    window.addEventListener("khub-permissions-changed", refreshPermissions);
    return () =>
      window.removeEventListener(
        "khub-permissions-changed",
        refreshPermissions,
      );
  }, [authenticated, client]);
  function logout() {
    stopBackground();
    setToken("");
    setActiveBranch("");
    setAuthenticated(false);
    setWelcome(false);
    client.clear();
  }
  return (
    <BrowserRouter>
      <PrivacyConsentHost />
      {expired && !authenticated && (
        <div role="alert" className="session-expired-notice">
          Phiên đã kết thúc. Vui lòng đăng nhập lại để cập nhật quyền truy cập.
          <button type="button" onClick={() => setExpired(false)}>Đóng</button>
        </div>
      )}
      <PublicGateway
        ready={ready}
        authenticated={authenticated}
        sessionError={sessionError}
        onRetrySession={() => {
          setReady(false);
          setSessionAttempt((attempt) => attempt + 1);
        }}
        onLogin={() => {
          const link =
            registrationLink(
              `${window.location.origin}/availability${window.location.hash}`,
            ) ||
            attendanceLink(
              `${window.location.origin}/attendance${window.location.hash}`,
            );
          if (link) setActiveBranch(link.branchId);
          client.clear();
          setExpired(false);
          setAuthenticated(true);
          setWelcome(true);
        }}
      >
        {me.isLoading ? (
          <CoffeeLoading full />
        ) : me.error && !(me.data && transientProfileError) ? (
          <AccessError
            status={me.error instanceof ApiError ? me.error.status : 500}
            maintenance={
              me.error instanceof ApiError && me.error.code === "MAINTENANCE"
            }
            retrying={me.isFetching}
            onRetry={() => void me.refetch()}
            actions={
              <>
                {me.error instanceof ApiError &&
                  (me.error.status === 403 || me.error.status === 404) && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setActiveBranch("");
                        window.location.assign("/app");
                      }}
                    >
                      Về cơ sở gốc
                    </button>
                  )}
                {!transientProfileError && (
                  <NavLink
                    to="/login"
                    replace
                    className="secondary"
                    onClick={logout}
                  >
                    Về trang đăng nhập
                  </NavLink>
                )}
              </>
            }
          />
        ) : me.data ? (
          me.data.role === "admin" ? (
            <AdminWorkspace
              me={me.data}
              logout={(avatar) => (
                <LogoutControl onLogout={logout} admin>
                  {avatar}
                </LogoutControl>
              )}
            />
          ) : me.data.role === "owner" ? (
            <KnowledgeAssistant
              me={me.data}
              key={me.data.id + me.data.branch.id}
            >
              <Shell key={me.data.branch.id} me={me.data} onLogout={logout} />
            </KnowledgeAssistant>
          ) : (
            <EmployeeWorkspace key={me.data.id + me.data.branch.id} me={me.data} onLogout={logout} />
          )
        ) : (
          <Loading variant="profile" label="Đang tải hồ sơ tài khoản…" />
        )}
      </PublicGateway>
      {authenticated && welcome && <WelcomeTransition />}
      <ConnectionStatus />
    </BrowserRouter>
  );
}
