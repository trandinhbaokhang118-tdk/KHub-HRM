import { DateInput } from "../DateInput";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { loadCatalog } from "./employee-record-utils";
import { ReferenceAdd } from "./EmployeeRecordForm";
import { EmployeeEmailStatus, type EmailDelivery } from "./EmployeeEmailStatus";
export function InvitationResult({
  invitations,
}: {
  invitations: {
    name: string;
    email?: string;
    invitation: string;
    expires_at: string;
    email_delivery?: EmailDelivery;
  }[];
}) {
  const [error, setError] = useState<unknown>(null);
  const [copied, setCopied] = useState(false);
  return (
    <div className="invitation-result">
      <p role="status">
        Đã cấp {invitations.length} lời mời. Email được gửi theo trạng thái bên
        dưới; bạn cũng có thể sao chép mã để gửi riêng.
      </p>
      {invitations.map((r, i) => (
        <div key={i}>
          <strong>{r.name}</strong>
          <small>{r.email}</small>
          {r.email_delivery && (
            <EmployeeEmailStatus delivery={r.email_delivery} />
          )}
          <Field label={`Mã mời ${r.name}`}>
            <input
              readOnly
              value={r.invitation}
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <small>
            Hết hạn:{" "}
            {new Date(r.expires_at).toLocaleString("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
          </small>
        </div>
      ))}
      <Button
        onClick={async () => {
          setError(null);
          try {
            await navigator.clipboard.writeText(
              invitations
                .map((r) => `${r.name} (${r.email || ""}): ${r.invitation}`)
                .join("\n"),
            );
            setCopied(true);
          } catch (e) {
            setError(e);
          }
        }}
      >
        {copied ? "Đã sao chép" : "Sao chép mã mời"}
      </Button>
      {!!error && (
        <ErrorBox
          error={
            new Error(
              "Không thể sao chép tự động. Chọn mã và sao chép thủ công.",
            )
          }
        />
      )}
      <p>
        Nhân viên mở trang /register-employee, nhập mã và tự đặt tài khoản. Mã
        chỉ hiển thị trong lần cấp này; có thể cấp lại từ danh sách mời.
      </p>
    </div>
  );
}
export function EmployeeInvitationForm({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { me } = useWorkspace();
  const [trial, setTrial] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    employee: { name: string; email: string };
    invitation: string;
    expires_at: string;
    email_delivery?: EmailDelivery;
  } | null>(null);
  const refs = useQuery({
    queryKey: ["employee-record-references", me.branch.id],
    queryFn: async () => {
      const [departments, positions, levels] = await Promise.all([
        api<{ id: string; name: string; active: boolean }[]>("/departments"),
        loadCatalog("position"),
        loadCatalog("level"),
      ]);
      return {
        departments: departments.filter((d) => d.active),
        positions,
        levels,
      };
    },
  });
  return (
    <Modal
      open
      wide
      className="employee-invitation-modal"
      title={result ? "Lời mời đã tạo" : "Thêm mới lời mời"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="employee-record-form">
        {result ? (
          <div className="employee-invitation-result">
            <InvitationResult
              invitations={[
                {
                  name: result.employee.name,
                  email: result.employee.email,
                  invitation: result.invitation,
                  expires_at: result.expires_at,
                  email_delivery: result.email_delivery,
                },
              ]}
            />
            <Button onClick={onClose}>Đóng</Button>
          </div>
        ) : refs.isLoading ? (
          <Loading label="Đang tải danh mục…" />
        ) : refs.error ? (
          <ErrorBox error={refs.error} retry={() => refs.refetch()} />
        ) : (
          <Form
            label="Gửi lời mời"
            footer={
              <>
                <label className="checkbox">
                  <input type="checkbox" required />
                  Tôi xác nhận thông tin và có quyền mời nhân viên.
                </label>
                <Button variant="secondary" disabled={busy} onClick={onClose}>
                  Quay lại
                </Button>
              </>
            }
            onSubmit={async (f) => {
              const get = (key: string) => String(f.get(key) || "");
              const full = get("name").trim().split(/\s+/);
              if (full.length < 2)
                throw new Error("Nhập đầy đủ họ và tên ứng viên.");
              setBusy(true);
              try {
                const saved = await api<typeof result>(
                  "/employee-records/invitation",
                  "POST",
                  {
                    code: "",
                    name: get("name"),
                    department_id: get("department_id"),
                    position_id: get("position_id"),
                    level_id: get("level_id") || null,
                    employment_status: trial ? "probation" : "permanent",
                    personal: {
                      last_name: full.slice(0, -1).join(" "),
                      first_name: full.at(-1),
                      email: get("email"),
                      phone: get("phone"),
                      join_date: get("join_date"),
                      gender: "Chưa cung cấp",
                      work_form: get("work_form"),
                      official_salary: Number(f.get("official_salary")),
                      kpi_salary: Number(f.get("kpi_salary") || 0),
                    },
                  },
                );
                setResult(saved);
                await onSaved();
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Họ tên ứng viên *">
              <input
                name="name"
                required
                maxLength={120}
                placeholder="Nhập họ tên ứng viên"
              />
            </Field>
            <div className="form-grid">
              <Field label="Email *">
                <input
                  name="email"
                  type="email"
                  required
                  maxLength={120}
                  placeholder="Nhập email"
                />
              </Field>
              <Field label="Số điện thoại *">
                <input
                  name="phone"
                  type="tel"
                  required
                  maxLength={20}
                  pattern="(0[0-9]{8,10}|[+][0-9]{8,15})"
                  placeholder="Nhập số điện thoại"
                />
              </Field>
              <Field label="Ngày gia nhập công ty *">
                <DateInput
                  name="join_date"
                  required
                  defaultValue={new Date(Date.now() + 7 * 3600000)
                    .toISOString()
                    .slice(0, 10)}
                />
              </Field>
              <Field label="Chi nhánh *">
                <input readOnly value={me.branch.name} />
              </Field>
              <div>
                <Field label="Bộ phận *">
                  <select name="department_id" required defaultValue="">
                    <option value="">Chọn bộ phận</option>
                    {refs.data?.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <ReferenceAdd kind="department" />
              </div>
              <div>
                <Field label="Chức vụ *">
                  <select name="position_id" required defaultValue="">
                    <option value="">Chọn chức vụ</option>
                    {refs.data?.positions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Loại nhân viên *">
                <select name="work_form" required defaultValue="">
                  <option value="">Chọn loại nhân viên</option>
                  <option value="FULLTIME">FULLTIME — theo tháng</option>
                  <option value="PARTTIME">PARTTIME — theo giờ</option>
                </select>
              </Field>
              <Field label="Mức lương chính thức *">
                <input
                  name="official_salary"
                  type="number"
                  min={0}
                  max={1000000000000}
                  defaultValue={0}
                  required
                />
              </Field>
              <div>
                <Field label="Level">
                  <select name="level_id" defaultValue="">
                    <option value="">Chọn level</option>
                    {refs.data?.levels.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <ReferenceAdd kind="level" />
              </div>
              <Field label="Mức lương KPI">
                <input
                  name="kpi_salary"
                  type="number"
                  min={0}
                  max={1000000000000}
                  defaultValue={0}
                />
              </Field>
            </div>
            <label className="checkbox">
              <input
                type="checkbox"
                role="switch"
                checked={trial}
                onChange={(e) => setTrial(e.target.checked)}
              />
              Nhân viên thử việc
            </label>
            <p className="employee-salary-note">
              Email KHub sẽ được gửi đến địa chỉ đã nhập, kèm mã mời và hướng
              dẫn kích hoạt tài khoản. Nhân viên tự đặt mật khẩu. Trạng thái gửi
              được hiển thị sau khi lưu. PARTTIME tính lương theo giờ, FULLTIME
              theo tháng.
            </p>
          </Form>
        )}
      </div>
    </Modal>
  );
}
