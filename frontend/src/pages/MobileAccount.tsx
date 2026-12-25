import { DateInput } from "../DateInput";
import { applyAppUpdate, useAppUpdate } from "../pwa";
import { LanguageFlag } from "../LanguageFlag";
import { MobileCompany } from "./MobileCompany";
import { ProfileAddress, ProfileChoice } from "./ProfileEditorOptions";
import { banks, ethnicities, religions } from "./profile-catalog";
import type { ReactNode } from "react";
import { useState, useRef, useSyncExternalStore } from "react";
import type { TouchEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  Building2,
  CirclePlus,
  Smartphone,
  ChevronLeft,
  EllipsisVertical,
  Camera,
  Briefcase,
  Palette,
  ShieldCheck,
  Gift,
  Headphones,
  Users,
  Home,
  Check,
  ArrowLeftRight,
  Bell,
  Copy,
  Newspaper,
  Info,
  UserRound,
  BriefcaseBusiness,
  History,
  Folder,
  Eye,
  Sun,
  Moon,
} from "lucide-react";
import {
  AttendanceDeviceSetup,
  type AttendanceDeviceStatus,
} from "../AttendanceDevice";
import { api, selectBranch, sendEmployeeRequest } from "../api";
import { useWorkspace } from "../workspace";
import { date } from "../time";
import { localText } from "../locale-labels";
import { languages, languageOptions, useLocale } from "../locale";
import {
  Avatar,
  Button,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "../components";
import { LogoutControl } from "../AccountMenu";
import "./employee-account.css";
import { DevicePermissions } from "../DevicePermissions";
type Panel =
  | "permissions"
  | "verification"
  | "profile"
  | "switch"
  | "appearance"
  | "branch"
  | "feedback"
  | "community"
  | "language"
  | "notifications"
  | null;
type ProfileValue = string | number | null | undefined;
type OwnProfile = {
  version?: number;
  name: string;
  code: string;
  position: string;
  department: string | null;
  level: string | null;
  employment_status: string;
  personal: Record<string, ProfileValue>;
  identity_front_saved: boolean;
  identity_back_saved: boolean;
};

function ProfileCard({
  title,
  rows,
  onEdit,
  children,
}: {
  title: string;
  rows: [string, ProfileValue][];
  onEdit?: () => void;
  children?: ReactNode;
}) {
  return (
    <section className="ma-info-card">
      <div className="ma-profile-card-heading">
        <h3>{title}</h3>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Sửa ${title.toLowerCase()}`}
          >
            Sửa
          </button>
        )}
      </div>
      <dl className="ma-profile-fields">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value === ""
                ? "Chưa có thông tin"
                : (value ?? "Chưa có thông tin")}
            </dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
}

function feedbackRequestKey() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function accountPreference(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function subscribeHomeImages(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("khub-home-images-change", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("khub-home-images-change", refresh);
  };
}

function readHomeAvatar(userId: string) {
  try {
    const saved = JSON.parse(
      localStorage.getItem(`khub-home-images:${userId}`) || "null",
    );
    if (typeof saved?.avatar === "string" && saved.avatar) return saved.avatar;
    return localStorage.getItem(`khub-home-avatar:${userId}`) || "";
  } catch {
    try {
      return localStorage.getItem(`khub-home-avatar:${userId}`) || "";
    } catch {
      return "";
    }
  }
}

function AccountAvatar({ name, src }: { name: string; src: string }) {
  return src ? (
    <img className="avatar" src={src} alt="" />
  ) : (
    <Avatar name={name} />
  );
}

export function MobileAccount({ onLogout }: { onLogout: () => void }) {
  const { me } = useWorkspace(),
    { locale, setLocale } = useLocale();
  const [accountParams, setAccountParams] = useSearchParams();
  const [activePanel, setPanel] = useState<Panel>(null),
    [accountPage, setAccountPage] = useState(0),
    [pageTouchStart, setPageTouchStart] = useState<{
      x: number;
      y: number;
    } | null>(null),
    [appearance, setAppearance] = useState(() => {
      const saved = accountPreference(
        `khub-mobile-appearance:${me.id}`,
        "white",
      );
      return saved === "black" ? "black" : "white";
    }),
    [navStyle, setNavStyle] = useState(() =>
      accountPreference(`khub-mobile-nav:${me.id}`, "standard"),
    ),
    [tab, setTab] = useState("feedback"),
    [sent, setSent] = useState(false),
    [sharing, setSharing] = useState("");
  const waitingUpdate = useAppUpdate();
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState(false);
  const homeAvatar = useSyncExternalStore(subscribeHomeImages, () =>
    readHomeAvatar(me.id),
  );
  const clientKey = useRef<string | null>(null);
  const t = (vi: string, english: string) => localText(locale, vi, english);
  const panel =
    accountParams.get("view") === "switch-company"
      ? "branch"
      : accountParams.get("view") === "permissions" && me.role === "employee"
        ? "permissions"
        : accountParams.get("view") === "verification" && me.role === "employee"
          ? "verification"
          : activePanel;
  const branches = useQuery({
    queryKey: ["workplaces", me.id],
    queryFn: () => api<{ id: string; name: string; active: boolean; company: string | null; role: "owner" | "employee" }[]>("/workplaces"),
    enabled: panel === "branch",
  });
  const [profileAction, setProfileAction] = useState<"tasks" | "resign" | null>(
    null,
  );
  const [editSection, setEditSection] = useState<string | null>(null);
  const [profileRequestSent, setProfileRequestSent] = useState(false);
  const editProfileSection = (section: string) => {
    setProfileRequestSent(false);
    setEditSection(section);
  };
  const profile = useQuery({
    queryKey: [
      me.role === "owner" ? "mobile-owner-profile" : "mobile-own-profile",
      me.id,
      me.branch.id,
    ],
    queryFn: async (): Promise<OwnProfile> => {
      if (me.role !== "owner") return api<OwnProfile>("/mobile/own-profile");
      const result = await api<{
        personal: Record<string, ProfileValue>;
        version: number;
      }>("/account/profile");
      return {
        name:
          [result.personal.last_name, result.personal.first_name]
            .filter(Boolean)
            .join(" ") || me.name,
        code: "",
        position: String(result.personal.position || "Chủ cơ sở"),
        department: String(result.personal.department || ""),
        level: String(result.personal.level || ""),
        employment_status: "",
        personal: result.personal,
        identity_front_saved: false,
        identity_back_saved: false,
        version: result.version,
      };
    },
    enabled: panel === "profile" && (me.role === "owner" || !!me.employee_id),
  });
  const record = profile.data;
  const attendance = useQuery({
    queryKey: ["attendance-device-status", me.branch.id],
    queryFn: () => api<AttendanceDeviceStatus>("/attendance-device/status"),
    enabled:
      panel === "profile" &&
      accountPage === 1 &&
      !!me.employee_id &&
      me.role !== "owner",
  });
  const attendancePlaceholder = attendance.isLoading
    ? "Đang tải…"
    : attendance.isError
      ? "Chưa tải được"
      : "Chưa có dữ liệu";
  const details = record?.personal ?? {};
  const status = (
    {
      probation: "Thử việc",
      permanent: "Chính thức",
      part_time: "Bán thời gian",
    } as Record<string, string>
  )[record?.employment_status ?? ""];
  const currency = (value: ProfileValue) =>
    typeof value === "number"
      ? new Intl.NumberFormat("vi-VN", {
          style: "currency",
          currency: "VND",
        }).format(value)
      : undefined;
  const history = useQuery({
    queryKey: ["profile-history", me.id, me.employee_id],
    queryFn: async () => {
      type Entry = {
        reason: string;
        created_at: string;
        actor: string;
        before: Record<string, ProfileValue>;
        after: Record<string, ProfileValue>;
      };
      if (me.role !== "owner")
        return api<Entry[]>(`/employees/${me.employee_id}/profile-history`);
      const result = await api<{
        items: { section: string; created_at: string }[];
      }>("/account/profile-history");
      return result.items.map((item) => ({
        reason: "Cập nhật hồ sơ cá nhân",
        created_at: item.created_at,
        actor: me.name,
        before: {},
        after: {},
      })) as Entry[];
    },
    enabled:
      panel === "profile" &&
      accountPage === 2 &&
      (me.role === "owner" || !!me.employee_id),
  });

  const titles = {
    profile: t("Hồ sơ nhân viên", "Employee profile"),
    switch: t("Chuyển tài khoản", "Switch account"),
    appearance: t("Giao diện", "Appearance"),
    branch: t("Đổi công ty", "Switch company"),
    feedback: t("Góp ý, báo lỗi", "Feedback and bug reports"),
    community: t("Cộng đồng KHub", "KHub community"),
    language: t("Ngôn ngữ", "Language"),
    permissions: t("Quyền thiết bị", "Device permissions"),
    verification: t("Xác minh chấm công", "Attendance verification"),
    notifications: t("Cài đặt thông báo", "Notification settings"),
  };
  const open = (value: Panel) => {
    setPanel(value);
    setSent(false);
    setSharing("");
  };
  const accountPages = [
    { label: t("Cá nhân", "Personal"), icon: UserRound },
    { label: t("Công việc", "Work"), icon: BriefcaseBusiness },
    { label: t("Lịch sử", "History"), icon: History },
  ];
  const handlePageTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (!pageTouchStart || event.changedTouches.length !== 1) {
      setPageTouchStart(null);
      return;
    }
    const deltaX = event.changedTouches[0].clientX - pageTouchStart.x;
    const deltaY = event.changedTouches[0].clientY - pageTouchStart.y;
    if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      setAccountPage((page) =>
        Math.max(0, Math.min(2, page + (deltaX < 0 ? 1 : -1))),
      );
    }
    setPageTouchStart(null);
  };
  if (editSection === "Thông tin cơ bản" || editSection === "Thông tin thêm") {
    const basic = editSection === "Thông tin cơ bản";
    const back = () => setEditSection(null);
    const initial = (key: string) => String(details[key] ?? "");
    const [familyName, ...givenNames] = (record?.name ?? me.name)
      .trim()
      .split(/\s+/);
    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Ho_Chi_Minh",
    }).format(new Date());
    return (
      <main className="ma-basic-editor">
        <header>
          <button type="button" aria-label="Quay lại" onClick={back}>
            <ChevronLeft size={24} />
          </button>
          <h1>{editSection}</h1>
        </header>
        {profileRequestSent ? (
          <div className="ma-basic-success" role="status">
            <p>
              {me.role === "owner"
                ? "Đã lưu thông tin hồ sơ."
                : "Đã gửi yêu cầu cập nhật hồ sơ."}
            </p>
            <button type="button" className="button secondary" onClick={back}>
              Quay lại
            </button>
          </div>
        ) : profile.isLoading ? (
          <Loading />
        ) : profile.error ? (
          <ErrorBox error={profile.error} retry={() => profile.refetch()} />
        ) : (
          <Form
            label={me.role === "owner" ? "Lưu" : "Gửi yêu cầu"}
            footer={
              <Button type="button" variant="secondary" onClick={back}>
                Quay lại
              </Button>
            }
            onSubmit={async (form) => {
              const keys = basic
                ? [
                    "birth_date",
                    "gender",
                    "email",
                    "phone",
                    "bank",
                    "bank_account",
                    "province",
                    "ward",
                    "address",
                    "current_province",
                    "current_ward",
                    "current_address",
                  ]
                : [
                    "emergency_phone",
                    "marital_status",
                    "ethnicity",
                    "religion",
                  ];
              const changes = Object.fromEntries(
                keys.map((key) => [key, String(form.get(key) ?? "").trim()]),
              );
              if (me.role === "owner") {
                await api(
                  `/account/profile/${basic ? "basic" : "additional"}`,
                  "PUT",
                  {
                    version: record?.version ?? 0,
                    values: {
                      ...changes,
                      ...(basic
                        ? {
                            last_name: String(
                              form.get("family_name") ?? "",
                            ).trim(),
                            first_name: String(
                              form.get("given_name") ?? "",
                            ).trim(),
                          }
                        : {}),
                    },
                  },
                );
                await profile.refetch();
                setProfileRequestSent(true);
                return;
              }
              if (basic) {
                for (const group of [
                  ["bank", "bank_account"],
                  ["province", "ward", "address"],
                  ["current_province", "current_ward", "current_address"],
                ]) {
                  if (group.every((key) => changes[key] === initial(key))) {
                    for (const key of group) delete changes[key];
                  }
                }
              }
              for (const prefix of ["", "current_"]) {
                const location = [
                  changes[prefix + "province"],
                  changes[prefix + "ward"],
                  changes[prefix + "address"],
                ];
                if (
                  basic &&
                  location.some(Boolean) &&
                  !location.every(Boolean)
                ) {
                  throw new Error(
                    prefix
                      ? "Điền đủ tỉnh, xã/phường và địa chỉ nơi ở hiện tại."
                      : "Điền đủ tỉnh, xã/phường và địa chỉ thường trú.",
                  );
                }
              }
              if (
                basic &&
                Boolean(changes.bank) !== Boolean(changes.bank_account)
              ) {
                throw new Error("Chọn ngân hàng và điền số tài khoản.");
              }
              if (basic && !changes.gender) throw new Error("Chọn giới tính.");
              await api("/profile-requests", "POST", {
                name: basic
                  ? [form.get("family_name"), form.get("given_name")]
                      .map((value) => String(value ?? "").trim())
                      .join(" ")
                  : (record?.name ?? me.name),
                reason: `Đề nghị cập nhật ${editSection.toLowerCase()}.`,
                ...(basic
                  ? { basic_changes: changes }
                  : { additional_changes: changes }),
              });
              setProfileRequestSent(true);
            }}
          >
            {basic ? (
              <>
                {" "}
                <label>
                  Email
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    defaultValue={initial("email")}
                    required
                    maxLength={120}
                  />
                </label>
                <div className="ma-basic-row">
                  <label>
                    Họ
                    <input
                      name="family_name"
                      autoComplete="family-name"
                      defaultValue={familyName}
                      required
                      maxLength={59}
                    />
                  </label>
                  <label>
                    Tên
                    <input
                      name="given_name"
                      autoComplete="given-name"
                      defaultValue={givenNames.join(" ")}
                      maxLength={60}
                    />
                  </label>
                </div>
                <label>
                  Số điện thoại
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    defaultValue={initial("phone")}
                    required
                    pattern="(0[0-9]{8,10}|[+][0-9]{8,15})"
                  />
                </label>
                <div className="ma-basic-row">
                  <label>
                    Ngày sinh
                    <DateInput
                      name="birth_date"
                      autoComplete="bday"
                      defaultValue={initial("birth_date")}
                      max={today}
                      required
                    />
                  </label>
                  <ProfileChoice
                    label="Giới tính"
                    name="gender"
                    initial={initial("gender")}
                    options={["Nam", "Nữ", "Khác", "Chưa cung cấp"]}
                  />
                </div>
                <ProfileChoice
                  label="Ngân hàng"
                  name="bank"
                  initial={initial("bank")}
                  options={banks}
                  searchable
                />
                <label>
                  Số tài khoản ngân hàng
                  <input
                    name="bank_account"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={40}
                    defaultValue={initial("bank_account")}
                  />
                </label>
                <ProfileAddress
                  title="Nơi thường trú"
                  prefix=""
                  initial={initial}
                />
                <ProfileAddress
                  title="Nơi ở hiện tại"
                  prefix="current_"
                  initial={initial}
                />
              </>
            ) : (
              <>
                <label>
                  Số điện thoại khẩn cấp
                  <input
                    name="emergency_phone"
                    type="tel"
                    defaultValue={initial("emergency_phone")}
                    pattern="(0[0-9]{8,10}|[+][0-9]{8,15})"
                  />
                </label>
                <ProfileChoice
                  label="Tình trạng hôn nhân"
                  name="marital_status"
                  initial={initial("marital_status")}
                  options={["Chưa kết hôn", "Kết hôn", "Góa", "Ly hôn/Ly thân"]}
                />
                <ProfileChoice
                  label="Dân tộc"
                  name="ethnicity"
                  initial={initial("ethnicity")}
                  options={ethnicities}
                  searchable
                />
                <ProfileChoice
                  label="Tôn giáo"
                  name="religion"
                  initial={initial("religion")}
                  options={religions}
                  searchable
                />
              </>
            )}
          </Form>
        )}
      </main>
    );
  }
  const companyStep = accountParams.get("view");
  if (
    companyStep &&
    ["company", "company-create", "company-join"].includes(companyStep)
  )
    return (
      <div className="mobile-account">
        <MobileCompany key={companyStep} step={companyStep} />
      </div>
    );
  if (accountParams.get("view") === "referral") {
    return (
      <div className="hrm-page mobile-account ma-referral-screen" lang={locale}>
        <header className="ma-screen-header">
          <Link
            to="/employee/account"
            aria-label={t("Quay lại Tài khoản", "Back to account")}
          >
            <ChevronLeft size={24} />
          </Link>
          <h1>{t("Giới thiệu và nhận thưởng", "Referrals and rewards")}</h1>
        </header>
        <div className="ma-referral-content">
          <section className="ma-referral-hero">
            <span className="ma-referral-hero-mark">
              <Gift size={34} />
            </span>
            <p>
              {t("KHUB HRM · CHIA SẺ ỨNG DỤNG", "KHUB HRM · SHARE THE APP")}
            </p>
            <h2>
              {t(
                "Giới thiệu KHub, lan tỏa cách làm việc rõ ràng",
                "Share KHub and make work easier to follow",
              )}
            </h2>
            <span>
              {t(
                "Lịch làm việc, chấm công và yêu cầu nhân viên trong cùng một ứng dụng.",
                "Work schedules, attendance and staff requests in one app.",
              )}
            </span>
          </section>

          <section
            className="ma-referral-link-card"
            aria-label={t("Liên kết ứng dụng", "App link")}
          >
            <div>
              <span>{t("Liên kết ứng dụng KHub", "KHub app link")}</span>
              <strong>{window.location.origin}</strong>
            </div>
            <button
              type="button"
              className="ma-referral-copy"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.origin);
                  setSharing(
                    t("Đã sao chép liên kết ứng dụng.", "App link copied."),
                  );
                } catch {
                  setSharing(
                    t(
                      "Không sao chép được. Hãy thử lại trên trình duyệt hỗ trợ clipboard.",
                      "Could not copy. Try again in a browser that supports clipboard.",
                    ),
                  );
                }
              }}
            >
              <Copy size={18} /> {t("Sao chép", "Copy")}
            </button>
            {sharing && (
              <span className="ma-referral-status" role="status">
                {sharing}
              </span>
            )}
            <p>
              {t(
                "Liên kết chỉ mở ứng dụng; người nhận vẫn cần tài khoản và quyền truy cập do cơ sở cấp.",
                "The link only opens the app. Recipients still need an account and access granted by their workplace.",
              )}
            </p>
            <Link
              className="ma-referral-library"
              to="/internal/bulletins"
              onClick={() => setPanel(null)}
            >
              <Newspaper size={20} />
              <span>{t("Bản tin và hướng dẫn", "News and guides")}</span>
              <ChevronRight size={19} />
            </Link>
          </section>

          <section className="ma-referral-section">
            <h2>{t("Đối tượng sử dụng", "Who KHub is for")}</h2>
            <p>
              {t(
                "Nhân viên đang có tài khoản KHub HRM có thể chia sẻ thông tin ứng dụng với người muốn tìm hiểu cách quản lý lịch làm việc, chấm công và yêu cầu tại cơ sở.",
                "Employees with a KHub HRM account can share information about the app with people interested in managing workplace schedules, attendance and requests.",
              )}
            </p>
          </section>

          <section
            className="ma-referral-section ma-referral-policy"
            id="ma-referral-policy"
          >
            <div className="ma-referral-section-title">
              <h2>{t("Quy chế nhận thưởng", "Referral reward policy")}</h2>
              <span>{t("Chủ cơ sở", "Owners")}</span>
            </div>
            <p>
              {t(
                "Chủ cơ sở nhận 3 tháng KHub khi chủ mới đăng ký bằng mã giới thiệu và mua bản quyền thành công. Liên kết ứng dụng của nhân viên không kèm mã thưởng.",
                "Owners earn three months when a new owner registers with their code and buys a license. Employee app links do not include a reward code.",
              )}
            </p>
          </section>
          <section className="ma-referral-section">
            <h2>{t("Cách chia sẻ", "How to share")}</h2>
            <ol>
              <li>
                {t(
                  "Sao chép liên kết ứng dụng ở phía trên.",
                  "Copy the app link above.",
                )}
              </li>
              <li>
                {t(
                  "Gửi liên kết cho người muốn tìm hiểu KHub HRM.",
                  "Send it to someone who wants to learn about KHub HRM.",
                )}
              </li>
              <li>
                {t(
                  "Khi cần tham gia một cơ sở, người nhận liên hệ chủ cơ sở để được hướng dẫn cấp tài khoản và quyền phù hợp.",
                  "To join a workplace, the recipient should contact its owner for an account and the appropriate access.",
                )}
              </li>
            </ol>
          </section>

          <aside className="ma-referral-reward-card">
            <span className="ma-referral-reward-icon">
              <Gift size={27} />
            </span>
            <h2>
              {t("Thông tin nhận thưởng của bạn", "Your reward information")}
            </h2>
            <strong>{t("Dành cho chủ cơ sở", "For owners")}</strong>
            <p>
              {t(
                "Phần thưởng là thời gian sử dụng gói, không cần cung cấp thông tin nhận tiền.",
                "Rewards extend subscriptions. No bank details are required.",
              )}
            </p>
            <button
              type="button"
              onClick={() =>
                document.getElementById("ma-referral-policy")?.scrollIntoView({
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches
                    ? "auto"
                    : "smooth",
                  block: "start",
                })
              }
            >
              <Info size={18} />{" "}
              {t("Xem tình trạng quy chế", "View policy status")}
            </button>
          </aside>
        </div>
      </div>
    );
  }
  return (
    <div className="hrm-page mobile-account" lang={locale}>
      <section className="ma-group ma-identity">
        <div className="ma-profile-shell">
          <button
            className="ma-avatar ma-switch-avatar"
            type="button"
            onClick={() => open("switch")}
            aria-label={titles.switch}
          >
            <AccountAvatar name={me.name} src={homeAvatar} />
            <i aria-hidden="true">
              <ArrowLeftRight size={13} />
            </i>
          </button>
          <button
            className="ma-profile ma-profile-open"
            type="button"
            onClick={() => {
              setAccountPage(0);
              open("profile");
            }}
          >
            <span>
              <strong>{me.name}</strong>
              <small>{me.login || t("Hồ sơ của tôi", "My profile")}</small>
            </span>
            <ChevronRight size={19} />
          </button>
        </div>
        <button className="ma-row" onClick={() => open("branch")}>
          <span>{t("Cơ sở đang dùng", "Current workplace")}</span>
          <small>{me.branch.name}</small>
          <ChevronRight size={18} />
        </button>
      </section>
      <div className="ma-group">
        <Link className="ma-row" to="/account/security">
          <ShieldCheck />
          <span>{t("Bảo mật", "Security")}</span>
          <ChevronRight />
        </Link>
        {me.role === "employee" && (
          <button className="ma-row" onClick={() => open("permissions")}>
            <Smartphone />
            <span>{titles.permissions}</span>
            <ChevronRight />
          </button>
        )}
        <button className="ma-row" onClick={() => open("notifications")}>
          <Bell />
          <span>{t("Cài đặt thông báo", "Notification settings")}</span>
          <ChevronRight />
        </button>
      </div>
      <div className="ma-group">
        <button className="ma-row" onClick={() => open("appearance")}>
          <Palette />
          <span>{t("Giao diện", "Appearance")}</span>
          <ChevronRight />
        </button>
        <button className="ma-row" onClick={() => open("language")}>
          <span>{t("Ngôn ngữ", "Language")}</span>
          <small>
            <LanguageFlag locale={locale} /> {languages[locale]}
          </small>
          <ChevronRight />
        </button>
        <div className="ma-row">
          <span>{t("Phiên bản", "Version")}</span>
          <small>1.0.0</small>
        </div>
        {waitingUpdate && (
          <div className="ma-update-notice">
            <span className="ma-update-message">
              <span className="hrm-nav-icon" aria-hidden="true">
                <Smartphone size={18} />
                <i className="hrm-update-dot" />
              </span>
              {t("Ứng dụng có phiên bản mới", "A new version is available")}
            </span>
            <Button
              disabled={updating}
              onClick={async () => {
                setUpdating(true);
                setUpdateError(false);
                try {
                  await applyAppUpdate(waitingUpdate);
                } catch {
                  setUpdateError(true);
                  setUpdating(false);
                }
              }}
            >
              {updating
                ? t("Đang cập nhật…", "Updating…")
                : t("Cập nhật", "Update")}
            </Button>
            {updateError && (
              <small role="alert">
                {t(
                  "Không thể cập nhật. Vui lòng thử lại.",
                  "Could not update. Try again.",
                )}
              </small>
            )}
          </div>
        )}
      </div>
      <div className="ma-group">
        <Link
          className="ma-row"
          to={
            me.role === "owner"
              ? "/referral/overview"
              : "/employee/account?view=referral"
          }
        >
          <Gift className="ma-gift" />
          <span>{t("Giới thiệu và nhận thưởng", "Refer and earn")}</span>
          <ChevronRight />
        </Link>
        <button className="ma-row" onClick={() => open("feedback")}>
          <Headphones />
          <span>
            {t("Đóng góp ý kiến, báo lỗi", "Feedback and bug reports")}
          </span>
          <ChevronRight />
        </button>
        <button className="ma-row" onClick={() => open("community")}>
          <Users />
          <span>
            {t("Cộng đồng KHub trên Facebook", "KHub Facebook community")}
          </span>
          <ChevronRight />
        </button>
      </div>
      <section className="ma-group ma-logout">
        <LogoutControl onLogout={onLogout} owner={me.role === "owner"} />
      </section>
      <Modal
        open={!!panel}
        hideHeader={panel === "profile"}
        backLabel={
          panel === "branch" || panel === "language"
            ? undefined
            : t("Quay lại Tài khoản", "Back to account")
        }
        title={
          panel === "language"
            ? t("Chọn ngôn ngữ", "Choose language")
            : panel
              ? titles[panel]
              : ""
        }
        description={
          panel === "profile" || panel === "branch" || panel === "language"
            ? null
            : undefined
        }
        onClose={() => {
          setProfileAction(null);
          setPanel(null);
          if (
            accountParams.get("view") === "switch-company" ||
            accountParams.get("view") === "permissions" ||
            accountParams.get("view") === "verification"
          )
            setAccountParams({}, { replace: true });
        }}
        wide={panel === "feedback"}
        className={
          panel === "profile"
            ? "ma-user-info-modal"
            : panel === "language"
              ? "ma-company-sheet ma-language-sheet"
              : panel === "branch"
                ? "ma-company-sheet"
                : panel === "switch"
                  ? "ma-switch-modal"
                  : ""
        }
      >
        <div className={`ma-detail ma-detail-${panel}`}>
          {panel === "permissions" && me.role === "employee" && (
            <DevicePermissions key={me.branch.id} t={t} />
          )}
          {panel === "verification" && me.role === "employee" && (
            <AttendanceDeviceSetup />
          )}
          {panel === "profile" && (
            <>
              <header className="ma-profile-top">
                <button
                  type="button"
                  className="ma-profile-top-back"
                  aria-label="Quay lại tài khoản"
                  onClick={() => setPanel(null)}
                >
                  <ChevronLeft size={23} />
                </button>
                <span className="ma-profile-top-avatar">
                  <AccountAvatar
                    name={record?.name ?? me.name}
                    src={homeAvatar}
                  />
                  <i aria-hidden="true">
                    <Camera size={13} />
                  </i>
                </span>
                <div className="ma-profile-top-name">
                  <strong>{record?.name ?? me.name}</strong>
                  <span>
                    {typeof details.join_date === "string" && details.join_date
                      ? `Gia nhập ${date(details.join_date)}`
                      : me.branch.name}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Tác vụ"
                  aria-haspopup="dialog"
                  onClick={() => setProfileAction("tasks")}
                >
                  <EllipsisVertical size={21} />
                </button>
                <div className="ma-profile-top-tools">
                  <button
                    type="button"
                    aria-label="Hỗ trợ"
                    onClick={() => {
                      setPanel(null);
                      window.dispatchEvent(new Event("khub:open-support"));
                    }}
                  >
                    <Headphones size={19} />
                  </button>
                  <Link
                    to={me.can_manage_branch ? "/app" : "/employee"}
                    aria-label="Trang chủ"
                  >
                    <Home size={19} />
                  </Link>
                </div>
              </header>
              <Modal
                open={profileAction === "tasks"}
                onClose={() => setProfileAction(null)}
                title="Tác vụ"
                description={null}
                className="ma-profile-actions"
                overlayClassName="ma-profile-action-overlay"
              >
                <button
                  type="button"
                  className="ma-resign-entry"
                  onClick={() => setProfileAction("resign")}
                >
                  <span className="ma-resign-icon" aria-hidden="true">
                    <Briefcase size={27} />
                  </span>
                  <span>Tự nghỉ việc</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </Modal>
              <Modal
                open={profileAction === "resign"}
                onClose={() => setProfileAction(null)}
                title="Thông báo"
                description={null}
                hideHeader
                className="ma-resign-confirm"
                overlayClassName="ma-profile-action-overlay"
              >
                <h2>Thông báo</h2>
                <p>Bạn chắc chắn muốn tự nghỉ việc?</p>
                <p id="ma-resign-unavailable">KHub chưa hỗ trợ tự nghỉ việc.</p>
                <input
                  type="password"
                  placeholder="Mật khẩu"
                  aria-label="Mật khẩu"
                  disabled
                />
                <div className="ma-resign-buttons">
                  <button type="button" onClick={() => setProfileAction(null)}>
                    Quay lại
                  </button>
                  <button
                    type="button"
                    aria-describedby="ma-resign-unavailable"
                    disabled
                  >
                    Đồng ý
                  </button>
                </div>
              </Modal>
              {profile.isLoading && <Loading />}
              {profile.error && (
                <ErrorBox
                  error={profile.error}
                  retry={() => profile.refetch()}
                />
              )}
              <nav
                className="ma-page-tabs"
                role="tablist"
                aria-label={t("Trang tài khoản", "Account pages")}
              >
                {accountPages.map(({ label }, index) => (
                  <button
                    key={label}
                    id={`ma-account-tab-${index}`}
                    type="button"
                    role="tab"
                    aria-selected={accountPage === index}
                    aria-controls={`ma-account-panel-${index}`}
                    onClick={() => setAccountPage(index)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              <div
                className="ma-page-window"
                onTouchStart={(event) => {
                  if (
                    event.touches.length === 1 &&
                    event.touches[0].clientX > 24 &&
                    event.touches[0].clientX < window.innerWidth - 24
                  )
                    setPageTouchStart({
                      x: event.touches[0].clientX,
                      y: event.touches[0].clientY,
                    });
                  else setPageTouchStart(null);
                }}
                onTouchEnd={handlePageTouchEnd}
                onTouchCancel={() => setPageTouchStart(null)}
              >
                <div
                  className="ma-page-track"
                  style={{
                    transform: `translateX(-${(accountPage * 100) / 3}%)`,
                  }}
                >
                  <section
                    className="ma-page-panel"
                    id="ma-account-panel-0"
                    role="tabpanel"
                    aria-labelledby="ma-account-tab-0"
                    inert={accountPage !== 0}
                  >
                    <ProfileCard
                      title="Thông tin cơ bản"
                      onEdit={() => editProfileSection("Thông tin cơ bản")}
                      rows={[
                        ["Họ tên", record?.name ?? me.name],
                        ["Ngày sinh", details.birth_date],
                        ["Giới tính", details.gender],
                        ["Email", details.email],
                        ["Số điện thoại", details.phone],
                      ]}
                    />
                    <ProfileCard
                      title="Thông tin căn cước"
                      onEdit={() => editProfileSection("Thông tin căn cước")}
                      rows={[
                        ["Số CCCD", details.identity_number],
                        ["Ngày cấp CCCD", details.identity_date],
                      ]}
                    >
                      <div className="ma-id-photos">
                        <span>Ảnh CCCD</span>
                        <div className="ma-id-photo-grid">
                          {(
                            [
                              ["Mặt trước", record?.identity_front_saved],
                              ["Mặt sau", record?.identity_back_saved],
                            ] as const
                          ).map(([label, saved]) => (
                            <div className="ma-id-photo" key={label}>
                              <span aria-hidden="true">▣</span>
                              <strong>{label}</strong>
                              <small>
                                {saved ? "Đã lưu trong hồ sơ" : "Chưa có ảnh"}
                              </small>
                            </div>
                          ))}
                        </div>
                      </div>
                    </ProfileCard>
                    <ProfileCard
                      title="Thông tin thêm"
                      onEdit={() => editProfileSection("Thông tin thêm")}
                      rows={[
                        ["Số điện thoại khẩn cấp", details.emergency_phone],
                        ["Tình trạng hôn nhân", details.marital_status],
                        ["Dân tộc", details.ethnicity],
                        ["Tôn giáo", details.religion],
                        [
                          "Địa chỉ",
                          [details.address, details.ward, details.province]
                            .filter(Boolean)
                            .join(", "),
                        ],
                        [
                          "Nơi ở hiện tại",
                          [
                            details.current_address,
                            details.current_ward,
                            details.current_province,
                          ]
                            .filter(Boolean)
                            .join(", "),
                        ],
                        ["Ngân hàng", details.bank],
                        ["Số tài khoản ngân hàng", details.bank_account],
                      ]}
                    />
                  </section>
                  <section
                    className="ma-page-panel ma-work-profile"
                    id="ma-account-panel-1"
                    role="tabpanel"
                    aria-labelledby="ma-account-tab-1"
                    inert={accountPage !== 1}
                  >
                    <ProfileCard
                      title="Thông tin công việc"
                      rows={[
                        ["Mã nhân viên", record?.code],
                        ["Chức vụ", record?.position],
                        ["Bộ phận", record?.department],
                        [
                          "Loại nhân viên",
                          details.work_form === "PARTTIME"
                            ? "Bán thời gian"
                            : details.work_form === "FULLTIME"
                              ? "Toàn thời gian"
                              : undefined,
                        ],
                        ["Chi nhánh", me.branch.name],
                        ["Ngày gia nhập", details.join_date],
                        [
                          "Mức lương chính thức",
                          currency(details.official_salary),
                        ],
                        ["Mức lương KPI", currency(details.kpi_salary)],
                        ["Cấp bậc", record?.level],
                        ["Trạng thái", status],
                        ["Căn cứ thử việc", details.probation_basis],
                        ["Ngày kết thúc thử việc", details.probation_end],
                        ["Lương thử việc", currency(details.probation_salary)],
                        ["Kiểu hạch toán lương", details.salary_accounting],
                      ]}
                    />
                    <section className="ma-info-card">
                      <div className="ma-profile-card-heading">
                        <h3>Chấm công</h3>
                        <Link to="/employee/account?view=verification">
                          Xác minh
                        </Link>
                      </div>
                      <dl className="ma-profile-fields">
                        <div>
                          <dt>Thiết bị chấm công</dt>
                          <dd>
                            {attendance.data
                              ? attendance.data.devices.length
                                ? `${attendance.data.devices.length} thiết bị đã đăng ký`
                                : "Chưa đăng ký thiết bị"
                              : attendancePlaceholder}
                          </dd>
                        </div>
                        <div>
                          <dt>Khuôn mặt chấm công</dt>
                          <dd>
                            {attendance.data
                              ? attendance.data.face
                                ? "Đã có hồ sơ khuôn mặt"
                                : "Chưa có hồ sơ khuôn mặt"
                              : attendancePlaceholder}
                          </dd>
                        </div>
                      </dl>
                    </section>
                    <section className="ma-info-card">
                      <h3>Giấy tờ đính kèm</h3>
                      <p className="ma-work-document">
                        <Folder size={20} aria-hidden="true" />
                        {record?.identity_front_saved ||
                        record?.identity_back_saved
                          ? "Hồ sơ có ảnh căn cước"
                          : "Chưa có ảnh căn cước trong hồ sơ"}
                      </p>
                    </section>
                    <section className="ma-info-card">
                      <div className="ma-profile-card-heading">
                        <h3>Hợp đồng giấy tờ</h3>
                        <Link to="/contracts">
                          <Eye size={16} aria-hidden="true" /> Chi tiết
                        </Link>
                      </div>
                    </section>
                    <ProfileCard
                      title="Thuế, bảo hiểm"
                      rows={[
                        ["Tham gia bảo hiểm", "Chưa có thông tin"],
                        ["Lương đóng bảo hiểm", null],
                        ["Tham gia đóng thuế", "Chưa có thông tin"],
                        ["Phương thức tính thuế", null],
                        ["Người phụ thuộc", null],
                        ["Mã số thuế", null],
                        ["Ngày cấp", null],
                        ["Địa chỉ đăng ký thuế", null],
                      ]}
                    />
                  </section>
                  <section
                    className="ma-page-panel"
                    id="ma-account-panel-2"
                    role="tabpanel"
                    aria-labelledby="ma-account-tab-2"
                    inert={accountPage !== 2}
                  >
                    <div className="ma-info-card">
                      <h3>Lịch sử hồ sơ</h3>
                      {history.isLoading ? (
                        <Loading />
                      ) : history.error ? (
                        <ErrorBox
                          error={history.error}
                          retry={() => history.refetch()}
                        />
                      ) : history.data?.length ? (
                        history.data.map((entry, index) => (
                          <article className="ma-history-entry" key={index}>
                            <strong>
                              {date(entry.created_at)} · {entry.actor}
                            </strong>
                            <p>{entry.reason || "Cập nhật hồ sơ"}</p>
                            {(
                              [
                                ["name", "Họ tên"],
                                ["position", "Chức vụ"],
                                ["employment_status", "Trạng thái làm việc"],
                                ["department_id", "Bộ phận"],
                              ] as const
                            )
                              .filter(
                                ([key]) =>
                                  entry.before?.[key] !== entry.after?.[key],
                              )
                              .map(([key, label]) => (
                                <p key={key}>
                                  {label}
                                  {key === "department_id"
                                    ? " đã thay đổi"
                                    : `: ${entry.before?.[key] ?? "—"} → ${entry.after?.[key] ?? "—"}`}
                                </p>
                              ))}
                          </article>
                        ))
                      ) : (
                        <p>Chưa có thay đổi được ghi nhận.</p>
                      )}
                    </div>
                    <ProfileCard
                      title="Thử việc"
                      rows={[
                        ["Căn cứ thử việc", details.probation_basis],
                        ["Ngày kết thúc", details.probation_end],
                      ]}
                    />
                    <div className="ma-info-card">
                      <h3>Thay đổi lương</h3>
                      <Link className="ma-choice" to="/employee/pay">
                        Xem lịch sử đơn giá và thu nhập{" "}
                        <ChevronRight size={18} />
                      </Link>
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}
          {panel === "switch" && (
            <>
              <div className="ma-switch-current">
                <AccountAvatar name={me.name} src={homeAvatar} />
                <div>
                  <strong>{me.name}</strong>
                  <small>{me.login}</small>
                </div>
                <Check size={18} />
              </div>

              <div className="ma-switch-action">
                <LogoutControl onLogout={onLogout} addAccount />
              </div>
            </>
          )}

          {panel === "language" && (
            <fieldset className="ma-language-options">
              <legend className="sr-only">
                {t("Chọn ngôn ngữ", "Choose language")}
              </legend>
              {languageOptions.map(([value, label]) => (
                <label className="ma-language-option" key={value}>
                  <span lang={value}>
                    <LanguageFlag locale={value} /> {label}
                  </span>
                  <input
                    type="radio"
                    name="account-language"
                    value={value}
                    checked={locale === value}
                    onChange={() => {
                      setLocale(value);
                      setPanel(null);
                    }}
                  />
                </label>
              ))}
            </fieldset>
          )}
          {panel === "branch" && (
            <>
              {branches.isLoading && <Loading />}
              {branches.error && (
                <ErrorBox
                  error={branches.error}
                  retry={() => branches.refetch()}
                />
              )}
              {(branches.data ?? []).map((branch) => {
                const current = branch.id === me.branch.id;
                return (
                  <button
                    type="button"
                    className="ma-company-card"
                    key={branch.id}
                    disabled={current || !branch.active}
                    onClick={() => selectBranch(branch.id, branch.role)}
                  >
                    <span className="ma-company-icon">
                      <Building2 size={24} aria-hidden="true" />
                    </span>
                    <span>
                      <strong>{branch.company && branch.company !== branch.name ? branch.company + " · " : ""}{branch.name}</strong>
                      <small>{branch.role === "owner" ? t("Chủ cơ sở", "Owner") : t("Nhân viên", "Employee")}{!branch.active && t(" · Tạm khóa", " · Inactive")}</small>
                      {current && (
                        <small>
                          {t("Đang sử dụng", "Current workplace")}
                        </small>
                      )}
                    </span>
                  </button>
                );
              })}
              <Link
                className="ma-company-add"
                to="/employee/account?view=company"
              >
                <CirclePlus size={20} aria-hidden="true" />
                {t("Thêm công ty", "Add company")}
              </Link>
            </>
          )}
          {panel === "appearance" && (
            <>
              <h3>{t("Thanh menu dưới", "Bottom navigation")}</h3>
              <div className="ma-nav-previews">
                {["standard", "floating"].map((value) => (
                  <button
                    key={value}
                    className={navStyle === value ? "selected" : ""}
                    onClick={() => {
                      localStorage.setItem(`khub-mobile-nav:${me.id}`, value);
                      document.documentElement.dataset.hrmNav = value;
                      setNavStyle(value);
                    }}
                  >
                    <span className={`ma-mini-phone ${value}`}>
                      <i />
                      <i />
                      <i />
                      <div>
                        <Home size={13} />
                        <Users size={13} />
                        <Bell size={13} />
                      </div>
                    </span>
                    <span>
                      {value === "standard"
                        ? t("Kiểu truyền thống", "Standard")
                        : t("Kiểu dạng nổi", "Floating")}
                    </span>
                  </button>
                ))}
              </div>
              <h3>{t("Chế độ giao diện", "Appearance mode")}</h3>
              <div className="ma-theme-row">
                <span>
                  {appearance === "black"
                    ? t("Chế độ đen", "Dark mode")
                    : t("Chế độ trắng", "Light mode")}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-label={t("Chế độ đen", "Dark mode")}
                  aria-checked={appearance === "black"}
                  className="ma-theme-toggle"
                  onClick={() => {
                    const value = appearance === "black" ? "white" : "black";
                    localStorage.setItem(
                      `khub-mobile-appearance:${me.id}`,
                      value,
                    );
                    document.documentElement.dataset.hrmAppearance = value;
                    setAppearance(value);
                  }}
                >
                  <span className="ma-theme-thumb">
                    {appearance === "black" ? (
                      <Moon size={20} aria-hidden="true" />
                    ) : (
                      <Sun size={20} aria-hidden="true" />
                    )}
                  </span>
                </button>
              </div>
            </>
          )}
          {panel === "notifications" && (
            <>
              <p>
                {t(
                  "Thông báo công việc được hiển thị trong ứng dụng.",
                  "Work notifications are available in the app.",
                )}
              </p>
              <Link
                className="ma-choice"
                to="/notifications"
                onClick={() => setPanel(null)}
              >
                {t("Mở thông báo cá nhân", "Open my notifications")}
                <ChevronRight size={18} />
              </Link>
              <p className="ma-muted">
                {t(
                  "Chưa bật nhắc giờ check-in/check-out trên thiết bị. Không cần thay đổi quyền để xem thông báo trong ứng dụng.",
                  "Device check-in/out reminders are not enabled. In-app notifications remain available.",
                )}
              </p>
            </>
          )}

          {panel === "community" && (
            <p>
              {t(
                "Chưa cấu hình địa chỉ nhóm Facebook chính thức của KHub. Bạn có thể gửi góp ý cho cơ sở trong mục Đóng góp ý kiến, báo lỗi.",
                "An official KHub Facebook group has not been configured. Send feedback to your workplace using Feedback and bug reports.",
              )}
            </p>
          )}
          {panel === "feedback" &&
            (sent ? (
              <div role="status">
                <Check size={28} />
                <h3>{t("Đã gửi thành công", "Submitted")}</h3>
                <p>
                  {t(
                    "Cơ sở sẽ nhận được góp ý hoặc báo lỗi của bạn.",
                    "Your workplace will receive your feedback or bug report.",
                  )}
                </p>
                <Button onClick={() => setPanel(null)}>
                  {t("Đóng", "Close")}
                </Button>
              </div>
            ) : (
              <>
                <div className="ma-feedback-tabs">
                  <button
                    aria-pressed={tab === "feedback"}
                    onClick={() => setTab("feedback")}
                  >
                    {t("Đóng góp ý kiến", "Feedback")}
                  </button>
                  <button
                    aria-pressed={tab === "bug"}
                    onClick={() => setTab("bug")}
                  >
                    {t("Báo lỗi", "Report a bug")}
                  </button>
                </div>
                <p className="ma-info">
                  {tab === "bug"
                    ? t(
                        "Nếu gặp lỗi khi sử dụng, hãy mô tả các bước để chúng tôi kiểm tra.",
                        "Describe the steps that caused the issue.",
                      )
                    : t(
                        "Bạn có thể đề xuất thêm tính năng để ứng dụng vận hành hiệu quả hơn.",
                        "Suggest improvements to help the app work better.",
                      )}
                </p>
                <Form
                  label={t("Gửi", "Submit")}
                  onSubmit={async (f) => {
                    clientKey.current ??= feedbackRequestKey();
                    await sendEmployeeRequest(me.branch.id, {
                      kind: "feedback",
                      reason: `${tab === "bug" ? "[Báo lỗi]" : "[Góp ý]"} ${String(f.get("description"))}`,
                      amount_vnd: null,
                      client_key: clientKey.current,
                    });
                    clientKey.current = null;
                    setSent(true);
                  }}
                >
                  <Field label={t("Mô tả *", "Description *")}>
                    <textarea
                      name="description"
                      minLength={10}
                      maxLength={900}
                      rows={7}
                      required
                    />
                  </Field>
                  <p className="ma-muted">
                    {t(
                      "Không nhập mật khẩu hoặc thông tin tài khoản nhạy cảm.",
                      "Do not include passwords or sensitive account details.",
                    )}
                  </p>
                </Form>
              </>
            ))}
        </div>
      </Modal>
      {editSection && (
        <Modal
          open
          title={`Sửa ${editSection.toLowerCase()}`}
          description="Quản lý cơ sở sẽ xem đề nghị cập nhật hồ sơ."
          onClose={() => setEditSection(null)}
        >
          {profileRequestSent ? (
            <p role="status">Đã gửi đề nghị cho quản lý.</p>
          ) : (
            <Form
              label="Gửi đề nghị"
              onSubmit={async (form) => {
                await api("/profile-requests", "POST", {
                  name: form.get("name") ?? record?.name ?? me.name,
                  reason: `[${editSection}] ${String(form.get("reason")).trim()}`,
                });
                setProfileRequestSent(true);
              }}
            >
              <Field label="Mục cần cập nhật và lý do">
                <textarea
                  name="reason"
                  required
                  minLength={3}
                  maxLength={450}
                  placeholder="Ví dụ: Cần cập nhật số điện thoại. Không nhập số CCCD hoặc số tài khoản tại đây."
                />
              </Field>
            </Form>
          )}
        </Modal>
      )}
    </div>
  );
}
