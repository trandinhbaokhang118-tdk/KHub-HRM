import { PersonalTasks } from "./PersonalTasks";
import { WorkflowBadge } from "../ApprovalWorkflows";
import { useState } from "react";
import { CheckCircle2, Clock3 } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { PrivateFiles } from "../PrivateFiles";
import { permissionForEmployee } from "../access";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Modal,
} from "../components";
import { date, clock } from "../time";
import { TaskDirectory } from "./TaskDirectory";
import { CreateTask } from "./TaskCreate";
import type { Task } from "../task-types";

const labels = {
  assigned: "Đang thực hiện",
  submitted: "Chờ kiểm tra",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
const actions: Record<string, string> = {
  create: "Giao việc",
  progress: "Cập nhật",
  submit: "Gửi kiểm tra",
  approve: "Duyệt",
  return: "Trả lại",
  cancel: "Hủy",
};

export function TasksPage({ mine = false }: { mine?: boolean }) {
  const { me } = useWorkspace();
  return <TasksContent key={`${me.branch.id}:${mine}`} mine={mine} />;
}

function TasksContent({ mine }: { mine: boolean }) {
  const { me, refresh } = useWorkspace();
  const [creating, setCreating] = useState<"single" | "checklist" | null>(null);
  const [selected, setSelected] = useState<Task | null>(null);
  const [decision, setDecision] = useState<{
    task: Task;
    action: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  if (mine && !me.employee_id && !(me.role === "owner" && me.branch.demo))
    return (
      <Empty
        title="Tài khoản chưa có hồ sơ nhân viên"
        description="Trang này dành cho công việc được giao cho chính nhân viên. Bạn vẫn có thể quản lý công việc của đội ngũ từ danh sách."
      />
    );
  return (
    <>
      {mine && me.role === "employee" && !me.can_manage_branch ? (
        <PersonalTasks onOpen={setSelected} />
      ) : (
        <TaskDirectory
          mine={mine}
          onCreate={setCreating}
          onOpen={setSelected}
        />
      )}
      {selected && (
        <Modal
          open
          wide
          title={selected.title}
          onClose={() => setSelected(null)}
        >
          {[selected].map((t) => (
            <article className="panel padded task-card" key={t.id}>
              <div className="section-heading">
                <div>
                  <Badge
                    tone={
                      t.status === "completed"
                        ? "green"
                        : t.status === "submitted"
                          ? "amber"
                          : "gray"
                    }
                  >
                    {labels[t.status]}
                  </Badge>
                  {t.overdue && <Badge tone="amber">Quá hạn</Badge>}
                  <h2>{t.title}</h2>
                  <p>
                    {t.name} · <Clock3 size={14} /> {date(t.due_at)}{" "}
                    {clock(t.due_at)}
                  </p>
                </div>
                <CheckCircle2 size={24} />
              </div>
              {t.description && (
                <p className="task-description">{t.description}</p>
              )}
              {t.require_photo && (
                <p className="muted">
                  Cần ít nhất {t.min_photos ?? 1} ảnh trước khi gửi kiểm tra.
                  {t.camera_only && " Chỉ chụp ảnh trực tiếp."}
                </p>
              )}
              <Checklist
                key={`${t.id}:${t.version}`}
                task={t}
                canEdit={
                  t.employee_id === me.employee_id && t.status === "assigned"
                }
                refresh={refresh}
                updated={setSelected}
              />
              <WorkflowBadge workflow={t.workflow} />
              <div className="row-actions">
                {t.status === "assigned" &&
                  t.employee_id === me.employee_id && (
                    <Button
                      disabled={
                        !t.checklist.every((x) => x.done) ||
                        (t.allow_late === false && t.overdue)
                      }
                      onClick={() => setDecision({ task: t, action: "submit" })}
                    >
                      {t.allow_late === false && t.overdue
                        ? "Đã hết hạn gửi"
                        : "Gửi kiểm tra"}
                    </Button>
                  )}
                {t.status === "submitted" &&
                  t.workflow?.can_act !== false &&
                  permissionForEmployee(me, "tasks.review", t.department_id) &&
                  t.employee_id !== me.employee_id && (
                    <>
                      <Button
                        onClick={() =>
                          setDecision({ task: t, action: "approve" })
                        }
                      >
                        Duyệt hoàn thành
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setDecision({ task: t, action: "return" })
                        }
                      >
                        Trả lại
                      </Button>
                    </>
                  )}
                <PrivateFiles
                  path={`/staff-tasks/${t.id}/files`}
                  objectVersion={t.version}
                  canUpload={
                    t.employee_id === me.employee_id && t.status === "assigned"
                  }
                  canDelete={
                    me.role === "owner" ||
                    (t.employee_id === me.employee_id &&
                      t.status === "assigned")
                  }
                  imagesOnly
                  cameraOnly={t.require_photo && t.camera_only}
                />
                {permissionForEmployee(me, "tasks.write", t.department_id) &&
                  ["assigned", "submitted"].includes(t.status) && (
                    <Button
                      variant="ghost"
                      onClick={() => setDecision({ task: t, action: "cancel" })}
                    >
                      Hủy việc
                    </Button>
                  )}
              </div>
              <details className="leave-history">
                <summary>Lịch sử công việc ({t.history.length})</summary>
                {t.history.map((h, i) => (
                  <p key={i}>
                    <strong>
                      {actions[h.action] || h.action} · {h.actor}
                    </strong>
                    <br />
                    {h.reason}
                    <br />
                    <small>
                      {date(h.created_at)} {clock(h.created_at)}
                    </small>
                  </p>
                ))}
              </details>
            </article>
          ))}
        </Modal>
      )}
      {creating && (
        <CreateTask
          kind={creating}
          close={() => setCreating(null)}
          saved={refresh}
        />
      )}
      {decision && (
        <Modal
          title={actions[decision.action] + " công việc"}
          open
          onClose={() => {
            if (!busy) setDecision(null);
          }}
        >
          <Form
            label="Xác nhận"
            onSubmit={async (f) => {
              setBusy(true);
              try {
                await api(
                  `/staff-tasks/${decision.task.id}/${decision.action}`,
                  "POST",
                  { version: decision.task.version, reason: f.get("reason") },
                );
                await refresh();
                setSelected(null);
                setDecision(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {decision.task.title} · {decision.task.name}
            </p>
            <Field label="Ghi chú / lý do">
              <textarea name="reason" required />
            </Field>
          </Form>
        </Modal>
      )}
    </>
  );
}

function Checklist({
  task,
  canEdit,
  refresh,
  updated,
}: {
  task: Task;
  canEdit: boolean;
  refresh: () => Promise<void>;
  updated: (task: Task) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null);
  const [checked, setChecked] = useState(task.checklist.map((row) => row.done));
  return (
    <>
      <div className="task-checklist">
        {task.checklist.map((x, i) => (
          <label key={i}>
            <input
              type="checkbox"
              checked={checked[i]}
              disabled={!canEdit || busy}
              onChange={async (e) => {
                const next = checked.map((value, index) =>
                  index === i ? e.target.checked : value,
                );
                setChecked(next);
                setBusy(true);
                setError(null);
                try {
                  const result = await api<Task>(
                    `/staff-tasks/${task.id}/progress`,
                    "PUT",
                    {
                      version: task.version,
                      done: next,
                    },
                  );
                  updated(result);
                  await refresh();
                } catch (err) {
                  setChecked(task.checklist.map((row) => row.done));
                  setError(err);
                } finally {
                  setBusy(false);
                }
              }}
            />
            <span>{x.label}</span>
          </label>
        ))}
      </div>
      {error && <ErrorBox error={error} />}
    </>
  );
}
