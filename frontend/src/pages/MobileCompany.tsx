import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  Headphones,
  Home,
  MailOpen,
} from "lucide-react";
import { stageCompanyInvitation } from "../registration-link";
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
  const [sector, setSector] = useState("");
  const [agreed, setAgreed] = useState(false);
  const root = "/employee/account";
  const start = root + "?view=company";
  const join = step === "company-join";
  const create = step === "company-create";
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
        <form
          className="kh-company-body kh-company-join"
          onSubmit={(event) => {
            event.preventDefault();
            const invitation = String(
              new FormData(event.currentTarget).get("invitation"),
            ).trim();
            stageCompanyInvitation(invitation);
            navigate("/register-employee", { state: { companyFlow: true } });
          }}
        >
          <div className="kh-company-envelope">
            <MailOpen size={74} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <h2>{t("Nhập mã mời mới", "Enter an invitation code")}</h2>
          <p>
            {t(
              "Mã mời được quản lý hoặc chủ cơ sở gửi về email của bạn.",
              "Your manager or company owner sends the invitation code to your email.",
            )}
          </p>
          <input
            name="invitation"
            aria-label={t("Mã lời mời", "Invitation code")}
            placeholder={t("Mã lời mời *", "Invitation code *")}
            required
            minLength={32}
            maxLength={128}
            pattern={String.raw`[A-Za-z0-9_\-]+`}
            autoComplete="off"
          />
          <button type="submit">{t("Xác nhận", "Confirm")}</button>
        </form>
      ) : create ? (
        <form
          className="kh-company-body"
          onSubmit={(event) => {
            event.preventDefault();
            if (!agreed) return;
            const data = new FormData(event.currentTarget);
            navigate("/register", {
              state: {
                companyFlow: true,
                referralCode: String(data.get("referralCode") || "").trim(),
                companyName: String(data.get("companyName")).trim(),
                ownerName: String(data.get("ownerName")).trim(),
              },
            });
          }}
        >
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
          <input
            type="tel"
            aria-label={t("Số điện thoại", "Phone number")}
            placeholder={t("Số điện thoại", "Phone number")}
            disabled
          />
          <input
            name="companyName"
            aria-label={t("Tên công ty / thương hiệu", "Company or brand name")}
            placeholder={t(
              "Tên công ty / thương hiệu *",
              "Company or brand name *",
            )}
            required
            maxLength={120}
          />
          <select
            aria-label={t("Lĩnh vực", "Industry")}
            value={sector}
            onChange={(event) => setSector(event.target.value)}
          >
            <option value="">
              {t("Chọn lĩnh vực *", "Select an industry *")}
            </option>
            <option value="fb">
              {t("Ẩm thực và đồ uống", "Food and beverage")}
            </option>
            <option value="retail">{t("Bán lẻ", "Retail")}</option>
            <option value="services">{t("Dịch vụ", "Services")}</option>
            <option value="other">{t("Khác", "Other")}</option>
          </select>
          <select
            key={sector}
            aria-label={t("Mô hình kinh doanh", "Business model")}
            disabled={!sector}
            defaultValue=""
          >
            <option value="">
              {t("Chọn mô hình kinh doanh *", "Select a business model *")}
            </option>
            <option value="single">{t("Một cơ sở", "Single location")}</option>
            <option value="chain">
              {t("Chuỗi cơ sở", "Multiple locations")}
            </option>
          </select>
          <input
            aria-label={t("Mã công ty", "Company code")}
            placeholder={t("Mã công ty (nếu có)", "Company code (optional)")}
            disabled
          />
          <p className="kh-company-hint">
            {t(
              "KHub hiện lưu tên người đăng ký và tên công ty. Các trường bổ sung và đồng bộ theo mã chưa được hỗ trợ.",
              "KHub currently saves the owner and company names. Additional fields and code-based syncing are unavailable.",
            )}
          </p>
          <input
            aria-label={t("Mã giới thiệu", "Referral code")}
            placeholder={t("Mã giới thiệu", "Referral code")}
            name="referralCode"
            maxLength={12}
          />
          <p className="kh-company-field-help">
            {t(
              "Nhập mã của người giới thiệu nếu có.",
              "Enter a referral code if you have one.",
            )}
          </p>
          <label className="kh-company-consent">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              required
            />
            <span>
              {t(
                "Tôi đồng ý tiếp tục đăng ký tài khoản chủ cơ sở.",
                "I agree to continue registering a company owner account.",
              )}
            </span>
          </label>
          <button type="submit" disabled={!agreed}>
            {t("Tiếp tục", "Continue")}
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
                "Thiết lập công ty của bạn để bắt đầu quản lý.",
                "Set up your company to start managing your workplace.",
              ),
            ],
            [
              "join",
              t("Gia nhập công ty", "Join a company"),
              t(
                "Dùng mã lời mời do cơ sở gửi để đăng ký tài khoản nhân viên.",
                "Use an invitation code from your workplace to register an employee account.",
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
