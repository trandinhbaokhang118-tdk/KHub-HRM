import { leaveTypeLabel } from "./leave-label";
import { LeaveDayPicker } from "./LeaveDayPicker";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useWorkspace } from "./workspace";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "./components";

type LeaveType = { id: string; name: string; active: boolean };

export function LeaveRequestForm() {
  const { me, refresh } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const types = useQuery({
    queryKey: ["leave-types"],
    queryFn: () => api<LeaveType[]>("/leave-types"),
    enabled: open,
  });
  const active = types.data?.filter((t) => t.active) || [];
  if (!me.employee_id) return null;
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setSent(false);
          setOpen(true);
        }}
      >
        Xin nghỉ dài hạn / vượt hạn mức
      </Button>
      {sent && (
        <p className="success-note" role="status">
          Đã gửi đơn — Chờ duyệt.{" "}
          <Link to="/leave">Xem đơn và kết quả xử lý</Link>
        </p>
      )}
      <Modal
        open={open}
        title="Đơn xin nghỉ và giải trình"
        onClose={() => setOpen(false)}
      >
        {types.isLoading ? (
          <Loading label="Đang tải loại nghỉ…" />
        ) : types.error ? (
          <ErrorBox error={types.error} retry={() => types.refetch()} />
        ) : (
          <Form
            label="Gửi đơn chờ duyệt"
            disabled={!active.length}
            onSubmit={async (form) => {
              const intervals = JSON.parse(
                String(form.get("intervals") || "[]"),
              );
              if (!intervals.length)
                throw new Error("Chọn ngày nghỉ trên lịch trước khi gửi.");
              const reason = String(form.get("reason")).trim();
              if (reason.length < 3)
                throw new Error(
                  "Vui lòng nhập lý do và nội dung giải trình ít nhất 3 ký tự.",
                );
              await api("/leave-requests/batch", "POST", {
                type_id: form.get("type"),
                reason,
                intervals,
              });
              setOpen(false);
              setSent(true);
              await refresh();
            }}
          >
            <Field label="Họ và tên">
              <input value={me.name} readOnly />
            </Field>
            <Field label="Cơ sở">
              <input value={me.branch.name} readOnly />
            </Field>
            <Field label="Loại nghỉ">
              <select name="type" required defaultValue="">
                <option value="" disabled>
                  Chọn loại nghỉ
                </option>
                {active.map((t) => (
                  <option key={t.id} value={t.id}>
                    {leaveTypeLabel(t.name)}
                  </option>
                ))}
              </select>
            </Field>
            {!active.length && (
              <p role="status">
                Cơ sở chưa có loại nghỉ đang hoạt động. Vui lòng liên hệ chủ cơ
                sở cấu hình trước khi gửi đơn.
              </p>
            )}
            <LeaveDayPicker />
            <Field label="Lý do nghỉ và nội dung giải trình">
              <textarea
                name="reason"
                required
                minLength={3}
                maxLength={500}
                rows={5}
                placeholder="Trình bày lý do, thời gian cần nghỉ và thông tin bàn giao nếu có…"
              />
            </Field>
            <p className="muted">
              Đơn được gửi theo hồ sơ nhân viên của tài khoản hiện tại. Chỉ khi
              được duyệt, thời gian nghỉ mới được dùng để kiểm tra xếp lịch. Nếu
              trùng ca đã công bố, quản lý phải điều chỉnh lịch trước khi duyệt.
            </p>
            <p className="muted">
              Mỗi đơn tối đa 31 ngày và thuộc cùng một năm; thời gian dài hơn
              cần tách thành các đơn.
            </p>
          </Form>
        )}
      </Modal>
    </>
  );
}
