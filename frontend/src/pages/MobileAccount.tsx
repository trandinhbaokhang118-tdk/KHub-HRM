import { useState, useRef } from "react";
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
    referral: t("Giới thiệu và nhận thưởng", "Refer and earn"),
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
  return (
    <div className="hrm-page mobile-account" lang={locale}>
      <section className="ma-group ma-identity">
        <Link className="ma-profile" to="/profiles">
          <span className="ma-avatar">
            <Avatar name={me.name} />
            <i>
              <ArrowLeftRight size={13} />
            </i>
          </span>
          <span>
            <strong>{me.name}</strong>
            <small>{me.login || t("Hồ sơ của tôi", "My profile")}</small>
          </span>
          <ChevronRight size={19} />
        </Link>
        <button className="ma-row" onClick={() => open("branch")}>
          <span>{t("Đổi công ty", "Switch company")}</span>
          <small>{me.branch.name}</small>
          <ChevronRight size={18} />
        </button>
      </section>
      <section className="ma-group">
        <button className="ma-row" onClick={() => open("appearance")}>
          <Palette />
          <span>{t("Giao diện", "Appearance")}</span>
          <ChevronRight />
        </button>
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
      </section>
      <section className="ma-group">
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
      </section>
      <section className="ma-group">
        <button className="ma-row" onClick={() => open("language")}>
          <span>{t("Ngôn ngữ", "Language")}</span>
          <small>{en ? "🇬🇧 English" : "🇻🇳 Tiếng Việt"}</small>
          <ChevronRight />
        </button>
        <div className="ma-row">
          <span>{t("Phiên bản", "Version")}</span>
          <small>1.0.0</small>
        </div>
      </section>
      <section className="ma-group ma-logout">
        <LogoutControl onLogout={onLogout} />
      </section>
      <Modal
        open={!!panel}
        title={panel ? titles[panel] : ""}
        onClose={() => setPanel(null)}
        wide={panel === "feedback"}
      >
        <div className={`ma-detail ma-detail-${panel}`}>
          {panel === "language" && (
            <>
              <p>
                {t(
                  "Dùng chung ngôn ngữ với trang đăng nhập website.",
                  "Uses the same language preference as the website sign-in page.",
                )}
              </p>
              {(
                [
                  ["vi", "🇻🇳 Tiếng Việt"],
                  ["en", "🇬🇧 English"],
                ] as const
              ).map(([value, label]) => (
                <button
                  className="ma-choice"
                  key={value}
                  aria-pressed={locale === value}
                  onClick={() => setLocale(value)}
                >
                  {label}
                  {locale === value && <Check size={20} />}
                </button>
              ))}
            </>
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
            <>
              <div className="ma-referral-banner">
                <Gift size={36} />
                <h3>
                  {t(
                    "Giới thiệu KHub cho đồng nghiệp",
                    "Share KHub with your colleagues",
                  )}
                </h3>
              </div>
              <p>
                {t(
                  "Chia sẻ địa chỉ ứng dụng để đồng nghiệp tìm hiểu KHub.",
                  "Share the app address with your colleagues.",
                )}
              </p>
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.origin);
                    setSharing(t("Đã sao chép liên kết.", "Link copied."));
                  } catch {
                    setSharing(
                      t(
                        "Chưa sao chép được liên kết.",
                        "Could not copy the link.",
                      ),
                    );
                  }
                }}
              >
                {t("Sao chép liên kết", "Copy link")}
              </Button>
              {sharing && <p role="status">{sharing}</p>}
              <p className="ma-muted">
                {t(
                  "KHub chưa cấu hình chương trình thưởng giới thiệu; hiện chưa có mã hoặc mức thưởng.",
                  "KHub has no configured referral rewards, codes or amounts yet.",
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
