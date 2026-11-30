import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";
export type EmailDelivery = { id?: string; status: string; message?: string };
export function EmployeeEmailStatus({ delivery }: { delivery: EmailDelivery }) {
  const { me } = useWorkspace();
  const query = useQuery({
    queryKey: ["employee-email-status", me.branch.id],
    queryFn: () =>
      api<{ configured: boolean; items: { id: string; status: string }[] }>(
        "/employee-records/email-status",
      ),
    enabled: !!delivery.id,
    refetchInterval: 5000,
  });
  const status =
    query.data?.items?.find((row) => row.id === delivery.id)?.status ||
    delivery.status;
  const labels: Record<string, string> = {
    queued:
      "Email đang chờ gửi. Worker sẽ gửi hướng dẫn đăng ký khi xử lý hàng đợi.",
    blocked: "Email chưa gửi: cần hoàn tất cấu hình SMTP/mật khẩu ứng dụng.",
    sent: "Đã gửi email tới máy chủ thư. Nhân viên kiểm tra Hộp thư đến và thư rác.",
    failed:
      "Gửi email thất bại sau các lần thử. Có thể cấp lại mã mời để gửi lại.",
    cancelled: "Lời mời đã hết hiệu lực hoặc được thay bằng mã mới.",
    unavailable: delivery.message || "Chưa thể xếp hàng gửi email.",
  };
  return (
    <p className={`employee-email-status is-${status}`} role="status">
      {labels[status] || delivery.message || status}
      {query.error && " Không tải được trạng thái mới; thử tải lại trang."}
    </p>
  );
}
