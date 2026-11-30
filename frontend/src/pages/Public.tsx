import { BrandLogo } from "../Brand";
import { MobileInstallCard } from "../MobileApp";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCheck2,
  LifeBuoy,
  Menu,
  MessageSquareText,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import { LandingProduct } from "./LandingProduct";
import "../public-experience.css";
import "../landing-product.css";


type PublicKind = "landing" | "contact" | "about" | "help";

function PublicShell({
  page,
  children,
}: {
  page: PublicKind;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const navId = useId();
  const menuToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      menuToggle.current?.focus();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);
  return (
    <div className="public-site">
      <a className="public-skip" href="#public-main">
        Đến nội dung chính
      </a>
      <header className="public-header">
        <Link
          className="public-brand"
          to="/quan-ly-nhan-su-khub"
          aria-label="KHub — trang giới thiệu"
        >
          <BrandLogo />
        </Link>
        <button
          ref={menuToggle}
          className="public-menu-toggle"
          aria-expanded={open}
          aria-controls={navId}
          aria-label={open ? "Đóng điều hướng" : "Mở điều hướng"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id={navId}
          className={`public-nav ${open ? "is-open" : ""}`}
          aria-label="Điều hướng công khai"
        >
          {page === "landing" && (
            <>
              <a href="#tinh-nang" onClick={() => setOpen(false)}>Tính năng</a>
              <a href="#quy-trinh" onClick={() => setOpen(false)}>Quy trình</a>
              <a href="#hoi-dap" onClick={() => setOpen(false)}>Hỏi đáp</a>
            </>
          )}
          {(
            [
              ...(page !== "landing" ? [["landing", "/quan-ly-nhan-su-khub", "Khám phá"] as const] : []),
              ...(page !== "landing" ? [["about", "/about", "Về KHub"] as const] : []),
              ...(page !== "landing" ? [["help", "/help", "Hướng dẫn"] as const] : []),
              ["contact", "/contact", "Liên hệ"],
            ] as const
          ).map(([key, to, label]) => (
            <Link
              key={key}
              to={to}
              aria-current={page === key ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
          <Link className="public-nav-login" to="/login">
            Đăng nhập <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </nav>
      </header>
      <main id="public-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="public-footer">
        <div>
          <Link className="public-footer-brand" aria-label="KHub — trang chủ" to="/quan-ly-nhan-su-khub">
            <BrandLogo compact />
          </Link>
          <p>
            Mỗi người một vai trò.
            <br />
            Cùng nhau giữ nhịp vận hành.
          </p>
        </div>
        <nav aria-label="Liên kết cuối trang">
          <Link to="/about">Về sản phẩm</Link>
          <Link to="/help">Hướng dẫn tài khoản</Link>
          <Link to="/contact">Liên hệ</Link>
          <Link to="/forgot-password">Khôi phục mật khẩu</Link>
        </nav>
        <small>
          Hệ thống quản lý nhân viên cho cơ sở đồ ăn & thức uống.
          <br />
          Dự án khóa luận đang được hoàn thiện và kiểm chứng.
        </small>
      </footer>
    </div>
  );
}

function Contact() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim(),
      email = String(data.get("email") || "").trim(),
      content = String(data.get("content") || "").trim();
    if (!name || !email || !content) {
      setError("Vui lòng điền tên, email và nội dung cần trao đổi.");
      return;
    }
    setError("");
    setCopied(false);
    setDraft(
      `YÊU CẦU TRAO ĐỔI — KHUB\n\nNgười liên hệ: ${name}\nEmail: ${email}\nCơ sở: ${String(data.get("business") || "").trim() || "Chưa cung cấp"}\nChủ đề: ${String(data.get("topic"))}\n\n${content}\n`,
    );
    setMessage("Bản nháp đã sẵn sàng. Chưa gửi đến đội ngũ hỗ trợ.");
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([draft], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "khub-yeu-cau-lien-he.txt";
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(
      "Đã yêu cầu trình duyệt tải bản nháp. Yêu cầu liên hệ chưa được gửi.",
    );
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setMessage(
        "Đã sao chép bản nháp. Bạn có thể gửi qua kênh liên hệ được cung cấp khi bàn giao.",
      );
    } catch {
      setError(
        "Trình duyệt không cho phép sao chép. Vui lòng tải bản nháp thay thế.",
      );
    }
  }
  return (
    <section className="public-section public-container public-contact">
      <div className="public-contact-copy">
        <p className="public-eyebrow">CÙNG NHAU BẮT ĐẦU</p>
        <h1>
          Chuyện của quán.
          <br />
          <em>Chúng tôi lắng nghe.</em>
        </h1>
        <p>
          Chuẩn bị nội dung về nhu cầu quản lý, triển khai cơ sở hoặc vấn đề bạn
          đang gặp.
        </p>
        <div className="public-contact-note">
          <MessageSquareText size={25} aria-hidden="true" />
          <div>
            <h2>Trao đổi rõ từ bước đầu</h2>
            <p>
              Form này tạo bản nháp trên thiết bị của bạn. Dịch vụ nhận liên hệ
              chưa được cấu hình, vì vậy không có email hoặc yêu cầu nào được
              gửi tự động.
            </p>
          </div>
        </div>
        <Link className="public-text-link" to="/help">
          Cần hỗ trợ tài khoản? <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <form className="public-contact-form" onSubmit={prepare}>
        <h2>Bạn muốn trao đổi điều gì?</h2>
        <p className="public-form-description">
          Các trường có dấu * là bắt buộc. Không nhập mật khẩu, API key hoặc dữ
          liệu nhân viên.
        </p>
        <label htmlFor="public-contact-name">
          Tên của bạn *
          <input
            id="public-contact-name"
            name="name"
            required
            maxLength={100}
            autoComplete="name"
          />
        </label>
        <label htmlFor="public-contact-email">
          Email liên hệ *
          <input
            id="public-contact-email"
            name="email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
          />
        </label>
        <label htmlFor="public-contact-business">
          Tên doanh nghiệp / cơ sở
          <input
            id="public-contact-business"
            name="business"
            maxLength={150}
            autoComplete="organization"
          />
        </label>
        <label htmlFor="public-contact-topic">
          Chủ đề
          <select id="public-contact-topic" name="topic">
            <option>Triển khai cho cơ sở</option>
            <option>Hỗ trợ tài khoản</option>
            <option>Góp ý sản phẩm</option>
            <option>Trao đổi khác</option>
          </select>
        </label>
        <label htmlFor="public-contact-content">
          Nội dung *
          <textarea
            id="public-contact-content"
            name="content"
            required
            maxLength={3000}
            rows={5}
            placeholder="Mô tả nhu cầu hoặc vấn đề cần hỗ trợ…"
          />
        </label>
        {error && (
          <p className="public-error" role="alert">
            {error}
          </p>
        )}
        <button className="public-button public-button-primary" type="submit">
          Tạo bản nháp liên hệ <FileCheck2 size={18} aria-hidden="true" />
        </button>
        {message && (
          <p className="public-success" role="status">
            {message}
          </p>
        )}
        {draft && (
          <div className="public-draft-actions">
            <button
              type="button"
              className="public-button public-button-outline"
              onClick={download}
            >
              <Download size={17} aria-hidden="true" /> Tải bản nháp
            </button>
            <button
              type="button"
              className="public-button public-button-outline"
              onClick={copy}
            >
              {copied ? (
                <Check size={17} aria-hidden="true" />
              ) : (
                <Copy size={17} aria-hidden="true" />
              )}
              {copied ? "Đã sao chép" : "Sao chép"}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

function About() {
  return (
    <>
      <section className="public-page-intro public-container">
        <p className="public-eyebrow">VỀ KHUB</p>
        <h1>
          Đằng sau mỗi ca làm,
          <br />
          <em>là một đội ngũ.</em>
        </h1>
        <p>
          KHub được xây dựng cho việc quản lý nhân viên ở các cơ sở đồ ăn và
          thức uống. Một nơi để chủ cơ sở, quản lý và nhân viên cùng theo dõi
          công việc rõ ràng.
        </p>
      </section>
      <section className="public-about-grid public-container">
        <article className="public-about-statement">
          <span className="public-eyebrow">ĐỊNH HƯỚNG SẢN PHẨM</span>
          <h2>
            Thực tế mỗi ngày.
            <br />
            Rõ ràng từng quyết định.
          </h2>
          <p>
            Không chỉ xếp lịch đẹp. Lịch cần hợp lệ, người thao tác cần đúng
            quyền và thay đổi cần có lịch sử.
          </p>
          <p>
            Sản phẩm là một phần của khóa luận “Thiết kế và xây dựng hệ thống
            quản lý nhân viên cho các cơ sở kinh doanh đồ ăn – thức uống”.
          </p>
        </article>
        <div className="public-principles">
          <article>
            <ShieldCheck aria-hidden="true" />
            <div>
              <h3>Quyền hạn có phạm vi</h3>
              <p>
                Nhân viên theo dõi công việc của mình. Chủ quản lý doanh nghiệp
                và cơ sở. Quản trị viên phụ trách quản trị hệ thống.
              </p>
            </div>
          </article>
          <article>
            <CalendarDays aria-hidden="true" />
            <div>
              <h3>Lịch được kiểm tra trước khi công bố</h3>
              <p>
                Khả năng làm việc, kỹ năng, thời gian nghỉ và xung đột là điều
                kiện kiểm tra khi phân công.
              </p>
            </div>
          </article>
          <article>
            <FileCheck2 aria-hidden="true" />
            <div>
              <h3>Thông tin có căn cứ</h3>
              <p>
                Giờ phân công và công thực được duyệt hiển thị riêng. Không dùng
                số giờ phân ca để tự động xem là giờ tính lương.
              </p>
            </div>
          </article>
        </div>
      </section>
      <section className="public-scope-note public-container">
        <h2>Phạm vi hiện tại</h2>
        <p>
          Tập trung quản lý nhân viên, nhiều cơ sở, lịch làm việc, nghỉ phép,
          giao việc và lương cơ bản từ công đã duyệt. Chấm công camera / vị trí
          / thiết bị và các tích hợp production vẫn đang được hoàn thiện. Đặt
          món và POS chưa thuộc bản triển khai hiện tại.
        </p>
        <Link className="public-text-link" to="/contact">
          Trao đổi về nhu cầu của bạn{" "}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </>
  );
}

const faqs = [
  [
    "Tôi là nhân viên mới, đăng ký thế nào?",
    "Bạn cần mã mời nhân viên do người quản lý cấp. Tại trang đăng ký nhân viên, điền thông tin và mã mời. Mã mời quyết định cơ sở của bạn; bạn không tự chọn quyền chủ cơ sở hoặc quản trị viên.",
  ],
  [
    "Chủ doanh nghiệp nhận tài khoản bằng cách nào?",
    "Chủ cơ sở đăng ký bằng email và mật khẩu, không cần mã mời. Tài khoản mới có doanh nghiệp riêng và khai báo chi nhánh trước khi thiết lập chấm công. Mã kích hoạt do quản trị viên cấp vẫn dùng ở trang kích hoạt.",
  ],
  [
    "Tôi quên mật khẩu, phải làm gì?",
    "Liên hệ chủ cơ sở để được cấp mã khôi phục nếu bạn là nhân viên. Chủ doanh nghiệp liên hệ quản trị viên. Nhập mã và mật khẩu mới tại trang khôi phục; mã có thời hạn và chỉ được dùng một lần.",
  ],
  [
    "Mã QR đăng ký có dùng để chấm công không?",
    "Không. QR hiện tại dẫn tới đăng ký lịch làm việc của cơ sở và kỳ lịch tương ứng. QR không tự cấp quyền truy cập cơ sở và không xác nhận thời gian làm thực tế.",
  ],
  [
    "Giờ trong lịch có được dùng tính lương không?",
    "Giờ phân công chỉ cho biết lịch dự kiến. Phần lương cơ bản dùng công thực đã được duyệt độc lập, với đơn giá có ngày hiệu lực; các thành phần lương mở rộng đang được bổ sung.",
  ],
];
function Help() {
  return (
    <>
      <section className="public-page-intro public-container">
        <p className="public-eyebrow">BẮT ĐẦU THẬT RÕ RÀNG</p>
        <h1>
          Mỗi bước,
          <br />
          <em>đều có hướng dẫn.</em>
        </h1>
        <p>
          Chọn đúng lối vào cho vai trò của bạn. Không cần tự tạo quyền quản lý
          hoặc chọn cơ sở khi đăng ký.
        </p>
      </section>
      <section className="public-help-cards public-container">
        <article>
          <UsersRound aria-hidden="true" />
          <h2>Tôi là nhân viên</h2>
          <p>Chuẩn bị mã mời được quản lý cấp để đăng ký tài khoản.</p>
          <Link className="public-text-link" to="/register-employee">
            Đăng ký với mã mời <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </article>
        <article>
          <Building2 aria-hidden="true" />
          <h2>Tôi là chủ doanh nghiệp</h2>
          <p>Đăng ký email và mật khẩu để tạo doanh nghiệp và chi nhánh riêng.</p>
          <Link className="public-text-link" to="/register">
            Đăng ký chủ cơ sở <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </article>
        <article>
          <LifeBuoy aria-hidden="true" />
          <h2>Tôi cần khôi phục</h2>
          <p>Xin mã khôi phục từ người có thẩm quyền và tạo mật khẩu mới.</p>
          <Link className="public-text-link" to="/forgot-password">
            Khôi phục mật khẩu <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </article>
      </section>
      <div className="public-container"><MobileInstallCard /></div>
      <section className="public-faq public-container">
        <div>
          <p className="public-eyebrow">CÂU HỎI THƯỜNG GẶP</p>
          <h2>
            Những điều cần biết
            <br />
            trước ca đầu tiên.
          </h2>
        </div>
        <div>
          {faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

export function PublicPage({ page = "landing" }: { page?: PublicKind }) {
  return (
    <PublicShell page={page}>
      {page === "landing" ? (
        <LandingProduct />
      ) : page === "contact" ? (
        <Contact />
      ) : page === "about" ? (
        <About />
      ) : (
        <Help />
      )}
    </PublicShell>
  );
}
