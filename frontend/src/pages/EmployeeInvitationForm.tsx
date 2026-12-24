import "./invitation-countdown.css";
import { DateInput } from "../DateInput";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { PRIVACY_VERSION } from "../privacy";
import { Capacitor } from "@capacitor/core";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { loadCatalog } from "./employee-record-utils";
import { ReferenceAdd } from "./EmployeeRecordForm";
import { EmployeeEmailStatus, type EmailDelivery } from "./EmployeeEmailStatus";
export type IssuedInvitation = {
  name: string;
  email?: string;
  employee_id?: string;
  invitation: string;
  expires_at: string;
  registration_url?: string;
  email_delivery?: EmailDelivery;
};
export function InvitationResult({
  invitations,
}: {
  invitations: IssuedInvitation[];
}) {
  return (
    <div className="invitation-result">
      <p role="status">
        Hãy nhắc nhân viên kiểm tra Hộp thư đến và Thư rác/Spam để nhận mã mời,
        mở đường dẫn đăng ký trong email và tự đặt tài khoản. Xem trạng thái gửi
        bên dưới; mã sao chép là phương án dự phòng.
      </p>
      {invitations.map((item, index) => (
        <InvitationCard
          key={`${item.employee_id || index}:${item.invitation}`}
          initial={item}
        />
      ))}
    </div>
  );
}
function InvitationCard({ initial }: { initial: IssuedInvitation }) {
  const [item, setItem] = useState(initial),
    [now, setNow] = useState(Date.now()),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [copied, setCopied] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const sync = () => setNow(Date.now());
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  const seconds = Math.max(
    0,
    Math.ceil((Date.parse(item.expires_at) - now) / 1000),
  );
  const ratio = Math.min(1, seconds / 600),
    color = `hsl(${Math.round(ratio * 120)} 72% 38%)`;
  const expired = seconds === 0;
  const url =
    item.registration_url ||
    new URL("/register-employee", window.location.origin).href;
  return (
    <section className="invitation-card">
      <header>
        <div>
          <strong>{item.name}</strong>
          <small>{item.email}</small>
        </div>
        <div
          className="invitation-clock"
          role="timer"
          aria-label={`Mã mời còn ${Math.floor(seconds / 60)} phút ${seconds % 60} giây`}
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="43" className="invitation-clock-track" />
            <circle
              cx="50"
              cy="50"
              r="43"
              fill="none"
              stroke={color}
              strokeWidth="7"
              pathLength="100"
              strokeDasharray={`${ratio * 100} 100`}
              transform="rotate(-90 50 50)"
            />
          </svg>
          <b style={{ color }}>
            {String(Math.floor(seconds / 60)).padStart(2, "0")}:
            {String(seconds % 60).padStart(2, "0")}
          </b>
        </div>
      </header>
      <p>
        {expired
          ? "Mã mời đã hết hạn. Tạo lại để nhận mã có hiệu lực 10 phút."
          : "Mã mời sẽ hết hiệu lực sau thời gian còn lại. Mỗi mã mới có hiệu lực 10 phút."}
      </p>
      {item.email_delivery && (
        <EmployeeEmailStatus delivery={item.email_delivery} />
      )}
      {expired ? (
        <Button
          disabled={busy || !item.employee_id}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              const result = await api<
                Omit<IssuedInvitation, "name" | "email">
              >(`/employees/${item.employee_id}/account-invitation`, "POST");
              setItem({ ...item, ...result });
              setCopied(false);
              setNow(Date.now());
            } catch (e) {
              setError(e);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Đang tạo lại…" : "Tạo lại mã mời"}
        </Button>
      ) : (
        <details className="invitation-fallback">
          <summary>Sao chép mã dự phòng</summary>
          <Field label={`Mã mời ${item.name}`}>
            <input
              readOnly
              value={item.invitation}
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(item.invitation);
                setCopied(true);
              } catch (e) {
                setError(e);
              }
            }}
          >
            {copied ? "Đã sao chép" : "Sao chép mã mời"}
          </Button>
        </details>
      )}
      {!!error && <ErrorBox error={error} />}
      {expired && !item.employee_id && (
        <p>Cấp lại mã từ danh sách nhân viên đang mời.</p>
      )}
      <p className="invitation-registration-link">
        Trang đăng ký nhân viên:{" "}
        <a href={url} target="_blank" rel="noopener noreferrer">
          {url}
        </a>
      </p>
    </section>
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
  const [positionId, setPositionId] = useState("");
  const [trial, setTrial] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [result, setResult] = useState<{
    employee: { id: string; name: string; email: string };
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
  const positions = refs.data?.positions ?? [];
  const selectedPosition = positions.some((p) => p.id === positionId)
    ? positionId
    : "";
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
                  employee_id: result.employee.id,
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
            disabled={!accepted || !selectedPosition}
            footer={
              <>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    required
                    checked={accepted}
                    onChange={(event) => setAccepted(event.target.checked)}
                  />
                  <span>
                    Tôi xác nhận thông tin, có quyền mời nhân viên và đã đọc,
                    đồng ý với{" "}
                    <a
                      href="/privacy"
                      target={
                        Capacitor.isNativePlatform() ? undefined : "_blank"
                      }
                      rel="noopener noreferrer"
                      onClick={(event) => {
                        if (Capacitor.isNativePlatform()) {
                          event.preventDefault();
                          window.dispatchEvent(new Event("khub-privacy-read"));
                        }
                      }}
                    >
                      Chính sách bảo mật
                    </a>{" "}
                    đối với việc xử lý thông tin và gửi email lời mời này.
                  </span>
                </label>
                <Button variant="secondary" disabled={busy} onClick={onClose}>
                  Quay lại
                </Button>
              </>
            }
            onSubmit={async (f) => {
              if (!accepted)
                throw new Error("Vui lòng đồng ý Chính sách bảo mật.");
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
                  true,
                  undefined,
                  undefined,
                  PRIVACY_VERSION,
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
                  <select
                    name="position_id"
                    required
                    disabled={!positions.length}
                    value={selectedPosition}
                    onChange={(e) => setPositionId(e.target.value)}
                  >
                    <option value="">
                      {positions.length ? "Chọn chức vụ" : "Chưa có chức vụ đang hoạt động"}
                    </option>
                    {positions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </Field>
                {me.role === "owner" && (
                  <ReferenceAdd kind="position" onCreated={setPositionId} />
                )}
                {!positions.length && (
                  <small role="status">
                    {me.role === "owner"
                      ? "Chọn “Tạo chức vụ” để thêm chức vụ đầu tiên cho chi nhánh."
                      : "Vui lòng nhờ chủ cơ sở thêm hoặc kích hoạt chức vụ."}
                  </small>
                )}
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
                  placeholder="0"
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
                  placeholder="0"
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
              dẫn kích hoạt tài khoản. Hãy nhắc nhân viên kiểm tra Hộp thư đến
              và Thư rác/Spam để nhận mã mời có hiệu lực 10 phút, mở liên kết
              đăng ký trong email và tự đặt mật khẩu. Trạng thái gửi được hiển
              thị sau khi lưu. PARTTIME tính lương theo giờ, FULLTIME theo
              tháng.
            </p>
          </Form>
        )}
      </div>
    </Modal>
  );
}
