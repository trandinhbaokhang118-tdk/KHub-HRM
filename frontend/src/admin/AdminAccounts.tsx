import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import {
  History,
  LockKeyhole,
  LockKeyholeOpen,
  Plus,
  Pencil,
  Trash2,
  Users,
  ShieldCheck,
} from "lucide-react";
import { AdminBranchAccess } from "./AdminBranchAccess";
import { AdminPagination } from "./AdminPagination";
import "./admin-accounts.css";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";

type Account = {
  id: string;
  name: string;
  role: string;
  active: boolean;
  version: number;
  branch_name: string | null;
  branch_id: string;
  previous_role?: string;
};
export function AdminAccounts({
  branches,
  permissions = false,
}: {
  permissions?: boolean;
  branches: {
    id: string;
    name: string;
    active?: boolean;
    owner_name?: string;
  }[];
}) {
  const client = useQueryClient();
  const [role, setRole] = useState(permissions ? "employee" : "owner");
  const [promotion, setPromotion] = useState<Account | null>(null);
  const [branchId, setBranchId] = useState("");
  const branch = branches.find((b) => b.id === branchId);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const [editing, setEditing] = useState<Account | null>(null);
  const [owner, setOwner] = useState<Account | null>(null);
  const [history, setHistory] = useState<Account | null>(null);
  const [notice, setNotice] = useState("");
  const [accountForm, setAccountForm] = useState<Account | null | undefined>();
  const [removing, setRemoving] = useState(false);
  const query = useQuery({
    queryKey: [
      "admin-accounts",
      role,
      branchId,
      status,
      search,
      page,
      pageSize,
    ],
    enabled: role !== "employee" || branchId !== "" || search.trim() !== "",
    queryFn: () =>
      api<{ items: Account[]; total: number; page_size: number }>(
        `/admin/accounts?${new URLSearchParams({ page: String(page), page_size: String(pageSize), status, search, role, ...(branchId ? { branch_id: branchId } : {}) })}`,
      ),
  });
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        {permissions ? (
          <h2>Phân quyền theo chi nhánh và tài khoản</h2>
        ) : (
          <button
            className="ac-button acs-primary"
            onClick={() => setAccountForm(null)}
          >
            <Plus size={16} />
            Thêm tài khoản nhân viên
          </button>
        )}
      </div>
      <div className="ac-toolbar aca-directory-toolbar">
        <label className="aca-search-field">
          Tìm theo tên tài khoản
          <input
            aria-label="Tìm tài khoản"
            value={search}
            maxLength={120}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Danh sách
          <select
            aria-label="Lọc vai trò tài khoản"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setSearch("");
              if (!permissions || e.target.value === "promoted")
                setBranchId("");
              setPage(1);
            }}
          >
            <option value="owner">Chủ cơ sở</option>
            <option value="employee">Nhân viên</option>
            <option value="promoted">Admin đã nâng quyền</option>
          </select>
        </label>
        {(role === "employee" || (permissions && role === "owner")) && (
          <label>
            Chi nhánh
            <select
              value={branchId}
              onChange={(event) => {
                setBranchId(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả cơ sở</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                  {branch.owner_name ? " · " + branch.owner_name : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Trạng thái
          <select
            aria-label="Lọc trạng thái tài khoản"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Đã khóa</option>
          </select>
        </label>
      </div>
      {notice && (
        <p role="status" className="ac-notice">
          {notice}
        </p>
      )}
      {role === "employee" && !branchId && !search.trim() ? (
        <p className="aca-directory-hint muted">
          Nhập tên để tìm toàn hệ thống hoặc chọn một cơ sở để xem danh sách
          nhân viên.
        </p>
      ) : query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <div className="ac-table-scroll">
            <table className="ac-table aca-directory-table">
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Vai trò</th>
                  <th>Cơ sở liên kết</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {query.data?.items.map((a) => (
                  <tr key={a.id}>
                    <td>
                      {a.role === "owner" ? (
                        <button
                          type="button"
                          className="ac-text-button"
                          onClick={() => setOwner(a)}
                        >
                          {a.name}
                        </button>
                      ) : (
                        <strong>{a.name}</strong>
                      )}
                    </td>
                    <td>
                      <span className={`aca-role ${a.role}`}>
                        {a.role === "owner"
                          ? "Chủ cơ sở"
                          : a.role === "admin"
                            ? "Admin"
                            : "Nhân viên"}
                      </span>
                    </td>
                    <td>{a.branch_name || "Chưa liên kết"}</td>
                    <td>
                      <span
                        className={`aca-status ${a.active ? "active" : "locked"}`}
                      >
                        {a.active ? "Hoạt động" : "Đã khóa"}
                      </span>
                    </td>
                    <td>
                      <div className="aca-actions">
                        {a.active && (
                          <button
                            type="button"
                            className="ac-button"
                            onClick={() => setPromotion(a)}
                          >
                            <ShieldCheck size={16} />
                            {a.role === "admin"
                              ? "Thu hồi Admin"
                              : "Nâng quyền"}
                          </button>
                        )}
                        {a.role !== "admin" && (
                          <>
                            {a.role === "owner" && (
                              <button
                                type="button"
                                className="ac-button"
                                onClick={() => setOwner(a)}
                              >
                                <Users size={16} />
                                Quản lý nhân viên
                              </button>
                            )}
                            {a.role === "employee" && (
                              <button
                                className="ac-button"
                                onClick={() => setAccountForm(a)}
                              >
                                <Pencil size={16} />
                                Sửa
                              </button>
                            )}
                            <button
                              className={`ac-button ${a.active ? "aca-danger" : "aca-success"}`}
                              onClick={() => {
                                setRemoving(false);
                                setEditing(a);
                              }}
                            >
                              {a.active ? (
                                <LockKeyhole size={16} />
                              ) : (
                                <LockKeyholeOpen size={16} />
                              )}
                              {a.active ? "Khóa tài khoản" : "Mở tài khoản"}
                            </button>
                            <button
                              className="ac-button"
                              onClick={() => setHistory(a)}
                              aria-label={`Lịch sử trạng thái ${a.name}`}
                            >
                              <History size={16} />
                              Lịch sử
                            </button>
                            {a.role === "employee" && a.active && (
                              <button
                                className="ac-button aca-danger"
                                onClick={() => {
                                  setRemoving(true);
                                  setEditing(a);
                                }}
                              >
                                <Trash2 size={16} />
                                Xóa quyền truy cập
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!query.data?.items.length && (
            <p className="ac-empty">Không có tài khoản phù hợp.</p>
          )}
          <AdminPagination
            page={page}
            pageSize={pageSize}
            onPageSize={setPageSize}
            total={query.data?.total || 0}
            onPage={setPage}
            label="tài khoản"
          />
        </>
      )}
      {permissions && branch && role === "employee" && (
        <section className="aca-access-editor">
          <h2>
            {branch.name} · {branch.owner_name}
          </h2>
          <AdminBranchAccess
            key={branch.id}
            bid={branch.id}
            active={branch.active === true}
          />
        </section>
      )}
      {promotion && (
        <Promotion
          account={promotion}
          close={() => setPromotion(null)}
          saved={(message) => {
            setNotice(message);
            setPromotion(null);
          }}
        />
      )}
      {owner && (
        <Modal
          open
          wide
          title={`Nhân viên · ${owner.name}`}
          onClose={() => setOwner(null)}
        >
          <OwnerEmployees ownerId={owner.id} />
        </Modal>
      )}
      {editing && (
        <Modal
          open
          title={
            removing
              ? "Xóa quyền truy cập tài khoản"
              : editing.active
                ? "Khóa tài khoản"
                : "Mở lại tài khoản"
          }
          className={`aca-status-modal ${editing.active ? "aca-lock-modal" : "aca-unlock-modal"}`}
          onClose={() => setEditing(null)}
        >
          <p>
            {editing.name} ·{" "}
            {editing.active
              ? "Tài khoản sẽ không thể tiếp tục truy cập. Dữ liệu và lịch sử vẫn được giữ."
              : "Tài khoản có thể đăng nhập lại với quyền hiện tại."}
          </p>
          {removing && (
            <p>
              Tài khoản sẽ ngừng truy cập. Hồ sơ, lịch, công và lịch sử liên
              quan được giữ; có thể mở lại sau khi xem xét.
            </p>
          )}
          <Form
            label={
              editing.active
                ? "Xác nhận khóa tài khoản"
                : "Xác nhận mở tài khoản"
            }
            onSubmit={async (f) => {
              await api(`/admin/accounts/${editing.id}/status`, "PATCH", {
                active: !editing.active,
                version: editing.version,
                reason: f.get("reason"),
              });
              setEditing(null);
              setNotice(
                "Đã cập nhật trạng thái tài khoản và ghi lịch sử quản trị.",
              );
              await Promise.all([
                client.invalidateQueries({ queryKey: ["admin-accounts"] }),
                client.invalidateQueries({ queryKey: ["admin-overview"] }),
                client.invalidateQueries({ queryKey: ["organizations"] }),
                client.invalidateQueries({
                  queryKey: ["admin-account-history"],
                }),
              ]);
            }}
          >
            <Field label="Lý do thay đổi">
              <textarea name="reason" required minLength={5} maxLength={300} />
            </Field>
          </Form>
          <Button
            variant="secondary"
            onClick={() => {
              setHistory(editing);
              setEditing(null);
            }}
          >
            Xem lịch sử trạng thái
          </Button>
          <Button variant="secondary" onClick={() => setEditing(null)}>
            Hủy
          </Button>
        </Modal>
      )}
      {accountForm !== undefined && (
        <AccountEditor
          initial={accountForm}
          onClose={() => setAccountForm(undefined)}
          onSaved={async () => {
            setAccountForm(undefined);
            setNotice("Đã lưu tài khoản nhân viên và ghi nhật ký.");
            await client.invalidateQueries({ queryKey: ["admin-accounts"] });
            await client.invalidateQueries({ queryKey: ["admin-overview"] });
          }}
        />
      )}
      {history && (
        <Modal
          open
          title={`Lịch sử trạng thái · ${history.name}`}
          className="aca-history-modal"
          onClose={() => setHistory(null)}
        >
          <AccountHistory id={history.id} />
        </Modal>
      )}
    </section>
  );
}

type OwnedBranch = { id: string; name: string; active: boolean };

function OwnerEmployees({ ownerId }: { ownerId: string }) {
  const [branchId, setBranchId] = useState("");
  const branches = useQuery({
    queryKey: ["admin-accounts", ownerId, "owned-branches"],
    queryFn: () =>
      api<OwnedBranch[]>(`/admin/accounts/${ownerId}/owned-branches`),
  });
  if (branches.isPending) return <Loading />;
  if (branches.error)
    return (
      <ErrorBox error={branches.error} retry={() => void branches.refetch()} />
    );
  const branch =
    branches.data?.find((entry) => entry.id === branchId) ?? branches.data?.[0];
  if (!branch) return <p>Chủ cơ sở chưa có cơ sở được liên kết.</p>;
  return (
    <>
      <Field label="Cơ sở">
        <select
          aria-label="Chọn cơ sở của chủ tài khoản"
          value={branch.id}
          onChange={(event) => setBranchId(event.target.value)}
        >
          {branches.data?.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
              {entry.active ? "" : " · Tạm khóa"}
            </option>
          ))}
        </select>
      </Field>
      <BranchEmployees key={branch.id} branch={branch} />
    </>
  );
}

function BranchEmployees({ branch }: { branch: OwnedBranch }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [accessOpen, setAccessOpen] = useState(false);
  const query = useQuery({
    queryKey: [
      "admin-accounts",
      "branch-directory",
      branch.id,
      search,
      status,
      page,
    ],
    queryFn: () =>
      api<{ items: Account[]; total: number }>(
        `/admin/accounts?${new URLSearchParams({ role: "employee", branch_id: branch.id, search, status, page: String(page) })}`,
      ),
  });
  return (
    <>
      <div className="ac-toolbar aca-directory-toolbar">
        <Field label="Tìm nhân viên">
          <input
            maxLength={120}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </Field>
        <Field label="Trạng thái tài khoản">
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Đã khóa</option>
          </select>
        </Field>
        <button
          type="button"
          className="ac-button"
          aria-expanded={accessOpen}
          onClick={() => setAccessOpen(!accessOpen)}
        >
          <ShieldCheck size={16} />
          {accessOpen ? "Đóng phân quyền" : "Cấp / thu hồi quyền"}
        </button>
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : query.data?.items.length ? (
        <div className="ac-table-scroll">
          <table className="ac-table aca-directory-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Tài khoản</th>
              </tr>
            </thead>
            <tbody>
              {query.data.items.map((employee) => (
                <tr key={employee.id}>
                  <th scope="row">{employee.name}</th>
                  <td>{employee.active ? "Hoạt động" : "Đã khóa"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Không có tài khoản nhân viên phù hợp.</p>
      )}
      <AdminPagination
        page={page}
        pageSize={30}
        total={query.data?.total ?? 0}
        onPage={setPage}
        label="nhân viên"
      />
      {accessOpen && (
        <AdminBranchAccess bid={branch.id} active={branch.active} />
      )}
    </>
  );
}

function Promotion({
  account,
  close,
  saved,
}: {
  account: Account;
  close: () => void;
  saved: (message: string) => void;
}) {
  const client = useQueryClient();
  const restore = account.role === "admin";
  const [role, setRole] = useState(restore ? "restore" : "");
  const next = role === "restore" ? account.previous_role : role;
  const title =
    next === "owner"
      ? "Chủ cơ sở"
      : next === "employee"
        ? "Nhân viên"
        : "Admin";
  return (
    <Modal
      open
      title={restore ? "Thu hồi quyền Admin" : "Nâng quyền tài khoản"}
      onClose={close}
    >
      <Form
        key={role}
        label={restore ? "Xác nhận thu hồi" : "Xác nhận nâng quyền"}
        disabled={!role}
        onSubmit={async (f) => {
          const result = await api<Account>(
            `/admin/accounts/${account.id}/role`,
            "PUT",
            {
              version: account.version,
              branch_id: account.branch_id,
              reason: f.get("reason"),
              role,
              ...(role === "owner"
                ? {
                    organization_name: f.get("org"),
                    branch_name: f.get("branch"),
                  }
                : {}),
            },
          );
          saved(
            `Đã chuyển ${result.name} sang vai trò ${title} · ${result.branch_name}. Người dùng cần đăng nhập lại.`,
          );
          await Promise.all(
            [
              "admin-accounts",
              "admin-access",
              "branches",
              "organizations",
              "admin-overview",
            ].map((key) => client.invalidateQueries({ queryKey: [key] })),
          );
        }}
      >
        <p>
          <strong>{account.name}</strong> · {account.branch_name} · ID{" "}
          {account.id}
        </p>
        {restore ? (
          <p>Khôi phục vai trò {title} trước khi được nâng quyền.</p>
        ) : (
          <Field label="Vai trò mới">
            <select
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="">Chọn vai trò</option>
              {account.role === "employee" && (
                <option value="owner">Chủ cơ sở mới</option>
              )}
              <option value="admin">Admin toàn hệ thống</option>
            </select>
          </Field>
        )}
        {role === "owner" && (
          <>
            <p>
              Tạo thương hiệu và cơ sở riêng. Hồ sơ nhân viên cũ được giữ lại.
              Tài khoản sẽ mất quyền làm việc tại chi nhánh cũ.
            </p>
            <Field label="Tên thương hiệu mới">
              <input required name="org" minLength={2} maxLength={120} />
            </Field>
            <Field label="Tên cơ sở mới">
              <input required name="branch" minLength={2} maxLength={120} />
            </Field>
          </>
        )}
        {role === "admin" && (
          <p>
            Admin có thể quản trị tài khoản và cấp quyền trên toàn hệ thống. Tài
            khoản sẽ ngừng thao tác nghiệp vụ cho đến khi Admin khác thu hồi
            quyền. Quyền sở hữu cơ sở vẫn được giữ.
          </p>
        )}
        {role && (
          <>
            <Field label="Lý do thay đổi">
              <textarea name="reason" required minLength={5} maxLength={50} />
            </Field>
            <label className="checkbox">
              <input required type="checkbox" />
              Tôi xác nhận chuyển {account.name} thành {title} và đăng xuất mọi
              phiên của tài khoản này.
            </label>
          </>
        )}
      </Form>
    </Modal>
  );
}

function AccountEditor({
  initial,
  onClose,
  onSaved,
}: {
  initial: Account | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: !initial,
  });
  return (
    <Modal
      open
      title={
        initial ? "Cập nhật tài khoản nhân viên" : "Thêm tài khoản nhân viên"
      }
      onClose={onClose}
    >
      {!initial && branches.isLoading ? (
        <Loading />
      ) : !initial && branches.error ? (
        <ErrorBox
          error={branches.error}
          retry={() => void branches.refetch()}
        />
      ) : (
        <Form
          label={initial ? "Lưu cập nhật" : "Tạo tài khoản"}
          onSubmit={async (f) => {
            await api(
              initial ? `/admin/accounts/${initial.id}` : "/admin/accounts",
              initial ? "PUT" : "POST",
              {
                name: f.get("name"),
                reason: f.get("reason"),
                ...(initial
                  ? { version: initial.version }
                  : {
                      branch_id: f.get("branch_id"),
                      login: f.get("login"),
                      password: f.get("password"),
                    }),
              },
            );
            await onSaved();
          }}
        >
          <Field label="Tên hiển thị tài khoản">
            <input
              name="name"
              required
              minLength={2}
              maxLength={120}
              defaultValue={initial?.name}
            />
          </Field>
          {!initial && (
            <>
              <Field label="Cơ sở của nhân viên">
                <select name="branch_id" required defaultValue="">
                  <option value="" disabled>
                    Chọn cơ sở
                  </option>
                  {branches.data
                    ?.filter((b) => b.active)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Tên đăng nhập">
                <input
                  name="login"
                  autoComplete="off"
                  required
                  minLength={3}
                  maxLength={120}
                  pattern="[A-Za-z0-9._@+\-]+"
                />
              </Field>
              <Field label="Mật khẩu ban đầu">
                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                />
              </Field>
              <p>
                Tài khoản được tạo với vai trò nhân viên, chưa có quyền quản lý.
                Cấp quyền tại mục Cơ sở.
              </p>
            </>
          )}
          <Field label="Lý do cập nhật tài khoản">
            <textarea name="reason" required minLength={5} maxLength={50} />
          </Field>
        </Form>
      )}
    </Modal>
  );
}

function AccountHistory({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ["admin-account-history", id, page],
    queryFn: () =>
      api<{
        items: {
          id: string;
          active: boolean;
          reason: string;
          actor_name: string;
          created_at: string;
        }[];
        total: number;
      }>(`/admin/accounts/${id}/history?page=${page}`),
  });
  return q.isLoading ? (
    <Loading />
  ) : q.error ? (
    <ErrorBox error={q.error} retry={() => void q.refetch()} />
  ) : (
    <>
      <p>
        Hiển thị {q.data?.items.length || 0}/{q.data?.total || 0} thay đổi gần
        nhất.
      </p>
      {q.data?.items.map((x) => (
        <article key={x.id}>
          <strong>{x.active ? "Mở lại" : "Khóa"}</strong>
          <p>{x.reason}</p>
          <small>
            {x.actor_name} ·{" "}
            {new Date(x.created_at).toLocaleString("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
          </small>
        </article>
      ))}
      {!q.data?.items.length && <p>Chưa có thay đổi trạng thái.</p>}
      <AdminPagination
        page={page}
        pageSize={30}
        total={q.data?.total || 0}
        onPage={setPage}
        label="thay đổi"
      />
    </>
  );
}

export function AdminAccountOverview() {
  const query = useQuery({
    queryKey: ["admin-overview"],
    refetchInterval: 60_000,
    queryFn: () =>
      api<{
        accounts: {
          role: string;
          total: number;
          active: number;
          inactive: number;
        }[];
        generated_at: string;
      }>("/admin/overview"),
  });
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Phân bố tài khoản theo vai trò</h2>
        </div>
      </div>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div className="aca-account-chart">
          {query.data?.accounts.map((r) => (
            <div key={r.role}>
              <strong>
                {(
                  {
                    admin: "Quản trị viên",
                    owner: "Chủ cơ sở",
                    employee: "Nhân viên",
                  } as Record<string, string>
                )[r.role] || r.role}
              </strong>
              <div
                className="aca-track"
                role="img"
                aria-label={`${r.role}: ${r.active} hoạt động, ${r.inactive} đã khóa, tổng ${r.total}`}
              >
                <div
                  style={{
                    width: `${(r.total / Math.max(1, ...(query.data?.accounts.map((x) => x.total) || []))) * 100}%`,
                  }}
                >
                  <i
                    style={{
                      width: `${(r.active / Math.max(1, r.total)) * 100}%`,
                    }}
                  />
                  <i
                    style={{
                      width: `${(r.inactive / Math.max(1, r.total)) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <span>
                {r.active} hoạt động · {r.inactive} đã khóa · Tổng {r.total}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function AdminOperations() {
  const query = useQuery({
    queryKey: ["admin-operations"],
    queryFn: () =>
      api<{
        database: { status: string; schema_version: string | null };
        backup: {
          status: string;
          last_verified_at: string | null;
          last_archive_at?: string;
          archive_checked?: boolean;
        };
        generated_at: string;
      }>("/admin/operations"),
  });
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Dữ liệu & vận hành</h2>
          <p>Kiểm tra kết nối thực tế và quy trình bảo vệ dữ liệu.</p>
        </div>
        <button
          className="ac-button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Kiểm tra lại
        </button>
      </div>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div className="aca-health">
          <p>
            Kết nối database:{" "}
            <strong>
              {query.data?.database.status === "ok"
                ? "Sẵn sàng"
                : "Không sẵn sàng"}
            </strong>{" "}
            · Phiên bản schema:{" "}
            {query.data?.database.schema_version || "Chưa xác định"}
          </p>
          <p>
            Sao lưu:{" "}
            <strong>
              {query.data?.backup.archive_checked
                ? "Đã tạo archive mã hóa; chưa diễn tập khôi phục"
                : query.data?.backup.last_verified_at
                  ? new Date(query.data.backup.last_verified_at).toLocaleString(
                      "vi-VN",
                    )
                  : "Chưa có bằng chứng sao lưu đã xác minh"}
            </strong>
          </p>
          <p>
            Cập nhật:{" "}
            {query.data &&
              new Date(query.data.generated_at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
          </p>
        </div>
      )}
      <div className="ac-panel-title aca-runbook">
        <div>
          <h2>Quy trình sao lưu & khôi phục</h2>
          <ol>
            <li>
              Tạo bản sao PostgreSQL bằng tài khoản vận hành được cấp quyền.
            </li>
            <li>Mã hóa bản sao, lưu ở nơi tách biệt; giữ khóa mã hóa riêng.</li>
            <li>
              Kiểm tra checksum và danh mục archive; ghi thời điểm, phiên bản
              schema và người thực hiện.
            </li>
            <li>
              Khôi phục thử vào database độc lập, kiểm tra dữ liệu và quyền truy
              cập.
            </li>
            <li>
              Chỉ đánh dấu xác minh sau khi có kết quả diễn tập. Không khôi phục
              đè database đang chạy.
            </li>
          </ol>
          <p>
            Cài đặt lịch lưu là chính sách; chưa có worker thực thi backup tự
            động. Xuất CSV danh mục không thay thế bản sao lưu database.
          </p>
        </div>
      </div>
    </section>
  );
}
