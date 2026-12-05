import { useState } from "react";
import { Pencil, History, Power } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import {
  Badge,
  Button,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import type { AccessRole, AccessGrant, AccessPermission } from "../access";

type Grants = {
  items: AccessGrant[];
  total: number;
  legacy: { user_id: string; name: string; version: number }[];
};
type Department = { id: string; name: string; active: boolean };
type Candidate = {
  user_id: string;
  name: string;
  code: string;
  home_branch: string;
};

function expanded(permissions: string[], catalog: AccessPermission[]) {
  const result = new Set(permissions);
  for (let count = 0; count < catalog.length; count++)
    for (const code of [...result])
      catalog
        .find((item) => item.code === code)
        ?.dependencies.forEach((dep) => result.add(dep));
  return [...result];
}
function RoleEditor({
  initial,
  catalog,
  busy,
  saved,
  pending,
}: {
  initial: AccessRole | null;
  catalog: AccessPermission[];
  busy: (v: boolean) => void;
  saved: () => Promise<void>;
  pending: boolean;
}) {
  const [selected, setSelected] = useState(initial?.permissions || []);
  return (
    <Form
      label="Lưu vai trò phân quyền"
      disabled={!selected.length}
      onSubmit={async (d) => {
        busy(true);
        try {
          await api(
            `/access/roles${initial ? `/${initial.id}` : ""}`,
            initial ? "PUT" : "POST",
            {
              name: d.get("name"),
              description: d.get("description"),
              permissions: selected,
              reason: d.get("reason"),
              ...(initial
                ? { version: initial.version, active: d.get("active") === "on" }
                : {}),
            },
          );
          await saved();
        } finally {
          busy(false);
        }
      }}
    >
      <Field label="Tên vai trò nghiệp vụ">
        <input
          name="name"
          defaultValue={initial?.name}
          required
          minLength={2}
          maxLength={80}
        />
      </Field>
      <Field label="Mô tả vai trò">
        <textarea
          name="description"
          defaultValue={initial?.description}
          maxLength={1000}
        />
      </Field>
      <p>
        Chọn hành động cần thiết. Hệ thống thêm quyền đọc phụ thuộc; bỏ quyền
        đọc cũng bỏ các hành động cần quyền đó. Quyền tài chính, chủ sở hữu và
        admin không nằm trong danh sách ủy quyền.
      </p>
      {[...new Set(catalog.map((p) => p.group))].map((group) => (
        <fieldset key={group}>
          <legend>{group}</legend>
          {catalog
            .filter((p) => p.group === group)
            .map((p) => (
              <label key={p.code} className="checkbox">
                <input
                  type="checkbox"
                  checked={selected.includes(p.code)}
                  onChange={(e) => {
                    setSelected(
                      e.target.checked
                        ? expanded([...selected, p.code], catalog)
                        : selected.filter(
                            (code) =>
                              !expanded([code], catalog).includes(p.code),
                          ),
                    );
                  }}
                />
                {p.label}
                {p.department_supported
                  ? " · có thể giới hạn bộ phận"
                  : " · toàn cơ sở"}
              </label>
            ))}
        </fieldset>
      ))}
      {initial && (
        <label>
          <input
            name="active"
            type="checkbox"
            defaultChecked={initial.active}
          />
          Đang sử dụng vai trò
        </label>
      )}
      <Field label="Lý do thay đổi quyền">
        <textarea name="reason" required minLength={5} maxLength={500} />
      </Field>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => void saved()}
      >
        Đóng và tải lại vai trò
      </Button>
    </Form>
  );
}

function GrantEditor({
  catalog,
  legacy,
  busy,
  saved,
}: {
  catalog: AccessPermission[];
  legacy: Grants["legacy"];
  busy: (v: boolean) => void;
  saved: () => Promise<void>;
}) {
  const { me } = useWorkspace();
  const [person, setPerson] = useState<Candidate | null>(null),
    [role, setRole] = useState<AccessRole | null>(null),
    [department, setDepartment] = useState("");
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [rolePage, setRolePage] = useState(1);
  const candidates = useQuery({
    queryKey: ["access-candidates", me.branch.id, search, page],
    queryFn: () =>
      api<{ candidates: Candidate[]; total: number }>(
        `/branches/${me.branch.id}/managements?search=${encodeURIComponent(search)}&page=${page}`,
      ),
  });
  const roles = useQuery({
    queryKey: ["access-role-picker", rolePage],
    queryFn: () =>
      api<{ items: AccessRole[]; total: number }>(
        `/access/roles?page=${rolePage}`,
      ),
  });
  const departments = useQuery({
    queryKey: ["departments"],
    queryFn: () => api<Department[]>("/departments"),
  });
  const old = legacy.find((g) => g.user_id === person?.user_id);
  const departmentAllowed =
    !!role &&
    role.permissions.every(
      (code) => catalog.find((p) => p.code === code)?.department_supported,
    );
  return (
    <Form
      label="Xác nhận giao quyền"
      disabled={
        !person ||
        !role ||
        !!candidates.error ||
        !!roles.error ||
        !!departments.error
      }
      onSubmit={async (d) => {
        busy(true);
        try {
          await api("/access/grants", "POST", {
            user_id: person!.user_id,
            role_id: role!.id,
            department_id: department || null,
            replace_legacy: d.get("replace") === "on",
            reason: d.get("reason"),
          });
          await saved();
        } finally {
          busy(false);
        }
      }}
    >
      <Field label="Tìm người nhận quyền">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </Field>
      {candidates.error ? (
        <ErrorBox error={candidates.error} retry={() => candidates.refetch()} />
      ) : (
        <Field label="Nhân viên nhận vai trò">
          <select
            value={person?.user_id || ""}
            required
            disabled={!candidates.data}
            onChange={(e) =>
              setPerson(
                candidates.data?.candidates.find(
                  (p) => p.user_id === e.target.value,
                ) || null,
              )
            }
          >
            <option value="">Chọn nhân viên</option>
            {person &&
              !candidates.data?.candidates.some(
                (p) => p.user_id === person.user_id,
              ) && <option value={person.user_id}>{person.name}</option>}
            {candidates.data?.candidates.map((p) => (
              <option value={p.user_id} key={p.user_id}>
                {p.code} · {p.name} · {p.home_branch}
              </option>
            ))}
          </select>
        </Field>
      )}
      {candidates.data && candidates.data.total > 30 && (
        <div className="branch-card-actions list-pagination">
          <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Người nhận trước
          </Button>
          <span>Trang {page}</span>
          <Button
            disabled={page * 30 >= candidates.data.total}
            onClick={() => setPage(page + 1)}
          >
            Người nhận sau
          </Button>
        </div>
      )}
      {roles.error ? (
        <ErrorBox error={roles.error} retry={() => roles.refetch()} />
      ) : (
        <Field label="Vai trò được giao">
          <select
            required
            value={role?.id || ""}
            disabled={!roles.data}
            onChange={(e) => {
              setRole(
                roles.data?.items.find((r) => r.id === e.target.value) || null,
              );
              setDepartment("");
            }}
          >
            <option value="">Chọn vai trò đang sử dụng</option>
            {role && !roles.data?.items.some((r) => r.id === role.id) && (
              <option value={role.id}>{role.name}</option>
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
      )}
      {roles.data && roles.data.total > 30 && (
        <div className="branch-card-actions">
          <Button
            disabled={rolePage === 1}
            onClick={() => setRolePage(rolePage - 1)}
          >
            Vai trò trước
          </Button>
          <span>Trang {rolePage}</span>
          <Button
            disabled={rolePage * 30 >= roles.data.total}
            onClick={() => setRolePage(rolePage + 1)}
          >
            Vai trò sau
          </Button>
        </div>
      )}
      {departments.error ? (
        <ErrorBox
          error={departments.error}
          retry={() => departments.refetch()}
        />
      ) : (
        <Field label="Phạm vi được giao">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            disabled={!role || !departments.data}
          >
            <option value="">Toàn cơ sở đang chọn</option>
            {departmentAllowed &&
              departments.data
                ?.filter((d) => d.active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    Bộ phận {d.name}
                  </option>
                ))}
          </select>
        </Field>
      )}
      {role && !departmentAllowed && (
        <p>
          Vai trò này có hành động cần toàn cơ sở, không thể gán theo bộ phận.
        </p>
      )}
      {role && (
        <ul>
          {role.permissions.map((code) => (
            <li key={code}>
              {catalog.find((p) => p.code === code)?.label || code}
            </li>
          ))}
        </ul>
      )}
      {old && (
        <label>
          <input type="checkbox" name="replace" required />
          Thay quyền quản lý toàn cơ sở cũ của {old.name} bằng phân công này.
        </label>
      )}
      <p>
        Nếu nhân viên có nhiều vai trò, quyền được hợp từ tất cả phân công còn
        hiệu lực. Đổi chức vụ trong hồ sơ không tự đổi quyền.
      </p>
      <Field label="Lý do giao quyền">
        <textarea name="reason" required minLength={5} maxLength={500} />
      </Field>
    </Form>
  );
}

export function AccessRolesPage() {
  const client = useQueryClient();
  const [rolePage, setRolePage] = useState(1),
    [grantPage, setGrantPage] = useState(1),
    [editing, setEditing] = useState<AccessRole | null | undefined>(),
    [granting, setGranting] = useState(false),
    [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState<AccessGrant | null>(null),
    [history, setHistory] = useState<{ kind: string; id: string } | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const catalog = useQuery({
    queryKey: ["access-permissions"],
    queryFn: () => api<AccessPermission[]>("/access/permissions"),
  });
  const roles = useQuery({
    queryKey: ["access-roles", rolePage],
    queryFn: () =>
      api<{ items: AccessRole[]; total: number }>(
        `/access/roles?page=${rolePage}`,
      ),
  });
  const grants = useQuery({
    queryKey: ["access-grants", grantPage],
    queryFn: () => api<Grants>(`/access/grants?page=${grantPage}`),
  });
  const events = useQuery({
    queryKey: ["access-history", history?.kind, history?.id, historyPage],
    queryFn: () =>
      api<
        {
          version: number;
          reason: string;
          created_at: string;
          actor_name: string;
          snapshot: {
            permissions?: string[];
            role_name?: string;
            active?: boolean;
          };
        }[]
      >(`/access/${history!.kind}/${history!.id}/history?page=${historyPage}`),
    enabled: !!history,
  });
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["access-roles"] }),
      client.invalidateQueries({ queryKey: ["access-grants"] }),
      client.invalidateQueries({ queryKey: ["access-role-picker"] }),
      client.invalidateQueries({ queryKey: ["access-history"] }),
    ]);
  };
  return (
    <>
      <PageHeading
        eyebrow="DANH MỤC"
        title="Vai trò & phân quyền"
        description="Chủ cơ sở cấp hành động cụ thể theo cơ sở hoặc bộ phận. Mọi thay đổi có phiên bản, lý do và lịch sử."
        action={
          <div className="branch-card-actions">
            <Button
              disabled={!catalog.data || !!catalog.error}
              onClick={() => setEditing(null)}
            >
              Tạo vai trò
            </Button>
            <Button
              variant="secondary"
              disabled={!catalog.data || !grants.data || !!grants.error}
              onClick={() => setGranting(true)}
            >
              Giao vai trò
            </Button>
          </div>
        }
      />
      {catalog.error && (
        <ErrorBox error={catalog.error} retry={() => catalog.refetch()} />
      )}
      <section className="panel padded">
        <h2>Vai trò nghiệp vụ</h2>
        {roles.isLoading ? (
          <Loading />
        ) : roles.error ? (
          <ErrorBox error={roles.error} retry={() => roles.refetch()} />
        ) : (
          <div
            className="sidebar-list-table-scroll"
            role="region"
            aria-label="Vai trò nghiệp vụ"
            tabIndex={0}
          >
            <table className="sidebar-list-table">
              <thead>
                <tr>
                  {[
                    "#",
                    "Vai trò",
                    "Mô tả",
                    "Quyền truy cập",
                    "Trạng thái",
                    "Thao tác",
                  ].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!roles.data?.items.length && (
                  <tr>
                    <td colSpan={6} className="sidebar-list-empty">
                      Chưa có vai trò tùy chỉnh
                    </td>
                  </tr>
                )}
                {roles.data?.items.map((r, index) => (
                  <tr key={r.id}>
                    <td>{(rolePage - 1) * 30 + index + 1}</td>
                    <td>
                      <strong>{r.name}</strong>
                      <small>v{r.version}</small>
                    </td>
                    <td>{r.description || "—"}</td>
                    <td>
                      <ul>
                        {r.permissions.map((code) => (
                          <li key={code}>
                            {catalog.data?.find((p) => p.code === code)
                              ?.label || code}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td>
                      <Badge>
                        {r.active ? "Đang sử dụng" : "Ngừng sử dụng"}
                      </Badge>
                    </td>
                    <td>
                      <div className="branch-card-actions">
                        <Button
                          variant="secondary"
                          aria-label={`Sửa vai trò ${r.name}`}
                          title="Sửa vai trò"
                          onClick={() => setEditing(r)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button
                          variant="secondary"
                          aria-label={`Lịch sử vai trò ${r.name}`}
                          title="Lịch sử vai trò"
                          onClick={() => setHistory({ kind: "role", id: r.id })}
                        >
                          <History size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {roles.data && roles.data.total > 30 && (
          <div className="branch-card-actions">
            <Button
              disabled={rolePage === 1}
              onClick={() => setRolePage(rolePage - 1)}
            >
              Vai trò trước
            </Button>
            <span>Trang {rolePage}</span>
            <Button
              disabled={rolePage * 30 >= roles.data.total}
              onClick={() => setRolePage(rolePage + 1)}
            >
              Vai trò sau
            </Button>
          </div>
        )}
      </section>
      <section className="panel padded">
        <h2>Phân công quyền</h2>
        {grants.isLoading ? (
          <Loading />
        ) : grants.error ? (
          <ErrorBox error={grants.error} retry={() => grants.refetch()} />
        ) : (
          <>
            {grants.data?.legacy.map((g) => (
              <p key={g.user_id}>
                <strong>{g.name}</strong>: đang có toàn quyền quản lý nghiệp vụ
                cũ trong cơ sở, chưa gồm tài chính/chủ sở hữu. Khi giao vai trò
                hạn chế cần xác nhận thay quyền cũ.
              </p>
            ))}
            <div
              className="sidebar-list-table-scroll"
              role="region"
              aria-label="Phân công quyền"
              tabIndex={0}
            >
              <table className="sidebar-list-table">
                <thead>
                  <tr>
                    {[
                      "#",
                      "Nhân viên",
                      "Vai trò",
                      "Phạm vi",
                      "Trạng thái",
                      "Thao tác",
                    ].map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!grants.data?.items.length && (
                    <tr>
                      <td colSpan={6} className="sidebar-list-empty">
                        Chưa có phân công vai trò tùy chỉnh
                      </td>
                    </tr>
                  )}
                  {grants.data?.items.map((g, index) => (
                    <tr key={g.id}>
                      <td>{(grantPage - 1) * 30 + index + 1}</td>
                      <td>{g.name}</td>
                      <td>
                        {g.role_name}
                        <small>v{g.version}</small>
                      </td>
                      <td>
                        {g.department_name
                          ? `Bộ phận ${g.department_name}`
                          : "Toàn cơ sở đang chọn"}
                        {g.legacy_management && (
                          <small>
                            Còn quyền quản lý cũ rộng hơn vai trò này.
                          </small>
                        )}
                      </td>
                      <td>
                        <Badge>
                          {g.active
                            ? g.effective
                              ? "Đang có hiệu lực"
                              : "Đang bật nhưng nguồn quyền không còn hợp lệ"
                            : "Đã thu hồi"}
                        </Badge>
                      </td>
                      <td>
                        <div className="branch-card-actions">
                          <Button
                            variant="secondary"
                            aria-label={`${g.active ? "Thu hồi" : "Bật lại"} vai trò của ${g.name}`}
                            title={
                              g.active ? "Thu hồi vai trò" : "Bật lại vai trò"
                            }
                            onClick={() => setDecision(g)}
                          >
                            <Power size={16} />
                          </Button>
                          <Button
                            variant="secondary"
                            aria-label={`Lịch sử phân công ${g.name}`}
                            title="Lịch sử phân công"
                            onClick={() =>
                              setHistory({ kind: "grant", id: g.id })
                            }
                          >
                            <History size={16} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {grants.data && grants.data.total > 30 && (
          <div className="branch-card-actions">
            <Button
              disabled={grantPage === 1}
              onClick={() => setGrantPage(grantPage - 1)}
            >
              Phân công trước
            </Button>
            <span>Trang {grantPage}</span>
            <Button
              disabled={grantPage * 30 >= grants.data.total}
              onClick={() => setGrantPage(grantPage + 1)}
            >
              Phân công sau
            </Button>
          </div>
        )}
      </section>
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={editing ? "Sửa vai trò nghiệp vụ" : "Tạo vai trò nghiệp vụ"}
      >
        {catalog.data && (
          <RoleEditor
            key={`${editing?.id || "new"}-${editing?.version}-${editing !== undefined}`}
            initial={editing || null}
            catalog={catalog.data}
            busy={setBusy}
            pending={busy}
            saved={async () => {
              await refresh();
              setEditing(undefined);
            }}
          />
        )}
      </Modal>
      <Modal
        open={granting}
        onClose={() => {
          if (!busy) setGranting(false);
        }}
        title="Giao vai trò và phạm vi"
      >
        {granting && catalog.data && (
          <GrantEditor
            catalog={catalog.data}
            legacy={grants.data?.legacy || []}
            busy={setBusy}
            saved={async () => {
              await refresh();
              setGranting(false);
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!decision}
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title="Xác nhận thay đổi phân công"
      >
        {decision && (
          <Form
            key={decision.id + decision.version}
            label="Lưu thay đổi phân công"
            onSubmit={async (d) => {
              setBusy(true);
              try {
                await api(`/access/grants/${decision.id}`, "PUT", {
                  version: decision.version,
                  active: !decision.active,
                  reason: d.get("reason"),
                });
                await refresh();
                setDecision(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {decision.name} · {decision.role_name} ·{" "}
              {decision.department_name || "Toàn cơ sở"}
            </p>
            <p>
              {decision.active
                ? "Thu hồi quyền của phân công này. Các vai trò khác nếu có vẫn được hợp quyền."
                : "Bật lại khi tài khoản, vai trò và bộ phận còn hợp lệ."}
            </p>
            <Field label="Lý do thay đổi phân công">
              <textarea name="reason" required minLength={5} maxLength={500} />
            </Field>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={async () => {
                await refresh();
                setDecision(null);
              }}
            >
              Tải lại phân công
            </Button>
          </Form>
        )}
      </Modal>
      <Modal
        open={!!history}
        onClose={() => {
          setHistory(null);
          setHistoryPage(1);
        }}
        title="Lịch sử phân quyền"
      >
        {events.isLoading ? (
          <Loading />
        ) : events.error ? (
          <ErrorBox error={events.error} retry={() => events.refetch()} />
        ) : (
          events.data?.map((e) => (
            <article key={e.version}>
              <h3>Phiên bản {e.version}</h3>
              <p>
                {e.created_at} · {e.actor_name} · {e.reason}
              </p>
              {e.snapshot.permissions && (
                <ul>
                  {e.snapshot.permissions.map((code) => (
                    <li key={code}>
                      {catalog.data?.find((p) => p.code === code)?.label ||
                        code}
                    </li>
                  ))}
                </ul>
              )}
              {e.snapshot.role_name && (
                <p>
                  {e.snapshot.role_name} ·{" "}
                  {e.snapshot.active ? "Đang bật" : "Tắt"}
                </p>
              )}
            </article>
          ))
        )}
        {events.data && (
          <div className="branch-card-actions list-pagination">
            <Button
              disabled={historyPage === 1 || events.isFetching}
              onClick={() => setHistoryPage(historyPage - 1)}
            >
              Lịch sử trước
            </Button>
            <span>Trang {historyPage}</span>
            <Button
              disabled={events.data.length < 30 || events.isFetching}
              onClick={() => setHistoryPage(historyPage + 1)}
            >
              Lịch sử sau
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
