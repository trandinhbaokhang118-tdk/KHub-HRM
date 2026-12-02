import { WorkforceArt, WorkforceStory } from "./WorkforceStory";
import { useQuery } from "@tanstack/react-query";
import {
  useState,
  cloneElement,
  isValidElement,
  Children,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ArrowUp, ArrowDown, GripVertical, Pencil } from "lucide-react";
import {
  HOMEPAGE_ACCENTS,
  normalizeHomepage,
  SECTION_LABELS,
  type Homepage,
  type SectionId,
} from "./homepage-config";
import "./homepage-builder.css";
import { api } from "../api";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  ShieldCheck,
  UsersRound,
  WalletCards,
} from "lucide-react";

const features = [
  {
    icon: Building2,
    tag: "ĐỘI NGŨ & CƠ SỞ",
    title: "Một nơi cho cả đội ngũ",
    text: "Quản lý nhân viên theo từng cơ sở, từ quán nhỏ đến nhiều điểm kinh doanh.",
    items: [
      "Hồ sơ, kỹ năng và trạng thái nhân viên",
      "Chọn cơ sở trong phạm vi được cấp quyền",
      "Mời nhân viên và phân quyền quản lý",
    ],
  },
  {
    icon: CalendarDays,
    tag: "LỊCH LÀM VIỆC",
    title: "Đúng người, đúng ca",
    text: "Kết nối giờ rảnh, nhu cầu từng vị trí và lịch làm việc trong tuần.",
    items: [
      "Nhân viên đăng ký rảnh và nguyện vọng",
      "Phân công thủ công hoặc tối ưu lịch",
      "Kiểm tra xung đột trước khi công bố",
    ],
  },
  {
    icon: Clock3,
    tag: "CÔNG THỰC TẾ",
    title: "Rõ ràng từng giờ làm",
    text: "Đối chiếu yêu cầu điều chỉnh công trước khi đưa vào kỳ lương.",
    items: [
      "Gửi yêu cầu và lý do điều chỉnh",
      "Theo dõi chờ duyệt, đã duyệt, từ chối",
      "Tách công đã duyệt khỏi giờ phân ca",
    ],
    note: "Chấm công bằng camera, vị trí và thiết bị đang được hoàn thiện.",
  },
  {
    icon: ClipboardCheck,
    tag: "GIAO VIỆC",
    title: "Vào ca là biết việc",
    text: "Từ chuẩn bị mở quán đến kiểm tra cuối ngày, công việc có người phụ trách rõ ràng.",
    items: [
      "Giao checklist kèm hạn hoàn thành",
      "Nhân viên đánh dấu và gửi kiểm tra",
      "Quản lý duyệt hoặc yêu cầu làm lại",
    ],
  },
  {
    icon: WalletCards,
    tag: "LƯƠNG CƠ BẢN",
    title: "Chốt lương có căn cứ",
    text: "Tổng hợp lương theo giờ từ công thực đã duyệt và đơn giá có ngày hiệu lực.",
    items: [
      "Lập nháp, đối chiếu rồi chốt kỳ tháng",
      "Nhân viên xem phiếu lương của mình",
      "Ghi nhận và đối soát khoản đã trả",
    ],
    note: "Ghi nhận thanh toán không thực hiện chuyển khoản. Các chính sách lương nâng cao đang được bổ sung.",
  },
  {
    icon: UsersRound,
    tag: "NGHỈ PHÉP & ĐỔI CA",
    title: "Thay đổi vẫn có người duyệt",
    text: "Xử lý yêu cầu phát sinh trong cùng quy trình, giữ đội ngũ nắm được lịch mới.",
    items: [
      "Theo dõi yêu cầu nghỉ và đổi ca",
      "Kiểm tra điều kiện trước khi phê duyệt",
      "Ghi nhận sự cố và giải trình riêng",
    ],
  },
];

const questions = [
  [
    "KHub phù hợp với mô hình nào?",
    "KHub tập trung quản lý nhân sự cho quán cà phê, trà sữa, nhà hàng, tiệm bánh và mô hình nhiều cơ sở. Phạm vi hiện tại là nhân sự và vận hành ca; chưa bao gồm bán hàng POS, đặt món hay quản lý kho.",
  ],
  [
    "Nhân viên và chủ cơ sở bắt đầu thế nào?",
    "Nhân viên đăng ký bằng mã mời được cấp. Chủ cơ sở đăng ký bằng email và mật khẩu để tạo doanh nghiệp riêng, không cần mã mời; mã kích hoạt do quản trị viên cấp vẫn được hỗ trợ. Nếu đã có tài khoản, chọn Đăng nhập để vào không gian làm việc theo quyền của mình.",
  ],
  [
    "Có hỗ trợ ca qua đêm và đổi ca không?",
    "Hệ thống xử lý thời gian bắt đầu và kết thúc theo ngày, kể cả ca qua đêm. Nhân viên gửi yêu cầu đổi ca; người có quyền duyệt cần kiểm tra điều kiện trước khi áp dụng thay đổi.",
  ],
  [
    "Giờ trên lịch có tự trở thành giờ tính lương không?",
    "Không. Giờ được phân công và công thực tế được duyệt là hai dữ liệu riêng. Lương cơ bản lấy từ công đã duyệt và đơn giá có hiệu lực, sau đó chủ cơ sở kiểm tra và chốt kỳ.",
  ],
  [
    "KHub đã có chấm công khuôn mặt và tự chuyển lương chưa?",
    "Tích hợp camera, vị trí và thiết bị đang được hoàn thiện, chưa nghiệm thu production. Phần thanh toán hiện ghi nhận khoản đã trả để đối soát, không tự chuyển tiền qua ngân hàng.",
  ],
  [
    "Có thể quản lý nhiều cơ sở và phân quyền không?",
    "Chủ cơ sở quản lý các cơ sở thuộc quyền của mình và có thể cấp quyền quản lý tại từng cơ sở. Nhân viên xem công việc trong phạm vi được phép; quyền lương và dữ liệu riêng được kiểm tra riêng.",
  ],
];

type LandingEditor = {
  selected: SectionId | null;
  onSelect: (id: SectionId) => void;
  onMove: (from: SectionId, to: SectionId) => void;
};
function overrideHeading(
  content: ReactNode,
  title: string | undefined,
  tag = "h2",
): ReactNode {
  if (!title) return content;
  let replaced = false;
  function visit(node: ReactNode): ReactNode {
    if (!isValidElement<{ children?: ReactNode }>(node)) return node;
    if (!replaced && node.type === tag) {
      replaced = true;
      return cloneElement(node, {}, title);
    }
    return node.props.children
      ? cloneElement(node, {}, Children.map(node.props.children, visit))
      : node;
  }
  return visit(content);
}
export function LandingProduct({
  homepageOverride,
  editor,
}: { homepageOverride?: Homepage; editor?: LandingEditor } = {}) {
  const [dragging, setDragging] = useState<SectionId | null>(null);
  const settings = useQuery({
    queryKey: ["public", "site-settings"],
    queryFn: () => api<{ homepage: Homepage }>("/public/site-settings"),
    enabled: !homepageOverride,
    retry: false,
    staleTime: 60000,
  });
  const home = normalizeHomepage(homepageOverride || settings.data?.homepage);
  const accent = HOMEPAGE_ACCENTS[home.accent];
  const sections: Record<SectionId, ReactNode> = {
    hero: (
      <section
        className="hrm-hero public-container"
        aria-labelledby="hrm-title"
      >
        <div className="hrm-hero-copy">
          <p className="hrm-kicker">
            <span /> KHUB · NHÂN SỰ CHO F&B
          </p>
          <h1 id="hrm-title">
            {home?.title || (
              <>
                Quản lý nhân sự gọn hơn.
                <br />
                <span>Vận hành quán nhịp nhàng hơn.</span>
              </>
            )}
          </h1>
          <p className="hrm-lead">
            {home?.subtitle ||
              "Từ xếp ca, giao việc đến duyệt công và chốt lương cơ bản. KHub giúp chủ cơ sở và nhân viên theo dõi công việc rõ ràng trong cùng một không gian."}
          </p>
          <div className="public-actions">
            <Link className="public-button public-button-primary" to="/login">
              Đăng nhập KHub <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <a className="hrm-secondary" href="#quy-trinh">
              Khám phá quy trình <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
          <p className="hrm-invitation">
            Có mã mời? <Link to="/register">Đăng ký nhân viên</Link>
          </p>
          <div className="hrm-hero-benefits">
            <span>
              <Check size={16} aria-hidden="true" /> Nhiều cơ sở
            </span>
            <span>
              <Check size={16} aria-hidden="true" /> Phân quyền rõ ràng
            </span>
            <span>
              <Check size={16} aria-hidden="true" /> Dùng trên trình duyệt
            </span>
          </div>
        </div>
        <div className="wf-hero-visual">
          <WorkforceArt
            kind="team"
            label="Minh họa đội ngũ cùng chuẩn bị kế hoạch vận hành quán"
          />
          <div className="wf-hero-caption">
            <span>{home.banner_caption}</span>
            <small className="wf-photo-disclosure">
              Ảnh minh họa tạo bằng AI
            </small>
            <strong>{home.banner_title}</strong>
          </div>
        </div>
      </section>
    ),
    models: (
      <div className="hrm-models">
        <div className="public-container">
          <span>CHO NHỊP LÀM VIỆC CỦA</span>
          <p>
            Quán cà phê <i /> Trà sữa <i /> Nhà hàng <i /> Tiệm bánh <i /> Chuỗi
            cửa hàng
          </p>
        </div>
      </div>
    ),
    strategy: (
      <section
        className="hrm-section public-container wf-strategy"
        aria-labelledby="wf-strategy-title"
      >
        <div>
          <p className="hrm-kicker">CHƯƠNG 01 · BẮT ĐẦU TỪ CHIẾN LƯỢC</p>
          <h2 id="wf-strategy-title">
            Quán có hướng đi.
            <br />
            Đội ngũ có kế hoạch.
          </h2>
          <p>
            Trước khi xếp một ca làm, hãy xác định quán cần những vị trí nào, ai
            có kỹ năng phù hợp và mỗi cơ sở cần bao nhiêu người.
          </p>
          <ul>
            <li>
              <span>01</span>
              <div>
                <h3>Xác định nhu cầu</h3>
                <p>Chuẩn bị nhân sự theo khung ca và từng vị trí phục vụ.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <h3>Phân rõ trách nhiệm</h3>
                <p>Thiết lập đội ngũ, kỹ năng và quyền quản lý ở mỗi cơ sở.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <h3>Nhìn lại để điều chỉnh</h3>
                <p>
                  Đối chiếu phân công, công đã duyệt và kỳ lương để chuẩn bị kế
                  hoạch tiếp theo.
                </p>
              </div>
            </li>
          </ul>
        </div>
        <figure>
          <WorkforceArt
            kind="strategy"
            label="Minh họa người quản lý trao đổi kế hoạch và nhu cầu nhân sự cùng đội ngũ"
          />
          <figcaption>
            Chiến lược nhân sự bắt đầu từ nhu cầu thực tế của quán.
          </figcaption>
        </figure>
      </section>
    ),
    workflow: (
      <section
        id="quy-trinh"
        className="hrm-workflow-band"
        aria-labelledby="hrm-workflow-title"
      >
        <div className="public-container hrm-section">
          <div className="hrm-section-head">
            <p className="hrm-kicker">CHƯƠNG 02 · ĐƯA KẾ HOẠCH VÀO VẬN HÀNH</p>
            <h2 id="hrm-workflow-title">
              Từ ca đầu tiên
              <br />
              đến kỳ lương cuối tháng.
            </h2>
            <p>
              Biết ai làm, làm gì và bước nào cần duyệt. Mọi thay đổi lịch đều
              cần kiểm tra lại điều kiện.
            </p>
          </div>
          <WorkforceStory />
          <div className="hrm-workflow-note">
            <ShieldCheck size={22} aria-hidden="true" />
            <p>
              <strong>Giờ phân ca không phải giờ tính lương.</strong> Chỉ công
              thực tế đã được duyệt mới dùng để lập lương cơ bản. Sự cố và giải
              trình được theo dõi riêng.
            </p>
          </div>
        </div>
      </section>
    ),
    features: (
      <section
        id="tinh-nang"
        className="hrm-section public-container"
        aria-labelledby="hrm-features-title"
      >
        <div className="hrm-section-head">
          <p className="hrm-kicker">CHƯƠNG 03 · CÔNG CỤ CHO TỪNG MẮT XÍCH</p>
          <h2 id="hrm-features-title">
            Mỗi việc một chỗ rõ ràng.
            <br />
            Cả đội ngũ cùng một nhịp.
          </h2>
          <p>
            Những nhóm chức năng thiết yếu cho người quản lý và nhân viên trong
            ngày làm việc.
          </p>
        </div>
        <div className="hrm-feature-grid">
          {features.map(({ icon: Icon, tag, title, text, items, note }) => (
            <article className="hrm-feature" key={tag}>
              <WorkforceArt
                kind={
                  {
                    "ĐỘI NGŨ & CƠ SỞ": "team",
                    "LỊCH LÀM VIỆC": "schedule",
                    "CÔNG THỰC TẾ": "attendance",
                    "GIAO VIỆC": "tasks",
                    "LƯƠNG CƠ BẢN": "payroll",
                    "NGHỈ PHÉP & ĐỔI CA": "availability",
                  }[tag] || "team"
                }
                label={`Minh họa ${title.toLowerCase()}`}
              />
              <div className="hrm-feature-label">
                <span>
                  <Icon size={23} aria-hidden="true" />
                </span>
                <p>{tag}</p>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <ul>
                {items.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {note && <p className="hrm-feature-note">{note}</p>}
            </article>
          ))}
        </div>
      </section>
    ),
    roles: (
      <section
        className="hrm-section public-container hrm-roles"
        aria-labelledby="hrm-roles-title"
      >
        <div>
          <p className="hrm-kicker">ĐÚNG VAI TRÒ · ĐÚNG THÔNG TIN</p>
          <h2 id="hrm-roles-title">
            Chủ quán dễ theo dõi.
            <br />
            Nhân viên dễ thực hiện.
          </h2>
          <p>
            Mỗi người có một lối vào phù hợp, cùng làm việc trên thông tin trong
            phạm vi được cấp quyền.
          </p>
          <Link className="hrm-secondary" to="/help">
            Xem hướng dẫn sử dụng <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="hrm-role-list">
          <article>
            <Building2 aria-hidden="true" />
            <div>
              <h3>Chủ cơ sở & quản lý</h3>
              <p>
                Chọn cơ sở, quản lý đội ngũ, xếp lịch và duyệt công việc theo
                quyền. Chủ cơ sở kiểm tra và chốt kỳ lương.
              </p>
            </div>
          </article>
          <article>
            <UsersRound aria-hidden="true" />
            <div>
              <h3>Nhân viên</h3>
              <p>
                Đăng ký rảnh, xem lịch đã công bố, thực hiện checklist và theo
                dõi yêu cầu, công, phiếu lương cá nhân.
              </p>
            </div>
          </article>
        </div>
      </section>
    ),
    faq: (
      <section
        id="hoi-dap"
        className="hrm-section public-container hrm-faq"
        aria-labelledby="hrm-faq-title"
      >
        <div>
          <p className="hrm-kicker">GIẢI ĐÁP TRƯỚC KHI BẮT ĐẦU</p>
          <h2 id="hrm-faq-title">Bạn muốn biết thêm?</h2>
          <p>
            Những điều cần biết về tài khoản, quy trình và phạm vi hiện tại của
            KHub.
          </p>
        </div>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <ChevronDown size={19} aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    ),
    start: (
      <section
        className="hrm-start public-container"
        aria-labelledby="hrm-start-title"
      >
        <div>
          <p className="hrm-kicker">BẮT ĐẦU CÙNG KHUB</p>
          <h2 id="hrm-start-title">
            Một đội ngũ rõ việc.
            <br />
            Một ngày vận hành nhẹ hơn.
          </h2>
          <p>Đã có tài khoản? Đăng nhập để tiếp tục công việc của bạn.</p>
        </div>
        <div className="hrm-start-actions">
          <Link className="public-button public-button-primary" to="/login">
            Vào không gian làm việc{" "}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <Link to="/activate-owner">
            Kích hoạt tài khoản chủ cơ sở{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to="/contact">
            Trao đổi nhu cầu triển khai{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    ),
  };
  return (
    <div
      className={`hrm-landing homepage-configured${editor ? " homepage-editing" : ""}`}
      style={
        {
          "--site-accent": accent,
          "--home-background": home.background_color,
          "--home-banner": home.banner_color,
          "--home-text": home.text_color,
          "--home-heading-size": `${home.heading_size}px`,
          "--home-body-size": `${home.body_size}px`,
          "--home-font":
            home.font === "serif"
              ? 'Georgia, "Times New Roman", serif'
              : home.font === "sans"
                ? "Arial, Helvetica, sans-serif"
                : 'var(--font-sans, "Segoe UI", sans-serif)',
        } as CSSProperties
      }
    >
      {home.section_order
        .filter((id) => editor || !home.hidden_sections.includes(id))
        .map((id, index) => (
          <div
            key={id}
            data-homepage-section={id}
            className={`homepage-section${editor?.selected === id ? " is-selected" : ""}${home.hidden_sections.includes(id) ? " is-hidden-section" : ""}`}
            onDragOver={editor ? (e) => e.preventDefault() : undefined}
            onDrop={
              editor
                ? (e) => {
                    e.preventDefault();
                    if (dragging && dragging !== id)
                      editor.onMove(dragging, id);
                    setDragging(null);
                  }
                : undefined
            }
          >
            {editor && (
              <div className="homepage-section-tools">
                <button
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    setDragging(id);
                    e.dataTransfer.setData("text/plain", id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => setDragging(null)}
                  aria-label={`Kéo vùng ${SECTION_LABELS[id]}`}
                >
                  <GripVertical size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => editor.onSelect(id)}
                  aria-pressed={editor.selected === id}
                >
                  <Pencil size={15} />
                  {SECTION_LABELS[id]}
                  {home.hidden_sections.includes(id) ? " · Đang ẩn" : ""}
                </button>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() =>
                    editor.onMove(id, home.section_order[index - 1])
                  }
                  aria-label={`Đưa ${SECTION_LABELS[id]} lên`}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  disabled={index === home.section_order.length - 1}
                  onClick={() =>
                    editor.onMove(id, home.section_order[index + 1])
                  }
                  aria-label={`Đưa ${SECTION_LABELS[id]} xuống`}
                >
                  <ArrowDown size={16} />
                </button>
              </div>
            )}
            {overrideHeading(
              sections[id],
              home.section_titles?.[id],
              id === "models" ? "span" : "h2",
            )}
          </div>
        ))}
    </div>
  );
}
