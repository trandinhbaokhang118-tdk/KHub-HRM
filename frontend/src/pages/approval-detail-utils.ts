import type { Approval } from "../types";
import { date, clock } from "../time";
const names = {
  outside: "đơn xin ra ngoài trong ca",
  rotate: "đơn xoay ca",
  advance: "đơn ứng lương",
  salary: "đơn điều chỉnh lương",
  position: "đơn thay đổi chức vụ",
  late: "đơn xin đi muộn",
  cover: "đơn nhờ làm thay",
  early: "đơn xin về sớm",
  leave: "nghỉ phép",
  attendance: "bổ sung công",
  swap: "đổi ca",
  profile: "cập nhật hồ sơ",
  task: "hoàn thành công việc",
};
export function approvalTitle(item: Approval, action: "approve" | "reject") {
  const verb =
    action === "approve"
      ? "Duyệt"
      : item.kind === "task"
        ? "Trả lại"
        : "Từ chối";
  return `${verb} ${names[item.kind]} · ${item.name}${item.kind === "leave" || item.kind === "attendance" ? ` · ${date(item.start_at)}` : ""}`;
}
export function intervalText(start: string, end: string) {
  return `${date(start, { day: "2-digit", month: "2-digit", year: "numeric" })} ${clock(start)} → ${date(end, { day: "2-digit", month: "2-digit", year: "numeric" })} ${clock(end)}`;
}
export function isServiceRequest(item: Approval) {
  return ["early", "late", "cover", "outside", "rotate", "advance", "salary", "position"].includes(item.kind);
}
export function completeApproval(item: Approval) {
  return (
    !!item.name?.trim() &&
    !!item.label?.trim() &&
    Number.isInteger(item.version) &&
    item.version > 0 &&
    Number.isFinite(Date.parse(item.start_at)) &&
    Number.isFinite(Date.parse(item.end_at)) &&
    (item.kind === "profile" ||
      isServiceRequest(item) ||
      Date.parse(item.end_at) > Date.parse(item.start_at)) &&
    (item.kind !== "swap" ||
      (!!item.recipient_name?.trim() &&
        !!item.target_label?.trim() &&
        !!item.target_start_at &&
        !!item.target_end_at &&
        Date.parse(item.target_end_at) > Date.parse(item.target_start_at)))
  );
}
