import { AdminDataCharts } from "./AdminDataCharts";
import { LazyAdminRegion, AnimatedNumber } from "./AdminAnalytics";
import { BrandLogo } from "../Brand";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  ChevronDown,
  FileBarChart2,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  X,
  Users,
  Database,
  Settings2,
  PanelsTopLeft,
  HardDriveDownload,
  WalletCards,
} from "lucide-react";
import "./admin.css";

export type AdminBranch = {
  id: string;
  name: string;
  address: string;
  active: boolean;
  owner_name: string;
  demo?: boolean;
  employee_count?: number | null;
  version?: number;
};
export type AdminOrganization = {
  id: string;
  name: string;
  active: boolean;
  owner_name: string;
  owner_active: boolean;
  branch_count: number;
  version?: number;
};
type Section =
  | "overview"
  | "organizations"
  | "branches"
  | "reports"
  | "roles"
  | "security"
  | "users"
  | "data"
  | "backup"
  | "settings"
  | "homepage"
  | "revenue"
  | "trends"
  | "registrations"
  | "sessions"
  | "backup-policy"
  | "branch-staff"
  | "branch-recruitment"
  | "branch-schedule"
  | "branch-tasks";
const navigation = [
  { id: "branch-staff", label: "Nhân sự theo cơ sở", icon: Users },
  { id: "branch-recruitment", label: "Tuyển dụng theo cơ sở", icon: Users },
  { id: "branch-schedule", label: "Kỳ đăng ký lịch", icon: Store },
  { id: "branch-tasks", label: "Tiến độ công việc", icon: Activity },
  { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { id: "trends", label: "Xu hướng thu nhập và người dùng", icon: Activity },
  { id: "registrations", label: "Đăng ký ca theo cơ sở", icon: Store },
  { id: "sessions", label: "Phiên đăng nhập quản trị", icon: LockKeyhole },
  { id: "backup-policy", label: "Chính sách sao lưu", icon: Settings2 },
  { id: "revenue", label: "Thu nhập phí dịch vụ", icon: WalletCards },
  { id: "organizations", label: "Doanh nghiệp", icon: Building2 },
  { id: "branches", label: "Cơ sở", icon: Store },
  { id: "reports", label: "Báo cáo & phân tích", icon: FileBarChart2 },
  { id: "roles", label: "Vai trò & quyền hạn", icon: ShieldCheck },
  { id: "users", label: "Tài khoản & người dùng", icon: Users },
  { id: "security", label: "Bảo mật", icon: LockKeyhole },
  { id: "data", label: "Dữ liệu & nhật ký", icon: Database },
  { id: "backup", label: "Sao lưu & khôi phục", icon: HardDriveDownload },
  { id: "homepage", label: "Giao diện trang chủ", icon: PanelsTopLeft },
  { id: "settings", label: "Cài đặt hệ thống", icon: Settings2 },
] as const;
const navigationGroups = [
  {
    label: "Vận hành cơ sở",
    icon: Store,
    items: [
      "branch-staff",
      "branch-recruitment",
      "branch-schedule",
      "branch-tasks",
    ],
  },
  { label: "Điều hành", icon: LayoutDashboard, items: ["reports"] },
  { label: "Thu nhập", icon: WalletCards, items: ["revenue", "trends"] },
  {
    label: "Thương hiệu & cơ sở",
    icon: Building2,
    items: ["organizations", "branches", "registrations"],
  },
  {
    label: "Tài khoản & bảo mật",
    icon: ShieldCheck,
    items: ["users", "roles", "security", "sessions"],
  },
  {
    label: "Dữ liệu & sao lưu",
    icon: Database,
    items: ["data", "backup", "backup-policy"],
  },
  {
    label: "Giao diện & cài đặt",
    icon: Settings2,
    items: ["homepage", "settings"],
  },
] satisfies { label: string; icon: typeof LayoutDashboard; items: Section[] }[];
const roles = [
  {
    id: "admin",
    name: "Quản trị nền tảng",
    scope: "Toàn nền tảng",
    description:
      "Vận hành hệ thống, cấp doanh nghiệp và quản lý trạng thái cơ sở. Không có quyền đọc dữ liệu nghiệp vụ riêng.",
    permissions: [true, true, false, false, false, false],
  },
  {
    id: "owner",
    name: "Chủ cơ sở",
    scope: "Doanh nghiệp sở hữu",
    description:
      "Quản lý nhân sự, lịch, công, tài chính và phân công quyền nghiệp vụ trong các cơ sở sở hữu.",
    permissions: [false, false, true, true, true, true],
  },
  {
    id: "employee",
    name: "Nhân viên",
    scope: "Cá nhân / được giao",
    description:
      "Sử dụng lịch, công, công việc và hồ sơ cá nhân. Người quản lý là nhân viên được chủ cơ sở ủy quyền theo phạm vi.",
    permissions: [false, false, false, false, false, false],
  },
];
const permissionRows = [
  "Cấp doanh nghiệp & chủ cơ sở",
  "Khóa / mở cơ sở",
  "Quản lý nhân sự cơ sở",
  "Phân công & công bố lịch",
  "Quản lý lương toàn cơ sở",
  "Cấp quyền nghiệp vụ",
];
function number(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value);
}
function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
}
function Status({ active }: { active: boolean }) {
  return (
    <span className={`ac-status ${active ? "is-active" : "is-paused"}`}>
      <i />
      {active ? "Hoạt động" : "Tạm khóa"}
    </span>
  );
}
function Distribution({ active, total }: { active: number; total: number }) {
  const percent = total ? Math.round((active / total) * 100) : 0;
  return (
    <div className="ac-distribution">
      <div
        className="ac-ring"
        role="img"
        aria-label={`${active} trên ${total} cơ sở hoạt động`}
        style={{
          background: `conic-gradient(#21856b ${percent}%, #f3dcb4 0)`,
        }}
      >
        <div>
          <b>{percent}%</b>
          <span>đang hoạt động</span>
        </div>
      </div>
      <div className="ac-legend">
        <span>
          <i />
          Hoạt động <b>{number(active)}</b>
        </span>
        <span>
          <i />
          Tạm khóa <b>{number(total - active)}</b>
        </span>
      </div>
    </div>
  );
}
export function AdminConsole({
  name,
  organizations,
  branches,
  organizationTotal,
  logout,
  security,
  organizationContent,
  branchContent,
  usersContent,
  operationsContent,
  settingsContent,
  homepageContent,
  dataContent,
  overviewContent,
  attentionContent,
  revenueContent,
  revenueSummary,
  metadataReady = true,
  metadataStatus,
  extraSections,
  headerContent,
}: {
  name: string;
  organizations: AdminOrganization[];
  branches: AdminBranch[];
  organizationTotal?: number;
  logout?: ReactNode;
  security?: ReactNode;
  organizationContent?: ReactNode;
  branchContent?: ReactNode;
  usersContent?: ReactNode;
  operationsContent?: ReactNode;
  settingsContent?: ReactNode;
  homepageContent?: ReactNode;
  dataContent?: ReactNode;
  overviewContent?: ReactNode;
  attentionContent?: ReactNode;
  revenueContent?: ReactNode;
  revenueSummary?: ReactNode;
  metadataReady?: boolean;
  metadataStatus?: ReactNode;
  extraSections?: Partial<Record<Section, ReactNode>>;
  headerContent?: ReactNode;
}) {
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [section, setSection] = useState<Section>("overview");
  const [menu, setMenu] = useState(false),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("all");
  const [detail, setDetail] = useState<AdminBranch | AdminOrganization | null>(
      null,
    ),
    [role, setRole] = useState(roles[0]);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!menu) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document
      .querySelector<HTMLElement>(".ac-sidebar nav button[aria-current='page']")
      ?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenu(false);
      }
      if (event.key === "Tab") {
        const items = Array.from(
          document.querySelectorAll<HTMLElement>(
            ".ac-sidebar a, .ac-sidebar button",
          ),
        );
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [menu]);
  useEffect(() => {
    if (!detail) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDetail(null);
      if (event.key === "Tab") {
        const items = Array.from(
          document.querySelectorAll<HTMLElement>(".ac-dialog button"),
        );
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [detail]);
  const active = branches.filter((b) => b.active).length;
  const total = organizationTotal ?? organizations.length;
  const activeOwners = organizations.filter((o) => o.owner_active).length;
  const activeOrganizations = organizations.filter((o) => o.active).length;
  const completeBranches = branches.filter(
    (b) => b.name.trim() && b.address.trim() && b.owner_name.trim(),
  ).length;
  const current = navigation.find((n) => n.id === section)!;
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .toLowerCase();
  const match = (item: AdminBranch | AdminOrganization) =>
    normalize(`${item.name} ${item.owner_name}`).includes(normalize(search)) &&
    (status === "all" || item.active === (status === "active"));
  const visibleBranches = branches.filter(match),
    visibleOrganizations = organizations.filter(match);
  const navigate = (next: Section) => {
    setSection(next);
    const group = navigationGroups.find((item) =>
      item.items.some((id) => id === next),
    );
    if (group)
      setOpenGroups((previous) =>
        previous.includes(group.label) ? previous : [...previous, group.label],
      );
    setSearch("");
    setStatus("all");
    setMenu(false);
    setNotice("");
  };
  function exportData() {
    const values =
      section === "organizations" ? visibleOrganizations : visibleBranches;
    const quote = (v: string) =>
      `"${(/^[=+@\-\t\r]/.test(v) ? "'" : "") + v.replaceAll('"', '""')}"`;
    const csv =
      "\uFEFF" +
      [
        ["Tên", "Chủ cơ sở", "Trạng thái"],
        ...values.map((v) => [
          v.name,
          v.owner_name,
          v.active ? "Hoạt động" : "Tạm khóa",
        ]),
      ]
        .map((row) => row.map(quote).join(","))
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `khub-${section}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Đã xuất ${values.length} bản ghi theo bộ lọc hiện tại.`);
  }
  const table = (
    items: (AdminBranch | AdminOrganization)[],
    kind: "branch" | "organization",
  ) => (
    <div className="ac-table-scroll">
      <table className="ac-table">
        <thead>
          <tr>
            <th>{kind === "branch" ? "Cơ sở" : "Doanh nghiệp"}</th>
            <th>Chủ cơ sở</th>
            <th>{kind === "branch" ? "Địa chỉ" : "Số cơ sở"}</th>
            <th>Trạng thái</th>
            <th>
              <span className="ac-sr">Chi tiết</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="ac-name">
                  <span className="ac-avatar">{initials(item.name)}</span>
                  <strong>{item.name}</strong>
                </div>
              </td>
              <td>{item.owner_name || "Chưa thiết lập"}</td>
              <td>
                {"address" in item
                  ? item.address || "Chưa cập nhật"
                  : item.branch_count}
              </td>
              <td>
                <Status active={item.active} />
              </td>
              <td>
                <button
                  className="ac-icon"
                  aria-label={`Chi tiết ${item.name}`}
                  onClick={() => setDetail(item)}
                >
                  <ChevronRight size={17} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length && (
        <div className="ac-empty">
          <Search size={26} />
          <h3>Không có kết quả phù hợp</h3>
          <p>Thử đổi từ khóa hoặc trạng thái lọc.</p>
          <button
            className="ac-button"
            onClick={() => {
              setSearch("");
              setStatus("all");
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
    </div>
  );
  return (
    <div className="ac-root" data-admin-section={section}>
      {menu && (
        <button
          className="ac-backdrop"
          aria-label="Đóng điều hướng"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={`ac-sidebar ${menu ? "is-open" : ""}`}>
        <a
          className="ac-brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("overview");
          }}
        >
          <BrandLogo light />
          <span className="ac-brand-caption">ADMIN CONSOLE</span>
        </a>
        <div className="ac-workspace">
          <span className="ac-workspace-icon">
            <Building2 size={18} />
          </span>
          <div>
            Nền tảng KHub<small>Không gian quản trị</small>
          </div>
          <ShieldCheck size={16} />
        </div>
        <p className="ac-nav-label">QUẢN LÝ NỀN TẢNG</p>
        <nav id="admin-navigation" aria-label="Quản trị nền tảng">
          <button
            type="button"
            className={
              section === "overview" ? "ac-nav-home is-current" : "ac-nav-home"
            }
            aria-current={section === "overview" ? "page" : undefined}
            onClick={() => navigate("overview")}
          >
            <LayoutDashboard size={19} />
            <span>Tổng quan</span>
          </button>
          {navigationGroups.map((group, index) => {
            const expanded = openGroups.includes(group.label);
            const groupId = `admin-nav-group-${index}`;
            return (
              <div className="ac-nav-group" key={group.label}>
                <button
                  type="button"
                  className="ac-nav-toggle"
                  aria-expanded={expanded}
                  aria-controls={groupId}
                  onClick={() =>
                    setOpenGroups((previous) =>
                      expanded
                        ? previous.filter((label) => label !== group.label)
                        : [...previous, group.label],
                    )
                  }
                >
                  <group.icon size={19} />
                  <span title={group.label}>{group.label}</span>
                  <ChevronDown
                    size={15}
                    className="ac-nav-chevron"
                    aria-hidden="true"
                  />
                </button>
                <div
                  className="ac-nav-children"
                  id={groupId}
                  hidden={!expanded}
                >
                  {group.items.map((id) => {
                    const item = navigation.find((entry) => entry.id === id)!;
                    return (
                      <button
                        type="button"
                        key={id}
                        className={section === id ? "is-current" : ""}
                        aria-current={section === id ? "page" : undefined}
                        onClick={() => navigate(id)}
                      >
                        <span title={item.label}>{item.label}</span>
                        {id === "organizations" && <em>{number(total)}</em>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="ac-sidebar-footer">
          <div className="ac-safety">
            <ShieldCheck size={20} />
            <strong>Quản trị có kiểm soát</strong>
            <p>
              Mỗi vai trò, đúng phạm vi.
              <br />
              Dữ liệu riêng được bảo vệ.
            </p>
            <button onClick={() => navigate("roles")}>
              Xem nguyên tắc quyền <ArrowRight size={14} />
            </button>
          </div>
          <div className="ac-user">
            <span className="ac-avatar">{initials(name)}</span>
            <div>
              <strong>{name}</strong>
              <small>Quản trị viên</small>
            </div>
            {logout}
          </div>
        </div>
      </aside>
      <div className="ac-workarea">
        <header className="ac-topbar">
          <div>
            <button
              className="ac-icon ac-menu"
              aria-label="Mở điều hướng"
              aria-expanded={menu}
              aria-controls="admin-navigation"
              onClick={() => setMenu(true)}
            >
              <Menu size={21} />
            </button>
            <span>Không gian quản trị</span>
            <ChevronRight size={14} />
            <strong>{current.label}</strong>
          </div>
          <div className="ac-top-right">
            {headerContent}
            <span className="ac-avatar">{initials(name)}</span>
          </div>
        </header>
        <main className="ac-main" id="admin-main">
          <div className="ac-heading">
            <div>
              <div className="ac-eyebrow">KHUB / PLATFORM</div>
              <h1>
                {section === "overview" ? "Toàn cảnh nền tảng" : current.label}
              </h1>
              <p>
                {section === "overview"
                  ? "Theo dõi quy mô, trạng thái và quyền truy cập trong một không gian."
                  : section === "roles"
                    ? "Phân tách quyền nền tảng, doanh nghiệp và cá nhân."
                    : "Dữ liệu rõ ràng. Quyết định đúng phạm vi."}
              </p>
            </div>
            {["overview", "reports", "organizations", "branches"].includes(
              section,
            ) &&
              !(section === "organizations" && organizationContent) &&
              !(section === "branches" && branchContent) && (
                <button className="ac-button" onClick={exportData}>
                  <ArrowDownToLine size={16} />
                  Xuất dữ liệu
                </button>
              )}
          </div>
          {notice && (
            <div role="status" className="ac-notice">
              <Check size={16} />
              {notice}
              <button
                className="ac-icon"
                aria-label="Đóng thông báo"
                onClick={() => setNotice("")}
              >
                <X size={15} />
              </button>
            </div>
          )}
          {section === "overview" && (
            <>
              {attentionContent}
              {revenueSummary}
              {!metadataReady ? (
                metadataStatus
              ) : (
                <>
                  <div className="ac-kpis">
                    {[
                      {
                        label: "Cần xem xét",
                        value: branches.length - active,
                        note: "Cơ sở đang tạm khóa",
                        icon: LockKeyhole,
                        color: "amber",
                        next: "branches" as Section,
                      },
                      {
                        label: "Doanh nghiệp",
                        value: total,
                        note: "Đã đăng ký trên nền tảng",
                        icon: Building2,
                        color: "blue",
                        next: "organizations" as Section,
                      },
                      {
                        label: "Tổng cơ sở",
                        value: branches.length,
                        note: "Trong danh mục hệ thống",
                        icon: Store,
                        color: "violet",
                        next: "branches" as Section,
                      },
                      {
                        label: "Cơ sở hoạt động",
                        value: active,
                        note: `${branches.length ? Math.round((active / branches.length) * 100) : 0}% tổng số cơ sở`,
                        icon: Activity,
                        color: "green",
                        next: "branches" as Section,
                      },
                    ].map((k) => (
                      <button
                        className="ac-kpi"
                        key={k.label}
                        onClick={() => {
                          navigate(k.next);
                          if (k.color === "amber") setStatus("paused");
                        }}
                      >
                        <span className={`ac-kpi-icon ${k.color}`}>
                          <k.icon size={20} />
                        </span>
                        <span className="ac-kpi-label">{k.label}</span>
                        <strong>
                          <AnimatedNumber value={k.value} />
                        </strong>
                        <span className="ac-kpi-note">
                          {k.note}
                          <ArrowRight size={14} />
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="ac-command-strip">
                    <div>
                      <span className="ac-live-dot" />
                      <strong>Trung tâm điều hành</strong>
                      <span>Danh mục và trạng thái từ dữ liệu đã tải</span>
                    </div>
                    <button
                      className="ac-text-button"
                      onClick={() => navigate("backup")}
                    >
                      Quy trình sao lưu <ArrowRight size={16} />
                    </button>
                  </div>
                  <LazyAdminRegion>
                    <AdminDataCharts
                      branches={branches}
                      organizations={organizations}
                    />
                  </LazyAdminRegion>
                  <LazyAdminRegion>{overviewContent}</LazyAdminRegion>
                  <div className="ac-chart-grid">
                    <section className="ac-panel">
                      <div className="ac-panel-title">
                        <div>
                          <h2>Quy mô doanh nghiệp</h2>
                          <p>
                            Số cơ sở theo doanh nghiệp trong danh sách hiện tại
                          </p>
                        </div>
                        <span className="ac-tag">
                          {organizations.length} đơn vị
                        </span>
                      </div>
                      <div
                        className="ac-bars"
                        role="img"
                        aria-label="Biểu đồ số cơ sở theo doanh nghiệp"
                      >
                        {organizations
                          .slice()
                          .sort((a, b) => b.branch_count - a.branch_count)
                          .slice(0, 6)
                          .map((o, i) => (
                            <button
                              key={o.id}
                              className="ac-bar-row"
                              onClick={() => setDetail(o)}
                            >
                              <span>{o.name}</span>
                              <div>
                                <i
                                  style={{
                                    width: `${Math.max(2, (o.branch_count / Math.max(1, ...organizations.map((x) => x.branch_count))) * 100)}%`,
                                    background:
                                      i === 0
                                        ? "var(--ac-accent)"
                                        : "var(--ac-accent-soft)",
                                  }}
                                />
                              </div>
                              <b>{o.branch_count}</b>
                            </button>
                          ))}
                        {!organizations.length && (
                          <p className="ac-empty">
                            Chưa có doanh nghiệp để hiển thị.
                          </p>
                        )}
                      </div>
                    </section>
                    <section className="ac-panel">
                      <div className="ac-panel-title">
                        <div>
                          <h2>Trạng thái cơ sở</h2>
                          <p>Phân bổ trạng thái hiện tại</p>
                        </div>
                        <Activity size={19} />
                      </div>
                      <Distribution active={active} total={branches.length} />
                    </section>
                  </div>
                  <div className="ac-insight-grid">
                    <section className="ac-panel">
                      <div className="ac-panel-title">
                        <div>
                          <h2>Trạng thái doanh nghiệp</h2>
                          <p>
                            Doanh nghiệp hoạt động và tạm khóa trong danh sách
                            đã tải
                          </p>
                        </div>
                        <Building2 size={19} />
                      </div>
                      <div className="ac-metric-chart">
                        <strong>
                          {number(activeOrganizations)}
                          <small> / {number(organizations.length)}</small>
                        </strong>
                        <span>doanh nghiệp hoạt động</span>
                        <div
                          className="ac-stacked-track"
                          role="img"
                          aria-label={`${activeOrganizations} hoạt động, ${organizations.length - activeOrganizations} tạm khóa`}
                        >
                          <i
                            style={{
                              width: `${organizations.length ? (activeOrganizations / organizations.length) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <div className="ac-chart-labels">
                          <span>Hoạt động · {activeOrganizations}</span>
                          <span>
                            Tạm khóa ·{" "}
                            {organizations.length - activeOrganizations}
                          </span>
                        </div>
                      </div>
                    </section>
                    <section className="ac-panel">
                      <div className="ac-panel-title">
                        <div>
                          <h2>Tài khoản chủ doanh nghiệp</h2>
                          <p>
                            Trạng thái chủ sở hữu theo từng doanh nghiệp đã tải
                          </p>
                        </div>
                        <Users size={19} />
                      </div>
                      <div className="ac-metric-chart">
                        <strong>
                          {number(activeOwners)}
                          <small> / {number(organizations.length)}</small>
                        </strong>
                        <span>doanh nghiệp có chủ đang hoạt động</span>
                        <div
                          className="ac-segment-chart"
                          role="img"
                          aria-label={`${activeOwners} doanh nghiệp có chủ đang hoạt động trên ${organizations.length}`}
                        >
                          {organizations.map((o) => (
                            <span
                              key={o.id}
                              title={`${o.name}: ${o.owner_active ? "chủ hoạt động" : "chủ tạm khóa"}`}
                              className={o.owner_active ? "is-active" : ""}
                            />
                          ))}
                        </div>
                        <button
                          className="ac-text-button"
                          onClick={() => navigate("users")}
                        >
                          Quản lý tài khoản <ArrowRight size={14} />
                        </button>
                      </div>
                    </section>
                    <section className="ac-panel">
                      <div className="ac-panel-title">
                        <div>
                          <h2>Thông tin danh mục cơ sở</h2>
                          <p>Đủ tên, địa chỉ và tên chủ cơ sở</p>
                        </div>
                        <Database size={19} />
                      </div>
                      <div className="ac-metric-chart">
                        <strong>
                          {branches.length
                            ? Math.round(
                                (completeBranches / branches.length) * 100,
                              )
                            : 0}
                          <small>%</small>
                        </strong>
                        <span>
                          {completeBranches}/{branches.length} cơ sở có đủ thông
                          tin
                        </span>
                        <div
                          className="ac-stacked-track ac-track-violet"
                          role="img"
                          aria-label={`${completeBranches} trên ${branches.length} cơ sở đủ thông tin`}
                        >
                          <i
                            style={{
                              width: `${branches.length ? (completeBranches / branches.length) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <button
                          className="ac-text-button"
                          onClick={() => navigate("data")}
                        >
                          Kiểm tra dữ liệu <ArrowRight size={14} />
                        </button>
                      </div>
                    </section>
                  </div>
                  {total > organizations.length && (
                    <p className="ac-data-caption">
                      Biểu đồ doanh nghiệp chỉ tổng hợp {organizations.length}{" "}
                      bản ghi đã tải trên {number(total)} doanh nghiệp; không
                      suy ra thống kê toàn hệ thống.
                    </p>
                  )}
                  <div className="ac-bottom-note">
                    <ShieldCheck size={15} />
                    Báo cáo nền tảng sử dụng danh mục doanh nghiệp và cơ sở. Dữ
                    liệu nghiệp vụ được phân quyền riêng.
                  </div>
                </>
              )}
            </>
          )}
          {(section === "organizations" || section === "branches") && (
            <>
              {(section === "organizations"
                ? organizationContent
                : branchContent) || (
                <section className="ac-panel">
                  <div className="ac-toolbar">
                    <label className="ac-search">
                      <Search size={18} />
                      <input
                        aria-label="Tìm kiếm danh mục"
                        placeholder="Tìm tên, chủ cơ sở…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </label>
                    <label className="ac-filter">
                      <SlidersHorizontal size={16} />
                      <select
                        aria-label="Lọc trạng thái"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                      >
                        <option value="all">Tất cả trạng thái</option>
                        <option value="active">Hoạt động</option>
                        <option value="paused">Tạm khóa</option>
                      </select>
                    </label>
                  </div>
                  {table(
                    section === "organizations"
                      ? visibleOrganizations
                      : visibleBranches,
                    section === "organizations" ? "organization" : "branch",
                  )}
                  <div className="ac-table-footer">
                    {number(
                      section === "organizations"
                        ? visibleOrganizations.length
                        : visibleBranches.length,
                    )}{" "}
                    kết quả
                  </div>
                </section>
              )}
            </>
          )}
          {section === "revenue" &&
            (revenueContent || (
              <section className="ac-panel ac-scope-note">
                <p>
                  Sổ thu phí dịch vụ chỉ có trong không gian quản trị đã kết nối
                  API.
                </p>
              </section>
            ))}
          {section === "reports" && (
            <>
              <div className="ac-report-intro">
                <FileBarChart2 size={29} />
                <div>
                  <h2>Báo cáo theo phạm vi dữ liệu</h2>
                  <p>
                    Chọn một nhóm để xem số liệu, chi tiết và xuất danh mục.
                  </p>
                </div>
              </div>
              <div className="ac-report-grid">
                {[
                  {
                    title: "Doanh nghiệp & chủ cơ sở",
                    text: "Danh mục doanh nghiệp, chủ sở hữu và quy mô cơ sở.",
                    count: total,
                    next: "organizations" as Section,
                    icon: Building2,
                  },
                  {
                    title: "Vận hành cơ sở",
                    text: "Cơ sở đang hoạt động, tạm khóa và thông tin quản trị.",
                    count: branches.length,
                    next: "branches" as Section,
                    icon: Store,
                  },
                  {
                    title: "Quyền truy cập",
                    text: "Ma trận ba vai trò chính và ranh giới quyền hạn.",
                    count: 3,
                    next: "roles" as Section,
                    icon: ShieldCheck,
                  },
                ].map((r) => (
                  <button
                    className="ac-report-card"
                    key={r.title}
                    onClick={() => navigate(r.next)}
                  >
                    <r.icon size={25} />
                    <strong>{r.title}</strong>
                    <p>{r.text}</p>
                    <span>
                      {number(r.count)}{" "}
                      {r.next === "roles" ? "vai trò" : "đơn vị"}
                      <ArrowRight size={18} />
                    </span>
                  </button>
                ))}
              </div>
              <section className="ac-panel ac-scope-note">
                <LockKeyhole size={23} />
                <div>
                  <h2>Báo cáo nghiệp vụ thuộc không gian cơ sở</h2>
                  <p>
                    Nhân sự, tuyển dụng, hợp đồng, lịch, chấm công, công việc và
                    lương được báo cáo cho chủ cơ sở hoặc người được ủy quyền.
                    Admin nền tảng không mặc nhiên đọc các dữ liệu này.
                  </p>
                </div>
              </section>
            </>
          )}
          {section === "roles" && (
            <>
              <div className="ac-role-grid">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    className={`ac-role-card ${role.id === r.id ? "is-selected" : ""}`}
                    onClick={() => setRole(r)}
                  >
                    <ShieldCheck size={23} />
                    <span>{r.id.toUpperCase()}</span>
                    <h2>{r.name}</h2>
                    <p>{r.scope}</p>
                  </button>
                ))}
              </div>
              <section className="ac-panel">
                <div className="ac-panel-title">
                  <div>
                    <h2>Ma trận quyền hệ thống</h2>
                    <p>Vai trò chính và quyền quản trị mặc định</p>
                  </div>
                  <span className="ac-tag">3 vai trò</span>
                </div>
                <div className="ac-table-scroll">
                  <table className="ac-table ac-matrix">
                    <thead>
                      <tr>
                        <th>Nhóm thao tác</th>
                        {roles.map((r) => (
                          <th key={r.id}>{r.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {permissionRows.map((p, i) => (
                        <tr key={p}>
                          <td>{p}</td>
                          {roles.map((r) => (
                            <td key={r.id}>
                              <span
                                className={
                                  r.permissions[i] ? "ac-allowed" : "ac-denied"
                                }
                              >
                                {r.permissions[i] ? (
                                  <>
                                    <Check size={16} />
                                    Được phép
                                  </>
                                ) : (
                                  "Không cấp"
                                )}
                              </span>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="ac-panel ac-scope-note">
                <ShieldCheck size={23} />
                <div>
                  <h2>
                    {role.name} · {role.scope}
                  </h2>
                  <p>{role.description}</p>
                  <p>
                    Admin cấp và thu hồi quyền nghiệp vụ tại Cơ sở → Phân quyền.
                    Chủ cơ sở quản lý quyền trong cơ sở của mình. Cấp admin thực
                    hiện theo quy trình quản trị riêng có MFA; không đổi role
                    qua hồ sơ cá nhân.
                  </p>
                </div>
              </section>
            </>
          )}
          {section === "security" &&
            (security || (
              <section className="ac-panel ac-scope-note">
                <ShieldCheck size={28} />
                <div>
                  <h2>Xác thực hai bước</h2>
                  <p>
                    Admin phải xác thực MFA trước khi truy cập dữ liệu nền tảng.
                    Các phiên và thao tác được backend kiểm tra theo quyền hiện
                    tại.
                  </p>
                  <ul>
                    <li>Phân tách quyền theo vai trò và cơ sở</li>
                    <li>
                      Khóa tài khoản / cơ sở có hiệu lực với phiên hiện tại
                    </li>
                    <li>Thay đổi quản trị cần lý do và phiên bản</li>
                  </ul>
                </div>
              </section>
            ))}
          {section === "users" &&
            (usersContent || (
              <section className="ac-panel">
                <div className="ac-panel-title">
                  <div>
                    <h2>Chủ doanh nghiệp</h2>
                    <p>
                      Danh mục chủ sở hữu được cung cấp cùng doanh nghiệp; không
                      phải toàn bộ tài khoản người dùng.
                    </p>
                  </div>
                  <Users size={22} />
                </div>
                {table(organizations, "organization")}
                <div className="ac-table-footer">
                  Xem ma trận quyền để phân biệt quyền nền tảng, chủ cơ sở và
                  nhân viên.
                </div>
              </section>
            ))}
          {section === "data" &&
            (dataContent || (
              <section className="ac-panel ac-scope-note">
                <Database size={26} />
                <div>
                  <h2>Chất lượng danh mục và xuất dữ liệu</h2>
                  <p>
                    {completeBranches}/{branches.length} cơ sở có đủ tên, địa
                    chỉ và tên chủ sở hữu. Bản xuất CSV chỉ chứa danh mục được
                    phép xem, không bao gồm lương hoặc hồ sơ nhân sự.
                  </p>
                  <button className="ac-button" onClick={exportData}>
                    <ArrowDownToLine size={16} />
                    Xuất danh mục cơ sở
                  </button>
                </div>
              </section>
            ))}
          {section === "backup" &&
            (operationsContent || (
              <section className="ac-panel">
                <div className="ac-panel-title">
                  <div>
                    <h2>Quy trình bảo vệ dữ liệu</h2>
                    <p>
                      Sao lưu database cần dịch vụ vận hành được cấu hình. Xuất
                      CSV danh mục không thay thế bản sao lưu PostgreSQL.
                    </p>
                  </div>
                  <HardDriveDownload size={24} />
                </div>
                <ol className="ac-process-list">
                  <li>
                    <strong>Chuẩn bị</strong>
                    <p>
                      Chọn phạm vi, thời điểm và nơi lưu có kiểm soát truy cập.
                    </p>
                  </li>
                  <li>
                    <strong>Tạo bản sao lưu</strong>
                    <p>
                      Chạy công cụ PostgreSQL bằng tài khoản vận hành; lưu
                      checksum và thời điểm hoàn tất.
                    </p>
                  </li>
                  <li>
                    <strong>Xác minh</strong>
                    <p>
                      Thử khôi phục tại môi trường tách biệt, đối chiếu phiên
                      bản schema và kiểm tra tính toàn vẹn.
                    </p>
                  </li>
                  <li>
                    <strong>Khôi phục có kiểm soát</strong>
                    <p>
                      Xác nhận kế hoạch bảo trì và bản sao hiện tại trước thao
                      tác thay dữ liệu.
                    </p>
                  </li>
                </ol>
                <div className="ac-unavailable">
                  Chưa kết nối dịch vụ backup · Không có bản sao lưu được xác
                  nhận trong giao diện này.
                </div>
              </section>
            ))}
          {section === "settings" &&
            (settingsContent || (
              <section className="ac-panel ac-scope-note">
                <Settings2 size={26} />
                <div>
                  <h2>Cấu hình nền tảng</h2>
                  <p>
                    Quản lý cấu hình có phiên bản và nhật ký thay đổi qua dịch
                    vụ quản trị. Kết nối lưu cấu hình chưa được cung cấp ở bản
                    xem thiết kế.
                  </p>
                </div>
              </section>
            ))}
          {section === "homepage" &&
            (homepageContent || (
              <section className="ac-panel ac-scope-note">
                <PanelsTopLeft size={26} />
                <div>
                  <h2>Nội dung và giao diện trang chủ</h2>
                  <p>
                    Khu vực quản lý nhận diện, nội dung giới thiệu và thông báo
                    công khai. Bản xem thiết kế chưa kết nối dịch vụ lưu và xuất
                    bản.
                  </p>
                </div>
              </section>
            ))}
          {extraSections?.[section]}
          <footer className="ac-footer">
            <span>© KHub · Quản trị nền tảng</span>
            <span>
              Phân quyền theo phạm vi <ShieldCheck size={13} />
            </span>
          </footer>
        </main>
      </div>
      {detail && (
        <div className="ac-dialog-backdrop" onClick={() => setDetail(null)}>
          <section
            className="ac-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ac-detail-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") setDetail(null);
            }}
          >
            <button
              autoFocus
              className="ac-icon ac-dialog-close"
              aria-label="Đóng chi tiết"
              onClick={() => setDetail(null)}
            >
              <X size={20} />
            </button>
            <span className="ac-eyebrow">HỒ SƠ QUẢN TRỊ</span>
            <h2 id="ac-detail-title">{detail.name}</h2>
            <Status active={detail.active} />
            <dl>
              <dt>Chủ cơ sở</dt>
              <dd>{detail.owner_name || "Chưa thiết lập"}</dd>
              <dt>{"address" in detail ? "Địa chỉ" : "Số cơ sở"}</dt>
              <dd>
                {"address" in detail ? detail.address : detail.branch_count}
              </dd>
              <dt>Mã hệ thống</dt>
              <dd>{detail.id}</dd>
            </dl>
            <p>
              Nội dung nhân sự và tài chính chỉ truy cập trong phạm vi nghiệp vụ
              được cấp.
            </p>
            <button
              className="ac-button"
              onClick={() => {
                navigate("address" in detail ? "branches" : "organizations");
                setDetail(null);
              }}
            >
              Mở danh mục <ArrowRight size={16} />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
