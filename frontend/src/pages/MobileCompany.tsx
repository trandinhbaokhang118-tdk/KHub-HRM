import { useState, type FormEvent } from "react";
import { api, setActiveBranch } from "../api";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  Headphones,
  Home,
  MailOpen,
} from "lucide-react";
import { useLocale } from "../locale";
import { useWorkspace } from "../workspace";
import "./mobile-company.css";

export function MobileCompany({ step }: { step: string }) {
  const { me } = useWorkspace();
  const { locale, setLocale } = useLocale();
  const t = (vi: string, en: string) => (locale === "en" ? en : vi);
  const navigate = useNavigate();
  const [choice, setChoice] = useState("");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [agreed, setAgreed] = useState(false);
  const root = "/employee/account";
  const start = root + "?view=company";
  const join = step === "company-join";
  const create = step === "company-create";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (create && !agreed)) return;
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    setBusy(true);
    setError("");
    try {
      const result = await api<{ id: string; role: "owner" | "employee" }>(
        join ? "/workplaces/join" : "/workplaces/company",
        "POST",
        join
          ? { invitation: value("invitation") }
          : {
              company_name: value("companyName"),
              owner_name: value("ownerName"),
            },
      );
      setActiveBranch(result.id);
      window.location.assign(
        result.role === "owner" ? "/branches" : "/employee",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Vui lòng thử lại.", "Please try again."),
      );
      setBusy(false);
    }
  }
  return (
    <div className="kh-company" lang={locale}>
      <header className={join ? "kh-company-plain" : "kh-company-hero"}>
        <div className="kh-company-bar">
          <Link to={join || create ? start : root + "?view=switch-company"}>
            <ChevronLeft size={19} /> {t("Quay lại", "Back")}
          </Link>
          {join ? (
            <span className="kh-company-tools">
              <Link to="/help" aria-label={t("Hỗ trợ", "Support")}>
                <Headphones size={20} />
              </Link>
              <Link to="/employee" aria-label={t("Trang chủ", "Home")}>
                <Home size={20} />
              </Link>
            </span>
          ) : (
            <div
              className="kh-company-language"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setLanguageOpen(false);
                  event.currentTarget.querySelector("button")?.focus();
                }
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setLanguageOpen(false);
              }}
            >
              <button
                type="button"
                aria-expanded={languageOpen}
                aria-label={t(
                  "Ngôn ngữ ứng dụng: Tiếng Việt",
                  "App language: English",
                )}
                onClick={() => setLanguageOpen(!languageOpen)}
              >
                <span className="kh-company-flag" aria-hidden="true">
                  {t("🇻🇳", "🇺🇸")}
                </span>
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              {languageOpen && (
                <div className="kh-company-language-options">
                  <button
                    type="button"
                    aria-label={t(
                      "Switch to English",
                      "Chuyển sang tiếng Việt",
                    )}
                    onClick={(event) => {
                      const trigger = event.currentTarget
                        .closest(".kh-company-language")
                        ?.querySelector("button");
                      setLocale(locale === "vi" ? "en" : "vi");
                      setLanguageOpen(false);
                      trigger?.focus();
                    }}
                  >
                    <span className="kh-company-flag" aria-hidden="true">
                      {t("🇺🇸", "🇻🇳")}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        {join ? (
          <h1>{t("Thêm công ty", "Add company")}</h1>
        ) : (
          <strong>KHub HRM</strong>
        )}
      </header>
      {join ? (
        <form className="kh-company-body kh-company-join" onSubmit={submit}>
          <div className="kh-company-envelope">
            <MailOpen size={64} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <h2>{t("Gia nhập chi nhánh", "Join a branch")}</h2>
          <p>
            {t("Dùng mã mời cấp cho ", "Use the invitation sent to ")}
            <strong>{me.login}</strong>.
          </p>
          <label className="kh-company-field">
            {t("Mã mời nhân viên", "Employee invitation code")}
            <input
              name="invitation"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={32}
              maxLength={128}
              placeholder={t(
                "Dán mã mời của chi nhánh",
                "Paste the branch invitation code",
              )}
            />
          </label>
          <p className="kh-company-hint">
            {t(
              "Bạn vẫn giữ hồ sơ, lịch làm việc và quyền tại nơi cũ.",
              "Your current profile, shifts and permissions are preserved.",
            )}
          </p>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={busy}>
            {busy
              ? t("Đang xử lý…", "Joining…")
              : t("Gia nhập chi nhánh", "Join branch")}
          </button>
        </form>
      ) : create ? (
        <form className="kh-company-body" onSubmit={submit}>
          <h1>
            {t("Hoàn thiện thông tin công ty", "Complete company details")}
          </h1>
          <label className="kh-company-field kh-company-readonly">
            <span>
              Email <i aria-hidden="true">*</i>
            </span>
            <input readOnly value={me.login || ""} />
          </label>
          <label className="kh-company-field">
            <span>
              {t("Họ tên", "Full name")} <i aria-hidden="true">*</i>
            </span>
            <input
              name="ownerName"
              defaultValue={me.name}
              required
              maxLength={120}
            />
          </label>
          <label className="kh-company-field">
            <span>
              {t("Tên công ty", "Company name")} <i aria-hidden="true">*</i>
            </span>
            <input name="companyName" required maxLength={120} />
          </label>
          <p className="kh-company-hint">
            {t(
              "Chọn tên khác với các công ty bạn đã sở hữu. Mỗi công ty có chi nhánh, nhân viên và lịch làm việc riêng.",
              "Choose a name different from your other companies. Each company has its own branches, staff and shifts.",
            )}
          </p>
          {error && <p role="alert">{error}</p>}
          <label className="kh-company-consent">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              required
            />
            <span>
              {t(
                "Tôi xác nhận tạo công ty bằng tài khoản hiện tại.",
                "Create this company with my current account.",
              )}
            </span>
          </label>
          <button type="submit" disabled={!agreed || busy}>
            {busy
              ? t("Đang tạo…", "Creating…")
              : t("Tạo công ty", "Create company")}
          </button>
        </form>
      ) : (
        <form
          className="kh-company-body"
          onSubmit={(event) => {
            event.preventDefault();
            if (choice) navigate(start + "-" + choice);
          }}
        >
          <h1>{t("Thêm công ty", "Add company")}</h1>
          <p>
            {t(
              "Bạn muốn thêm công ty bằng cách nào?",
              "How would you like to add a company?",
            )}
          </p>
          {[
            [
              "create",
              t("Tạo công ty mới", "Create a company"),
              t(
                "Bạn có thể sở hữu nhiều công ty và vẫn làm nhân viên ở nơi khác.",
                "You can own multiple companies and keep working elsewhere.",
              ),
            ],
            [
              "join",
              t("Gia nhập công ty", "Join a company"),
              t(
                "Nhập mã mời để làm việc thêm tại một chi nhánh.",
                "Enter an invitation code to join another branch.",
              ),
            ],
          ].map(([value, label, detail]) => (
            <label key={value} className="kh-company-choice">
              <span>
                <strong>{label}</strong>
                <small>{detail}</small>
              </span>
              <input
                type="radio"
                name="company-option"
                required
                checked={choice === value}
                onChange={() => setChoice(value)}
              />
            </label>
          ))}
          <button type="submit" disabled={!choice}>
            {t("Tiếp tục", "Continue")}
          </button>
        </form>
      )}
    </div>
  );
}
