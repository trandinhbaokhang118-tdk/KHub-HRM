import type { Approval } from "../types";
import { date, clock } from "../time";
import { Link } from "react-router-dom";
import { intervalText } from "./approval-detail-utils";
export function ApprovalDetails({ item }: { item: Approval }) {
  const pair = (label: string, value: string) => (
    <div>
      <dt>{label}</dt>
      <dd>{value || "Không có"}</dd>
    </div>
  );
  return (
    <section
      className="approval-request-details"
      aria-label="Thông tin yêu cầu"
    >
      <dl>
        {pair("Nhân viên yêu cầu", item.name)}
        {item.kind === "outside" && (
          <>
            {pair("Thời gian ra ngoài", intervalText(item.start_at, item.end_at))}
            {pair("Lý do", item.reason)}
            {pair("Chấm công", "Duyệt đơn không tự sửa giờ công.")}
          </>
        )}
        {item.kind === "rotate" && (
          <>
            {pair("Ngày xoay ca", date(item.start_at, { dateStyle: "short" }))}
            {pair("Ca đề nghị", item.label)}
            {pair("Lý do", item.reason)}
            {pair("Lịch làm việc", "Duyệt đơn không tự sửa lịch đã công bố.")}
          </>
        )}
        {["advance", "salary", "position"].includes(item.kind) && (
          <>
            {pair(item.kind === "position" ? "Chức vụ đề nghị" : item.kind === "advance" ? "Số tiền xin ứng" : "Đề nghị về lương", item.label)}
            {pair("Lý do", item.reason)}
            {pair("Sau khi duyệt", item.kind === "position"
              ? "Chủ cơ sở cập nhật chức vụ riêng trong hồ sơ. Quyền truy cập giữ nguyên."
              : "Chủ cơ sở ghi nhận khoản ứng hoặc cập nhật lương riêng.")}
          </>
        )}
        {item.kind === "cover" && (
          <>
            {pair("Ngày làm thay", date(item.start_at))}
            {pair("Ca làm", item.label)}
            {pair("Người được nhờ", item.recipient_name || "Chưa chỉ định")}
            {pair("Lý do", item.reason)}
            {pair("Lịch làm việc", "Duyệt yêu cầu này không tự thay đổi lịch đã công bố.")}
          </>
        )}
        {(item.kind === "early" || item.kind === "late") && (
          <>
            {pair(
              item.kind === "early" ? "Thời gian xin về" : "Thời gian xin đến muộn",
              `${date(item.start_at, { dateStyle: "short" })} · ${clock(item.start_at)}`,
            )}
            {pair("Lý do", item.reason)}
          </>
        )}
        {item.kind === "leave" && (
          <>
            {pair("Loại ngày nghỉ", item.label)}
            {pair("Thời gian nghỉ", intervalText(item.start_at, item.end_at))}
            {pair("Nội dung xin nghỉ", item.reason)}
          </>
        )}
        {item.kind === "swap" && (
          <>
            {pair(
              "Nhân viên được đổi",
              item.recipient_name || "Thiếu người nhận",
            )}
            {pair(
              `Ca hiện tại của ${item.name}`,
              `${item.label} · ${intervalText(item.start_at, item.end_at)}`,
            )}
            {pair(
              `Ca hiện tại của ${item.recipient_name || "người nhận"}`,
              item.target_start_at && item.target_end_at
                ? `${item.target_label} · ${intervalText(item.target_start_at, item.target_end_at)}`
                : "Thiếu dữ liệu ca đổi",
            )}
            {pair(
              `Sau đổi · ${item.name}`,
              item.target_start_at && item.target_end_at
                ? `${item.target_label} · ${intervalText(item.target_start_at, item.target_end_at)}`
                : "Thiếu dữ liệu",
            )}
            {pair(
              `Sau đổi · ${item.recipient_name || "người nhận"}`,
              `${item.label} · ${intervalText(item.start_at, item.end_at)}`,
            )}
            {pair("Lý do đổi ca", item.reason)}
          </>
        )}
        {item.kind === "attendance" && (
          <>
            {pair("Nội dung", item.label)}
            {pair(
              "Thời gian bổ sung",
              intervalText(item.start_at, item.end_at),
            )}
            {pair("Ghi chú của nhân viên", item.reason)}
          </>
        )}
        {item.kind === "profile" && (
          <>
            {pair("Nội dung đề nghị", item.label)}
            {pair("Ngày gửi", intervalText(item.start_at, item.end_at))}
            {pair("Lý do cập nhật", item.reason)}
            <div>
              <dt>Đối chiếu thay đổi</dt>
              <dd>
                <Link to="/profiles">Mở hồ sơ để kiểm tra giá trị đề nghị</Link>
              </dd>
            </div>
          </>
        )}
        {item.kind === "task" && (
          <>
            {pair("Công việc", item.label)}
            {pair(
              "Hạn hoàn thành",
              `${date(item.end_at)} ${clock(item.end_at)}`,
            )}
            {pair("Mô tả công việc", item.reason)}
            <div>
              <dt>Kiểm tra kết quả</dt>
              <dd>
                <Link to="/tasks?view=work">
                  Mở công việc để kiểm tra checklist và bằng chứng
                </Link>
              </dd>
            </div>
          </>
        )}
      </dl>
      {item.kind === "swap" && (
        <p className="approval-impact">
          Chỉ đổi sau khi người nhận đồng ý và hoàn tất các bước duyệt. Hệ thống
          kiểm tra lại lịch và điều kiện phân công trước khi tạo phiên bản lịch
          mới.
        </p>
      )}
    </section>
  );
}
