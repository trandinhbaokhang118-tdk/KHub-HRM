import { CalendarField } from "../CalendarField";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PlusCircle, Trash2 } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import type { Employee } from "../types";
import { dayKey, toISO } from "../time";

export function CreateTask({
  kind,
  close,
  saved,
}: {
  kind: "single" | "checklist";
  close: () => void;
  saved: () => Promise<void>;
}) {
  const { me } = useWorkspace();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState([
    { id: 0, label: "" },
    { id: 1, label: "" },
  ]);
  const [nextId, setNextId] = useState(2);
  const candidates = useQuery({
    queryKey: ["task-candidates", me.branch.id, search, page],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?q=${encodeURIComponent(search)}&page=${page}&page_size=30&active=true&has_account=true&purpose=tasks.write`,
      ),
  });
  return (
    <div className="task-create-scope">
      <Modal
        open
        wide
        title={kind === "single" ? "Giao việc lẻ" : "Giao checklist"}
        onClose={() => {
          if (!busy) close();
        }}
      >
        <Form
          label="Lưu"
          disabled={!candidates.data || !!candidates.error}
          footer={
            <Button variant="secondary" disabled={busy} onClick={close}>
              Quay lại
            </Button>
          }
          onSubmit={async (f) => {
            const title = String(f.get("title")).trim();
            const checklist =
              kind === "single" ? [title] : items.map((i) => i.label.trim());
            if (
              checklist.some((x) => !x) ||
              new Set(checklist).size !== checklist.length
            )
              throw new Error(
                "Các đầu việc cần có tên riêng biệt, không để trống.",
              );
            const due = toISO(
              `${f.get("due_date")}T${f.get("due_time") || "23:59"}`,
            );
            if (Date.parse(due) <= Date.now())
              throw new Error("Hạn hoàn thành phải ở tương lai.");
            setBusy(true);
            try {
              await api("/staff-tasks", "POST", {
                employee_id: f.get("employee_id"),
                title,
                description: f.get("description") || "",
                due_at: due,
                checklist,
                priority: f.get("priority"),
                require_photo: f.get("require_photo") === "on",
                notify_completion: f.get("notify_completion") === "on",
              });
              await saved();
              close();
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field
            label={kind === "single" ? "Tên công việc *" : "Tên checklist *"}
          >
            <input
              name="title"
              required
              minLength={3}
              maxLength={120}
              placeholder={
                kind === "single" ? "Nhập tên công việc" : "Nhập tên checklist"
              }
            />
          </Field>
          {kind === "single" ? (
            <Field label="Mô tả công việc">
              <textarea
                name="description"
                rows={8}
                maxLength={2000}
                placeholder="Nhập mô tả công việc…"
              />
            </Field>
          ) : (
            <div className="tc-checklist">
              <strong>Danh sách đầu việc *</strong>
              {items.map((row) => (
                <div className="tc-item" key={row.id}>
                  <input
                    required
                    maxLength={200}
                    aria-label={`Tên đầu việc ${items.indexOf(row) + 1}`}
                    placeholder="Nhập tên đầu việc"
                    value={row.label}
                    onChange={(e) =>
                      setItems(
                        items.map((i) =>
                          i.id === row.id ? { ...i, label: e.target.value } : i,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Xóa đầu việc ${items.indexOf(row) + 1}`}
                    disabled={items.length === 1}
                    onClick={() =>
                      setItems(items.filter((i) => i.id !== row.id))
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="tc-add"
                disabled={items.length >= 30}
                onClick={() => {
                  setItems([...items, { id: nextId, label: "" }]);
                  setNextId(nextId + 1);
                }}
              >
                <PlusCircle size={18} />
                Thêm công việc
              </button>
            </div>
          )}
          <label className="tc-toggle">
            <input type="checkbox" name="require_photo" role="switch" />
            Yêu cầu ảnh để gửi hoàn thành công việc
          </label>
          <div className="tc-assignment-grid">
            <Field label="Chi nhánh làm việc *">
              <input value={me.branch.name} readOnly />
            </Field>
            <Field label="Hạn hoàn thành *">
              <CalendarField
                type="date"
                name="due_date"
                defaultValue={dayKey(new Date().toISOString())}
                min={dayKey(new Date().toISOString())}
                required
              />
            </Field>
            <Field label="Giờ hạn chót">
              <CalendarField type="time" name="due_time" />
            </Field>
            <Field label="Giao việc theo">
              <select aria-label="Giao việc theo" defaultValue="employee">
                <option value="employee">Theo nhân viên</option>
              </select>
            </Field>
            <Field label="Tìm nhân viên">
              <input
                value={search}
                placeholder="Tìm tên hoặc mã nhân viên"
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </Field>
            <Field label="Được giao cho *">
              <select
                key={`${search}:${page}`}
                name="employee_id"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Vui lòng chọn nhân viên
                </option>
                {candidates.data?.items
                  .filter((e) => e.active && e.has_account)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.code} · {e.name}
                    </option>
                  ))}
              </select>
            </Field>
          </div>
          {candidates.isLoading && <Loading />}
          {candidates.error && (
            <ErrorBox
              error={candidates.error}
              retry={() => candidates.refetch()}
            />
          )}
          {candidates.data && candidates.data.total > 30 && (
            <div className="row-actions list-pagination">
              <Button
                variant="secondary"
                disabled={page === 1 || candidates.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Người nhận trước
              </Button>
              <span>Trang {page}</span>
              <Button
                variant="secondary"
                disabled={
                  page * 30 >= candidates.data.total || candidates.isFetching
                }
                onClick={() => setPage(page + 1)}
              >
                Người nhận sau
              </Button>
            </div>
          )}
          <Field label="Độ ưu tiên">
            <select name="priority" defaultValue="medium">
              <option value="low">Thấp</option>
              <option value="medium">Trung bình</option>
              <option value="high">Cao</option>
            </select>
          </Field>
          <label className="tc-toggle">
            <input
              type="checkbox"
              name="notify_completion"
              role="switch"
              defaultChecked
            />
            Thông báo trong ứng dụng khi công việc được duyệt hoàn thành
          </label>
          <p className="muted">
            Không chọn giờ: hạn lúc 23:59 giờ Việt Nam. Người nhận cần tài khoản
            hoạt động. Việc lẻ có một bước xác nhận hoàn thành.
          </p>
        </Form>
      </Modal>
    </div>
  );
}
