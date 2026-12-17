import { useState } from "react";
import { Link } from "react-router-dom";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  Calculator,
  ChevronRight,
  Smartphone,
  MoreHorizontal,
  Ticket,
  UserRoundX,
  WalletCards,
} from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Loading, Modal } from "../components";
import type { Employee } from "../types";
import { EmployeeRecordForm } from "./EmployeeRecordForm";
import "./employee-actions.css";

export function EmployeeActions({
  employee,
  onArchive,
  onSaved,
  invitationsOnly,
  onInvite,
  onEdit,
  canWrite = true,
  canInvite = true,
}: {
  employee: Employee;
  onArchive: () => void;
  onSaved: () => Promise<void>;
  invitationsOnly: boolean;
  onInvite: () => Promise<void>;
  onEdit?: () => void;
  canWrite?: boolean;
  canInvite?: boolean;
}) {
  const [anchor, setAnchor] = useState<{
    top: number;
    right: number;
    trigger: HTMLButtonElement;
  } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  function close() {
    anchor?.trigger.focus();
    setAnchor(null);
  }
  function edit(field: string) {
    close();
    setEditing(field);
  }
  if (
    employee.account_role === "owner" ||
    employee.account_role === "admin" ||
    (!canWrite && !canInvite)
  )
    return null;
  return (
    <>
      <Button
        variant="secondary"
        className="employee-actions-trigger"
        title="Thao tác khác"
        aria-label={`Thao tác khác với ${employee.name}`}
        aria-expanded={!!anchor}
        onClick={(event) => {
          const trigger = event.currentTarget;
          const rect = trigger.getBoundingClientRect();
          setAnchor(
            anchor
              ? null
              : {
                  top: Math.max(
                    8,
                    Math.min(rect.bottom + 6, window.innerHeight - 370),
                  ),
                  right: Math.max(8, window.innerWidth - rect.right),
                  trigger,
                },
          );
        }}
      >
        <MoreHorizontal size={16} />
      </Button>
      {anchor &&
        createPortal(
          <div
            className="employee-actions-layer"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                close();
              }
            }}
          >
            <div className="employee-actions-dismiss" onPointerDown={close} />
            <div
              className="employee-actions-popup"
              style={{ top: anchor.top, right: anchor.right }}
              aria-label={`Thao tác với ${employee.name}`}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) close();
              }}
              ref={(node) => {
                node?.querySelector<HTMLButtonElement>("button")?.focus();
              }}
            >
              {onEdit ? (
                <button
                  type="button"
                  disabled={!canWrite}
                  onClick={() => {
                    close();
                    onEdit();
                  }}
                >
                  <BriefcaseBusiness size={18} /> Chỉnh sửa thành viên
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() => edit("official_salary")}
                  >
                    <WalletCards size={18} />
                    Thay đổi lương, loại nhân viên
                  </button>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() => edit("position_id")}
                  >
                    <BriefcaseBusiness size={18} />
                    Thay đổi chức vụ
                  </button>
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() => edit("salary_accounting")}
                  >
                    <Calculator size={18} />
                    Đổi kiểu hạch toán lương
                  </button>
                </>
              )}
              {canInvite && !employee.has_account && employee.active && (
                <button
                  type="button"
                  onClick={async () => {
                    close();
                    if (!invitationsOnly) {
                      window.location.assign("/employees/invitations");
                      return;
                    }
                    try {
                      await onInvite();
                    } catch (error) {
                      setError(error);
                    }
                  }}
                >
                  <Ticket size={18} />
                  {invitationsOnly ? "Cấp mã mời" : "Mời đăng ký tài khoản"}
                </button>
              )}
              <button
                type="button"
                className="employee-actions-terminate"
                disabled={!canWrite || !employee.active}
                onClick={() => {
                  close();
                  onArchive();
                }}
              >
                <UserRoundX size={18} />
                {employee.active ? "Cho nghỉ việc" : "Đã nghỉ việc"}
              </button>
            </div>
          </div>,
          document.body,
        )}
      {editing && (
        <EmployeeRecordForm
          employeeId={employee.id}
          employment={
            employee.employment_status === "probation"
              ? "probation"
              : "permanent"
          }
          focusField={editing}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}
      {!!error && (
        <Modal
          open
          title="Không cấp được mã mời"
          onClose={() => setError(null)}
        >
          <ErrorBox error={error} />
        </Modal>
      )}
    </>
  );
}

export function EmployeeDevices({
  employee,
  onClose,
}: {
  employee: Employee;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const devices = useQuery({
    queryKey: [
      "employee-attendance-devices",
      employee.branch_id,
      employee.id,
      page,
    ],
    queryFn: () =>
      api<{
        items: { id: string; label: string; backed_up: boolean }[];
        total: number;
      }>(
        `/attendance-device/managed-devices?${employee.directory_account ? "own_account=true" : `employee_id=${encodeURIComponent(employee.id)}`}&page=${page}`,
      ),
  });
  return (
    <Modal
      open
      title={`Thiết bị chấm công của ${employee.name}`}
      wide
      className="employee-device-dialog"
      onClose={onClose}
    >
      {devices.isLoading ? (
        <Loading label="Đang tải thiết bị chấm công…" />
      ) : devices.error ? (
        <ErrorBox error={devices.error} retry={() => devices.refetch()} />
      ) : (
        <>
          <div className="employee-device-summary">
            <span className="employee-device-icon" aria-hidden="true">
              <Smartphone size={34} />
            </span>
            <strong>
              {devices.data?.total
                ? `${devices.data.total} passkey đang hoạt động`
                : "Chưa có thiết bị chấm công đã đăng ký"}
            </strong>
          </div>
          {!!devices.data?.items.length && (
            <ul className="employee-device-list">
              {devices.data.items.map((device) => (
                <li key={device.id}>
                  {device.label} ·{" "}
                  {device.backed_up
                    ? "Passkey có thể đồng bộ"
                    : "Passkey chưa được sao lưu"}
                </li>
              ))}
            </ul>
          )}
          {(devices.data?.total || 0) > 30 && (
            <div className="row-actions">
              <Button
                variant="secondary"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Trước
              </Button>
              <span>Trang {page}</span>
              <Button
                variant="secondary"
                disabled={page * 30 >= (devices.data?.total || 0)}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </>
      )}
      <div className="employee-device-config">
        <Link to="/settings?section=attendance" onClick={onClose}>
          Xem cấu hình chấm công <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </Modal>
  );
}
