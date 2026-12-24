import { Capacitor } from "@capacitor/core";
import "./password-reset.css";
import { PRIVACY_VERSION } from "../privacy";
import { PrivacyCheckbox } from "../PrivacyConsent";
import { PasswordStrength } from "../PasswordStrength";
import { OwnerEmailCode, type EmailVerification } from "./OwnerEmailCode";
import { AccessError } from "./AccessError";
import { LanguageFlag } from "../LanguageFlag";
import { BrandLogo } from "../Brand";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  LogIn,
  KeyRound,
  ShieldCheck,
  Store,
  UserPlus,
} from "lucide-react";
import { api, ApiError, setToken, setActiveBranch } from "../api";
import { ErrorBox, Field, Form, Modal } from "../components";
import {
  readCompanyInvitation,
  registrationLink,
  stageCompanyInvitation,
} from "../registration-link";
import { attendanceLink } from "../attendance-link";
import "../auth-clean.css";
import { localText } from "../locale-labels";
import { languageOptions, useLocale } from "../locale";
import { authEnglish, type AuthMessage } from "../auth-messages";
import { accountError } from "../auth-errors";

function useAccountLanguage() {
  const { locale, setLocale } = useLocale();
  const t = (key: AuthMessage) => localText(locale, key, authEnglish[key]);
  return { locale, setLocale, t };
}
function AccountForm(
  props: React.ComponentProps<typeof Form> & {
    privacyAccepted: boolean;
    onPrivacyChange: (value: boolean) => void;
  },
) {
  const { locale, t } = useAccountLanguage();
  const {
    privacyAccepted: accepted,
    onPrivacyChange: setAccepted,
    ...formProps
  } = props;
  return (
    <Form
      {...formProps}
      disabled={props.disabled || !accepted}
      onSubmit={async (data) => {
        if (!accepted) throw new Error("Vui lòng đồng ý Chính sách bảo mật.");
        return props.onSubmit(data);
      }}
      pendingLabel={t("Đang xử lý…")}
      formatError={(error) => accountError(error, locale)}
    >
      {props.children}
      <PrivacyCheckbox
        purpose={props.label === t("Đăng ký") ? "registration" : "account"}
        checked={accepted}
        onChange={setAccepted}
      />
    </Form>
  );
}

type AuthMode = "login" | "register" | "forgot" | "activate";
const copy = {
  login: {
    eyebrow: "KHÔNG GIAN CỦA ĐỘI NGŨ",
    title: "Đăng nhập",
    description: "Một lịch rõ ràng. Một ngày nhẹ nhàng hơn.",
    icon: LogIn,
  },
  register: {
    eyebrow: "CÙNG NHAU BẮT ĐẦU",
    title: "Đăng ký",
    description: "Kết nối với cơ sở bằng mã mời từ quản lý.",
    icon: UserPlus,
  },
  forgot: {
    eyebrow: "LẤY LẠI QUYỀN TRUY CẬP",
    title: "Bắt đầu lại, an tâm.",
    description: "Đặt mật khẩu mới bằng mã khôi phục đã được cấp.",
    icon: KeyRound,
  },
  activate: {
    eyebrow: "KHÔNG GIAN DOANH NGHIỆP",
    title: "Sẵn sàng vận hành.",
    description: "Kích hoạt tài khoản chủ doanh nghiệp của bạn.",
    icon: Store,
  },
};

function LoginCredential({
  password = false,
  initialEmail = "",
}: {
  password?: boolean;
  initialEmail?: string;
}) {
  const { t } = useAccountLanguage();
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const [value, setValue] = useState(password ? "" : initialEmail);
  const input = useRef<HTMLInputElement>(null);
  const label = password ? t("Mật khẩu") : "Email";
  return (
    <div
      className={`portal-floating ${password ? "portal-floating--password" : ""}`}
    >
      <label>
        <input
          ref={input}
          name={password ? "password" : "login"}
          type={password && !visible ? "password" : "text"}
          inputMode={password ? undefined : "email"}
          autoComplete={password ? "current-password" : "username"}
          placeholder=" "
          required
          maxLength={password ? 128 : 120}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyUp={(event) =>
            setCaps(password && event.getModifierState("CapsLock"))
          }
          onBlur={() => setCaps(false)}
        />
        <span className="portal-floating-label">
          {label} <span aria-hidden="true">*</span>
        </span>
      </label>
      {password && (
        <div className="portal-floating-actions">
          <button
            type="button"
            aria-label={`${t(visible ? "Ẩn" : "Hiện")} ${label.toLocaleLowerCase("vi")}`}
            aria-pressed={visible}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      )}
      {caps && (
        <small className="portal-caps" role="status">
          {t("Caps Lock đang bật.")}
        </small>
      )}
    </div>
  );
}

function PasswordField({
  label,
  name = "password",
  fresh = false,
  registration = false,
  showStrength = true,
}: {
  label: string;
  name?: string;
  fresh?: boolean;
  registration?: boolean;
  showStrength?: boolean;
}) {
  const { t } = useAccountLanguage();
  const strengthId = useId();
  const [value, setValue] = useState("");
  const [visible, setVisible] = useState(false),
    [caps, setCaps] = useState(false);
  return (
    <div className="portal-password">
      <Field label={label}>
        <input
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={fresh ? "new-password" : "current-password"}
          placeholder={
            registration
              ? t("Ít nhất 8 ký tự")
              : t(fresh ? "Ít nhất 12 ký tự" : "Nhập mật khẩu của bạn")
          }
          aria-describedby={
            showStrength && (registration || fresh) && name !== "confirm"
              ? strengthId
              : undefined
          }
          minLength={registration ? 8 : fresh ? 12 : undefined}
          pattern={
            registration
              ? "(?=.*\\p{L})(?=.*\\p{Nd})(?=.*[^\\p{L}\\p{N}\\s]).{8,128}"
              : undefined
          }
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={128}
          required
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
          onBlur={() => setCaps(false)}
        />
      </Field>
      <button
        className="portal-password-eye"
        type="button"
        aria-label={`${t(visible ? "Ẩn" : "Hiện")} ${label.toLocaleLowerCase("vi")}`}
        aria-pressed={visible}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
      {showStrength && (registration || fresh) && name !== "confirm" && (
        <div id={strengthId}>
          <PasswordStrength
            value={value}
            minimumLength={registration ? 8 : 12}
          />
        </div>
      )}
      {caps && (
        <small className="portal-caps" role="status">
          {t("Caps Lock đang bật.")}
        </small>
      )}
    </div>
  );
}

export function AuthPage({
  onLogin,
  mode = "login",
  employeeRegistration = false,
  signedIn = false,
}: {
  onLogin: () => void;
  mode?: AuthMode;
  employeeRegistration?: boolean;
  signedIn?: boolean;
}) {
  const navigate = useNavigate();
  const companyDraft = useLocation().state;
  const suggestedEmail =
    typeof companyDraft?.authEmail === "string" ? companyDraft.authEmail : "";
  const { locale, setLocale, t } = useAccountLanguage();
  const employeeTitle = localText(locale, "Đăng ký nhân viên", "Employee registration");
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${employeeRegistration ? employeeTitle : localText(locale, copy[mode].title, authEnglish[copy[mode].title as AuthMessage])} | KHub`;
    return () => {
      document.title = previousTitle;
    };
  }, [locale, mode, employeeRegistration, employeeTitle]);
  const languageMenu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (!languageMenu.current?.contains(event.target as Node))
        languageMenu.current?.removeAttribute("open");
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  const [loginFailure, setLoginFailure] = useState<number | null>(null);
  const [recovered, setRecovered] = useState(false);
  const [resetChallenge, setResetChallenge] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetWaitUntil, setResetWaitUntil] = useState(0);
  const [resetSeconds, setResetSeconds] = useState(0);
  const [resending, setResending] = useState(false);
  const [resetError, setResetError] = useState<unknown>(null);
  useEffect(() => {
    const tick = () =>
      setResetSeconds(
        Math.max(0, Math.ceil((resetWaitUntil - Date.now()) / 1000)),
      );
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [resetWaitUntil]);
  const [emailVerification, setEmailVerification] =
    useState<EmailVerification | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [registrationEmail, setRegistrationEmail] = useState("");
  const [showTransfer, setShowTransfer] = useState(
    () =>
      Capacitor.isNativePlatform() &&
      Number(sessionStorage.getItem("google-transfer-until")) > Date.now(),
  );
  function closeTransfer() {
    sessionStorage.removeItem("google-transfer-until");
    setShowTransfer(false);
  }
  const [googleNotice, setGoogleNotice] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  useEffect(() => setPolicyAccepted(false), [mode, employeeRegistration]);
  const googleResult = new URLSearchParams(window.location.search).get(
    "google",
  );
  const [googleAvailable, setGoogleAvailable] = useState(false),
    [googleError, setGoogleError] = useState("");
  const [mfaRequired, setMfaRequired] = useState(googleResult === "mfa");
  useEffect(() => {
    let current = true;
    api<{ configured: boolean }>("/auth/google/status")
      .then((data) => {
        if (current) setGoogleAvailable(data.configured);
      })
      .catch(() => {
        if (current) setGoogleAvailable(false);
      });
    return () => {
      current = false;
    };
  }, []);
  const loginProof = useRef<{ login: string; password: string } | null>(null);
  useEffect(() => {
    setMfaRequired(googleResult === "mfa");
    loginProof.current = null;
  }, [mode, googleResult]);
  const inFlight = useRef(false);
  const content = copy[mode],
    Icon = content.icon;
  const hash = window.location.hash;
  const context = registrationLink(
    `${window.location.origin}/availability${hash}`,
  );
  const attendanceContext = attendanceLink(
    `${window.location.origin}/attendance${hash}`,
  );
  const route = (path: string) =>
    `${path}${context || attendanceContext ? hash : ""}`;
  async function authenticate(path: string, body: unknown) {
    if (inFlight.current)
      throw new Error("Yêu cầu đang được xử lý. Vui lòng đợi.");
    inFlight.current = true;
    try {
      const result = await api<{ access_token: string }>(
        path,
        "POST",
        body,
        true,
        undefined,
        undefined,
        path === "/auth/login" || path === "/auth/google/mfa"
          ? undefined
          : PRIVACY_VERSION,
      );
      if (companyDraft?.companyFlow === true) stageCompanyInvitation("");
      setToken(result.access_token);
      setActiveBranch("");
      navigate(
        path === "/auth/register-owner/verify"
          ? "/branches"
          : context
            ? `/availability${hash}`
            : attendanceContext
              ? `/attendance${hash}`
              : "/app",
        { replace: true },
      );
      loginProof.current = null;
      onLogin();
    } catch (error) {
      if (
        path === "/auth/login" &&
        error instanceof ApiError &&
        error.code === "MFA_REQUIRED"
      ) {
        const proof = body as { login: string; password: string };
        loginProof.current = { login: proof.login, password: proof.password };
        setMfaRequired(true);
        return;
      }
      if (
        path === "/auth/login" &&
        error instanceof ApiError &&
        (error.status === 0 || error.status === 404 || error.status >= 500)
      ) {
        setLoginFailure(error.status);
        return;
      }
      throw error;
    } finally {
      inFlight.current = false;
    }
  }
  function requireMatchingPasswords(data: FormData) {
    if (data.get("password") !== data.get("confirm"))
      throw new Error("Mật khẩu xác nhận chưa khớp. Vui lòng kiểm tra lại.");
  }
  if (loginFailure !== null)
    return (
      <AccessError
        status={loginFailure}
        signIn
        onRetry={() => setLoginFailure(null)}
      />
    );
  return (
    <div lang={locale} className={`auth-portal auth-portal--${mode}`}>
      <section
        className="portal-scene"
        aria-label={t("KHub - quản lý đội ngũ F&B")}
      >
        <img
          className="portal-hero-image"
          src="/images/auth-team-starlight.png"
          alt={t(
            "Người quản lý kết nối đội ngũ nhân viên và lịch làm việc trong không gian F&B",
          )}
        />
        <div className="portal-editorial">
          <h2 lang="en">
            Smarter
            <br />
            Shift
            <br />
            Planning
          </h2>
        </div>
      </section>
      <main className="portal-entry" id="main">
        <header className="portal-entry-header">
          {mode !== "login" && (
            <Link className="portal-back" to={route("/login")}>
              <ChevronLeft size={18} aria-hidden="true" />
              {t("Quay lại")}
            </Link>
          )}
          <Link to="/" aria-label={t("KHub - trang chủ")}>
            <BrandLogo />
          </Link>
          <details
            className="portal-locale"
            ref={languageMenu}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                languageMenu.current?.removeAttribute("open");
                languageMenu.current?.querySelector("summary")?.focus();
              }
            }}
          >
            <summary aria-label={t("Chọn ngôn ngữ")}>
              <LanguageFlag locale={locale} />
              <ChevronDown size={14} />
            </summary>
            <div className="portal-language-options">
              {languageOptions.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  lang={value}
                  aria-pressed={locale === value}
                  onClick={() => {
                    setLocale(value);
                    languageMenu.current?.removeAttribute("open");
                    languageMenu.current?.querySelector("summary")?.focus();
                  }}
                >
                  <LanguageFlag locale={value} />
                  {label}
                </button>
              ))}
            </div>
          </details>
        </header>
        <section
          className="portal-form-card"
          key={mode}
          aria-labelledby="portal-title"
        >
          <div className="portal-heading">
            {mode !== "login" && (
              <span className="portal-mode-icon">
                <Icon size={23} />
              </span>
            )}
            <h1 id="portal-title">
              {mode === "login" && mfaRequired
                ? t("Xác thực hai bước")
                : mode === "register" && emailVerification
                  ? "Nhập mã xác thực"
                  : mode === "forgot"
                    ? resetChallenge
                      ? "Nhập mật khẩu mới"
                      : "Đặt lại mật khẩu"
                    : employeeRegistration ? employeeTitle : t(content.title as AuthMessage)}
            </h1>
            {mode !== "login" && mode !== "register" && mode !== "forgot" && (
              <p>{t(content.description as AuthMessage)}</p>
            )}
          </div>
          {employeeRegistration && signedIn && !companyDraft?.companyFlow && (
            <div className="portal-info">
              <ShieldCheck size={18} />
              <p>
                {localText(locale,
                  "Bạn đang đăng nhập KHub. Hãy gửi đường dẫn này để nhân viên tự đăng ký trên thiết bị của họ.",
                  "You are signed in to KHub. Share this link so the employee can register on their own device."
                )}{" "}
                <Link to="/app">{localText(locale, "Về tài khoản hiện tại", "Back to your account")}</Link>
              </p>
            </div>
          )}
          {context && (
            <div className="portal-info">
              <ShieldCheck size={18} />
              <p>
                {t(
                  "Liên kết đăng ký lịch của cơ sở được giữ lại sau khi đăng nhập.",
                )}
              </p>
            </div>
          )}
          {mode === "login" &&
            (mfaRequired ? (
              <Form
                pendingLabel={t("Đang xử lý…")}
                formatError={(error) => accountError(error, locale)}
                key="mfa"
                label={t("Xác nhận")}
                onSubmit={(f) => {
                  if (googleResult === "mfa")
                    return authenticate("/auth/google/mfa", {
                      otp: f.get("otp"),
                    });
                  if (!loginProof.current)
                    throw new Error("Vui lòng đăng nhập lại.");
                  return authenticate("/auth/login", {
                    ...loginProof.current,
                    otp: f.get("otp"),
                  });
                }}
              >
                <Field label={t("Mã xác thực hoặc mã khôi phục")}>
                  <input
                    name="otp"
                    autoComplete="one-time-code"
                    maxLength={64}
                    required
                    autoFocus
                  />
                </Field>
                <button
                  type="button"
                  className="portal-forgot"
                  onClick={() => {
                    loginProof.current = null;
                    setMfaRequired(false);
                  }}
                >
                  {t("Quay lại đăng nhập")}
                </button>
              </Form>
            ) : (
              <Form
                pendingLabel={t("Đang xử lý…")}
                formatError={(error) => accountError(error, locale)}
                key="password"
                label={t("Đăng nhập")}
                onSubmit={(f) =>
                  authenticate("/auth/login", {
                    login: f.get("login"),
                    password: f.get("password"),
                    otp: f.get("otp") || "",
                  })
                }
              >
                <LoginCredential initialEmail={suggestedEmail} />
                <LoginCredential password />
                <Link className="portal-forgot" to={route("/forgot-password")}>
                  {t("Quên mật khẩu?")}
                </Link>
              </Form>
            ))}
          {mode === "register" &&
            emailVerification &&
            !employeeRegistration && (
              <OwnerEmailCode
                pending={emailVerification}
                onBack={() => setEmailVerification(null)}
                onVerify={async (body) => {
                  try {
                    await authenticate("/auth/register-owner/verify", body);
                  } catch (error) {
                    if (
                      error instanceof ApiError &&
                      error.code === "OWNER_EMAIL_ALREADY_REGISTERED"
                    ) {
                      setRegisteredEmail(emailVerification.email);
                      setEmailVerification(null);
                      return;
                    }
                    throw error;
                  }
                }}
              />
            )}
          {mode === "register" && !emailVerification && (
            <AccountForm
              privacyAccepted={policyAccepted}
              onPrivacyChange={setPolicyAccepted}
              label={t("Đăng ký")}
              onSubmit={async (f) => {
                requireMatchingPasswords(f);
                if (employeeRegistration) {
                  await authenticate("/auth/register", {
                    invitation: f.get("invitation"),
                    login: f.get("login"),
                    password: f.get("password"),
                  });
                } else {
                  const result = await api<EmailVerification>(
                    "/auth/register-owner",
                    "POST",
                    {
                      login: f.get("login"),
                      password: f.get("password"),
                      referral_code: f.get("referral_code") || null,
                      ...(companyDraft?.companyFlow === true
                        ? {
                            company_name: companyDraft.companyName,
                            owner_name: companyDraft.ownerName,
                          }
                        : {}),
                    },
                    true,
                    undefined,
                    undefined,
                    PRIVACY_VERSION,
                  );
                  setRegistrationEmail(result.email);
                  setEmailVerification(result);
                }
              }}
            >
              <Field label={t("Email")}>
                <input
                  name="login"
                  type="email"
                  defaultValue={registrationEmail}
                  autoComplete="username"
                  placeholder={t("Nhập email" as AuthMessage)}
                  minLength={3}
                  maxLength={120}
                  pattern="[A-Za-z0-9._@+\-]+"
                  required
                />
              </Field>
              <PasswordField label={t("Mật khẩu")} fresh registration />
              <PasswordField
                label={t("Nhập lại mật khẩu")}
                name="confirm"
                registration
                fresh
              />
              {!employeeRegistration && (
                <Field label="Mã giới thiệu (nếu có)">
                  <input
                    name="referral_code"
                    defaultValue={companyDraft?.referralCode || ""}
                    maxLength={12}
                    autoComplete="off"
                    placeholder="Nhập mã KHub của người giới thiệu"
                  />
                </Field>
              )}
              {employeeRegistration && (
                <Field label={t("Mã mời từ quản lý")}>
                  <input
                    name="invitation"
                    defaultValue={
                      companyDraft?.companyFlow === true
                        ? readCompanyInvitation()
                        : undefined
                    }
                    required
                    minLength={32}
                    maxLength={128}
                    autoComplete="off"
                    placeholder={t("Dán mã mời của bạn")}
                  />
                </Field>
              )}
            </AccountForm>
          )}
          {((mode === "register" && !emailVerification) ||
            (mode === "login" && !mfaRequired)) && (
            <div className="portal-google-section">
              <div className="portal-divider">
                <span>{t("Hoặc")}</span>
              </div>
              <button
                type="button"
                className="portal-google-button"
                disabled={mode === "register" && !policyAccepted}
                aria-disabled={
                  !googleAvailable || (mode === "register" && !policyAccepted)
                }
                aria-describedby="google-status"
                onClick={async () => {
                  setGoogleNotice(true);
                  if (
                    !googleAvailable ||
                    inFlight.current ||
                    (mode === "register" && !policyAccepted)
                  )
                    return;
                  if (
                    mode === "login" &&
                    !window.confirm(
                      locale === "vi"
                        ? "Google có thể tạo tài khoản mới. Bạn đã đọc và đồng ý với Chính sách bảo mật chưa?"
                        : "Google may create a new account. Have you read and agreed to the Privacy Policy?",
                    )
                  )
                    return;
                  inFlight.current = true;
                  setGoogleError("");
                  try {
                    const native = Capacitor.isNativePlatform();
                    const result = await api<{ authorization_url: string }>(
                      native
                        ? "/auth/google/start?mobile=true"
                        : "/auth/google/start",
                      "POST",
                      {},
                      true,
                      undefined,
                      undefined,
                      PRIVACY_VERSION,
                    );
                    if (native) {
                      sessionStorage.setItem(
                        "google-transfer-until",
                        String(Date.now() + 300_000),
                      );
                      setShowTransfer(true);
                    }
                    window.location.assign(result.authorization_url);
                  } catch (error) {
                    setGoogleError(
                      error instanceof Error
                        ? error.message
                        : "Không thể bắt đầu Google.",
                    );
                  } finally {
                    inFlight.current = false;
                  }
                }}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.04.97-3.38.97-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6.41 13.93a6 6 0 0 1 0-3.86V7.48H3.07a10 10 0 0 0 0 9.04l3.34-2.59Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.95c1.47 0 2.79.51 3.83 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.48l3.34 2.59C7.2 7.71 9.4 5.95 12 5.95Z"
                  />
                </svg>
                {t("Tiếp tục với Google")}
              </button>
              <p
                id="google-status"
                className={googleNotice ? "portal-google-status" : "sr-only"}
                role="status"
              >
                {googleError ||
                  (!googleAvailable
                    ? t(
                        mode === "register"
                          ? "Đăng ký Google chưa được cấu hình."
                          : "Đăng nhập Google chưa được cấu hình.",
                      )
                    : null)}
              </p>
            </div>
          )}
          {showTransfer && (
            <Modal
              open
              onClose={closeTransfer}
              title={
                locale === "vi"
                  ? "Hoàn tất đăng nhập Google"
                  : "Finish Google sign-in"
              }
              description={
                locale === "vi"
                  ? "Nhập mã 8 chữ số hiển thị trong trình duyệt sau khi chọn tài khoản Google. Phiên đăng nhập có hiệu lực 5 phút."
                  : "Enter the 8-digit code shown in your browser after choosing a Google account. Sign-in expires after 5 minutes."
              }
            >
              <Form
                label={locale === "vi" ? "Tiếp tục" : "Continue"}
                onSubmit={async (form) => {
                  const result = await api<{ next: string }>(
                    "/auth/google/mobile/complete",
                    "POST",
                    { pin: form.get("pin") },
                  );
                  closeTransfer();
                  window.location.assign(result.next);
                }}
              >
                <Field
                  label={
                    locale === "vi" ? "Mã đăng nhập KHub" : "KHub sign-in code"
                  }
                >
                  <input
                    name="pin"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{8}"
                    maxLength={8}
                    required
                  />
                </Field>
              </Form>
            </Modal>
          )}
          {googleResult &&
            googleResult !== "mfa" &&
            googleResult !== "unlinked" && (
              <p className="portal-google-status" role="status">
                {googleResult === "cancelled"
                  ? "Đã hủy xác thực Google. Bạn có thể bắt đầu lại."
                  : googleResult === "expired"
                    ? locale === "vi"
                      ? "Phiên Google đã hết hạn hoặc được mở ở trình duyệt khác. Hãy chọn Tiếp tục với Google để thử lại trong cùng trình duyệt."
                      : "Google sign-in expired or opened in another browser. Choose Continue with Google to try again in this browser."
                    : "Không thể hoàn tất xác thực Google. Hãy bắt đầu lại và kiểm tra cấu hình."}
              </p>
            )}
          {mode === "activate" && (
            <AccountForm
              privacyAccepted={policyAccepted}
              onPrivacyChange={setPolicyAccepted}
              label={t("Kích hoạt và đăng nhập")}
              onSubmit={async (f) => {
                requireMatchingPasswords(f);
                await authenticate("/auth/activate-owner", {
                  token: f.get("token"),
                  password: f.get("password"),
                });
              }}
            >
              <Field label={t("Mã kích hoạt")}>
                <input
                  name="token"
                  required
                  minLength={32}
                  maxLength={128}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={t("Mã do quản trị viên cấp")}
                />
              </Field>
              <PasswordField label={t("Mật khẩu của bạn")} fresh />
              <PasswordField
                label={t("Xác nhận mật khẩu của bạn")}
                name="confirm"
                fresh
              />
              <div className="portal-info">
                <Store size={18} />
                <p>
                  {t(
                    "Tài khoản chủ doanh nghiệp được quản trị viên cấp. Bạn tự đặt mật khẩu khi kích hoạt.",
                  )}
                </p>
              </div>
            </AccountForm>
          )}
          {mode === "forgot" &&
            (recovered ? (
              <div className="portal-success" role="status">
                <CheckCircle2 size={36} />
                <h3>{t("Mật khẩu đã được đổi.")}</h3>
                <p>
                  {t(
                    "Đăng nhập bằng mật khẩu mới. Xác thực hai bước vẫn được giữ nguyên nếu đã bật.",
                  )}
                </p>
                <Link className="portal-primary-link" to={route("/login")}>
                  {t("Quay lại đăng nhập")}
                  <ArrowUpRight size={17} />
                </Link>
              </div>
            ) : !resetChallenge ? (
              <Form
                key="reset-email"
                label="Gửi mã xác thực"
                onSubmit={async (data) => {
                  const result = await api<{ challenge: string }>(
                    "/auth/password-email/start",
                    "POST",
                    { email: data.get("email") },
                    true,
                  );
                  setResetEmail(String(data.get("email") || ""));
                  setResetChallenge(result.challenge);
                  setResetWaitUntil(Date.now() + 60000);
                }}
                formatError={(error) => accountError(error, locale)}
              >
                <Field label="Email">
                  <input
                    name="email"
                    defaultValue={suggestedEmail}
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t("Nhập email" as AuthMessage)}
                  />
                </Field>
              </Form>
            ) : (
              <Form
                key="reset-confirm"
                label={t("Xác nhận")}
                onSubmit={async (data) => {
                  requireMatchingPasswords(data);
                  await api(
                    "/auth/password-email/confirm",
                    "POST",
                    {
                      challenge: resetChallenge,
                      code: data.get("code"),
                      password: data.get("password"),
                    },
                    true,
                  );
                  setRecovered(true);
                }}
                formatError={(error) => accountError(error, locale)}
              >
                <p className="reset-email-tip">
                  Mã 6 số gửi đến <strong>{resetEmail}</strong>. Hạn 5 phút.
                </p>
                <Field label={t("Mã xác thực" as AuthMessage)}>
                  <input
                    name="code"
                    required
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder={t("Nhập mã xác thực" as AuthMessage)}
                    autoComplete="one-time-code"
                  />
                </Field>
                <PasswordField
                  label={t("Mật khẩu mới" as AuthMessage)}
                  fresh
                  showStrength={false}
                />
                <p className="reset-password-hint">
                  Ít nhất 12 ký tự, có chữ, số và ký tự đặc biệt.
                </p>
                <PasswordField
                  label={t("Nhập lại mật khẩu mới" as AuthMessage)}
                  name="confirm"
                  fresh
                />
                {!!resetError && <ErrorBox error={resetError} />}
                <div className="reset-email-actions">
                  <button
                    type="button"
                    className="reset-resend-link"
                    disabled={resending || resetSeconds > 0}
                    onClick={async () => {
                      setResending(true);
                      setResetError(null);
                      try {
                        const result = await api<{ challenge: string }>(
                          "/auth/password-email/start",
                          "POST",
                          { email: resetEmail },
                          true,
                        );
                        setResetChallenge(result.challenge);
                        setResetWaitUntil(Date.now() + 60000);
                      } catch (error) {
                        setResetError(error);
                      } finally {
                        setResending(false);
                      }
                    }}
                  >
                    {resending
                      ? "Đang gửi…"
                      : resetSeconds > 0
                        ? `Gửi lại mã sau ${resetSeconds}s`
                        : "Gửi lại mã"}
                  </button>
                </div>
              </Form>
            ))}
          {mode === "login" && (
            <p className="portal-switch">
              {t("Bạn chưa có tài khoản?")}{" "}
              <Link to={route("/register")}>{t("Đăng ký ngay")}</Link>
            </p>
          )}
          {mode === "register" &&
            !employeeRegistration &&
            !emailVerification && (
              <p className="portal-switch">
                <Link to={route("/register-employee")}>
                  Đăng ký bằng mã mời nhân viên
                </Link>
              </p>
            )}
          {mode === "activate" && (
            <div className="portal-secondary">
              {mode === "activate" ? (
                <Link to={route("/login")}>
                  {t("Đã kích hoạt? Đăng nhập")}
                  <ArrowUpRight size={15} />
                </Link>
              ) : (
                <Link to={route("/activate-owner")}>
                  <Store size={16} /> {t("Kích hoạt chủ doanh nghiệp")}{" "}
                  <ArrowUpRight size={15} />
                </Link>
              )}
            </div>
          )}
        </section>
        {mode === "register" && registeredEmail && (
          <Modal
            open
            title="Email này đã được đăng ký"
            onClose={() => setRegisteredEmail("")}
          >
            <p className="portal-registered-message">
              Hãy đăng nhập bằng <strong>{registeredEmail}</strong> hoặc đặt lại
              mật khẩu để tiếp tục.
            </p>
            <div className="portal-registered-actions">
              <Link
                className="button secondary"
                to={route("/forgot-password")}
                state={{ authEmail: registeredEmail }}
                onClick={() => setRegisteredEmail("")}
              >
                Quên mật khẩu
              </Link>
              <Link
                className="button"
                to={route("/login")}
                state={{ authEmail: registeredEmail }}
                onClick={() => setRegisteredEmail("")}
              >
                Đăng nhập
              </Link>
            </div>
          </Modal>
        )}
      </main>
    </div>
  );
}
