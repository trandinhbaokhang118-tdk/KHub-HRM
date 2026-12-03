import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  ListChecks,
  RotateCw,
  Pencil,
  Info,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
} from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import {
  Button,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import "./departments.css";

type Department = {
  id: string;
  name: string;
  description: string;
  active: boolean;
  version: number;
};
const templates = [
  "Bộ phận Kế toán",
  "Bộ phận Phục vụ",
  "Bộ phận Quản lý",
  "Bộ phận Thu ngân",
];
export function DepartmentsPage() {
  const { me } = useWorkspace();
  const owner = me.role === "owner";
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [status, setStatus] = useState("active");
  const [filters, setFilters] = useState({ name: "", status: "active" });
  const [page, setPage] = useState(1),
    [size, setSize] = useState(20);
  const [editing, setEditing] = useState<Department | null | undefined>();
  const [showTemplates, setShowTemplates] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const query = useQuery({
    queryKey: ["departments", me.branch.id],
    queryFn: () => api<Department[]>("/departments"),
  });
  const filtered = (query.data || []).filter(
    (d) =>
      (filters.status === "all" ||
        d.active === (filters.status === "active")) &&
      d.name
        .toLocaleLowerCase("vi")
        .includes(filters.name.toLocaleLowerCase("vi")),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / size)),
    current = Math.min(page, pages);
  const available = templates.filter(
    (t) =>
      !query.data?.some(
        (d) => d.name.toLocaleLowerCase("vi") === t.toLocaleLowerCase("vi"),
      ),
  );
  async function refresh() {
    await Promise.all(
      ["departments", "catalog", "attendance-departments"].map((key) =>
        client.invalidateQueries({ queryKey: [key] }),
      ),
    );
  }
  return (
    <div className="department-page">
      <PageHeading
        eyebrow="DANH MỤC"
        title="Danh sách bộ phận"
        description=""
      />
      <div className="department-toolbar">
        <form
          className="department-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setFilters({ name: name.trim(), status });
            setPage(1);
          }}
        >
          <select
            aria-label="Trạng thái bộ phận"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Ngưng hoạt động</option>
            <option value="all">Tất cả trạng thái</option>
          </select>
          <input
            aria-label="Tên bộ phận cần tìm"
            placeholder="Nhập tên bộ phận"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
          <Button type="submit">Lọc</Button>
          <Button
            variant="secondary"
            aria-label="Đặt lại bộ lọc"
            onClick={() => {
              setName("");
              setStatus("active");
              setFilters({ name: "", status: "active" });
              setPage(1);
              void query.refetch();
            }}
          >
            <RotateCw size={18} />
          </Button>
        </form>
        {owner && (
          <div className="department-actions">
            <Button
              disabled={!query.data || !!query.error}
              onClick={() => {
                setSelected([]);
                setShowTemplates(true);
              }}
            >
              <ListChecks size={18} /> Bộ phận mẫu
            </Button>
            <Button onClick={() => setEditing(null)}>
              <Plus size={18} /> Thêm mới
            </Button>
          </div>
        )}
      </div>
      {notice && <p role="status">{notice}</p>}
      <section className="department-list">
        {query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : (
          <div className="department-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tên bộ phận</th>
                  <th>Mô tả</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered
                  .slice((current - 1) * size, current * size)
                  .map((d, i) => (
                    <tr key={d.id}>
                      <td>{(current - 1) * size + i + 1}</td>
                      <td>{d.name}</td>
                      <td>{d.description}</td>
                      <td>
                        <span
                          className={
                            d.active
                              ? "department-active"
                              : "department-inactive"
                          }
                        >
                          {d.active ? "Đang hoạt động" : "Ngưng hoạt động"}
                        </span>
                      </td>
                      <td>
                        {owner ? (
                          <Button
                            variant="secondary"
                            aria-label={`Sửa ${d.name}`}
                            onClick={() => setEditing(d)}
                          >
                            <Pencil size={16} />
                          </Button>
                        ) : (
                          "Chỉ xem"
                        )}
                      </td>
                    </tr>
                  ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan={5} className="department-empty">
                      Không có bộ phận phù hợp
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <nav className="department-pagination" aria-label="Phân trang bộ phận">
        <select
          aria-label="Số dòng mỗi trang"
          value={size}
          onChange={(e) => {
            setSize(Number(e.target.value));
            setPage(1);
          }}
        >
          {[20, 50, 100].map((s) => (
            <option key={s} value={s}>
              {s} / trang
            </option>
          ))}
        </select>
        <span>Tổng {filtered.length}</span>
        <Button
          variant="secondary"
          aria-label="Trang đầu"
          disabled={current === 1}
          onClick={() => setPage(1)}
        >
          <ChevronsLeft size={16} />
        </Button>
        <Button
          variant="secondary"
          aria-label="Trang trước"
          disabled={current === 1}
          onClick={() => setPage(current - 1)}
        >
          <ChevronLeft size={16} />
        </Button>
        <span aria-live="polite">
          {current}/{pages}
        </span>
        <Button
          variant="secondary"
          aria-label="Trang sau"
          disabled={current === pages}
          onClick={() => setPage(current + 1)}
        >
          <ChevronRight size={16} />
        </Button>
        <Button
          variant="secondary"
          aria-label="Trang cuối"
          disabled={current === pages}
          onClick={() => setPage(pages)}
        >
          <ChevronsRight size={16} />
        </Button>
      </nav>
      {editing !== undefined && (
        <Modal
          open
          title={editing ? "Sửa bộ phận" : "Thêm bộ phận"}
          className="department-modal"
          description={null}
          dismissible={!busy}
          onClose={() => {
            if (!busy) setEditing(undefined);
          }}
        >
          <Form
            key={editing?.id || "new"}
            label="Lưu"
            footer={
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setEditing(undefined)}
              >
                Quay lại
              </Button>
            }
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/departments${editing ? `/${editing.id}` : ""}`,
                  editing ? "PUT" : "POST",
                  {
                    name: String(data.get("name")).trim(),
                    description: String(data.get("description")).trim(),
                    active: data.get("active") === "on",
                    ...(editing ? { version: editing.version } : {}),
                  },
                );
                setEditing(undefined);
                setNotice("Đã lưu bộ phận.");
                await refresh();
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Tên bộ phận *">
              <input
                name="name"
                required
                minLength={2}
                maxLength={80}
                placeholder="Nhập tên bộ phận"
                defaultValue={editing?.name || ""}
                disabled={busy}
              />
            </Field>
            <Field label="Mô tả">
              <textarea
                name="description"
                rows={4}
                maxLength={2000}
                defaultValue={editing?.description || ""}
                disabled={busy}
              />
            </Field>
            <label className="department-switch">
              <input
                type="checkbox"
                role="switch"
                name="active"
                defaultChecked={editing?.active ?? true}
                disabled={busy}
              />
              <span aria-hidden="true" />
              Đang hoạt động
            </label>
          </Form>
        </Modal>
      )}
      {showTemplates && (
        <Modal
          open
          title="Gợi ý bộ phận theo mô hình kinh doanh"
          className="department-modal"
          description={null}
          dismissible={!busy}
          onClose={() => {
            if (!busy) setShowTemplates(false);
          }}
        >
          <Form
            label="Thêm bộ phận đã chọn"
            disabled={!selected.length || !available.length}
            footer={
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setShowTemplates(false)}
              >
                Quay lại
              </Button>
            }
            onSubmit={async () => {
              setBusy(true);
              try {
                const result = await api<{ items: Department[] }>(
                  "/departments/templates",
                  "POST",
                  { names: selected },
                );
                setShowTemplates(false);
                setNotice(
                  `Đã thêm ${result.items.length} bộ phận; bộ phận đã tồn tại được giữ nguyên.`,
                );
                await refresh();
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="department-template-info">
              <Info size={20} />
              <p>
                Dưới đây là các bộ phận thường có trong mô hình kinh doanh F&B.
                <br />
                Vui lòng chọn bộ phận phù hợp hoặc thêm bộ phận mới nếu cần.
              </p>
            </div>
            <div className="department-table-scroll">
              <table className="department-template-table">
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả bộ phận mẫu"
                        disabled={!available.length || busy}
                        checked={
                          available.length > 0 &&
                          available.every((t) => selected.includes(t))
                        }
                        ref={(el) => {
                          if (el)
                            el.indeterminate =
                              selected.length > 0 &&
                              selected.length < available.length;
                        }}
                        onChange={(e) =>
                          setSelected(e.target.checked ? available : [])
                        }
                      />
                    </th>
                    <th>Tên bộ phận</th>
                  </tr>
                </thead>
                <tbody>
                  {templates.map((t) => (
                    <tr key={t}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${t}`}
                          disabled={!available.includes(t) || busy}
                          checked={selected.includes(t)}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? [...selected, t]
                                : selected.filter((x) => x !== t),
                            )
                          }
                        />
                      </td>
                      <td>
                        {t}
                        {!available.includes(t) && <small> · Đã có</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Form>
        </Modal>
      )}
    </div>
  );
}
