import { TaskRuleEditor as RuleEditor } from "./TaskRuleEditor";
import "./task-rules.css";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { TaskOccurrence, TaskRule } from "../types";
import { api } from "../api";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { clock, date } from "../time";

const weekdays = [
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
  "Chủ nhật",
];
const fullDate = (value: string) =>
  date(value, { day: "2-digit", month: "2-digit", year: "numeric" });

export function TaskRulesPage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<TaskRule | null | undefined>();
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [running, setRunning] = useState<TaskRule | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["task-rules", page],
    queryFn: () =>
      api<{ items: TaskRule[]; total: number }>(`/task-rules?page=${page}`),
    refetchInterval: 15000,
  });
  const history = useQuery({
    queryKey: ["task-rule-runs", historyId],
    queryFn: () => api<TaskOccurrence[]>(`/task-rules/${historyId}/runs`),
    enabled: !!historyId,
  });
  const reload = () =>
    client.invalidateQueries({
      predicate: (entry) =>
        [
          "task-rules",
          "task-rule-runs",
          "staff-tasks",
          "notifications",
        ].includes(String(entry.queryKey[0])),
    });
  return (
    <div className="task-rules-page">
      <PageHeading
        eyebrow="CÔNG VIỆC"
        title="Giao việc tự động"
        description="Đặt người nhận, ngày và giờ để tạo việc lặp. Theo dõi kết quả từng lượt; quy tắc tạm dừng khi quyền hoặc người nhận không còn hợp lệ."
        action={<Button onClick={() => setEditing(null)}>Thêm quy tắc</Button>}
      />
      <Button
        variant="secondary"
        disabled={query.isFetching}
        onClick={() => query.refetch()}
      >
        Tải lại quy tắc
      </Button>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải quy tắc giao việc…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Empty
          title="Chưa có quy tắc giao việc"
          description="Thêm quy tắc để giao checklist lặp cho nhân viên theo giờ Việt Nam."
        />
      ) : (
        <div className="leave-list">
          {query.data.items.map((item) => (
            <article className="panel padded" key={item.id}>
              <div className="section-heading">
                <h2>{item.title}</h2>
                <Badge tone={item.active ? "green" : ""}>
                  {item.active ? "Đang bật" : "Tạm dừng"}
                </Badge>
              </div>
              <p>
                {item.name} ·{" "}
                {item.weekdays.map((day) => weekdays[day]).join(", ")} ·{" "}
                {item.run_time}
              </p>
              <p>
                Lượt kế tiếp: {fullDate(item.next_run_at)}{" "}
                {clock(item.next_run_at)} · hạn sau {item.due_minutes} phút
              </p>
              <p className="muted">{item.last_result || "Chưa chạy lần nào"}</p>
              <div className="branch-card-actions">
                <Button variant="secondary" onClick={() => setEditing(item)}>
                  Sửa quy tắc
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setHistoryId(item.id)}
                >
                  Lịch sử giao tự động
                </Button>
                <Button
                  variant="secondary"
                  disabled={!item.active}
                  onClick={() => setRunning(item)}
                >
                  Kiểm tra lượt đến hạn
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      {query.data && query.data.total > 30 && (
        <div className="pagination list-pagination">
          <Button
            variant="secondary"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <span>Trang {page}</span>
          <Button
            variant="secondary"
            disabled={page * 30 >= query.data.total || query.isFetching}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        className="task-rule-editor-modal"
        hideHeader
        title={editing ? "Sửa quy tắc giao việc" : "Thêm quy tắc giao việc"}
        wide
      >
        {editing !== undefined && (
          <RuleEditor
            key={editing?.id || "new"}
            initial={editing}
            onBusy={setBusy}
            close={() => {
              if (!busy) setEditing(undefined);
            }}
            saved={async () => {
              setEditing(undefined);
              await reload();
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!running}
        onClose={() => {
          if (!busy) setRunning(null);
        }}
        title="Kiểm tra lượt giao việc"
      >
        {running && (
          <Form
            label="Chạy lượt đến hạn"
            onSubmit={async () => {
              setBusy(true);
              try {
                await api(`/task-rules/${running.id}/run`, "POST", {
                  version: running.version,
                });
                setRunning(null);
                await reload();
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {running.title} · {running.name}
            </p>
            <p>
              Chỉ tạo việc nếu đã đến lượt và còn thời gian hoàn thành. Thao tác
              này không tạo thêm bản sao của lượt đã xử lý.
            </p>
          </Form>
        )}
      </Modal>
      <Modal
        open={!!historyId}
        onClose={() => setHistoryId(null)}
        title="Lịch sử giao tự động"
      >
        {history.isLoading ? (
          <Loading variant="list" label="Đang tải lịch sử giao việc…" />
        ) : history.error ? (
          <ErrorBox error={history.error} retry={() => history.refetch()} />
        ) : !history.data?.length ? (
          <Empty
            title="Chưa có lượt chạy"
            description="Kết quả sẽ xuất hiện khi tới lịch giao việc."
          />
        ) : (
          history.data.map((run) => (
            <p key={run.id}>
              {fullDate(run.run_at)} {clock(run.run_at)} ·{" "}
              {run.status === "created"
                ? "Đã tạo công việc"
                : "Bỏ lượt quá hạn"}
            </p>
          ))
        )}
      </Modal>
    </div>
  );
}
