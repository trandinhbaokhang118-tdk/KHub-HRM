import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Copy, Pencil, Plus, RotateCcw } from "lucide-react";
import "./approval-workflows.css";
import { api } from "./api";
import {
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "./components";
import { date, clock } from "./time";
import type { ApprovalKind } from "./types";

export type WorkflowProgress = {
  case_id: string;
  step: number;
  total: number;
  status: string;
  label: string;
  can_act: boolean;
};
type Step = { name: string; reviewers: string[] };
type Case = {
  id: string;
  kind: ApprovalKind;
  name: string;
  version: number;
  cycle: number;
  current_step: number;
  status: string;
  path: string;
  can_reroute: boolean;
  steps: { name: string; reviewers: { id: string; name: string }[] }[];
  events?: {
    version: number;
    action: string;
    reason: string;
    actor: string;
    created_at: string;
  }[];
};
type Definition = {
  kind: ApprovalKind;
  version: number;
  active: boolean;
  steps: Step[];
  reason: string;
};
const labels: Record<ApprovalKind, string> = {
  leave: "Nghỉ phép",
  attendance: "Bổ sung công",
  profile: "Chỉnh sửa hồ sơ",
  task: "Hoàn thành công việc",
  swap: "Đổi ca",
};
const statuses: Record<string, string> = {
  pending: "Đang chờ",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  returned: "Trả lại",
  cancelled: "Đã hủy",
};
const actions: Record<string, string> = {
  create: "Gửi yêu cầu",
  approve: "Duyệt bước",
  reject: "Từ chối",
  return: "Trả lại",
  cancel: "Hủy",
  reroute: "Đổi người duyệt",
};

function CaseHistory({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ["approval-case", id],
    queryFn: () => api<Case>(`/approval-cases/${id}`),
  });
  if (query.isLoading) return <Loading label="Đang tải tiến trình duyệt…" />;
  if (query.error)
    return <ErrorBox error={query.error} retry={() => query.refetch()} />;
  if (!query.data) return null;
  const item = query.data;
  return (
    <>
      <p>
        {labels[item.kind]} · {item.name} · Lần gửi {item.cycle} ·{" "}
        {statuses[item.status]}
      </p>
      <ol>
        {item.steps.map((step, index) => (
          <li key={index}>
            <strong>{step.name}</strong> ·{" "}
            {step.reviewers.map((r) => r.name).join(" / ")} ·{" "}
            {index < item.current_step
              ? "Đã qua bước"
              : index === item.current_step && item.status === "pending"
                ? "Đang chờ"
                : ""}
          </li>
        ))}
      </ol>
      <h3>Lịch sử quyết định</h3>
      {item.events?.map((event) => (
        <p key={event.version}>
          {date(event.created_at)} {clock(event.created_at)} · {event.actor} ·{" "}
          {actions[event.action] || event.action}: {event.reason}
        </p>
      ))}
    </>
  );
}

export function WorkflowBadge({
  workflow,
}: {
  workflow?: WorkflowProgress | null;
}) {
  const [open, setOpen] = useState(false);
  if (!workflow) return null;
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {statuses[workflow.status]} · Bước {workflow.step}/{workflow.total}:{" "}
        {workflow.label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Tiến trình phê duyệt"
      >
        {open && <CaseHistory id={workflow.case_id} />}
      </Modal>
    </>
  );
}

function StepsEditor({
  kind,
  steps,
  onChange,
  max = 5,
}: {
  kind: ApprovalKind;
  steps: Step[];
  onChange: (steps: Step[]) => void;
  max?: number;
}) {
  const [q, setQ] = useState(""),
    [page, setPage] = useState(1);
  const reviewers = useQuery({
    queryKey: ["workflow-reviewers", kind, q, page],
    queryFn: () =>
      api<{ items: { user_id: string; name: string }[]; total: number }>(
        `/approval-workflows/reviewers?kind=${kind}&q=${encodeURIComponent(q)}&page=${page}`,
      ),
  });
  const update = (index: number, step: Step) =>
    onChange(steps.map((s, i) => (i === index ? step : s)));
  return (
    <>
      <Field label="Tìm người có quyền duyệt">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          maxLength={120}
        />
      </Field>
      {reviewers.isLoading ? (
        <Loading label="Đang tải người duyệt…" />
      ) : reviewers.error ? (
        <ErrorBox error={reviewers.error} retry={() => reviewers.refetch()} />
      ) : (
        <>
          <p className="muted">
            Chỉ chọn người có quyền hiện tại. Mỗi bước cần 1–10 người thay thế,
            một người quyết định là đủ. Mỗi người chỉ xuất hiện ở một bước.
          </p>
          {steps.map((step, index) => (
            <fieldset key={index} className="workflow-step">
              <legend>Bước {index + 1}</legend>
              <Field label={`Tên bước ${index + 1}`}>
                <input
                  value={step.name}
                  required
                  minLength={2}
                  maxLength={80}
                  onChange={(e) =>
                    update(index, { ...step, name: e.target.value })
                  }
                />
              </Field>
              {step.reviewers.length > 0 && (
                <p>
                  Đã chọn {step.reviewers.length} người.{" "}
                  {step.reviewers.map((id) => (
                    <Button
                      key={id}
                      variant="secondary"
                      onClick={() =>
                        update(index, {
                          ...step,
                          reviewers: step.reviewers.filter((uid) => uid !== id),
                        })
                      }
                    >
                      Bỏ{" "}
                      {reviewers.data?.items.find((r) => r.user_id === id)
                        ?.name || id}
                    </Button>
                  ))}
                </p>
              )}
              {reviewers.data?.items.map((person) => (
                <label key={person.user_id} style={{ display: "block" }}>
                  <input
                    type="checkbox"
                    checked={step.reviewers.includes(person.user_id)}
                    disabled={
                      !step.reviewers.includes(person.user_id) &&
                      (steps.some((s) =>
                        s.reviewers.includes(person.user_id),
                      ) ||
                        step.reviewers.length >= 10)
                    }
                    onChange={(e) =>
                      update(index, {
                        ...step,
                        reviewers: e.target.checked
                          ? [...step.reviewers, person.user_id]
                          : step.reviewers.filter(
                              (id) => id !== person.user_id,
                            ),
                      })
                    }
                  />{" "}
                  {person.name}
                </label>
              ))}
              {!reviewers.data?.items.length && (
                <p>
                  Không có người phù hợp. Cấp quyền tại Vai trò & phân quyền rồi
                  tải lại.
                </p>
              )}
              <Button
                variant="secondary"
                onClick={() => onChange(steps.filter((_, i) => i !== index))}
              >
                Bỏ bước {index + 1}
              </Button>
            </fieldset>
          ))}
          <div className="row-actions">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Người duyệt trước
            </Button>
            <span>Trang {page}</span>
            <Button
              variant="secondary"
              disabled={page * 30 >= (reviewers.data?.total || 0)}
              onClick={() => setPage(page + 1)}
            >
              Người duyệt sau
            </Button>
            <Button variant="secondary" onClick={() => reviewers.refetch()}>
              Tải lại người duyệt
            </Button>
          </div>
        </>
      )}
      <Button
        variant="secondary"
        disabled={steps.length >= max}
        onClick={() =>
          onChange([
            ...steps,
            { name: `Kiểm tra bước ${steps.length + 1}`, reviewers: [] },
          ])
        }
      >
        Thêm bước duyệt
      </Button>
    </>
  );
}

function DefinitionForm({
  initial,
  item,
  saved,
}: {
  initial?: Definition;
  item: Definition;
  saved: () => Promise<unknown>;
}) {
  const [steps, setSteps] = useState<Step[]>(initial?.steps ?? item.steps),
    [active, setActive] = useState(initial?.active ?? item.active),
    [busy, setBusy] = useState(false);
  return (
    <Form
      label="Lưu phiên bản quy trình"
      disabled={
        busy ||
        (active && (!steps.length || steps.some((s) => !s.reviewers.length)))
      }
      onSubmit={async (data) => {
        setBusy(true);
        try {
          await api(`/approval-workflows/${item.kind}`, "POST", {
            expected_version: item.version,
            active,
            steps,
            reason: String(data.get("reason")),
          });
          await saved();
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        <label>
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />{" "}
          Áp dụng duyệt nhiều bước cho yêu cầu gửi mới
        </label>
        <StepsEditor kind={item.kind} steps={steps} onChange={setSteps} />
        <Field label="Lý do thay đổi quy trình">
          <textarea name="reason" required minLength={5} maxLength={500} />
        </Field>
      </fieldset>
      <p className="muted">
        Phiên bản {item.version}. Yêu cầu đã gửi giữ nguyên quy trình đã chụp.
        Tắt cấu hình đưa yêu cầu mới về quy tắc duyệt độc lập một bước.
      </p>
    </Form>
  );
}

function RerouteForm({
  item,
  saved,
}: {
  item: Case;
  saved: () => Promise<unknown>;
}) {
  const [steps, setSteps] = useState<Step[]>(
    item.steps
      .slice(item.current_step)
      .map((s) => ({ name: s.name, reviewers: s.reviewers.map((r) => r.id) })),
  );
  const [busy, setBusy] = useState(false);
  return (
    <Form
      label="Xác nhận đổi các bước còn lại"
      disabled={busy || !steps.length || steps.some((s) => !s.reviewers.length)}
      onSubmit={async (data) => {
        setBusy(true);
        try {
          await api(`/approval-cases/${item.id}/reroute`, "POST", {
            version: item.version,
            steps,
            reason: String(data.get("reason")),
          });
          await saved();
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>
        Các bước đã hoàn tất được giữ nguyên. Không chọn lại người đã duyệt hoặc
        người tham gia yêu cầu. Tổng số bước tối đa 5.
      </p>
      <fieldset disabled={busy}>
        <StepsEditor
          kind={item.kind}
          steps={steps}
          onChange={setSteps}
          max={5 - item.current_step}
        />
        <Field label="Lý do đổi người duyệt">
          <textarea name="reason" required minLength={5} maxLength={500} />
        </Field>
      </fieldset>
    </Form>
  );
}

export function ApprovalWorkflowSettings() {
  const client = useQueryClient();
  const [tab, setTab] = useState<"directory" | "progress">("directory");
  const [kind, setKind] = useState("");
  const [filter, setFilter] = useState("");
  const [action, setAction] = useState<{ source?: Definition } | null>(null);
  const [editing, setEditing] = useState<Definition | null>(null),
    [selected, setSelected] = useState<Case | null>(null),
    [history, setHistory] = useState<string | null>(null),
    [status, setStatus] = useState("pending"),
    [page, setPage] = useState(1);
  const definitions = useQuery({
    queryKey: ["approval-workflows"],
    queryFn: () => api<Definition[]>("/approval-workflows"),
  });
  const cases = useQuery({
    queryKey: ["approval-cases", status, page],
    queryFn: () =>
      api<{ items: Case[]; total: number }>(
        `/approval-cases?status=${status}&page=${page}`,
      ),
  });
  const rows = definitions.data ?? [];
  const visible = rows.filter((item) => !filter || item.kind === filter);
  const available = rows.filter((item) =>
    action?.source ? item.kind !== action.source.kind : item.version === 0,
  );
  return (
    <>
      <div className="aw-tabs" role="group" aria-label="Nội dung quy trình">
        <Button
          variant="secondary"
          aria-pressed={tab === "directory"}
          onClick={() => setTab("directory")}
        >
          Cấu hình quy trình
        </Button>
        <Button
          variant="secondary"
          aria-pressed={tab === "progress"}
          onClick={() => setTab("progress")}
        >
          Theo dõi tiến trình
        </Button>
      </div>
      {tab === "directory" ? (
        <section className="aw-directory" aria-label="Danh sách quy trình">
          <div className="aw-toolbar">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setFilter(kind);
              }}
            >
              <select
                aria-label="Loại yêu cầu"
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                <option value="">Tất cả loại yêu cầu</option>
                {rows.map((item) => (
                  <option key={item.kind} value={item.kind}>
                    {labels[item.kind]}
                  </option>
                ))}
              </select>
              <Button type="submit">Lọc</Button>
              <Button
                variant="secondary"
                aria-label="Đặt lại bộ lọc và tải lại"
                title="Đặt lại và tải lại"
                onClick={() => {
                  setKind("");
                  setFilter("");
                  void definitions.refetch();
                }}
              >
                <RotateCcw size={16} />
              </Button>
            </form>
            <Button
              disabled={!rows.some((item) => item.version === 0)}
              onClick={() => setAction({})}
            >
              <Plus size={17} /> Thêm cấu hình
            </Button>
          </div>
          {definitions.isLoading ? (
            <Loading />
          ) : definitions.error ? (
            <ErrorBox
              error={definitions.error}
              retry={() => definitions.refetch()}
            />
          ) : (
            <div
              className="aw-table-wrap"
              role="region"
              aria-label="Bảng cấu hình quy trình"
              tabIndex={0}
            >
              <table className="aw-table">
                <thead>
                  <tr>
                    <th scope="col">Loại yêu cầu</th>
                    <th scope="col">Các cấp phê duyệt</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Phiên bản</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {!visible.length && (
                    <tr>
                      <td colSpan={5}>Chưa có quy trình phù hợp.</td>
                    </tr>
                  )}
                  {visible.map((item) => (
                    <tr key={item.kind}>
                      <th scope="row">{labels[item.kind]}</th>
                      <td>
                        {item.active ? `${item.steps.length} bước` : "1 bước"}
                      </td>
                      <td>
                        <span className="aw-status" data-active={item.active}>
                          {item.active ? "Đang áp dụng" : "Duyệt mặc định"}
                        </span>
                      </td>
                      <td>{item.version ? `v${item.version}` : "—"}</td>
                      <td>
                        <div className="aw-actions">
                          <Button
                            variant="secondary"
                            aria-label={`Cấu hình ${labels[item.kind].toLowerCase()}`}
                            title="Cấu hình"
                            onClick={() => setEditing(item)}
                          >
                            <Pencil size={16} />
                          </Button>
                          {item.version > 0 && (
                            <Button
                              variant="secondary"
                              aria-label={`Sao chép ${labels[item.kind].toLowerCase()}`}
                              title="Sao chép"
                              onClick={() => setAction({ source: item })}
                            >
                              <Copy size={16} />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {definitions.data && (
            <p className="aw-count" role="status">
              Hiển thị {visible.length}/{rows.length} loại yêu cầu
            </p>
          )}
        </section>
      ) : (
        <section className="panel padded completed-feature">
          <h2>Theo dõi quy trình đã gửi</h2>
          <Field label="Trạng thái quy trình">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="pending">Đang chờ</option>
              <option value="all">Tất cả</option>
            </select>
          </Field>
          <Button variant="secondary" onClick={() => cases.refetch()}>
            Tải lại tiến trình
          </Button>
          {cases.isLoading ? (
            <Loading />
          ) : cases.error ? (
            <ErrorBox error={cases.error} retry={() => cases.refetch()} />
          ) : !cases.data?.items.length ? (
            <Empty
              title="Chưa có quy trình phù hợp"
              description="Yêu cầu dùng cấu hình nhiều bước sẽ xuất hiện ở đây."
            />
          ) : (
            cases.data.items.map((item) => (
              <article className="panel padded" key={item.id}>
                <h3>
                  {labels[item.kind]} · {item.name}
                </h3>
                <p>
                  {statuses[item.status]} · Bước{" "}
                  {Math.min(item.current_step + 1, item.steps.length)}/
                  {item.steps.length} · Lần gửi {item.cycle}
                </p>
                <div className="row-actions">
                  <Button
                    variant="secondary"
                    onClick={() => setHistory(item.id)}
                  >
                    Xem tiến trình
                  </Button>
                  {item.can_reroute && (
                    <Button
                      variant="secondary"
                      onClick={() => setSelected(item)}
                    >
                      Đổi người duyệt còn lại
                    </Button>
                  )}
                  <Link className="text-button" to={item.path}>
                    Mở trang nghiệp vụ
                  </Link>
                </div>
              </article>
            ))
          )}
          <div className="row-actions">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Trang trước
            </Button>
            <span>Trang {page}</span>
            <Button
              variant="secondary"
              disabled={page * 30 >= (cases.data?.total || 0)}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </Button>
          </div>
        </section>
      )}
      <Modal
        open={!!editing && !action}
        onClose={() => setEditing(null)}
        title="Cấu hình quy trình phê duyệt"
      >
        {editing && !action && (
          <DefinitionForm
            key={`${editing.kind}:${editing.version}`}
            item={editing}
            saved={async () => {
              setEditing(null);
              await client.invalidateQueries();
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!action}
        title={action?.source ? "Sao chép cấu hình" : "Thêm cấu hình"}
        onClose={() => {
          setAction(null);
          setEditing(null);
        }}
      >
        {action && (
          <>
            <Field label="Loại yêu cầu đích">
              <select
                value={editing?.kind ?? ""}
                onChange={(event) =>
                  setEditing(
                    available.find(
                      (item) => item.kind === event.target.value,
                    ) ?? null,
                  )
                }
              >
                <option value="">Chọn loại yêu cầu</option>
                {available.map((item) => (
                  <option key={item.kind} value={item.kind}>
                    {labels[item.kind]}
                  </option>
                ))}
              </select>
            </Field>
            {action.source &&
              editing?.version !== undefined &&
              editing.version > 0 && (
                <p>
                  Lưu sẽ tạo phiên bản mới cho{" "}
                  {labels[editing.kind].toLowerCase()}.
                </p>
              )}
            {editing && (
              <DefinitionForm
                key={editing.kind}
                item={editing}
                initial={action.source}
                saved={async () => {
                  setEditing(null);
                  setAction(null);
                  await client.invalidateQueries();
                }}
              />
            )}
          </>
        )}
      </Modal>
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Đổi người duyệt còn lại"
      >
        {selected && (
          <RerouteForm
            key={`${selected.id}:${selected.version}`}
            item={selected}
            saved={async () => {
              setSelected(null);
              await client.invalidateQueries();
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!history}
        onClose={() => setHistory(null)}
        title="Tiến trình phê duyệt"
      >
        {history && <CaseHistory id={history} />}
      </Modal>
    </>
  );
}
