import { useState, useRef } from "react";
import type { TouchEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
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
  Settings2,
  CircleHelp,
} from "lucide-react";
import { api, selectBranch } from "../api";
import { useWorkspace } from "../workspace";
import { useLocale } from "../locale";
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
type Panel =
  | "appearance"
  | "branch"
  | "referral"
  | "feedback"
  | "community"
  | "language"
  | "notifications"
  | null;
export function MobileAccount({ onLogout }: { onLogout: () => void }) {
  const { me } = useWorkspace(),
    { locale, setLocale } = useLocale();
  const [panel, setPanel] = useState<Panel>(null),
    [accountPage, setAccountPage] = useState(0),
    [pageTouchStart, setPageTouchStart] = useState<{
      x: number;
      y: number;
    } | null>(null),
    [appearance, setAppearance] = useState(
      () => localStorage.getItem(`khub-mobile-appearance:${me.id}`) || "warm",
    ),
    [navStyle, setNavStyle] = useState(
      () => localStorage.getItem(`khub-mobile-nav:${me.id}`) || "standard",
    ),
    [tab, setTab] = useState("feedback"),
    [sent, setSent] = useState(false),
    [sharing, setSharing] = useState("");
  const clientKey = useRef(crypto.randomUUID());
  const en = locale === "en";
  const t = (vi: string, english: string) => (en ? english : vi);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<{ id: string; name: string }[]>("/branches"),
    enabled: panel === "branch",
  });
  const titles = {
    appearance: t("Giao diện", "Appearance"),
    branch: t("Đổi công ty", "Switch company"),
    referral: t("Giới thiệu KHub", "Share KHub"),
    feedback: t("Góp ý, báo lỗi", "Feedback and bug reports"),
    community: t("Cộng đồng KHub", "KHub community"),
    language: t("Ngôn ngữ", "Language"),
    notifications: t("Cài đặt thông báo", "Notification settings"),
  };
  const open = (value: Panel) => {
    setPanel(value);
    setSent(false);
    setSharing("");
  };
  const accountPages = [
    { label: t("Tài khoản", "Account"), icon: UserRound },
    { label: t("Cài đặt", "Settings"), icon: Settings2 },
    { label: t("Hỗ trợ", "Support"), icon: CircleHelp },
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
  return (
    <div className="hrm-page mobile-account" lang={locale}>
      <section className="ma-group ma-identity">
        <div className="ma-profile-shell">
          <Link
            className="ma-profile"
            to="/profiles"
            aria-label={t("Mở hồ sơ của bạn", "Open your profile")}
          >
            <span className="ma-avatar">
              <Avatar name={me.name} />
            </span>
            <span>
              <strong>{me.name}</strong>
              <small>{me.login || t("Hồ sơ của tôi", "My profile")}</small>
            </span>
            <ChevronRight size={19} />
          </Link>
          <button
            className="ma-account-switch"
            type="button"
            aria-label={t("Chuyển cơ sở", "Switch workplace")}
            title={t("Chuyển cơ sở", "Switch workplace")}
            onClick={() => open("branch")}
          >
            <ArrowLeftRight size={14} />
          </button>
        </div>
        <button className="ma-row" onClick={() => open("branch")}>
          <span>{t("Cơ sở đang dùng", "Current workplace")}</span>
          <small>{me.branch.name}</small>
          <ChevronRight size={18} />
        </button>
      </section>
      <nav
        className="ma-page-tabs"
        aria-label={t("Trang tài khoản", "Account pages")}
      >
        {accountPages.map(({ label, icon: Icon }, index) => (
          <button
            key={label}
            type="button"
            aria-current={accountPage === index ? "page" : undefined}
            onClick={() => setAccountPage(index)}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </nav>
      <div
        className="ma-page-window"
        onTouchStart={(event) => {
          if (event.touches.length === 1)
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
          style={{ transform: `translateX(-${(accountPage * 100) / 3}%)` }}
        >
          <section
            className="ma-page-panel"
            aria-label={accountPages[0].label}
            aria-hidden={accountPage !== 0}
            inert={accountPage !== 0}
          >
            <div className="ma-group">
              <Link className="ma-row" to="/profiles">
                <span>{t("Hồ sơ cá nhân", "Personal profile")}</span>
                <ChevronRight />
              </Link>
              <Link className="ma-row" to="/account/security">
                <ShieldCheck />
                <span>{t("Bảo mật", "Security")}</span>
                <ChevronRight />
              </Link>
              <button className="ma-row" onClick={() => open("notifications")}>
                <Bell />
                <span>{t("Cài đặt thông báo", "Notification settings")}</span>
                <ChevronRight />
              </button>
            </div>
          </section>
          <section
            className="ma-page-panel"
            aria-label={accountPages[1].label}
            aria-hidden={accountPage !== 1}
            inert={accountPage !== 1}
          >
            <div className="ma-group">
              <button className="ma-row" onClick={() => open("appearance")}>
                <Palette />
                <span>{t("Giao diện", "Appearance")}</span>
                <ChevronRight />
              </button>
              <button className="ma-row" onClick={() => open("language")}>
                <span>{t("Ngôn ngữ", "Language")}</span>
                <small>{en ? "🇬🇧 English" : "🇻🇳 Tiếng Việt"}</small>
                <ChevronRight />
              </button>
              <div className="ma-row">
                <span>{t("Phiên bản", "Version")}</span>
                <small>1.0.0</small>
              </div>
            </div>
          </section>
          <section
            className="ma-page-panel"
            aria-label={accountPages[2].label}
            aria-hidden={accountPage !== 2}
            inert={accountPage !== 2}
          >
            <div className="ma-group">
              <button className="ma-row" onClick={() => open("referral")}>
                <Gift className="ma-gift" />
                <span>{t("Giới thiệu và nhận thưởng", "Refer and earn")}</span>
                <ChevronRight />
              </button>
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
              <LogoutControl onLogout={onLogout} />
            </section>
          </section>
        </div>
      </div>
      <Modal
        open={!!panel}
        title={panel ? titles[panel] : ""}
        description={
          panel === "referral"
            ? t(
                "Chia sẻ ứng dụng và xem tình trạng chương trình nhận thưởng.",
                "Share the app and check the referral program status.",
              )
            : undefined
        }
        onClose={() => setPanel(null)}
        wide={panel === "feedback"}
        className={panel === "referral" ? "ma-referral-modal" : ""}
      >
        <div className={`ma-detail ma-detail-${panel}`}>
          {panel === "language" && (
            <fieldset className="ma-language-options">
              <legend className="sr-only">
                {t("Chọn ngôn ngữ", "Choose language")}
              </legend>
              {(
                [
                  ["vi", "🇻🇳 Tiếng Việt"],
                  ["en", "🇬🇧 English"],
                ] as const
              ).map(([value, label]) => (
                <label className="ma-language-option" key={value}>
                  <span>{label}</span>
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
          {panel === "branch" &&
            (branches.isLoading ? (
              <Loading />
            ) : branches.error ? (
              <ErrorBox
                error={branches.error}
                retry={() => branches.refetch()}
              />
            ) : (
              <>
                <p>
                  {t(
                    "Chọn cơ sở mà tài khoản có quyền truy cập.",
                    "Choose a workplace you can access.",
                  )}
                </p>
                {branches.data?.map((b) => (
                  <button
                    className="ma-choice"
                    disabled={b.id === me.branch.id}
                    key={b.id}
                    onClick={() => selectBranch(b.id)}
                  >
                    {b.name}
                    {b.id === me.branch.id && <Check size={18} />}
                  </button>
                ))}
              </>
            ))}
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
              <h3>{t("Màu nền", "Background")}</h3>
              {[
                ["warm", t("Giấy ấm KHub", "Warm KHub")],
                ["neutral", t("Trắng dịu", "Neutral white")],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className="ma-choice"
                  onClick={() => {
                    localStorage.setItem(
                      `khub-mobile-appearance:${me.id}`,
                      value,
                    );
                    document.documentElement.dataset.hrmAppearance = value;
                    setAppearance(value);
                  }}
                >
                  {label}
                  {appearance === value && <Check size={18} />}
                </button>
              ))}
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
          {panel === "referral" && (
            <div className="ma-referral-content">
              <section className="ma-referral-hero">
                <span className="ma-referral-hero-mark">
                  <Gift size={34} />
                </span>
                <p>
                  {t("KHUB HRM · CHIA SẺ ỨNG DỤNG", "KHUB HRM · SHARE THE APP")}
                </p>
                <h1>
                  {t(
                    "Giới thiệu KHub, lan tỏa cách làm việc rõ ràng",
                    "Share KHub and make work easier to follow",
                  )}
                </h1>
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
                      await navigator.clipboard.writeText(
                        window.location.origin,
                      );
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
                  <span>{t("Chưa áp dụng", "Not active")}</span>
                </div>
                <p>
                  {t(
                    "KHub hiện chưa ban hành chương trình thưởng giới thiệu. Chưa có mức thưởng, điều kiện ghi nhận hoặc thời hạn chi trả được phê duyệt.",
                    "KHub has not launched an approved referral reward program. No reward amount, qualification rules or payment dates have been approved.",
                  )}
                </p>
                <ul>
                  <li>
                    {t(
                      "Chia sẻ liên kết không tự tạo tài khoản hoặc cấp quyền truy cập.",
                      "Sharing the link does not create an account or grant access.",
                    )}
                  </li>
                  <li>
                    {t(
                      "Lượt chia sẻ không tự phát sinh khoản thưởng hoặc khoản thu nhập.",
                      "A share does not automatically create a reward or income.",
                    )}
                  </li>
                  <li>
                    {t(
                      "Nếu có chương trình, KHub sẽ công bố điều kiện, cách tính, bước phê duyệt và lịch chi trả trước khi áp dụng.",
                      "If a program is introduced, KHub will publish its eligibility, calculation, approval and payment rules before it takes effect.",
                    )}
                  </li>
                </ul>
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
                  {t(
                    "Thông tin nhận thưởng của bạn",
                    "Your reward information",
                  )}
                </h2>
                <strong>
                  {t("Chưa có chương trình", "No program available")}
                </strong>
                <p>
                  {t(
                    "Hiện chưa cần cung cấp thông tin nhận tiền. KHub sẽ cập nhật mục này khi có quy chế được phê duyệt.",
                    "You do not need to provide payment details. KHub will update this section if an approved policy becomes available.",
                  )}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("ma-referral-policy")
                      ?.scrollIntoView({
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
                    await api("/mobile/requests", "POST", {
                      kind: "feedback",
                      reason: `${tab === "bug" ? "[Báo lỗi]" : "[Góp ý]"} ${String(f.get("description"))}`,
                      amount_vnd: null,
                      client_key: clientKey.current,
                    });
                    clientKey.current = crypto.randomUUID();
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
    </div>
  );
}
