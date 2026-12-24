import { CalendarField } from "../CalendarField";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Table2,
  List,
  Columns3,
  ChevronDown,
  RotateCw,
  Ellipsis,
} from "lucide-react";
import { api, setActiveBranch } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";
import { PageNavigation } from "../PageNavigation";
import { ErrorBox, Loading } from "../components";
import { dayKey, date, clock } from "../time";
import type { Task } from "../task-types";
import "./tasks-directory.css";

const groups = [
  { id: "overdue", label: "Quá giờ" },
  { id: "todo", label: "Cần thực hiện" },
  { id: "progress", label: "Đang thực hiện" },
  { id: "completed", label: "Đã hoàn thành" },
];
function groupOf(t: Task) {
  if (t.status === "completed") return "completed";
  if (t.overdue) return "overdue";
  return t.status === "submitted" || t.checklist.some((x) => x.done)
    ? "progress"
    : "todo";
}
const priorityName = { low: "Thấp", medium: "Trung bình", high: "Cao" };
const statuses = {
  assigned: "Được giao",
  submitted: "Chờ kiểm tra",
  completed: "Đã hoàn thành",
  cancelled: "Đã hủy",
};
const initial = () => ({
  from: dayKey(new Date().toISOString()),
  to: dayKey(new Date().toISOString()),
  q: "",
  status: "",
  priority: "",
  employee: "",
});

export function TaskDirectory({
  mine,
  onCreate,
  onOpen,
}: {
  mine: boolean;
  onCreate: (kind: "single" | "checklist") => void;
  onOpen: (t: Task) => void;
}) {
  const { me } = useWorkspace();
  const [view, setView] = useState("table");
  const [draft, setDraft] = useState(initial);
  const [filter, setFilter] = useState(initial);
  const [advanced, setAdvanced] = useState(false);
  const [menu, setMenu] = useState(false);
  const quickButton = useRef<HTMLButtonElement>(null);
  const client = useQueryClient();
  const advancedCount = [filter.status, filter.priority, filter.employee].filter(
    Boolean,
  ).length;
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: me.role === "owner" && !mine,
  });
  const query = useQuery({
    queryKey: ["staff-tasks", me.branch.id, mine, filter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (mine) params.set("mine", "true");
      if (filter.from) params.set("due_from", filter.from);
      if (filter.to) params.set("due_to", filter.to);
      if (filter.q) params.set("q", filter.q);
      if (filter.status) params.set("status", filter.status);
      if (filter.priority) params.set("priority", filter.priority);
      if (filter.employee) params.set("employee_id", filter.employee);
      const items: Task[] = [];
      let total = 0;
      for (let page = 1; ; page++) {
        params.set("page", String(page));
        const next = await api<{ items: Task[]; total: number }>(
          `/staff-tasks?${params}`,
        );
        items.push(...next.items);
        total = next.total;
        if (items.length >= total) break;
        if (!next.items.length)
          throw new Error("Danh sách đã thay đổi. Vui lòng tải lại.");
      }
      return items;
    },
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const total = query.data?.length || 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => {
    setPage(1);
  }, [filter, mine, me.branch.id, pageSize]);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  const tasks = (query.data || []).slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  function taskCard(t: Task) {
    return (
      <button className="td-task-card" key={t.id} onClick={() => onOpen(t)}>
        <strong>{t.title}</strong>
        <span>{t.name}</span>
        <small>
          {date(t.due_at)} {clock(t.due_at)} ·{" "}
          {priorityName[t.priority || "medium"]}
        </small>
        <small>
          {statuses[t.status]} · {t.checklist.filter((x) => x.done).length}/
          {t.checklist.length} đầu việc
        </small>
      </button>
    );
  }
  return (
    <section className="task-directory">
      <h1 className="sr-only">
        {mine && me.role === "owner" && me.branch.demo && !me.employee_id
          ? "Công việc tôi đã giao"
          : mine
            ? "Công việc cá nhân"
            : "Danh sách công việc"}
      </h1>
      <div className="td-toolbar">
        <div className="td-views" role="group" aria-label="Chế độ công việc">
          {[
            { id: "table", label: "Dạng bảng", Icon: Table2 },
            { id: "list", label: "Dạng danh sách", Icon: List },
            { id: "columns", label: "Dạng cột", Icon: Columns3 },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              aria-label={label}
              title={label}
              aria-pressed={view === id}
              onClick={() => setView(id)}
            >
              <Icon size={21} />
            </button>
          ))}
        </div>
        <form
          className="td-filter"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter({ ...draft });
          }}
        >
          {branches.data ? (
            <select
              aria-label="Chi nhánh công việc"
              value={me.branch.id}
              onChange={(e) => {
                setActiveBranch(e.target.value);
                window.location.assign("/tasks");
              }}
            >
              {!branches.data.some((b) => b.id === me.branch.id) && (
                <option value={me.branch.id}>{me.branch.name}</option>
              )}
              {branches.data
                .filter((b) => b.active || b.id === me.branch.id)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </select>
          ) : (
            <span className="td-current-branch">{me.branch.name}</span>
          )}
          <div className="td-date-range">
            <CalendarField
              type="date"
              aria-label="Hạn từ ngày"
              value={draft.from}
              onChange={(e) => setDraft({ ...draft, from: e.target.value })}
            />
            <span>–</span>
            <CalendarField
              type="date"
              aria-label="Hạn đến ngày"
              value={draft.to}
              min={draft.from}
              onChange={(e) => setDraft({ ...draft, to: e.target.value })}
            />
          </div>
          <div className="td-filter-actions">
            <input
              aria-label="Tìm công việc"
              placeholder="Tìm công việc"
              value={draft.q}
              maxLength={120}
              onChange={(e) => setDraft({ ...draft, q: e.target.value })}
            />
            <button
              type="button"
              className="td-advanced-toggle"
              aria-label="Bộ lọc công việc mở rộng"
              aria-expanded={advanced}
              onClick={() => setAdvanced(!advanced)}
            >
              <Ellipsis size={19} />
              {advancedCount > 0 && <b>{advancedCount}</b>}
            </button>
            <button className="td-blue" type="submit">
              Lọc
            </button>
            <button
              type="button"
              className="td-reset"
              aria-label="Đặt lại bộ lọc công việc"
              onClick={() => {
                const next = initial();
                setDraft(next);
                setFilter(next);
                void client.invalidateQueries({
                  queryKey: ["staff-tasks", me.branch.id, mine, next],
                  exact: true,
                });
              }}
            >
              <RotateCw size={18} />
            </button>
          </div>
        </form>
        {!mine && hasPermission(me, "tasks.write") && (
          <div
            className="td-quick"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
            }}
            onKeyDown={(e) => {
              if (menu && e.key === "Escape") {
                setMenu(false);
                quickButton.current?.focus();
              }
            }}
          >
            <button
              className="td-blue"
              ref={quickButton}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <ChevronDown size={18} />
              Giao việc nhanh
            </button>
            {menu && (
              <div className="td-quick-menu">
                {[
                  { kind: "single" as const, label: "Giao việc lẻ" },
                  { kind: "checklist" as const, label: "Giao checklist" },
                ].map((x) => (
                  <button
                    key={x.kind}
                    onClick={() => {
                      setMenu(false);
                      onCreate(x.kind);
                    }}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {advanced && (
        <div className="td-advanced">
          <label>
            Trạng thái
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
            >
              <option value="">Tất cả trạng thái</option>
              {Object.entries(statuses).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Độ ưu tiên
            <select
              value={draft.priority}
              onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
            >
              <option value="">Tất cả mức ưu tiên</option>
              {Object.entries(priorityName).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Được giao cho
            <select
              value={draft.employee}
              onChange={(e) => setDraft({ ...draft, employee: e.target.value })}
            >
              <option value="">Tất cả người nhận</option>
              {[
                ...new Map(
                  (query.data || []).map((t) => [t.employee_id, t.name]),
                ).entries(),
              ].map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <>
          {view === "table" ? (
            <div
              className="td-table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Bảng công việc"
            >
              <table>
                <thead>
                  <tr>
                    <th>Công việc</th>
                    <th>Được giao cho</th>
                    <th>Hạn hoàn thành</th>
                    <th>Độ ưu tiên</th>
                    <th>Phạt</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <button className="td-title" onClick={() => onOpen(t)}>
                          {t.title}
                        </button>
                        <small>
                          {statuses[t.status]}
                          {t.overdue ? " · Quá giờ" : ""}
                        </small>
                      </td>
                      <td data-label="Được giao cho">{t.name}</td>
                      <td data-label="Hạn hoàn thành">
                        {date(t.due_at)} {clock(t.due_at)}
                      </td>
                      <td data-label="Độ ưu tiên">
                        {priorityName[t.priority || "medium"]}
                      </td>
                      <td data-label="Phạt">—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!tasks.length && <p className="td-empty">Chưa có dữ liệu</p>}
            </div>
          ) : (
            <div className={view === "columns" ? "td-columns" : "td-list"}>
              {groups.map((g) => {
                const items = tasks.filter(
                  (t) => t.status !== "cancelled" && groupOf(t) === g.id,
                );
                const isCollapsed = collapsed.includes(g.id);
                return (
                  <section className={`td-group td-${g.id}`} key={g.id}>
                    <button
                      className="td-group-heading"
                      aria-expanded={!isCollapsed}
                      onClick={() =>
                        setCollapsed(
                          isCollapsed
                            ? collapsed.filter((id) => id !== g.id)
                            : [...collapsed, g.id],
                        )
                      }
                    >
                      <ChevronDown size={15} />
                      <span>{g.label}</span>
                      <b>{items.length}</b>
                    </button>
                    {!isCollapsed && (
                      <div className="td-group-content">
                        {items.length ? (
                          items.map(taskCard)
                        ) : (
                          <p className="td-empty">Chưa có dữ liệu</p>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
          {view !== "table" && tasks.some((t) => t.status === "cancelled") && (
            <details className="td-cancelled">
              <summary>
                Đã hủy ({tasks.filter((t) => t.status === "cancelled").length})
              </summary>
              {tasks.filter((t) => t.status === "cancelled").map(taskCard)}
            </details>
          )}
          <footer
            className="td-pagination list-pagination"
            aria-label="Phân trang công việc"
          >
            <select
              aria-label="Số công việc mỗi trang"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / trang
                </option>
              ))}
            </select>
            <span>Tổng {total}</span>
            <PageNavigation
              page={page}
              pages={pageCount}
              busy={query.isFetching}
              onChange={setPage}
            />
          </footer>
        </>
      )}
      {query.isFetching && !query.isLoading && (
        <span role="status">Đang cập nhật…</span>
      )}
    </section>
  );
}
