import type { OwnShift } from "./types";
import { clock, date } from "./time";

export type LiveNotice = {
  id: string;
  title: string;
  message: string;
  href: string;
};
export type NoticeRow = {
  id: string;
  message: string;
  read: boolean;
  created_at: string;
  event_key?: string | null;
};

export function presentNotice(row: NoticeRow): LiveNotice {
  const text = row.message.toLocaleLowerCase("vi");
  const category = text.includes("hồ sơ")
    ? ["Hồ sơ nhân viên thay đổi", "/employee/requests"]
    : text.includes("nghỉ phép")
      ? ["Kết quả yêu cầu nghỉ phép", "/employee/requests"]
      : text.includes("đổi ca")
        ? ["Yêu cầu đổi ca cập nhật", "/swaps"]
        : text.includes("công") &&
            (text.includes("điều chỉnh") ||
              text.includes("chấm công") ||
              text.includes("bổ sung"))
          ? ["Yêu cầu chấm công cập nhật", "/attendance?tab=requests"]
          : text.includes("lịch làm việc")
            ? ["Lịch làm việc thay đổi", "/my-schedule"]
            : text.includes("công việc") || text.includes("việc mới")
              ? ["Công việc cập nhật", "/tasks/mine"]
              : text.includes("lương")
                ? ["Thông tin thu nhập cập nhật", "/payroll"]
                : ["Thông báo từ cơ sở", "/notifications"];
  return {
    id: row.event_key || `notice:${row.id}`,
    title: category[0],
    href: category[1],
    message: row.message,
  };
}

export function shiftNotices(
  rows: OwnShift[],
  now: number,
  branch: string,
): LiveNotice[] {
  return rows
    .filter((row) => {
      const start = Date.parse(row.shift.start_at);
      return (
        start <= now &&
        now - start < 5 * 60_000 &&
        now < Date.parse(row.shift.end_at)
      );
    })
    .map((row) => ({
      id: `shift:${row.assignment_id}:${Date.parse(row.shift.start_at)}`,
      title: "Đến giờ làm việc",
      message: `[${branch}] Ca ${row.shift.label} bắt đầu lúc ${clock(row.shift.start_at)}, ngày ${date(row.shift.start_at)}. Mở lịch để xem chi tiết và chấm công khi có mặt.`,
      href: "/my-schedule",
    }));
}
