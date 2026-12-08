import { CalendarField } from "../CalendarField";
import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { api } from "../api";
import { Button, Field, Form, Modal } from "../components";
import { dayKey } from "../time";
import type { Employee } from "../types";
import "./employee-termination.css";

export function EmployeeTerminationDialog({
  employee,
  onClose,
  onSaved,
}: {
  employee: Pick<Employee, "id" | "name" | "version">;
  onClose: () => void;
  onSaved: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const today = dayKey(new Date().toISOString());
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <Modal
      open
      title={`Bạn xác nhận muốn cho nhân viên ${employee.name} nghỉ việc?`}
      className="employee-termination"
      onClose={close}
    >
      <Form
        label="Đồng ý"
        footer={
          <Button variant="secondary" disabled={busy} onClick={close}>
            Quay lại
          </Button>
        }
        onSubmit={async (form) => {
          setBusy(true);
          try {
            await api(
              `/employees/${encodeURIComponent(employee.id)}?version=${employee.version}`,
              "DELETE",
              {
                leave_date: form.get("leave_date"),
                note: form.get("note"),
              },
            );
          } finally {
            setBusy(false);
          }
          onClose();
          await onSaved();
        }}
      >
        <Field label="Ngày nghỉ việc *">
          <CalendarField
            type="date"
            name="leave_date"
            defaultValue={today}
            min={today}
            max={today}
            required
          />
        </Field>
        <p className="employee-termination-warning">
          <TriangleAlert size={20} aria-hidden="true" /> Nhân viên sẽ ngừng hoạt
          động ngay sau khi xác nhận. Hệ thống giữ lịch sử và yêu cầu xử lý lịch
          đã công bố trước khi cho nghỉ việc.
        </p>
        <Field label="Ghi chú">
          <textarea name="note" rows={4} maxLength={1000} />
        </Field>
      </Form>
    </Modal>
  );
}
