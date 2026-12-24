import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { ApprovalInbox } from "./types";
import { routeAllowed, hasPermission } from "./access";
import { useWorkspace } from "./workspace";

export const approvalCategories = [
  { id: "early", label: "Xin về sớm", kind: "early", permission: "owner" },
  {
    id: "leave_day",
    label: "Xin nghỉ ngày",
    kind: "leave",
    permission: "leave.review",
  },
  {
    id: "leave_shift",
    label: "Xin nghỉ ca",
    kind: "leave",
    permission: "leave.review",
  },
  {
    id: "maternity",
    label: "Xin nghỉ thai sản",
    kind: "leave",
    permission: "leave.review",
  },
  { id: "swap", label: "Đổi ca", kind: "swap", permission: "swaps.review" },
  { id: "late", label: "Xin đi muộn", kind: "late", permission: "owner" },
  { id: "cover", label: "Nhờ làm thay", kind: "cover", permission: "owner" },
  { id: "rotate", label: "Xoay ca", kind: "rotate", permission: "owner" },
  {
    id: "outside",
    label: "Xin ra ngoài trong ca",
    kind: "outside", permission: "owner",
  },
  {
    id: "attendance",
    label: "Duyệt chấm công",
    kind: "attendance",
    permission: "attendance.review",
  },
  { id: "new_employee", label: "Nhân viên mới", permission: "employees.write" },
  {
    id: "profile",
    label: "Cập nhật hồ sơ",
    kind: "profile",
    permission: "employees.write",
  },
  {
    id: "device",
    label: "Thiết bị chấm công",
    permission: "attendance.review",
  },
  { id: "advance", label: "Ứng lương", kind: "advance", permission: "owner" },
  { id: "wifi", label: "Cấu hình WiFi", permission: "owner" },
  {
    id: "salary",
    label: "Thay đổi lương, loại nhân viên",
    kind: "salary", permission: "owner",
  },
  { id: "position", label: "Thay đổi chức vụ", kind: "position", permission: "owner" },
  {
    id: "task",
    label: "Hoàn thành công việc",
    kind: "task",
    permission: "tasks.review",
  },
] as const;
export function useApprovalSummary() {
  const { me } = useWorkspace();
  return useQuery({
    queryKey: ["approvals", "summary", me.branch.id],
    queryFn: () => api<ApprovalInbox>("/approvals?page_size=1"),
    enabled: me.can_manage_branch && routeAllowed(me, "/approvals"),
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });
}
export function visibleApprovalCategories(
  me: ReturnType<typeof useWorkspace>["me"],
) {
  return approvalCategories.filter((c) =>
    c.permission === "owner"
      ? me.role === "owner"
      : hasPermission(me, c.permission),
  );
}
