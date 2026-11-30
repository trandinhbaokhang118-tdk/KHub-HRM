import { leaveTypeNames, leaveTypeLabel } from "../leave-label";
import { LeaveDayPicker } from "../LeaveDayPicker";
import { WorkflowBadge, type WorkflowProgress } from "../ApprovalWorkflows";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, CalendarOff, Settings2 } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { permissionForEmployee } from "../access";
import {
  Button,
  Badge,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { date, clock, hours } from "../time";

type LeaveType = {
  id: string;
  name: string;
  paid: boolean;
  annual_minutes: number | null;
  active: boolean;
  version: number;
};
type Leave = {
  workflow?: WorkflowProgress | null;
  department_id?: string | null;
  id: string;
  employee_id: string;
  name: string;
  type_name: string;
  start_at: string;
  end_at: string;
  minutes: number;
  paid: boolean;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  version: number;
  decision_reason: string;
  history: {
    action: string;
    reason: string;
    created_at: string;
    actor: string;
  }[];
};
const labels = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
};

export function LeavePage() {
  const { me } = useWorkspace();
  const client = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<LeaveType | null | undefined>();
  const [decision, setDecision] = useState<{
    leave: Leave;
    action: string;
  } | null>(null);
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["leaves", page],
    refetchInterval: 30000,
    queryFn: () =>
      api<{ items: Leave[]; total: number }>(`/leave-requests?page=${page}`),
  });
  const types = useQuery({
    queryKey: ["leave-types"],
    refetchInterval: 30000,
    queryFn: () => api<LeaveType[]>("/leave-types"),
  });
  const balances = useQuery({
    queryKey: ["leave-balances"],
    refetchInterval: 30000,
    queryFn: () =>
      api<(LeaveType & { used_minutes: number; year: number })[]>(
        "/leave-balances/me",
      ),
    enabled: !!me.employee_id,
  });
  const refresh = async () => {
    await client.invalidateQueries();
  };
  return (
    <>
      <PageHeading
        eyebrow="THỜI GIAN CHO MỖI NGƯỜI"
        title="Nghỉ phép & phê duyệt."
        description="Nghỉ đã duyệt được kiểm tra khi phân công lịch. Thời gian nghỉ tính theo khoảng giờ đã chọn; chưa quy đổi thành ngày công hay tiền lương."
        action={
          me.employee_id ? (
            <Button onClick={() => setCreating(true)}>
              <Plus size={18} /> Xin nghỉ phép
            </Button>
          ) : undefined
        }
      />
      {me.employee_id && (
        <section className="leave-balances" aria-label="Hạn mức nghỉ của tôi">
          {balances.isLoading ? (
            <Loading variant="cards" label="Đang tải số dư nghỉ phép…" />
          ) : balances.error ? (
            <ErrorBox error={balances.error} />
          ) : (
            balances.data?.map((b) => (
              <article className="panel padded" key={b.id}>
                <CalendarOff size={20} />
                <h3>{leaveTypeLabel(b.name)}</h3>
                <strong>
                  {b.annual_minutes === null
                    ? "Không giới hạn"
                    : `${hours(Math.max(0, b.annual_minutes - b.used_minutes))} giờ còn lại`}
                </strong>
                <p className="muted">
                  Đã duyệt {hours(b.used_minutes)} giờ · {b.year}
                </p>
              </article>
            ))
          )}
        </section>
      )}
      {me.role === "owner" && (
        <section className="panel padded leave-config">
          <div className="section-heading">
            <h2>Loại nghỉ của cơ sở</h2>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              <Plus size={16} /> Thêm loại nghỉ
            </Button>
          </div>
          {types.isLoading ? (
            <Loading variant="list" label="Đang tải loại nghỉ phép…" />
          ) : types.error ? (
            <ErrorBox error={types.error} />
          ) : !types.data?.length ? (
            <p className="muted">
              Thêm loại nghỉ và hạn mức trước khi nhân viên gửi yêu cầu.
            </p>
          ) : (
            <div className="skill-tags">
              {types.data.map((t) => (
                <Button
                  key={t.id}
                  variant="secondary"
                  onClick={() => setEditing(t)}
                >
                  <Settings2 size={16} /> {leaveTypeLabel(t.name)} ·{" "}
                  {t.active ? "Đang dùng" : "Đã ngừng"}
                </Button>
              ))}
            </div>
          )}
        </section>
      )}
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải yêu cầu nghỉ phép…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Empty
          title="Chưa có yêu cầu nghỉ phép"
          description="Yêu cầu mới và kết quả phê duyệt sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="leave-list">
          {query.data.items.map((leave) => (
            <article className="panel padded leave-card" key={leave.id}>
              <div className="section-heading">
                <div>
                  <h2>{leave.name}</h2>
                  <span className="muted">
                    {leaveTypeLabel(leave.type_name)} · {hours(leave.minutes)}{" "}
                    giờ
                  </span>
                </div>
                <Badge tone={leave.status === "approved" ? "green" : ""}>
                  {labels[leave.status]}
                </Badge>
              </div>
              <p className="leave-dates">
                {date(leave.start_at)} {clock(leave.start_at)} →{" "}
                {date(leave.end_at)} {clock(leave.end_at)}
              </p>
              <p className="muted">{leave.reason}</p>
              {!!leave.history.length && (
                <details className="leave-history">
                  <summary>Lịch sử xử lý</summary>
                  {leave.history.map((h, i) => (
                    <p key={i} className="muted">
                      {h.actor} · {date(h.created_at)} {clock(h.created_at)} ·{" "}
                      {h.reason}
                    </p>
                  ))}
                </details>
              )}
              {leave.decision_reason && (
                <p className="muted">Kết quả: {leave.decision_reason}</p>
              )}
              <WorkflowBadge workflow={leave.workflow} />
              <div className="branch-card-actions">
                {leave.status === "pending" &&
                  leave.employee_id === me.employee_id && (
                    <Button
                      variant="secondary"
                      onClick={() => setDecision({ leave, action: "cancel" })}
                    >
                      Hủy yêu cầu
                    </Button>
                  )}
                {permissionForEmployee(
                  me,
                  "leave.review",
                  leave.department_id,
                ) &&
                  leave.employee_id !== me.employee_id &&
                  leave.status === "pending" &&
                  leave.workflow?.can_act !== false && (
                    <>
                      <Button
                        onClick={() =>
                          setDecision({ leave, action: "approve" })
                        }
                      >
                        Duyệt nghỉ
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setDecision({ leave, action: "reject" })}
                      >
                        Từ chối
                      </Button>
                    </>
                  )}
                {permissionForEmployee(
                  me,
                  "leave.review",
                  leave.department_id,
                ) &&
                  leave.employee_id !== me.employee_id &&
                  leave.status === "approved" &&
                  new Date(leave.start_at) > new Date() && (
                    <Button
                      variant="secondary"
                      onClick={() => setDecision({ leave, action: "revoke" })}
                    >
                      Thu hồi phê duyệt
                    </Button>
                  )}
              </div>
            </article>
          ))}
        </div>
      )}
      {!!query.data?.total && (
        <div className="pagination">
          <span>
            {query.data.total} yêu cầu · Trang {page}
          </span>
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <Button
            variant="secondary"
            disabled={page * 30 >= query.data.total}
            onClick={() => setPage(page + 1)}
          >
            Tiếp
          </Button>
        </div>
      )}
      {creating && (
        <Modal
          open
          title="Gửi yêu cầu nghỉ phép"
          onClose={() => setCreating(false)}
        >
          <Form
            label="Gửi để phê duyệt"
            disabled={!types.data?.some((t) => t.active)}
            onSubmit={async (form) => {
              const intervals = JSON.parse(
                String(form.get("intervals") || "[]"),
              );
              if (!intervals.length)
                throw new Error("Chọn ngày nghỉ trên lịch trước khi gửi.");
              await api("/leave-requests/batch", "POST", {
                type_id: form.get("type"),
                reason: form.get("reason"),
                intervals,
              });
              setCreating(false);
              await refresh();
            }}
          >
            <Field label="Loại nghỉ">
              <select name="type" required defaultValue="">
                <option value="" disabled>
                  Chọn loại nghỉ
                </option>
                {types.data
                  ?.filter((t) => t.active)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {leaveTypeLabel(t.name)}
                    </option>
                  ))}
              </select>
            </Field>
            <LeaveDayPicker />
            <Field label="Lý do">
              <textarea name="reason" required minLength={3} maxLength={500} />
            </Field>
            <p className="muted">
              Yêu cầu chưa duyệt chưa thay đổi lịch chính thức. Nếu đang có ca
              đã công bố, quản lý cần điều chỉnh lịch trước khi duyệt nghỉ.
            </p>
          </Form>
        </Modal>
      )}
      {editing !== undefined && (
        <Modal
          open
          title={editing ? "Cấu hình loại nghỉ" : "Thêm loại nghỉ"}
          onClose={() => setEditing(undefined)}
        >
          <Form
            onSubmit={async (form) => {
              await api(
                editing ? `/leave-types/${editing.id}` : "/leave-types",
                editing ? "PUT" : "POST",
                {
                  name: form.get("name"),
                  paid: form.get("paid") === "on",
                  annual_minutes:
                    String(form.get("quota")) === ""
                      ? null
                      : Math.round(Number(form.get("quota")) * 60),
                  ...(editing
                    ? {
                        version: editing.version,
                        active: form.get("active") === "on",
                      }
                    : {}),
                },
              );
              setEditing(undefined);
              await client.invalidateQueries({ queryKey: ["leave-types"] });
              await refresh();
            }}
          >
            <Field label="Tên loại nghỉ">
              <select
                name="name"
                required
                defaultValue={editing ? leaveTypeLabel(editing.name) : ""}
              >
                <option value="" disabled>
                  Chọn loại ngày nghỉ
                </option>
                {leaveTypeNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                {editing &&
                  !leaveTypeNames.some(
                    (name) => name === leaveTypeLabel(editing.name),
                  ) && (
                    <option value={editing.name}>
                      {editing.name} (dữ liệu cũ)
                    </option>
                  )}
              </select>
            </Field>
            <Field label="Hạn mức giờ mỗi năm (để trống nếu không giới hạn)">
              <input
                name="quota"
                type="number"
                min={0}
                max={8784}
                step="0.5"
                defaultValue={
                  editing?.annual_minutes != null
                    ? editing.annual_minutes / 60
                    : ""
                }
              />
            </Field>
            <label className="checkbox">
              <input
                type="checkbox"
                name="paid"
                defaultChecked={editing?.paid}
              />{" "}
              Có hưởng lương theo chính sách của cơ sở
            </label>
            {editing && (
              <label className="checkbox">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={editing.active}
                />{" "}
                Cho phép gửi yêu cầu mới
              </label>
            )}
            <p className="muted">
              Cấu hình này chưa tự cộng tiền nghỉ vào bảng lương. Các yêu cầu đã
              gửi giữ nguyên nhãn hưởng lương lúc gửi.
            </p>
          </Form>
        </Modal>
      )}
      {decision && (
        <Modal
          open
          title="Xử lý yêu cầu nghỉ"
          onClose={() => setDecision(null)}
        >
          <Form
            label={
              {
                approve: "Xác nhận duyệt",
                reject: "Xác nhận từ chối",
                cancel: "Xác nhận hủy",
                revoke: "Thu hồi phê duyệt",
              }[decision.action]
            }
            onSubmit={async (form) => {
              await api(
                `/leave-requests/${decision.leave.id}/${decision.action}`,
                "POST",
                { version: decision.leave.version, reason: form.get("reason") },
              );
              setDecision(null);
              await refresh();
            }}
          >
            <p>
              {decision.leave.name} · {decision.leave.type_name} ·{" "}
              {hours(decision.leave.minutes)} giờ
            </p>
            <Field label="Lý do xử lý">
              <textarea name="reason" required minLength={3} maxLength={500} />
            </Field>
          </Form>
        </Modal>
      )}
    </>
  );
}
