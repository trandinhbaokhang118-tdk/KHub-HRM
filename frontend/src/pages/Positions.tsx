import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  RotateCw,
  Pencil,
  Copy,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import {
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "../components";
import type { AccessPermission, AccessRole } from "../access";
import "./positions.css";

type Position = {
  id: string;
  name: string;
  description: string;
  active: boolean;
  version: number;
  employee_count: number;
  access_role: AccessRole | null;
  web_access: boolean;
};
type Editor = { source: Position | null; copy?: boolean; readonly?: boolean };
function expand(codes: string[], catalog: AccessPermission[]): string[] {
  const result = new Set(codes);
  for (let i = 0; i < catalog.length; i++)
    for (const code of [...result])
      catalog
        .find((p) => p.code === code)
        ?.dependencies.forEach((dep) => result.add(dep));
  return [...result];
}
function PositionEditor({
  editor,
  catalog,
  close,
  saved,
}: {
  editor: Editor;
  catalog: AccessPermission[];
  close: () => void;
  saved: () => Promise<void>;
}) {
  const initial = editor.source;
  const editing = !!initial && !editor.copy;
  const [active, setActive] = useState(initial?.active ?? true);
  const [web, setWeb] = useState(!!initial?.web_access);
  const [selected, setSelected] = useState(
    initial?.access_role?.permissions ?? [],
  );
  const [busy, setBusy] = useState(false);
  const readonly = !!editor.readonly;
  return (
    <Modal
      open
      title={
        readonly ? "Chi tiết chức vụ" : editing ? "Sửa chức vụ" : "Tạo chức vụ"
      }
      description={null}
      className="position-modal"
      dismissible={!busy}
      onClose={close}
    >
      <Form
        label="Lưu"
        disabled={readonly || (web && !selected.length)}
        footer={
          <Button variant="secondary" disabled={busy} onClick={close}>
            Quay lại
          </Button>
        }
        onSubmit={async (data) => {
          setBusy(true);
          try {
            await api(
              `/catalog${editing ? `/${initial.id}` : ""}`,
              editing ? "PUT" : "POST",
              {
                kind: "position",
                name: String(data.get("name")).trim(),
                description: String(data.get("description")).trim(),
                active,
                permissions: web ? expand(selected, catalog) : [],
                ...(editing
                  ? {
                      version: initial.version,
                      role_version: initial.access_role?.version,
                      reason: data.get("reason"),
                    }
                  : {}),
              },
            );
            await saved();
            close();
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy || readonly} className="position-fields">
          <Field label="Tên chức vụ *">
            <input
              name="name"
              placeholder="Nhập tên chức vụ"
              required
              minLength={2}
              maxLength={80}
              defaultValue={
                initial
                  ? `${initial.name}${editor.copy ? " (bản sao)" : ""}`
                  : ""
              }
            />
          </Field>
          <Field label="Mô tả">
            <textarea
              name="description"
              placeholder="Nhập mô tả"
              maxLength={1000}
              defaultValue={initial?.description}
            />
          </Field>
          <label className="position-switch">
            <input
              type="checkbox"
              role="switch"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />{" "}
            Đang hoạt động
          </label>
          <Field label="Quyền truy cập *">
            <div className="position-access">
              <div>
                <strong>WEB</strong>
                <label>
                  <input
                    type="checkbox"
                    checked={web}
                    onChange={(e) => setWeb(e.target.checked)}
                  />{" "}
                  CMS KHub
                </label>
              </div>
              <div>
                <strong>ỨNG DỤNG</strong>
                <label>
                  <input type="checkbox" checked disabled /> KHub HRM
                </label>
              </div>
            </div>
          </Field>
          {web && (
            <section className="position-permissions">
              <h3>PHÂN QUYỀN *</h3>
              {[...new Set(catalog.map((p) => p.group))].map((group) => {
                const items = catalog.filter((p) => p.group === group);
                const all = items.every((p) => selected.includes(p.code));
                return (
                  <details key={group} open>
                    <summary>
                      <span>{group}</span>
                      <label onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Toàn quyền ${group}`}
                          checked={all}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? expand(
                                    [...selected, ...items.map((p) => p.code)],
                                    catalog,
                                  )
                                : selected.filter(
                                    (code) =>
                                      !expand([code], catalog).some((dep) =>
                                        items.some((p) => p.code === dep),
                                      ),
                                  ),
                            )
                          }
                        />{" "}
                        Toàn quyền
                      </label>
                    </summary>
                    <div className="position-permission-options">
                      {items.map((p) => (
                        <label key={p.code}>
                          <input
                            type="checkbox"
                            checked={selected.includes(p.code)}
                            onChange={(e) =>
                              setSelected(
                                e.target.checked
                                  ? expand([...selected, p.code], catalog)
                                  : selected.filter(
                                      (code) =>
                                        !expand([code], catalog).includes(
                                          p.code,
                                        ),
                                    ),
                              )
                            }
                          />
                          {p.label}
                        </label>
                      ))}
                    </div>
                  </details>
                );
              })}
              {!selected.length && (
                <p role="status">Chọn ít nhất một quyền cho CMS KHub.</p>
              )}
            </section>
          )}
          {editing && !readonly && (
            <Field label="Lý do cập nhật *">
              <textarea name="reason" required minLength={5} maxLength={500} />
            </Field>
          )}
        </fieldset>
        <p className="position-note">
          KHub HRM dùng quyền cá nhân của tài khoản nhân viên. Mẫu quyền CMS
          được lưu cùng chức vụ; cấp cho nhân viên tại{" "}
          <Link to="/catalog/permissions">Phân quyền</Link>. Gán chức vụ vào hồ
          sơ không tự cấp quyền. Thay đổi mẫu đã cấp sẽ cập nhật quyền các tài
          khoản đang dùng mẫu đó.
        </p>
      </Form>
    </Modal>
  );
}
export function PositionsPage() {
  const { me } = useWorkspace();
  const owner = me.role === "owner";
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [status, setStatus] = useState("all");
  const [filter, setFilter] = useState({ name: "", status: "all" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<Position | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["catalog", "position", me.branch.id, filter, page, pageSize],
    queryFn: () =>
      api<{ items: Position[]; total: number }>(
        `/catalog?kind=position&q=${encodeURIComponent(filter.name)}&page=${page}&page_size=${pageSize}${filter.status === "all" ? "" : `&active=${filter.status === "active"}`}`,
      ),
  });
  const permissions = useQuery({
    queryKey: ["access-permissions"],
    queryFn: () => api<AccessPermission[]>("/access/permissions"),
    enabled: owner,
  });
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["catalog"] }),
      client.invalidateQueries({
        queryKey: ["employee-record-references", me.branch.id],
      }),
      client.invalidateQueries({ queryKey: ["access-roles"] }),
      client.invalidateQueries({ queryKey: ["employees"] }),
    ]);
  }
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / pageSize));
  return (
    <div className="positions-page">
      <h1 className="sr-only">Chức vụ</h1>
      <div className="positions-toolbar">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFilter({ name: name.trim(), status });
            setPage(1);
          }}
        >
          <select
            aria-label="Trạng thái chức vụ"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Ngừng hoạt động</option>
          </select>
          <input
            aria-label="Tên chức vụ"
            placeholder="Nhập tên chức vụ"
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit">Lọc</Button>
          <Button
            variant="secondary"
            aria-label="Đặt lại bộ lọc"
            onClick={() => {
              setName("");
              setStatus("all");
              setFilter({ name: "", status: "all" });
              setPage(1);
              void refresh();
            }}
          >
            <RotateCw size={18} />
          </Button>
        </form>
        {owner && (
          <Button onClick={() => setEditor({ source: null })}>
            <Plus size={19} />
            Thêm mới
          </Button>
        )}
      </div>
      <section className="positions-list" aria-label="Danh sách chức vụ">
        {query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : (
          <div className="positions-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tên chức vụ</th>
                  <th>Mô tả</th>
                  <th>Quyền truy cập</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {query.data?.items.length ? (
                  query.data.items.map((row, index) => (
                    <tr key={row.id}>
                      <td>{(page - 1) * pageSize + index + 1}</td>
                      <td>{row.name}</td>
                      <td>{row.description || "—"}</td>
                      <td>{row.web_access ? "CMS, KHub HRM" : "KHub HRM"}</td>
                      <td>
                        <span
                          className={
                            row.active ? "position-active" : "position-inactive"
                          }
                        >
                          {row.active ? "Đang hoạt động" : "Ngừng hoạt động"}
                        </span>
                      </td>
                      <td>
                        <div className="positions-actions">
                          <Button
                            variant="secondary"
                            aria-label={`Xem ${row.name}`}
                            onClick={() =>
                              setEditor({ source: row, readonly: true })
                            }
                          >
                            <Eye size={16} />
                          </Button>
                          {owner && (
                            <>
                              <Button
                                variant="secondary"
                                aria-label={`Sửa ${row.name}`}
                                onClick={() => setEditor({ source: row })}
                              >
                                <Pencil size={16} />
                              </Button>
                              <Button
                                variant="secondary"
                                aria-label={`Sao chép ${row.name}`}
                                onClick={() =>
                                  setEditor({ source: row, copy: true })
                                }
                              >
                                <Copy size={16} />
                              </Button>
                              <Button
                                variant="secondary"
                                className="position-delete"
                                aria-label={`Xóa ${row.name}`}
                                onClick={() => setDeleting(row)}
                              >
                                <Trash2 size={16} />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <Empty
                        title="Chưa có chức vụ phù hợp"
                        description="Thay đổi bộ lọc hoặc thêm chức vụ mới."
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <nav className="positions-pagination" aria-label="Phân trang chức vụ">
        <select
          aria-label="Số dòng mỗi trang"
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(1);
          }}
        >
          {[20, 50, 100].map((n) => (
            <option key={n} value={n}>
              {n} / trang
            </option>
          ))}
        </select>
        <span>Tổng {query.data?.total ?? 0}</span>
        <Button
          variant="secondary"
          aria-label="Trang đầu"
          disabled={page === 1}
          onClick={() => setPage(1)}
        >
          <ChevronsLeft size={16} />
        </Button>
        <Button
          variant="secondary"
          aria-label="Trang trước"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} />
        </Button>
        <span>
          {page} / {pages}
        </span>
        <Button
          variant="secondary"
          aria-label="Trang sau"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={16} />
        </Button>
        <Button
          variant="secondary"
          aria-label="Trang cuối"
          disabled={page >= pages}
          onClick={() => setPage(pages)}
        >
          <ChevronsRight size={16} />
        </Button>
      </nav>
      {editor &&
        (owner && permissions.isLoading ? (
          <Loading />
        ) : owner && permissions.error ? (
          <ErrorBox
            error={permissions.error}
            retry={() => permissions.refetch()}
          />
        ) : (
          <PositionEditor
            editor={editor}
            catalog={permissions.data ?? []}
            close={() => setEditor(null)}
            saved={refresh}
          />
        ))}
      {deleting && (
        <Modal
          open
          title="Xóa chức vụ"
          description={null}
          dismissible={!busy}
          onClose={() => setDeleting(null)}
        >
          <Form
            label="Xóa chức vụ"
            footer={
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setDeleting(null)}
              >
                Quay lại
              </Button>
            }
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(`/catalog/${deleting.id}`, "DELETE", {
                  version: deleting.version,
                  reason: data.get("reason"),
                });
                await refresh();
                setDeleting(null);
                if (query.data?.items.length === 1 && page > 1)
                  setPage(page - 1);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              Xóa chức vụ “{deleting.name}”? Chức vụ đã được gán nhân viên hoặc
              có lịch sử cấp quyền sẽ được giữ lại; bạn có thể sửa để ngừng hoạt
              động.
            </p>
            <Field label="Lý do xóa">
              <textarea name="reason" minLength={5} maxLength={500} required />
            </Field>
          </Form>
        </Modal>
      )}
    </div>
  );
}
