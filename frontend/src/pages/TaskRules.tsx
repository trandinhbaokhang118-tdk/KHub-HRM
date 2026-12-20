import { TaskRuleEditor as RuleEditor } from "./TaskRuleEditor";
import "./task-rules.css";
import { useState } from "react";
import { Pencil, History, Play, Plus, RotateCcw, Search } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { TaskOccurrence, TaskRule } from "../types";
import { api } from "../api";
import { Button, Empty, ErrorBox, Form, Loading, Modal } from "../components";
import { BranchFilter } from "../BranchFilter";
import { PageNavigation } from "../PageNavigation";
import { clock, date } from "../time";
import { useWorkspace } from "../workspace";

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
  const { me } = useWorkspace();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editing, setEditing] = useState<TaskRule | null | undefined>();
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [running, setRunning] = useState<TaskRule | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [filtered, setFiltered] = useState("");
  const [ruleState, setRuleState] = useState("");
  const [filteredState, setFilteredState] = useState("");
  const query = useQuery({
    queryKey: ["task-rules", me.id, me.branch.id],
    queryFn: async ({ signal }) => {
      const listPage = (number: number) =>
        api<{ items: TaskRule[]; total: number }>(`/task-rules?page=${number}`);
      const first = await listPage(1);
      const rules = new Map(first.items.map((item) => [item.id, item]));
      for (
        let number = 2;
        !signal.aborted && number <= Math.ceil(first.total / 30);
        number++
      ) {
        const result = await listPage(number);
        result.items.forEach((item) => rules.set(item.id, item));
      }
      return [...rules.values()];
    },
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
  const matching = (query.data ?? []).filter(
    (item) =>
      (!filteredState || String(item.active) === filteredState) &&
      item.title.toLocaleLowerCase("vi").includes(filtered),
  );
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * pageSize;
  const visibleItems = matching.slice(offset, offset + pageSize);
  return (
    <div className="task-rules-page sidebar-list-page">
      <h1 className="sr-only">Giao việc tự động</h1>
      {notice && (
        <p role="status" className="tre-notice">
          {notice}
        </p>
      )}
      <div className="task-rules-toolbar">
        <form
          className="task-rules-filters"
          aria-label="Lọc cấu hình giao việc"
          onSubmit={(event) => {
            event.preventDefault();
            setFiltered(search.trim().toLocaleLowerCase("vi"));
            setFilteredState(ruleState);
            setPage(1);
          }}
        >
          <BranchFilter label="Cơ sở" />
          <select
            aria-label="Trạng thái cấu hình"
            value={ruleState}
            onChange={(event) => setRuleState(event.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang bật</option>
            <option value="false">Tạm dừng</option>
          </select>
          <div className="task-rules-search">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Tìm kiếm theo tên"
              placeholder="Tìm kiếm theo tên"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Button className="task-rules-filter" type="submit">
            Lọc
          </Button>
          <Button
            className="task-rules-reset"
            variant="secondary"
            aria-label="Đặt lại bộ lọc"
            title="Đặt lại bộ lọc"
            onClick={() => {
              setSearch("");
              setFiltered("");
              setRuleState("");
              setFilteredState("");
              setPage(1);
              void query.refetch();
            }}
          >
            <RotateCcw size={17} />
          </Button>
        </form>
        <Button className="task-rules-add" onClick={() => setEditing(null)}>
          <Plus size={18} /> Thêm mới
        </Button>
      </div>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải quy tắc giao việc…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div
          className="sidebar-list-table-scroll"
          role="region"
          aria-label="Quy tắc giao việc tự động"
          tabIndex={0}
        >
          <table className="sidebar-list-table">
            <thead>
              <tr>
                {[
                  "#",
                  "Tên cấu hình",
                  "Danh sách công việc",
                  "Giao việc theo",
                  "Chu kỳ",
                  "Độ ưu tiên",
                  "Thao tác",
                ].map((label) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!visibleItems.length && (
                <tr>
                  <td colSpan={7} className="sidebar-list-empty">
                    {filtered || filteredState
                      ? "Không tìm thấy cấu hình phù hợp"
                      : "Chưa có dữ liệu"}
                  </td>
                </tr>
              )}
              {visibleItems.map((item, index) => (
                <tr key={item.id}>
                  <td>{offset + index + 1}</td>
                  <td>
                    <strong>{item.title}</strong>
                    <small>{item.active ? "Đang bật" : "Tạm dừng"}</small>
                    {item.last_result && <small>{item.last_result}</small>}
                  </td>
                  <td>{item.checklist.join(", ")}</td>
                  <td>
                    Nhân viên<small>{item.name}</small>
                  </td>
                  <td>
                    {item.weekdays.length === 7
                      ? "Hằng ngày"
                      : item.weekdays.map((day) => weekdays[day]).join(", ")}
                    <small>
                      {[item.run_time, ...(item.options?.extra_times ?? [])]
                        .sort()
                        .join(", ")}{" "}
                      · Hạn sau {item.due_minutes} phút
                    </small>
                    {item.active && (
                      <small>
                        Lượt tới {fullDate(item.next_run_at)}{" "}
                        {clock(item.next_run_at)}
                      </small>
                    )}
                  </td>
                  <td>
                    <span className="task-rules-priority">Trung bình</span>
                  </td>
                  <td>
                    <div className="branch-card-actions">
                      <Button
                        variant="secondary"
                        aria-label="Sửa quy tắc"
                        title="Sửa quy tắc"
                        onClick={() => setEditing(item)}
                      >
                        <Pencil size={16} />
                      </Button>
                      <Button
                        variant="secondary"
                        aria-label="Lịch sử giao tự động"
                        title="Lịch sử giao tự động"
                        onClick={() => setHistoryId(item.id)}
                      >
                        <History size={16} />
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={!item.active}
                        aria-label="Kiểm tra lượt đến hạn"
                        title="Kiểm tra lượt đến hạn"
                        onClick={() => setRunning(item)}
                      >
                        <Play size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.data && !query.error && (
        <footer
          className="task-rules-pagination list-pagination"
          aria-label="Phân trang cấu hình"
        >
          <select
            aria-label="Số cấu hình mỗi trang"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / trang
              </option>
            ))}
          </select>
          <span>Tổng {matching.length}</span>
          <PageNavigation page={currentPage} pages={pages} onChange={setPage} />
        </footer>
      )}
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        className="task-rule-editor-modal"
        hideHeader
        description={null}
        title={
          editing
            ? "Sửa cấu hình giao việc tự động"
            : "Thêm cấu hình giao việc tự động"
        }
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
            saved={async (message) => {
              setNotice(message);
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
