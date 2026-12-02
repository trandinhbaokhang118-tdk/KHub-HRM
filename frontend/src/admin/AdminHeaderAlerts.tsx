import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  RefreshCw,
  WifiOff,
  ShieldAlert,
  CheckCircle2,
} from "lucide-react";
import { api } from "../api";
import { Modal } from "../components";
import "./admin-header-alerts.css";
type Backup = {
  id: string;
  status: string;
  created_at: string;
  error_code: string | null;
  archive_checked: boolean;
};
export function AdminHeaderAlerts({ mfaPaused }: { mfaPaused: boolean }) {
  const [open, setOpen] = useState(false);
  const health = useQuery({
    queryKey: ["admin-header-health"],
    queryFn: () =>
      api<{ database: { status: string }; generated_at: string }>(
        "/admin/operations",
      ),
    refetchInterval: 30000,
    retry: false,
  });
  const backups = useQuery({
    queryKey: ["admin-backups"],
    queryFn: () =>
      api<{ provider: { configured: boolean }; items: Backup[] }>(
        "/admin/backups",
      ),
    refetchInterval: 30000,
    retry: false,
  });
  const latest = backups.data?.items[0];
  const alerts: { title: string; text: string; tone: string }[] = [];
  if (health.error)
    alerts.push({
      title: "Không kiểm tra được dữ liệu",
      text: health.error.message,
      tone: "danger",
    });
  if (backups.error)
    alerts.push({
      title: "Không tải được trạng thái backup",
      text: backups.error.message,
      tone: "danger",
    });
  if (latest?.status === "failed")
    alerts.push({
      title: "Lần backup gần nhất thất bại",
      text: `Mã lỗi: ${latest.error_code || "chưa xác định"}. Cần kiểm tra dịch vụ và thử lại có xác nhận.`,
      tone: "danger",
    });
  if (backups.data && !backups.data.provider.configured)
    alerts.push({
      title: "Dịch vụ backup chưa sẵn sàng",
      text: "Chưa có cấu hình provider và khóa mã hóa hợp lệ trên máy chủ.",
      tone: "warning",
    });
  if (backups.data && !backups.data.items.length)
    alerts.push({
      title: "Chưa có tác vụ backup được ghi nhận",
      text: "Chưa có bản sao được tạo và kiểm tra qua dịch vụ quản trị.",
      tone: "warning",
    });
  if (mfaPaused)
    alerts.push({
      title: "MFA đang tạm tắt ở local",
      text: "Theo cấu hình phát triển hiện tại. Phiên này chưa được coi là đã xác thực hai bước.",
      tone: "warning",
    });
  const checking = health.isFetching || backups.isFetching;
  function refresh() {
    void health.refetch();
    void backups.refetch();
  }
  return (
    <>
      <span className={`aha-state ${health.error ? "is-error" : ""}`}>
        <span />
        {health.isPending
          ? "Đang kiểm tra"
          : health.error
            ? "Cần kiểm tra kết nối"
            : "Dữ liệu đã kết nối"}
      </span>
      <button
        className="aha-button"
        aria-label="Kiểm tra lại trạng thái hệ thống"
        title="Kiểm tra lại trạng thái hệ thống"
        disabled={checking}
        onClick={refresh}
      >
        <RefreshCw size={18} className={checking ? "aha-spin" : ""} />
      </button>
      <button
        className={`aha-button aha-alert ${alerts.length ? "has-alerts" : ""}`}
        aria-label={`Cảnh báo vận hành: ${alerts.length} mục cần chú ý`}
        onClick={() => setOpen(true)}
      >
        <Bell size={19} />
        {alerts.length > 0 && <b>{alerts.length}</b>}
      </button>
      {open && (
        <Modal open title="Cảnh báo vận hành" onClose={() => setOpen(false)}>
          <div className="aha-panel">
            <p>
              Kiểm tra lại mỗi 30 giây khi ứng dụng đang mở. Chỉ báo các tín
              hiệu có nguồn; chưa có giám sát sự cố ngoài ứng dụng.
            </p>
            {alerts.map((a) => (
              <article key={a.title} className={a.tone}>
                <ShieldAlert size={20} />
                <div>
                  <strong>{a.title}</strong>
                  <p>{a.text}</p>
                </div>
              </article>
            ))}
            {!alerts.length && (
              <article>
                <CheckCircle2 size={20} />
                <div>
                  <strong>
                    Chưa phát hiện cảnh báo từ các nguồn đang theo dõi
                  </strong>
                  <p>Không thay thế giám sát toàn bộ hệ thống.</p>
                </div>
              </article>
            )}
            {latest && ["running", "queued"].includes(latest.status) && (
              <article>
                <RefreshCw size={20} />
                <div>
                  <strong>Backup đang xử lý</strong>
                  <p>Tác vụ {latest.id} chưa hoàn tất.</p>
                </div>
              </article>
            )}
            <p>
              {health.data?.generated_at
                ? `Kiểm tra dữ liệu lúc ${new Date(health.data.generated_at).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`
                : "Chưa có lần kiểm tra dữ liệu thành công."}
            </p>
            <button className="ac-button" disabled={checking} onClick={refresh}>
              {health.error ? <WifiOff size={16} /> : <RefreshCw size={16} />}{" "}
              Kiểm tra lại ngay
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
