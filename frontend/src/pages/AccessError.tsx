import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CircleAlert, Construction, ShieldAlert, WifiOff } from "lucide-react";
import "./access-error.css";

export function AccessError({
  status = 404,
  signIn = false,
  maintenance = false,
  onRetry,
  retrying = false,
  actions,
}: {
  status?: number;
  signIn?: boolean;
  maintenance?: boolean;
  onRetry?: () => void;
  retrying?: boolean;
  actions?: ReactNode;
}) {
  const inaccessible = status === 401 || status === 403;
  const title = maintenance
    ? "Khub HRM đang bảo trì"
    : signIn
      ? "Chưa thể đăng nhập"
      : status === 404
        ? "Không tìm thấy trang"
        : inaccessible
          ? "Không thể truy cập"
          : status === 0
            ? "Không kết nối được"
            : "Dịch vụ tạm thời không khả dụng";
  const description = maintenance
    ? "Hệ thống đang được bảo trì. Bạn có thể thử lại sau."
    : signIn && status === 404
      ? "Không tìm thấy dịch vụ đăng nhập. Bạn có thể quay lại và thử sau."
      : status === 404
        ? "Đường dẫn có thể đã thay đổi hoặc không còn tồn tại."
        : inaccessible
          ? status === 401
            ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục."
            : "Tài khoản hiện tại chưa có quyền truy cập nội dung này."
          : status === 0
            ? "Kiểm tra kết nối mạng rồi thử lại."
            : "Máy chủ chưa phản hồi như mong đợi. Vui lòng thử lại sau.";
  const Icon = maintenance
    ? Construction
    : inaccessible
      ? ShieldAlert
      : status === 0
        ? WifiOff
        : CircleAlert;
  return (
    <section className="khub-access-error" aria-labelledby="access-error-title">
      <div className="khub-access-error-card">
        <div className="khub-access-error-art" aria-hidden="true">
          <img src="/icons/khub-app.png" alt="" width={96} height={96} />
          <Icon size={30} strokeWidth={1.8} />
        </div>
        <span className="khub-access-error-label">
          {maintenance
            ? "Bảo trì hệ thống"
            : status
              ? `Lỗi ${status}`
              : "Lỗi kết nối"}
        </span>
        <h1 id="access-error-title">{title}</h1>
        <p>{description}</p>
        <div className="khub-access-error-actions">
          {onRetry && (
            <button type="button" disabled={retrying} onClick={onRetry}>
              {signIn
                ? "Quay lại đăng nhập"
                : retrying
                  ? "Đang kiểm tra…"
                  : "Thử lại"}
            </button>
          )}
          {actions}
          {!onRetry && !actions && !maintenance && (
            <Link to="/login" replace>
              Về trang đăng nhập
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
