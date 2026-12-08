import type { Approval, ApprovalStatus } from "./types";

export type ApprovalFilterStatus = ApprovalStatus;
const options: { value: ApprovalFilterStatus; label: string }[] = [
  { value: "pending", label: "Chưa duyệt" },
  { value: "approved", label: "Đã duyệt" },
  { value: "rejected", label: "Đã từ chối" },
  { value: "cancelled", label: "Đã huỷ" },
];

export const approvalFilterLabel = (status: ApprovalFilterStatus) =>
  options.find((item) => item.value === status)?.label;

export function approvalStatusLabel(item: Approval) {
  if (item.status === "cancelled") return "Đã huỷ";
  if (item.status === "rejected")
    return item.kind === "task" ? "Đã trả lại" : "Đã từ chối";
  return item.status === "approved" ? "Đã duyệt" : "Chưa duyệt";
}

export const isPendingApproval = (item: Approval) =>
  (item.status ?? "pending") === "pending";

export function ApprovalStatusFilter({
  value,
  onChange,
  disabled,
  id,
}: {
  value: ApprovalFilterStatus;
  onChange: (value: ApprovalFilterStatus) => void;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <select
      id={id}
      aria-label="Trạng thái"
      className="approval-status-filter"
      value={value}
      disabled={disabled}
      onChange={(event) => {
        const selected = options.find(
          (item) => item.value === event.target.value,
        );
        if (selected) onChange(selected.value);
      }}
    >
      {options.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  );
}
