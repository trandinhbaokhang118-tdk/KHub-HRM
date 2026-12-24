import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  ShieldCheck,
  LockKeyhole,
  LockKeyholeOpen,
  Trash2,
} from "lucide-react";
import { api } from "../api";
import { ErrorBox, Field, Form, Loading, Modal } from "../components";
import { AdminPagination } from "./AdminPagination";
import { AdminBranchAccess } from "./AdminBranchAccess";
import "./admin-accounts.css";

type Branch = {
  id: string;
  name: string;
  address: string;
  active: boolean;
  owner_name: string;
  version: number;
};
type Organization = {
  id: string;
  name: string;
  active: boolean;
  owner_active: boolean;
};

export function AdminBranches({
  initialStatus = "all",
}: {
  initialStatus?: string;
}) {
  const client = useQueryClient();
  const q = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<Branch[]>("/branches"),
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editing, setEditing] = useState<Branch | null | undefined>();
  const [changing, setChanging] = useState<{
    branch: Branch;
    remove: boolean;
  } | null>(null);
  const [access, setAccess] = useState<Branch | null>(null);
  const [notice, setNotice] = useState("");
  const visible = (q.data || []).filter(
    (b) =>
      b.name.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")) &&
      (status === "all" || b.active === (status === "active")),
  );
  const current = Math.min(
    page,
    Math.max(1, Math.ceil(visible.length / pageSize)),
  );
  async function saved() {
    setEditing(undefined);
    setChanging(null);
    setNotice(
      changing?.remove
        ? `Đã xóa ${changing.branch.name} khỏi danh sách cơ sở. Lịch sử được giữ lại.`
        : "Đã cập nhật cơ sở và ghi nhật ký quản trị.",
    );
    await client.invalidateQueries({ queryKey: ["branches"] });
    await client.invalidateQueries({ queryKey: ["organizations"] });
    if (changing?.remove) {
      await client.invalidateQueries({ queryKey: ["admin-accounts"] });
    }
  }
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <button
          className="ac-button acs-primary"
          onClick={() => setEditing(null)}
        >
          <Plus size={16} />
          Thêm cơ sở
        </button>
      </div>
      <div className="ac-toolbar">
        <label className="aca-search-field">
          Tên cơ sở
          <input
            aria-label="Tìm cơ sở"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Trạng thái
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Ngừng hoạt động</option>
          </select>
        </label>
      </div>
      {notice && (
        <p className="ac-notice" role="status">
          {notice}
        </p>
      )}
      {q.isLoading ? (
        <Loading />
      ) : q.error ? (
        <ErrorBox error={q.error} retry={() => void q.refetch()} />
      ) : (
        <>
          <div className="ac-table-scroll">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>Cơ sở</th>
                  <th>Chủ cơ sở</th>
                  <th>Địa chỉ</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visible
                  .slice((current - 1) * pageSize, current * pageSize)
                  .map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.name}</strong>
                      </td>
                      <td>{b.owner_name}</td>
                      <td>{b.address || "Chưa bổ sung"}</td>
                      <td>
                        <span
                          className={`aca-status ${b.active ? "active" : "locked"}`}
                        >
                          {b.active ? "Hoạt động" : "Ngừng hoạt động"}
                        </span>
                      </td>
                      <td>
                        <div className="aca-actions">
                          <button
                            className="ac-button"
                            onClick={() => setEditing(b)}
                          >
                            <Pencil size={16} />
                            Sửa
                          </button>
                          <button
                            className="ac-button"
                            onClick={() => setAccess(b)}
                          >
                            <ShieldCheck size={16} />
                            Phân quyền
                          </button>
                          <button
                            className={`ac-button ${b.active ? "aca-danger" : "aca-success"}`}
                            onClick={() =>
                              setChanging({ branch: b, remove: false })
                            }
                          >
                            {b.active ? (
                              <LockKeyhole size={16} />
                            ) : (
                              <LockKeyholeOpen size={16} />
                            )}
                            {b.active ? "Khóa" : "Mở lại"}
                          </button>
                          {!b.active && (
                            <button
                              className="ac-button aca-danger"
                              onClick={() =>
                                setChanging({ branch: b, remove: true })
                              }
                            >
                              <Trash2 size={16} />
                              Xóa cơ sở
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {!visible.length && (
            <p className="ac-empty">Không có cơ sở phù hợp.</p>
          )}
          <AdminPagination
            page={current}
            pageSize={pageSize}
            onPageSize={setPageSize}
            total={visible.length}
            onPage={setPage}
            label="cơ sở"
          />
        </>
      )}
      {editing !== undefined && (
        <BranchEditor
          initial={editing}
          onClose={() => setEditing(undefined)}
          onSaved={saved}
        />
      )}
      {changing && (
        <Modal
          open
          title={
            changing.remove
              ? "Xóa cơ sở"
              : changing.branch.active
                ? "Khóa cơ sở"
                : "Mở lại cơ sở"
          }
          onClose={() => setChanging(null)}
          className={`aca-status-modal ${changing.branch.active || changing.remove ? "aca-lock-modal" : "aca-unlock-modal"}`}
        >
          <p>
            <strong>{changing.branch.name}</strong> · {changing.branch.owner_name}
            {changing.branch.address && ` · ${changing.branch.address}`}
          </p>
          <p>
            {changing.remove
              ? "Cơ sở sẽ bị xóa khỏi danh sách và không thể mở lại tại đây. Hệ thống vẫn giữ hồ sơ nhân viên, lịch làm việc, chấm công và bảng lương."
              : changing.branch.active
                ? "Cơ sở sẽ ngừng hoạt động. Bạn có thể mở lại hoặc xóa cơ sở sau khi khóa."
                : "Cho phép truy cập lại theo các quyền hiện có."}
          </p>
          <Form
            label={changing.remove ? "Xác nhận xóa cơ sở" : "Xác nhận trạng thái cơ sở"}
            onSubmit={async (f) => {
              const data = {
                version: changing.branch.version,
                reason: String(f.get("reason") || "").trim(),
              };
              if (data.reason.length < 5) throw new Error("Nhập lý do ít nhất 5 ký tự.");
              if (changing.remove) {
                await api(`/admin/branches/${changing.branch.id}`, "DELETE", data);
              } else {
                await api(`/branches/${changing.branch.id}/status`, "PATCH", {
                  ...data,
                  active: !changing.branch.active,
                });
              }
              await saved();
            }}
          >
            <Field label={changing.remove ? "Lý do xóa cơ sở" : "Lý do thay đổi cơ sở"}>
              <textarea name="reason" required minLength={5} maxLength={50} />
            </Field>
          </Form>
        </Modal>
      )}
      {access && (
        <Modal
          open
          wide
          title={`Phân quyền · ${access.name}`}
          onClose={() => setAccess(null)}
        >
          <AdminBranchAccess bid={access.id} active={access.active} />
        </Modal>
      )}
    </section>
  );
}

function BranchEditor({
  initial,
  onClose,
  onSaved,
}: {
  initial: Branch | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [page, setPage] = useState(1);
  const orgs = useQuery({
    queryKey: ["organizations", "admin-picker", page],
    queryFn: () =>
      api<{ items: Organization[]; total: number }>(
        `/organizations?page=${page}`,
      ),
    enabled: !initial,
  });
  const [org, setOrg] = useState<Organization | null>(null);
  return (
    <Modal
      open
      title={initial ? "Cập nhật cơ sở" : "Thêm cơ sở"}
      onClose={onClose}
    >
      <Form
        label={initial ? "Lưu cập nhật cơ sở" : "Tạo cơ sở"}
        disabled={!initial && !org}
        onSubmit={async (f) => {
          await api(
            initial ? `/admin/branches/${initial.id}` : "/admin/branches",
            initial ? "PUT" : "POST",
            {
              name: f.get("name"),
              address: f.get("address"),
              reason: f.get("reason"),
              ...(initial
                ? { version: initial.version }
                : { organization_id: org!.id }),
            },
          );
          await onSaved();
        }}
      >
        {!initial && (
          <>
            {orgs.isLoading ? (
              <Loading />
            ) : orgs.error ? (
              <ErrorBox error={orgs.error} retry={() => void orgs.refetch()} />
            ) : (
              <>
                <Field label="Doanh nghiệp sở hữu">
                  <select
                    value={org?.id || ""}
                    required
                    onChange={(e) =>
                      setOrg(
                        orgs.data?.items.find((o) => o.id === e.target.value) ||
                          null,
                      )
                    }
                  >
                    <option value="">Chọn doanh nghiệp</option>
                    {org && !orgs.data?.items.some((o) => o.id === org.id) && (
                      <option value={org.id}>{org.name}</option>
                    )}
                    {orgs.data?.items
                      .filter((o) => o.active && o.owner_active)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                  </select>
                </Field>
                <AdminPagination
                  page={page}
                  pageSize={30}
                  total={orgs.data?.total || 0}
                  onPage={setPage}
                  label="doanh nghiệp"
                />
              </>
            )}
          </>
        )}
        <Field label="Tên cơ sở">
          <input
            name="name"
            required
            minLength={2}
            maxLength={120}
            defaultValue={initial?.name}
          />
        </Field>
        <Field label="Địa chỉ cơ sở">
          <input
            name="address"
            maxLength={240}
            defaultValue={initial?.address}
          />
        </Field>
        <Field label="Lý do lưu cơ sở">
          <textarea name="reason" required minLength={5} maxLength={50} />
        </Field>
      </Form>
    </Modal>
  );
}
