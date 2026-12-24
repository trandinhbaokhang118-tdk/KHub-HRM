import { useAnalyticsStream } from "./useAnalyticsStream";
import { useState } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { AdminPagination } from "./AdminPagination";
import { ShieldCheck } from "lucide-react";

type Role = {
  id: string;
  name: string;
  permissions: string[];
  version: number;
  active: boolean;
};
type Grant = {
  id: string;
  user_id: string;
  name: string;
  employee_code?: string | null;
  role_id: string;
  role_name: string;
  active: boolean;
  effective: boolean;
  department_id: string | null;
  version: number;
};
type Candidate = {
  id: string;
  name: string;
  code?: string;
  branch_name?: string;
  eligibility?: "eligible" | "no_account" | "unavailable";
};
type Catalog = { code: string; label: string; group: string };
type Result<T> = { items: T[]; total: number; catalog: Catalog[] };

export function AdminBranchAccess({
  bid,
  active,
}: {
  bid: string;
  active: boolean;
}) {
  const client = useQueryClient();
  const live = useAnalyticsStream(true, "access");
  const [rolePage, setRolePage] = useState(1),
    [candidatePage, setCandidatePage] = useState(1);
  const [roleSize, setRoleSize] = useState(30);
  const [localOnly, setLocalOnly] = useState(true);
  const [candidateSize, setCandidateSize] = useState(30);
  const [editing, setEditing] = useState<Role | null | undefined>();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [person, setPerson] = useState<Candidate | null>(null),
    [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [decision, setDecision] = useState<Grant | null>(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [notice, setNotice] = useState("");
  const roles = useQuery({
    refetchInterval: live ? false : 15000,
    queryKey: ["admin-access", bid, "roles", rolePage, roleSize],
    placeholderData: keepPreviousData,
    queryFn: () =>
      api<Result<Role>>(
        `/admin/branches/${bid}/access?kind=roles&page=${rolePage}&page_size=${roleSize}`,
      ),
  });
  const grants = useQuery({
    refetchInterval: live ? false : 15000,
    queryKey: ["admin-access", bid, "grants"],
    queryFn: async () => {
      const pageSize = 100;
      const getPage = (page: number) =>
        api<Result<Grant>>(
          `/admin/branches/${bid}/access?kind=grants&page=${page}&page_size=${pageSize}`,
        );
      const first = await getPage(1);
      const items = new Map(first.items.map((grant) => [grant.id, grant]));
      for (let page = 2; (page - 1) * pageSize < first.total; page += 1) {
        const next = await getPage(page);
        for (const grant of next.items) items.set(grant.id, grant);
        if (page * pageSize >= next.total) break;
      }
      return { ...first, items: [...items.values()] };
    },
  });
  const candidates = useQuery({
    queryKey: [
      "admin-access",
      bid,
      "candidates",
      candidatePage,
      candidateSize,
      localOnly,
    ],
    queryFn: () =>
      api<Result<Candidate>>(
        `/admin/branches/${bid}/access?kind=candidates&local_only=${localOnly}&page=${candidatePage}&page_size=${candidateSize}`,
      ),
  });
  async function refresh(message: string) {
    setNotice(message);
    setEditing(undefined);
    setDecision(null);
    await client.invalidateQueries({ queryKey: ["admin-access", bid] });
    await client.invalidateQueries({ queryKey: ["admin-accounts"] });
  }
  const error = roles.error || grants.error || candidates.error;
  const candidateItems = candidates.data?.items ?? [];
  const existing = grants.data?.items.find(
    (g) =>
      !g.department_id &&
      g.role_id === selectedRole?.id &&
      g.user_id === person?.id,
  );
  if (error)
    return (
      <ErrorBox
        error={error}
        retry={() => {
          void roles.refetch();
          void grants.refetch();
          void candidates.refetch();
        }}
      />
    );
  if (roles.isLoading || grants.isLoading || candidates.isLoading)
    return <Loading />;
  const groups = new Map<string, Catalog[]>();
  for (const item of roles.data?.catalog ?? []) {
    const group = groups.get(item.group) ?? [];
    group.push(item);
    groups.set(item.group, group);
  }
  return (
    <div className="aca-access">
      <header className="aca-access-intro">
        <ShieldCheck size={22} aria-hidden="true" />
        <div>
          <h2>Phân quyền nghiệp vụ</h2>
          <p>
            Quyền chỉ áp dụng tại cơ sở đang chọn. Nhân viên cần đăng nhập lại khi được cấp thêm quyền. Khi thu hồi, giao diện tự cập nhật.
          </p>
        </div>
      </header>
      {!active && (
        <p role="status">
          Cơ sở đã ngừng hoạt động; có thể thu hồi quyền, không cấp mới.
        </p>
      )}
      {notice && (
        <p className="aca-access-notice" role="status">
          {notice}
        </p>
      )}
      <div className="aca-section-heading">
        <h3>Vai trò nghiệp vụ</h3>
        <Button
          disabled={!active}
          onClick={() => {
            setEditing(null);
            setPermissions([]);
          }}
        >
          Thêm vai trò
        </Button>
      </div>
      <div className="ac-table-scroll">
        <table className="ac-table">
          <thead>
            <tr>
              <th>Vai trò</th>
              <th>Quyền được cấp</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {roles.data?.items.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>
                  {r.permissions
                    .map(
                      (p) =>
                        roles.data?.catalog.find((c) => c.code === p)?.label ||
                        p,
                    )
                    .join(" · ")}
                </td>
                <td>
                  <span
                    className={`aca-status ${r.active ? "active" : "inactive"}`}
                  >
                    {r.active ? "Đang dùng" : "Đã thu hồi"}
                  </span>
                </td>
                <td>
                  <Button
                    variant="secondary"
                    disabled={!active}
                    onClick={() => {
                      setEditing(r);
                      setPermissions(r.permissions);
                    }}
                  >
                    Sửa / thu hồi vai trò
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!roles.data?.items.length && (
        <p>
          Chưa có vai trò. Thêm vai trò và chọn hành động trước khi cấp cho nhân
          viên.
        </p>
      )}
      {(roles.data?.total ?? 0) > roleSize && (
        <AdminPagination
          page={rolePage}
          pageSize={roleSize}
          onPageSize={setRoleSize}
          total={roles.data?.total || 0}
          onPage={setRolePage}
          label="vai trò"
        />
      )}
      {editing !== undefined && (
        <section className="aca-access-editor">
          <h3>{editing ? "Cập nhật vai trò" : "Tạo vai trò"}</h3>
          <Form
            key={editing?.id ?? "new"}
            label="Lưu vai trò và quyền"
            disabled={!permissions.length || !active}
            onSubmit={async (f) => {
              await api(
                `/admin/branches/${bid}/roles/${editing?.id || "new"}`,
                "PUT",
                {
                  name: f.get("name"),
                  permissions,
                  active: editing ? f.get("active") === "on" : true,
                  version: editing?.version || 0,
                  reason: f.get("reason"),
                },
              );
              await refresh(
                "Đã cập nhật vai trò; các quyền phụ thuộc được kiểm tra tại máy chủ.",
              );
            }}
          >
            <Field label="Tên vai trò nghiệp vụ">
              <input
                name="name"
                required
                minLength={2}
                maxLength={80}
                defaultValue={editing?.name}
              />
            </Field>
            <div className="aca-permission-grid">
              {[...groups].map(([group, items]) => (
                <fieldset key={group}>
                  <legend>{group}</legend>
                  {items.map((c) => (
                    <label key={c.code} className="checkbox">
                      <input
                        type="checkbox"
                        checked={permissions.includes(c.code)}
                        onChange={(e) =>
                          setPermissions(
                            e.target.checked
                              ? [...permissions, c.code]
                              : permissions.filter((p) => p !== c.code),
                          )
                        }
                      />
                      {c.label}
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <p>
              Quyền đọc cần thiết được thêm tự động cho hành động ghi. Xóa vai
              trò bằng cách bỏ chọn “Đang sử dụng”; lịch sử phân quyền vẫn được
              giữ.
            </p>
            {editing && (
              <label className="checkbox">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={editing.active}
                />
                Đang sử dụng vai trò
              </label>
            )}
            <Field label="Lý do thay đổi vai trò">
              <textarea name="reason" required minLength={5} maxLength={50} />
            </Field>
            <Button variant="secondary" onClick={() => setEditing(undefined)}>
              Hủy sửa vai trò
            </Button>
          </Form>
        </section>
      )}
      <section className="aca-access-editor">
        <h3>Cấp quyền cho nhân viên</h3>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={!localOnly}
            onChange={(e) => {
              setPerson(null);
              setCandidatePage(1);
              setLocalOnly(!e.target.checked);
            }}
          />
          Bao gồm nhân viên chi nhánh khác cùng thương hiệu
        </label>
        <Form
          label={
            existing?.active
              ? "Đã cấp quyền"
              : existing
                ? "Xác nhận cấp lại quyền"
                : "Xác nhận cấp quyền"
          }
          disabled={
            !active ||
            !person ||
            !selectedRole ||
            !!existing?.active ||
            !candidateItems.some(
              (p) =>
                p.id === person.id &&
                (!p.eligibility || p.eligibility === "eligible"),
            )
          }
          onSubmit={async (f) => {
            await api(`/admin/branches/${bid}/grants`, "PUT", {
              user_id: person!.id,
              role_id: selectedRole!.id,
              active: true,
              version: existing?.version ?? 0,
              replace_legacy: f.get("replace_legacy") === "on",
              reason: f.get("reason"),
            });
            setPerson(null);
            setSelectedRole(null);
            await refresh(
              "Đã cấp quyền và thu hồi phiên cũ. Người nhận cần đăng nhập lại.",
            );
          }}
        >
          <Field label="Nhân viên được cấp quyền">
            <select
              value={person?.id || ""}
              required
              onChange={(e) =>
                setPerson(
                  candidateItems.find(
                    (p) =>
                      p.id === e.target.value &&
                      (!p.eligibility || p.eligibility === "eligible"),
                  ) || null,
                )
              }
            >
              <option value="">Chọn nhân viên</option>
              {person &&
                !candidates.data?.items.some((p) => p.id === person.id) && (
                  <option value={person.id}>{person.name}</option>
                )}
              {candidateItems.map((p) => (
                <option
                  key={p.id}
                  value={p.id}
                  disabled={
                    p.eligibility !== undefined && p.eligibility !== "eligible"
                  }
                >
                  {p.name}
                  {!localOnly && p.branch_name ? " · " + p.branch_name : ""}
                  {p.code ? ` · ${p.code}` : ""}
                  {p.eligibility === "no_account"
                    ? " · Chưa có tài khoản"
                    : p.eligibility === "unavailable"
                      ? " · Không đủ điều kiện"
                      : ""}
                </option>
              ))}
            </select>
          </Field>
          {person && (
            <p>
              Người nhận quyền:{" "}
              <strong>
                {person.name}
                {person.code ? ` · ${person.code}` : ""}
              </strong>
            </p>
          )}
          {!candidateItems.length ? (
            <p>
              Chưa có hồ sơ nhân viên đang hoạt động trong phạm vi cơ sở này.
            </p>
          ) : candidateItems.some((p) => p.eligibility === "no_account") ? (
            <p>Liên kết tài khoản với hồ sơ nhân viên để có thể cấp quyền.</p>
          ) : null}
          {(candidates.data?.total ?? 0) > candidateSize && (
            <AdminPagination
              page={candidatePage}
              pageSize={candidateSize}
              onPageSize={setCandidateSize}
              total={candidates.data?.total || 0}
              onPage={(page) => {
                setPerson(null);
                setCandidatePage(page);
              }}
              label="nhân viên ứng viên"
            />
          )}
          <Field label="Vai trò sẽ cấp">
            <select
              value={selectedRole?.id || ""}
              required
              onChange={(e) =>
                setSelectedRole(
                  roles.data?.items.find((r) => r.id === e.target.value) ||
                    null,
                )
              }
            >
              <option value="">Chọn vai trò</option>
              {selectedRole &&
                !roles.data?.items.some((r) => r.id === selectedRole.id) && (
                  <option value={selectedRole.id}>{selectedRole.name}</option>
                )}
              {roles.data?.items
                .filter((r) => r.active)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
          </Field>
          <p>Quyền này áp dụng toàn cơ sở.</p>
          <label className="checkbox">
            <input type="checkbox" name="replace_legacy" />
            Thay thế quyền quản lý toàn cơ sở cũ nếu có
          </label>
          <Field label="Lý do cấp quyền">
            <textarea name="reason" required minLength={5} maxLength={50} />
          </Field>
        </Form>
      </section>
      <h3>Quyền đã cấp</h3>
      <div className="ac-table-scroll">
        <table className="ac-table">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {grants.data?.items.map((g) => (
              <tr key={g.id}>
                <td>
                  {g.name}
                  {g.employee_code ? ` · ${g.employee_code}` : ""}
                </td>
                <td>
                  {g.role_name}
                  {g.department_id && " · Theo bộ phận"}
                </td>
                <td>
                  <span
                    className={`aca-status ${g.effective ? "active" : "inactive"}`}
                  >
                    {g.effective
                      ? "Có hiệu lực"
                      : g.active
                        ? "Chưa có hiệu lực"
                        : "Đã thu hồi"}
                  </span>
                </td>
                <td>
                  {g.department_id ? (
                    "Quyền theo bộ phận do chủ cơ sở quản lý"
                  ) : (
                    <button
                      className={`ac-button ${g.active ? "aca-danger" : "aca-success"}`}
                      disabled={!active && !g.active}
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => {
                        setNotice("");
                        setDecision(g);
                      }}
                    >
                      {g.active ? "Thu hồi quyền" : "Cấp lại quyền"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!grants.data?.items.length && <p>Chưa có quyền được cấp.</p>}
      {decision && (
        <Modal
          open
          title={decision.active ? "Thu hồi quyền" : "Cấp lại quyền"}
          description={decision.active
            ? "Chỉ thu hồi vai trò này tại cơ sở đang chọn. Các vai trò khác vẫn được giữ."
            : "Nhân viên sẽ được cấp lại vai trò này tại cơ sở đang chọn."}
          dismissible={!savingDecision}
          onClose={() => setDecision(null)}
        >
          <p>
            <strong>{decision.name}</strong>
            {decision.employee_code && ` · ${decision.employee_code}`}
            {" — "}{decision.role_name}
          </p>
          <Form
            label={decision.active ? "Xác nhận thu hồi quyền" : "Xác nhận cấp lại quyền"}
            footer={
              <Button
                variant="secondary"
                disabled={savingDecision}
                onClick={() => setDecision(null)}
              >
                Hủy
              </Button>
            }
            onSubmit={async (f) => {
              const reason = String(f.get("reason") ?? "").trim();
              if (reason.length < 5) throw new Error("Nhập lý do ít nhất 5 ký tự.");
              setSavingDecision(true);
              try {
                await api(`/admin/branches/${bid}/grants`, "PUT", {
                  user_id: decision.user_id,
                  role_id: decision.role_id,
                  version: decision.version,
                  active: !decision.active,
                  reason,
                });
                await refresh(
                  `Đã ${decision.active ? "thu hồi" : "cấp lại"} vai trò ${decision.role_name} cho ${decision.name}.`,
                );
              } finally {
                setSavingDecision(false);
              }
            }}
          >
            <Field label="Lý do thay đổi quyền (5–50 ký tự)">
              <textarea name="reason" rows={3} required minLength={5} maxLength={50} />
            </Field>
          </Form>
        </Modal>
      )}
    </div>
  );
}
