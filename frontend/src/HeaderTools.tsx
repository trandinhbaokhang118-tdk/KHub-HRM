import { KnowledgeSupportButton } from "./KnowledgeAssistant";
import { HeaderMessages } from "./HeaderMessages";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ListChecks } from "lucide-react";
import { FunctionSearch } from "./FunctionSearch";
import { Modal } from "./components";
import { catalogLinks } from "./catalog-links";
import { payrollPolicyLinks } from "./payroll-policy-links";
import { routeAllowed } from "./access";
import { useWorkspace } from "./workspace";

const setupSteps = [
  {
    title: "Thêm nhân viên",
    text: "Vào Nhân viên để thêm hồ sơ, bộ phận và vị trí làm việc.",
    path: "/employees",
  },
  {
    title: "Xếp lịch làm việc",
    text: "Tạo ca, phân công, kiểm tra các ràng buộc rồi công bố lịch làm việc.",
    path: "/schedule",
  },
  {
    title: "Quản lý chấm công",
    text: "Kiểm tra dữ liệu chấm công và duyệt giờ thực tế trước khi dùng tính lương.",
    path: "/attendance",
  },
  {
    title: "Xem hướng dẫn chấm công",
    text: "Nhân viên mở trang chấm công, chọn đúng chi nhánh và làm theo phương thức đã cấu hình. Nếu thiếu dữ liệu hoặc chấm công sai, gửi yêu cầu điều chỉnh để quản lý xét duyệt. Hiện chưa có video hướng dẫn.",
    path: "/attendance",
  },
];
function readProgress(key: string): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (i): i is number => Number.isInteger(i) && i >= 0 && i < 4,
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}
export function HeaderTools() {
  const { me } = useWorkspace();
  const nav = useNavigate();
  const progressKey = `khub-setup-v1:${me.id}:${me.branch.id}`;
  const [progress, setProgress] = useState(() => ({
    key: progressKey,
    done: readProgress(progressKey),
  }));
  const done =
    progress.key === progressKey ? progress.done : readProgress(progressKey);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [saveError, setSaveError] = useState(false);
  function markViewed(index: number) {
    const next = [...new Set([...done, index])];
    try {
      localStorage.setItem(progressKey, JSON.stringify(next));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
    setProgress({ key: progressKey, done: next });
    setActiveStep(null);
    if (next.length === 4) setPanel(null);
  }
  const [panel, setPanel] = useState<"search" | "setup" | "support" | null>(
    null,
  );
  useEffect(() => {
    const openSetup = () => {
      setActiveStep(null);
      setPanel("setup");
    };
    window.addEventListener("khub:open-setup", openSetup);
    const openSupport = () => setPanel("support");
    window.addEventListener("khub:open-support", openSupport);
    const handle = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPanel("search");
      }
    };
    document.addEventListener("keydown", handle);
    return () => {
      document.removeEventListener("keydown", handle);
      window.removeEventListener("khub:open-setup", openSetup);
      window.removeEventListener("khub:open-support", openSupport);
    };
  }, []);
  const links = [
    ...new Map(
      [
        { path: "/app", label: "Tổng quan" },
        { path: "/employees", label: "Nhân viên" },
        { path: "/approvals", label: "Yêu cầu chờ duyệt" },
        { path: "/schedule", label: "Lịch làm việc" },
        { path: "/attendance", label: "Bảng chấm công" },
        { path: "/tasks", label: "Công việc" },
        { path: "/payroll", label: "Bảng lương" },
        { path: "/payroll/company", label: "Bảng lương theo công ty" },
        { path: "/payroll/outstanding", label: "Lương còn phải trả" },
        { path: "/payroll/credits", label: "Phiếu cộng tiền" },
        { path: "/payroll/deductions", label: "Phiếu trừ tiền" },
        { path: "/payroll/kpi", label: "Đánh giá KPI" },
        { path: "/payroll/performance", label: "Thưởng hiệu suất" },
        { path: "/account/security", label: "Bảo mật tài khoản" },
        { path: "/settings/wifi", label: "WiFi chấm công" },
        ...catalogLinks,
        ...payrollPolicyLinks,
      ]
        .filter((link) => routeAllowed(me, link.path))
        .map((link) => [link.path, link]),
    ).values(),
  ];
  return (
    <>
      <button
        className="header-function-search"
        aria-label="Tìm kiếm chức năng"
        onClick={() => setPanel("search")}
      >
        <Search size={16} />
        <span>Tìm kiếm chức năng</span>
        <kbd>Ctrl+K</kbd>
      </button>
      <div className="header-utility-actions">
        {done.length === 4 ? (
          <button
            className="header-pricing"
            onClick={() => nav(`/branches/${me.branch.id}/subscription`)}
          >
            Bảng giá
          </button>
        ) : (
          <button
            className="header-setup"
            aria-label="Hướng dẫn thiết lập"
            onClick={() => {
              setActiveStep(null);
              setPanel("setup");
            }}
          >
            <ListChecks size={17} />
            <span>Hướng dẫn thiết lập</span>
            <b className="header-setup-count">{done.length}/4</b>
          </button>
        )}
        <KnowledgeSupportButton />
        <HeaderMessages />
      </div>
      {panel === "search" && (
        <FunctionSearch
          links={links}
          onClose={() => setPanel(null)}
          onChoose={(path) => {
            setPanel(null);
            nav(path);
          }}
        />
      )}
      {panel && panel !== "search" && (
        <Modal
          open
          title={panel === "setup" ? "Hướng dẫn thiết lập" : "Hỗ trợ KHub"}
          onClose={() => setPanel(null)}
        >
          {panel === "setup" ? (
            <>
              <p>Thiết lập tiếp theo · Đã xem {done.length}/4 mục</p>
              <ol className="header-setup-steps">
                {setupSteps.map((step, index) => (
                  <li key={step.title}>
                    <button
                      className={done.includes(index) ? "is-complete" : ""}
                      onClick={() => setActiveStep(index)}
                      aria-expanded={activeStep === index}
                    >
                      <b>{done.includes(index) ? "✓" : index + 1}</b>
                      <span>{step.title}</span>
                      <span aria-hidden="true">›</span>
                    </button>
                    {activeStep === index && (
                      <div className="header-setup-detail">
                        <p>{step.text}</p>
                        {routeAllowed(me, step.path) && (
                          <Link to={step.path} onClick={() => setPanel(null)}>
                            Mở trang chức năng
                          </Link>
                        )}
                        <button onClick={() => markViewed(index)}>
                          Đã xem hướng dẫn
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              <p className="muted">
                Tiến độ đọc hướng dẫn được lưu trên trình duyệt này; không xác
                nhận dữ liệu thiết lập đã hoàn tất.
              </p>
              {saveError && (
                <p role="alert">
                  Chưa lưu được tiến độ trên trình duyệt. Tiến độ chỉ giữ trong
                  phiên hiện tại.
                </p>
              )}
            </>
          ) : (
            <>
              <p>
                Chọn Hướng dẫn thiết lập để bắt đầu cấu hình chi nhánh. Với vấn
                đề đăng nhập hoặc thiết bị, xem Bảo mật tài khoản.
              </p>
              <Link to="/account/security" onClick={() => setPanel(null)}>
                Mở bảo mật tài khoản
              </Link>
              {me.role === "owner" && (
                <p>
                  <Link to="/project-knowledge" onClick={() => setPanel(null)}>
                    Hỏi đáp tài liệu KHub
                  </Link>
                </p>
              )}
              <p className="muted">
                Chưa kết nối tổng đài hoặc trò chuyện trực tuyến trong bản KHub
                này.
              </p>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
