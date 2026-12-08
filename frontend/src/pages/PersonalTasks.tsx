import { CalendarField } from "../CalendarField";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, Headphones, Home } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { ErrorBox, Loading, Modal } from "../components";
import { EmployeeBackButton } from "../EmployeeBackButton";
import type { Task } from "../task-types";
import { clock, date } from "../time";
import { useWorkspace } from "../workspace";
import "./personal-tasks.css";

const groups = [
  ["all", "Tất cả"],
  ["overdue", "Quá giờ"],
  ["todo", "Cần thực hiện"],
  ["progress", "Đang thực hiện"],
  ["completed", "Đã hoàn thành"],
  ["not_generated", "Chưa phát sinh"],
] as const;
type Group = (typeof groups)[number][0];
const priorities = {
  "": "Tất cả",
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
};
const statuses = {
  "": "Tất cả trạng thái",
  assigned: "Được giao",
  submitted: "Chờ kiểm tra",
  completed: "Đã hoàn thành",
  cancelled: "Đã hủy",
};
const defaults = { from: "", to: "", priority: "", status: "", q: "" };

function taskGroup(task: Task): Group | "cancelled" {
  if (task.status === "completed" || task.status === "cancelled")
    return task.status;
  if (task.overdue) return "overdue";
  return task.status === "submitted" ||
    task.checklist.some((item) => item.done) ||
    task.history.some(
      (event) => event.action === "progress" || event.action === "return",
    )
    ? "progress"
    : "todo";
}

const showDate = (value: string) => value.split("-").reverse().join("/");

export function PersonalTasks({ onOpen }: { onOpen: (task: Task) => void }) {
  const { me } = useWorkspace();
  const [group, setGroup] = useState<Group>("all");
  const [filter, setFilter] = useState(defaults);
  const [draft, setDraft] = useState(defaults);
  const [open, setOpen] = useState(false);
  const [support, setSupport] = useState(false);
  const query = useQuery({
    queryKey: ["staff-tasks", me.branch.id, me.employee_id, "personal", filter],
    refetchInterval: 30_000,
    queryFn: async () => {
      const params = new URLSearchParams({ mine: "true" });
      for (const [key, value] of Object.entries({
        due_from: filter.from,
        due_to: filter.to,
        priority: filter.priority,
        status: filter.status,
        q: filter.q,
      })) {
        if (value) params.set(key, value);
      }
      const items = new Map<string, Task>();
      for (let page = 1; ; page += 1) {
        params.set("page", String(page));
        const result = await api<{ items: Task[]; total: number }>(
          `/staff-tasks?${params}`,
        );
        for (const task of result.items) items.set(task.id, task);
        if (!result.items.length || page * 30 >= result.total)
          return [...items.values()];
      }
    },
  });
  const items = query.data ?? [];
  const visible =
    group === "all" ? items : items.filter((task) => taskGroup(task) === group);
  const openFilters = () => {
    setDraft(filter);
    setOpen(true);
  };
  const range = [filter.from, filter.to].filter(Boolean).map(showDate);
  const dateLabel =
    range.length === 2 && range[0] === range[1] ? range[0] : range.join(" – ");
  return (
    <section className="personal-tasks">
      <header className="personal-tasks-header">
        <EmployeeBackButton />
        <h1>Công việc cá nhân</h1>
        <div>
          <button
            type="button"
            aria-label="Hỗ trợ"
            onClick={() => setSupport(true)}
          >
            <Headphones size={20} />
          </button>
          <Link to="/employee" aria-label="Trang chủ">
            <Home size={20} />
          </Link>
        </div>
      </header>
      <div
        className="personal-tasks-strip personal-tasks-filters"
        aria-label="Bộ lọc công việc"
      >
        <button
          type="button"
          className="personal-tasks-funnel"
          aria-label="Mở bộ lọc"
          onClick={openFilters}
        >
          <Filter size={21} />
          {Object.values(filter).some(Boolean) && <i />}
        </button>
        <button type="button" onClick={openFilters}>
          Ngày: {dateLabel || "Tất cả"}
        </button>
        <button type="button" onClick={openFilters}>
          Độ ưu tiên: {priorities[filter.priority as keyof typeof priorities]}
        </button>
        <button type="button" onClick={openFilters}>
          {statuses[filter.status as keyof typeof statuses]}
        </button>
        <button type="button" onClick={openFilters}>
          Tìm công việc: {filter.q || "Tất cả"}
        </button>
      </div>
      <div
        className="personal-tasks-strip personal-tasks-groups"
        aria-label="Nhóm công việc"
      >
        {groups.map(([value, label]) => (
          <button
            type="button"
            key={value}
            data-group={value}
            aria-pressed={group === value}
            onClick={() => setGroup(value)}
          >
            {label}{" "}
            {query.data
              ? value === "all"
                ? items.length
                : items.filter((task) => taskGroup(task) === value).length
              : "—"}
          </button>
        ))}
      </div>
      <div className="personal-tasks-body">
        {query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : visible.length ? (
          visible.map((task) => (
            <button
              type="button"
              className="personal-tasks-item"
              key={task.id}
              onClick={() => onOpen(task)}
            >
              <strong>{task.title}</strong>
              <span>
                {task.overdue ? "Quá giờ" : statuses[task.status]} · Hạn{" "}
                {date(task.due_at)} {clock(task.due_at)}
              </span>
            </button>
          ))
        ) : (
          <p className="personal-tasks-empty">Không có công việc</p>
        )}
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Bộ lọc"
        description={null}
        className="personal-tasks-sheet"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setFilter({ ...draft, q: draft.q.trim() });
            setGroup("all");
            setOpen(false);
          }}
        >
          <fieldset>
            <legend>Khoảng thời gian</legend>
            <label>
              Từ ngày
              <CalendarField
                type="date"
                value={draft.from}
                max={draft.to || undefined}
                onChange={(event) =>
                  setDraft({ ...draft, from: event.target.value })
                }
              />
            </label>
            <label>
              Đến ngày
              <CalendarField
                type="date"
                value={draft.to}
                min={draft.from || undefined}
                onChange={(event) =>
                  setDraft({ ...draft, to: event.target.value })
                }
              />
            </label>
          </fieldset>
          <label>
            Chọn độ ưu tiên
            <select
              value={draft.priority}
              onChange={(event) =>
                setDraft({ ...draft, priority: event.target.value })
              }
            >
              {Object.entries(priorities).map(([key, label]) => (
                <option key={key} value={key}>
                  {key ? label : "Tất cả độ ưu tiên"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Trạng thái
            <select
              value={draft.status}
              onChange={(event) =>
                setDraft({ ...draft, status: event.target.value })
              }
            >
              {Object.entries(statuses).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Tìm công việc</span>
            <input
              placeholder="Tìm công việc"
              value={draft.q}
              maxLength={120}
              onChange={(event) =>
                setDraft({ ...draft, q: event.target.value })
              }
            />
          </label>
          <button type="submit" className="personal-tasks-apply">
            Áp dụng
          </button>
        </form>
      </Modal>
      <Modal
        open={support}
        onClose={() => setSupport(false)}
        title="Công việc cá nhân"
        description={null}
      >
        <p>
          Chạm vào công việc để xem hạn, cập nhật danh sách việc cần làm và gửi
          kiểm tra. Vuốt ngang qua các nhóm để xem công việc theo tiến độ.
        </p>
      </Modal>
    </section>
  );
}
