import { ChangePasswordButton } from "../ChangePasswordButton";
import "./profiles.css";
import { WorkflowBadge, type WorkflowProgress } from "../ApprovalWorkflows";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus, UsersRound, History } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";
import type { Employee } from "../types";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { date, clock } from "../time";
import { RecoveryGrant } from "./Mfa";

type Department = {
  id: string;
  name: string;
  active: boolean;
  version: number;
};
type ProfileRequest = {
  basic_changes?: Record<string, string> | null;
  workflow?: WorkflowProgress | null;
  id: string;
  employee_id: string;
  current_name: string;
  name: string;
  reason: string;
  status: string;
  version: number;
  decision_reason: string;
};
type ProfileHistory = {
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  reason: string;
  actor: string;
  created_at: string;
};
const statuses = {
  unspecified: "Chưa xác định",
  probation: "Thử việc",
  permanent: "Chính thức",
  part_time: "Bán thời gian",
};
const requestStatuses: Record<string, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
};

export function ProfilesPage() {
  const { me, refresh } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [recovering, setRecovering] = useState<string | null>(null);
  const [editing, setEditing] = useState<Department | null | undefined>(),
    [employment, setEmployment] = useState<Employee | null>(null),
    [requesting, setRequesting] = useState(searchParams.get("create") === "1");
  const [decision, setDecision] = useState<{
      item: ProfileRequest;
      action: string;
    } | null>(null),
    [historyId, setHistoryId] = useState<string | null>(null);
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [requestPage, setRequestPage] = useState(1);
  const departments = useQuery({
    queryKey: ["departments"],
    queryFn: () => api<Department[]>("/departments"),
  });
  const employees = useQuery({
    queryKey: ["profile-employees", search, page],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?q=${encodeURIComponent(search)}&page=${page}&page_size=30`,
      ),
    enabled: hasPermission(me, "employees.read"),
  });
  const requests = useQuery({
    queryKey: ["profile-requests", requestPage],
    queryFn: () =>
      api<{ items: ProfileRequest[]; total: number }>(
        `/profile-requests?page=${requestPage}`,
      ),
  });
  const history = useQuery({
    queryKey: ["profile-history", historyId],
    queryFn: () =>
      api<ProfileHistory[]>(`/employees/${historyId}/profile-history`),
    enabled: !!historyId,
  });
  return (
    <div className="profiles-page">
      <PageHeading
        eyebrow="NHÂN SỰ TRONG DOANH NGHIỆP"
        title="Bộ phận & hồ sơ."
        description="Theo dõi bộ phận, trạng thái làm việc và lịch sử thay đổi. Nhân viên đề nghị sửa tên; người quản lý khác kiểm tra trước khi cập nhật."
        action={
          me.employee_id ? (
            <Button onClick={() => setRequesting(true)}>
              Đề nghị sửa hồ sơ
            </Button>
          ) : undefined
        }
      />
      <section className="panel padded profiles-account">
        <div>
          <h2>Bảo mật tài khoản</h2>
          <p>Quản lý mật khẩu đăng nhập của bạn.</p>
        </div>
        <ChangePasswordButton />
      </section>
      <section className="panel padded">
        <div className="section-heading">
          <h2>
            <UsersRound size={20} /> Bộ phận
          </h2>
          {me.role === "owner" && (
            <Button variant="secondary" onClick={() => setEditing(null)}>
              <Plus size={16} />
              Thêm bộ phận
            </Button>
          )}
        </div>
        {departments.isLoading ? (
          <Loading variant="list" label="Đang tải bộ phận…" />
        ) : departments.error ? (
          <ErrorBox
            error={departments.error}
            retry={() => departments.refetch()}
          />
        ) : !departments.data?.length ? (
          <p className="muted">
            Chủ doanh nghiệp tạo bộ phận để phân nhóm nhân viên.
          </p>
        ) : (
          <div className="skill-tags">
            {departments.data.map((d) =>
              me.role === "owner" ? (
                <Button
                  key={d.id}
                  variant="secondary"
                  onClick={() => setEditing(d)}
                >
                  {d.name} · {d.active ? "Đang dùng" : "Đã lưu trữ"}
                </Button>
              ) : (
                <Badge key={d.id}>
                  {d.name}
                  {!d.active ? " · Đã lưu trữ" : ""}
                </Badge>
              ),
            )}
          </div>
        )}
      </section>
      {hasPermission(me, "employees.read") && (
        <section className="panel padded">
          <Field label="Tìm hồ sơ nhân viên">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tên hoặc mã…"
            />
          </Field>
          {employees.isLoading ? (
            <Loading variant="table" label="Đang tải hồ sơ nhân viên…" />
          ) : employees.error ? (
            <ErrorBox
              error={employees.error}
              retry={() => employees.refetch()}
            />
          ) : !employees.data?.items.length ? (
            <Empty
              title="Không có hồ sơ phù hợp"
              description="Thử thay từ khóa hoặc kiểm tra phạm vi bộ phận được giao."
              action={
                page > 1 ? (
                  <Button onClick={() => setPage(1)}>Về trang đầu hồ sơ</Button>
                ) : undefined
              }
            />
          ) : (
            <div className="management-list">
              {employees.data?.items.map((e) => (
                <div className="management-person" key={e.id}>
                  <div>
                    <strong>
                      {e.code} · {e.name}
                    </strong>
                    <p>
                      {e.position} · {statuses[e.employment_status]} ·{" "}
                      {departments.data?.find((d) => d.id === e.department_id)
                        ?.name || "Chưa có bộ phận"}
                    </p>
                  </div>
                  <div className="row-actions">
                    {me.role === "owner" && e.account_id && (
                      <Button
                        variant="secondary"
                        onClick={() => setRecovering(e.account_id)}
                      >
                        Khôi phục tài khoản
                      </Button>
                    )}
                    {me.role === "owner" && (
                      <Button
                        variant="secondary"
                        onClick={() => setEmployment(e)}
                      >
                        Cập nhật công việc
                      </Button>
                    )}
                    <Button variant="ghost" onClick={() => setHistoryId(e.id)}>
                      <History size={16} />
                      Lịch sử
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {!!employees.data && employees.data.total > 30 && (
            <div className="row-actions list-pagination">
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
                disabled={page * 30 >= employees.data.total}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </section>
      )}
      <div className="profiles-section-heading">
        <div>
          <span className="profiles-kicker">THEO DÕI YÊU CẦU</span>
          <h2>Yêu cầu chỉnh sửa hồ sơ</h2>
          <p>
            Các thay đổi chỉ được cập nhật sau khi người có quyền phê duyệt.
          </p>
        </div>
        {!hasPermission(me, "employees.read") && me.employee_id && (
          <Button
            variant="secondary"
            onClick={() => setHistoryId(me.employee_id)}
          >
            Lịch sử hồ sơ của tôi
          </Button>
        )}
      </div>
      {requests.isLoading ? (
        <Loading variant="list" label="Đang tải yêu cầu chỉnh sửa hồ sơ…" />
      ) : requests.error ? (
        <ErrorBox error={requests.error} retry={() => requests.refetch()} />
      ) : !requests.data?.items.length ? (
        <Empty
          title="Chưa có yêu cầu chỉnh sửa"
          description="Các yêu cầu được gửi sẽ xuất hiện ở đây."
        />
      ) : (
        <div className="task-list">
          {requests.data.items.map((r) => (
            <article className="panel padded profiles-request" key={r.id}>
              <div className="profiles-request-heading">
                <h3>{r.current_name}</h3>
                <Badge tone={r.status === "approved" ? "green" : "amber"}>
                  {requestStatuses[r.status]}
                </Badge>
              </div>
              <p>
                Tên đề nghị: <strong>{r.name}</strong>
              </p>
              <p className="profiles-request-reason">{r.reason}</p>
              {r.basic_changes && (
                <dl>
                  {Object.entries({
                    birth_date: "Ngày sinh",
                    gender: "Giới tính",
                    email: "Email",
                    phone: "Số điện thoại",
                    bank: "Ngân hàng",
                    bank_account: "Số tài khoản",
                    province: "Tỉnh thường trú",
                    ward: "Xã/phường thường trú",
                    address: "Địa chỉ thường trú",
                    current_province: "Tỉnh nơi ở hiện tại",
                    current_ward: "Xã/phường nơi ở hiện tại",
                    current_address: "Địa chỉ hiện tại",
                    emergency_phone: "Điện thoại khẩn cấp",
                    marital_status: "Tình trạng hôn nhân",
                    ethnicity: "Dân tộc",
                    religion: "Tôn giáo",
                  })
                    .filter(([key]) => key in (r.basic_changes ?? {}))
                    .map(([key, label]) => (
                      <div key={key}>
                        <dt>{label}</dt>
                        <dd>{r.basic_changes?.[key] || "Để trống"}</dd>
                      </div>
                    ))}
                </dl>
              )}
              {r.decision_reason && <p>Kết quả: {r.decision_reason}</p>}
              <WorkflowBadge workflow={r.workflow} />
              <div className="row-actions">
                {r.status === "pending" &&
                  hasPermission(me, "employees.write") &&
                  r.workflow?.can_act !== false &&
                  r.employee_id !== me.employee_id && (
                    <>
                      <Button
                        onClick={() =>
                          setDecision({ item: r, action: "approve" })
                        }
                      >
                        Duyệt hồ sơ
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setDecision({ item: r, action: "reject" })
                        }
                      >
                        Từ chối
                      </Button>
                    </>
                  )}
                {r.status === "pending" && r.employee_id === me.employee_id && (
                  <Button
                    variant="secondary"
                    onClick={() => setDecision({ item: r, action: "cancel" })}
                  >
                    Hủy yêu cầu
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {!!requests.data && requests.data.total > 30 && (
        <div className="row-actions">
          <Button
            variant="secondary"
            disabled={requestPage === 1}
            onClick={() => setRequestPage(requestPage - 1)}
          >
            Trước
          </Button>
          <span>Trang {requestPage}</span>
          <Button
            variant="secondary"
            disabled={requestPage * 30 >= requests.data.total}
            onClick={() => setRequestPage(requestPage + 1)}
          >
            Sau
          </Button>
        </div>
      )}
      {editing !== undefined && (
        <Modal
          open
          title={editing ? "Sửa bộ phận" : "Thêm bộ phận"}
          onClose={() => setEditing(undefined)}
        >
          <Form
            label="Lưu bộ phận"
            onSubmit={async (f) => {
              await api(
                editing ? `/departments/${editing.id}` : "/departments",
                editing ? "PUT" : "POST",
                {
                  name: f.get("name"),
                  ...(editing
                    ? {
                        version: editing.version,
                        active: f.get("active") === "on",
                      }
                    : {}),
                },
              );
              setEditing(undefined);
              await refresh();
            }}
          >
            <Field label="Tên bộ phận">
              <input
                name="name"
                required
                minLength={2}
                maxLength={80}
                defaultValue={editing?.name}
              />
            </Field>
            {editing && (
              <label className="checkbox">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={editing.active}
                />
                Cho phép phân nhóm mới
              </label>
            )}
            <p className="muted">
              Lưu trữ bộ phận giữ nguyên hồ sơ và lịch sử đã gắn.
            </p>
          </Form>
        </Modal>
      )}
      {employment && (
        <Modal
          open
          title={`Công việc · ${employment.name}`}
          onClose={() => setEmployment(null)}
        >
          <Form
            label="Lưu công việc"
            disabled={!departments.data || !!departments.error}
            onSubmit={async (f) => {
              await api(`/employees/${employment.id}/employment`, "PUT", {
                version: employment.version,
                department_id: f.get("department_id") || null,
                employment_status: f.get("employment_status"),
                position: f.get("position"),
                reason: f.get("reason"),
              });
              setEmployment(null);
              await refresh();
            }}
          >
            {departments.isLoading && (
              <Loading variant="list" label="Đang tải bộ phận…" />
            )}
            {departments.error && (
              <ErrorBox
                error={departments.error}
                retry={() => void departments.refetch()}
              />
            )}
            <Field label="Bộ phận">
              <select
                key={departments.data ? employment.id : "loading"}
                name="department_id"
                defaultValue={employment.department_id || ""}
              >
                <option value="">Chưa phân bộ phận</option>
                {departments.data
                  ?.filter((d) => d.active || d.id === employment.department_id)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                      {d.active ? "" : " · Đã lưu trữ"}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Trạng thái làm việc">
              <select
                name="employment_status"
                defaultValue={employment.employment_status}
              >
                {Object.entries(statuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Chức vụ">
              <input
                name="position"
                required
                maxLength={80}
                defaultValue={employment.position}
              />
            </Field>
            <Field label="Lý do thay đổi">
              <textarea name="reason" required minLength={3} maxLength={500} />
            </Field>
          </Form>
        </Modal>
      )}
      {requesting && (
        <Modal
          open
          title="Đề nghị chỉnh sửa hồ sơ"
          onClose={() => setRequesting(false)}
        >
          <Form
            label="Gửi đề nghị"
            onSubmit={async (f) => {
              await api("/profile-requests", "POST", {
                name: f.get("name"),
                reason: f.get("reason"),
              });
              setRequesting(false);
              if (searchParams.get("center") === "1") {
                navigate("/employee/request-center");
                return;
              }
              if (searchParams.has("create"))
                setSearchParams({}, { replace: true });
              await refresh();
            }}
          >
            <Field label="Tên hiển thị đề nghị">
              <input
                name="name"
                defaultValue={me.name}
                required
                minLength={2}
                maxLength={120}
              />
            </Field>
            <Field label="Lý do">
              <textarea name="reason" required minLength={3} maxLength={500} />
            </Field>
            <p className="muted">
              Tên chỉ cập nhật khi quản lý khác duyệt. Mỗi người có tối đa một
              đề nghị đang chờ.
            </p>
          </Form>
        </Modal>
      )}
      {decision && (
        <Modal
          open
          title="Xử lý đề nghị hồ sơ"
          onClose={() => setDecision(null)}
        >
          <Form
            label="Xác nhận xử lý"
            onSubmit={async (f) => {
              await api(
                `/profile-requests/${decision.item.id}/${decision.action}`,
                "POST",
                { version: decision.item.version, reason: f.get("reason") },
              );
              setDecision(null);
              await refresh();
            }}
          >
            <p>
              {decision.item.current_name} → {decision.item.name}
            </p>
            <Field label="Ghi chú quyết định">
              <textarea name="reason" required />
            </Field>
          </Form>
        </Modal>
      )}
      {historyId && (
        <Modal open title="Lịch sử hồ sơ" onClose={() => setHistoryId(null)}>
          {history.isLoading ? (
            <Loading variant="list" label="Đang tải lịch sử công việc…" />
          ) : history.error ? (
            <ErrorBox error={history.error} retry={() => history.refetch()} />
          ) : !history.data?.length ? (
            <p>Chưa có thay đổi được ghi nhận.</p>
          ) : (
            history.data.map((h, i) => (
              <article className="panel padded" key={i}>
                <strong>
                  {h.actor} · {date(h.created_at)} {clock(h.created_at)}
                </strong>
                <p>{h.reason}</p>
                <p>
                  Tên: {String(h.before.name || "—")} →{" "}
                  {String(h.after.name || "—")}
                </p>
                <p>
                  Chức vụ: {String(h.before.position || "—")} →{" "}
                  {String(h.after.position || "—")}
                </p>
                <p>
                  Trạng thái:{" "}
                  {statuses[
                    h.before.employment_status as keyof typeof statuses
                  ] || "—"}{" "}
                  →{" "}
                  {statuses[
                    h.after.employment_status as keyof typeof statuses
                  ] || "—"}
                </p>
                <p>
                  Bộ phận:{" "}
                  {departments.data?.find(
                    (d) => d.id === h.before.department_id,
                  )?.name || "—"}{" "}
                  →{" "}
                  {departments.data?.find((d) => d.id === h.after.department_id)
                    ?.name || "—"}
                </p>
              </article>
            ))
          )}
        </Modal>
      )}
      {recovering && (
        <RecoveryGrant
          userId={recovering}
          onClose={() => setRecovering(null)}
        />
      )}
    </div>
  );
}
