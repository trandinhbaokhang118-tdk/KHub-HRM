import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { EmployeeActions } from "./EmployeeActions";
import { EmployeeDirectory } from "./EmployeeDirectory";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  Search,
  ContactRound,
  Smartphone,
  UserRoundCheck,
  Copy,
} from "lucide-react";
import { api } from "../api";
import type { Employee, Skill } from "../types";
import { useWorkspace } from "../workspace";
import { hasPermission, permissionForEmployee } from "../access";
import { Avatar } from "../components";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { hours, date } from "../time";

export function EmployeesPage({
  invitationsOnly = false,
}: {
  invitationsOnly?: boolean;
}) {
  const { me } = useWorkspace();
  return me.role === "owner" ? (
    <EmployeeDirectory invitationsOnly={invitationsOnly} />
  ) : (
    <LegacyEmployeesPage invitationsOnly={invitationsOnly} />
  );
}
function LegacyEmployeesPage({
  invitationsOnly = false,
}: {
  invitationsOnly?: boolean;
}) {
  const { me, refresh } = useWorkspace();
  const invitationDialog = useRef<{
    generation: number;
    employeeId: string | null;
  }>({ generation: 0, employeeId: null });
  const [inviting, setInviting] = useState<
    (Employee & { invitationGeneration: number }) | null
  >(null);
  const [invitation, setInvitation] = useState<{
    invitation: string;
    expires_at: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [active, setActive] = useState("all");
  const [account, setAccount] = useState("all");
  const [skill, setSkill] = useState("");
  const editingDialog = useRef(0);
  const [editingGeneration, setEditingGeneration] = useState(0);
  const archiveDialog = useRef(0);
  const [archiveGeneration, setArchiveGeneration] = useState(0);
  const [q, setQ] = useState(""),
    [page, setPage] = useState(1),
    [editing, setEditing] = useState<Employee | null | undefined>(undefined),
    [archive, setArchive] = useState<Employee | null>(null);
  function openEditor(employee: Employee | null) {
    editingDialog.current += 1;
    setEditingGeneration(editingDialog.current);
    setEditing(employee);
  }
  function closeEditor() {
    editingDialog.current += 1;
    setEditing(undefined);
  }
  function openArchive(employee: Employee) {
    archiveDialog.current += 1;
    setArchiveGeneration(archiveDialog.current);
    setArchive(employee);
  }
  function closeArchive() {
    archiveDialog.current += 1;
    setArchive(null);
  }
  const query = useQuery({
    queryKey: ["employees", q, page, active, account, skill, invitationsOnly],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        "/employees?q=" +
          encodeURIComponent(q) +
          "&page=" +
          page +
          (invitationsOnly
            ? "&active=true&has_account=false&purpose=employees.invite"
            : (active === "all" ? "" : `&active=${active}`) +
              (account === "all" ? "" : `&has_account=${account}`)) +
          (skill ? `&skill_id=${encodeURIComponent(skill)}` : ""),
      ),
  });
  const skills = useQuery({
    queryKey: ["skills"],
    queryFn: () => api<Skill[]>("/skills"),
  });
  const skillName = (id: string) =>
    skills.data?.find((s) => s.id === id)?.name || id;
  return (
    <>
      <PageHeading
        eyebrow="NHỮNG NGƯỜI TẠO NÊN TRẢI NGHIỆM"
        title={invitationsOnly ? "Mời nhân viên" : "Danh sách nhân viên"}
        description={
          invitationsOnly
            ? "Cấp, sao chép hoặc thu hồi mã đăng ký cho nhân viên đang làm việc và chưa có tài khoản."
            : "Hồ sơ, kỹ năng và nhịp làm việc của từng thành viên."
        }
        action={
          hasPermission(me, "employees.write") && (
            <Button onClick={() => openEditor(null)}>
              <Plus size={18} /> Thêm nhân viên
            </Button>
          )
        }
      />
      {!invitationsOnly && hasPermission(me, "schedule.write") && (
        <p className="muted">
          <Link to="/schedule">Gợi ý nhân viên cho ca làm việc →</Link> · Chọn
          ca và vị trí cần người để xem thời gian rảnh, kỹ năng và giờ đã phân
          công.
        </p>
      )}
      <div className="panel">
        <div className="table-toolbar employee-filters">
          {!invitationsOnly && (
            <>
              <Field label="Trạng thái nhân viên">
                <select
                  value={active}
                  onChange={(e) => {
                    setActive(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="true">Đang làm việc</option>
                  <option value="false">Đã lưu trữ</option>
                </select>
              </Field>
              <Field label="Tài khoản nhân viên">
                <select
                  value={account}
                  onChange={(e) => {
                    setAccount(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">Tất cả tài khoản</option>
                  <option value="true">Đã có tài khoản</option>
                  <option value="false">Chưa có tài khoản</option>
                </select>
              </Field>
            </>
          )}
          <Field label="Kỹ năng nhân viên">
            <select
              value={skill}
              disabled={!skills.data || !!skills.error}
              onChange={(e) => {
                setSkill(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả kỹ năng</option>
              {skills.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {!!skills.error && (
          <ErrorBox error={skills.error} retry={() => skills.refetch()} />
        )}
        <div className="table-toolbar">
          <label className="search-input">
            <Search size={18} />
            <input
              aria-label="Tìm nhân viên"
              placeholder="Tìm theo tên hoặc mã nhân viên…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <span className="muted">
            {query.data
              ? `${query.data.total} thành viên`
              : query.isLoading
                ? "Đang tải đội ngũ…"
                : "Chưa có số liệu"}
          </span>
        </div>
        {query.isLoading ? (
          <Loading variant="table" label="Đang tải danh sách nhân viên…" />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : !query.data?.items.length ? (
          <Empty
            title={
              invitationsOnly
                ? "Không có nhân viên cần mời"
                : "Chưa tìm thấy nhân viên"
            }
            description={
              invitationsOnly
                ? "Nhân viên đang làm việc chưa có tài khoản sẽ xuất hiện tại đây. Thêm hồ sơ mới nếu cần."
                : "Thử thay đổi bộ lọc, từ khóa hoặc thêm hồ sơ mới."
            }
          />
        ) : (
          <>
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Bảng dữ liệu, có thể cuộn ngang để xem đầy đủ"
            >
              <p className="mobile-table-hint">
                Vuốt ngang để xem đầy đủ bảng →
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Thành viên</th>
                    <th>Kỹ năng</th>
                    <th>Giờ mục tiêu / tuần</th>
                    <th>Trạng thái</th>
                    <th>
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((e, i) => (
                    <tr key={e.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar name={e.name} index={i} />
                          <div>
                            <strong>{e.name}</strong>
                            <small>
                              {e.code} · {e.position}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="skill-tags">
                          {e.skills.map((s) => (
                            <Badge key={s.skill_id}>
                              {skillName(s.skill_id)} · {s.level}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td>
                        <strong>{hours(e.target_minutes)} giờ</strong>
                        <small>Giới hạn {hours(e.weekly_minutes)} giờ</small>
                      </td>
                      <td>
                        <Badge tone={e.active ? "green" : ""}>
                          {e.active ? "Đang làm việc" : "Đã lưu trữ"}
                        </Badge>
                        {e.has_account && (
                          <small>
                            <UserRoundCheck size={12} /> Có tài khoản
                          </small>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {hasPermission(me, "employees.write") && (
                            <button
                              className="icon-button"
                              title="Thông tin chi tiết nhân viên"
                              aria-label={"Thông tin chi tiết " + e.name}
                              onClick={() => openEditor(e)}
                            >
                              <ContactRound size={16} />
                            </button>
                          )}
                          <button
                            className="icon-button"
                            title="Thiết bị chấm công: chỉ chủ cơ sở được quản lý"
                            aria-label={"Thiết bị chấm công " + e.name}
                            disabled
                          >
                            <Smartphone size={16} />
                          </button>
                          <EmployeeActions
                            employee={e}
                            onEdit={() => openEditor(e)}
                            onArchive={() => openArchive(e)}
                            onSaved={refresh}
                            invitationsOnly={invitationsOnly}
                            canWrite={permissionForEmployee(
                              me,
                              "employees.write",
                              e.department_id,
                            )}
                            canInvite={permissionForEmployee(
                              me,
                              "employees.invite",
                              e.department_id,
                            )}
                            onInvite={async () => {
                              const generation =
                                invitationDialog.current.generation + 1;
                              invitationDialog.current = {
                                generation,
                                employeeId: e.id,
                              };
                              setInviting({
                                ...e,
                                invitationGeneration: generation,
                              });
                              setInvitation(null);
                              setCopied(false);
                              setCopyError(false);
                              setRevoking(false);
                              setRevoked(false);
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination list-pagination">
              <span>Trang {page}</span>
              <Button
                variant="secondary"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Trước
              </Button>
              <Button
                variant="secondary"
                disabled={page * 50 >= query.data.total}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </Button>
            </div>
          </>
        )}
      </div>
      <Modal
        open={!!inviting}
        onClose={() => {
          invitationDialog.current = {
            generation: invitationDialog.current.generation + 1,
            employeeId: null,
          };
          setInviting(null);
          setInvitation(null);
          setCopied(false);
          setCopyError(false);
          setRevoking(false);
          setRevoked(false);
        }}
        title="Mời vào đội ngũ"
        description={
          inviting ? `Tạo mã đăng ký cho ${inviting.name}.` : undefined
        }
      >
        {inviting &&
          (revoking ? (
            <Form
              key={`revoke-${inviting.invitationGeneration}`}
              label="Xác nhận thu hồi mã"
              onSubmit={async () => {
                const generation = inviting.invitationGeneration;
                await api(
                  `/employees/${inviting.id}/account-invitation`,
                  "DELETE",
                );
                if (
                  invitationDialog.current.generation === generation &&
                  invitationDialog.current.employeeId === inviting.id
                ) {
                  setInvitation(null);
                  setRevoking(false);
                  setRevoked(true);
                }
              }}
            >
              <p>
                Thu hồi tất cả mã chưa dùng của {inviting.name}. Các mã này sẽ
                không thể dùng để đăng ký tài khoản.
              </p>
              <Button variant="secondary" onClick={() => setRevoking(false)}>
                Quay lại
              </Button>
            </Form>
          ) : invitation ? (
            <div className="invitation-result">
              <p>
                Gửi riêng mã này cho nhân viên. Tài khoản đăng ký sẽ liên kết
                với hồ sơ <strong>{inviting.name}</strong>.
              </p>
              <Field label="Mã mời (chỉ hiển thị trong lần tạo này)">
                <textarea
                  readOnly
                  value={invitation.invitation}
                  onFocus={(e) => e.target.select()}
                />
              </Field>
              <small>
                Hết hạn{" "}
                {date(invitation.expires_at, {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                . Mã mới thay thế mã cũ.
              </small>
              <Button
                variant="secondary"
                onClick={async () => {
                  const generation = inviting.invitationGeneration;
                  const employeeId = inviting.id;
                  const current = () =>
                    invitationDialog.current.generation === generation &&
                    invitationDialog.current.employeeId === employeeId;
                  try {
                    await navigator.clipboard.writeText(invitation.invitation);
                    if (current()) {
                      setCopied(true);
                      setCopyError(false);
                    }
                  } catch {
                    if (current()) setCopyError(true);
                  }
                }}
              >
                <Copy size={16} />
                {copied ? "Đã sao chép" : "Sao chép mã"}
              </Button>
              <Button variant="secondary" onClick={() => setRevoking(true)}>
                Thu hồi mã đã cấp
              </Button>
              {copyError && (
                <p role="status">
                  Trình duyệt không cho sao chép tự động. Chọn mã và sao chép
                  thủ công.
                </p>
              )}
            </div>
          ) : (
            <Form
              key={inviting.invitationGeneration}
              label="Tạo mã mời"
              onSubmit={async () => {
                const generation = inviting.invitationGeneration;
                const employeeId = inviting.id;
                const result = await api<{
                  invitation: string;
                  expires_at: string;
                }>(`/employees/${employeeId}/account-invitation`, "POST");
                if (
                  invitationDialog.current.generation === generation &&
                  invitationDialog.current.employeeId === employeeId
                ) {
                  setInvitation(result);
                }
              }}
            >
              {revoked && (
                <p role="status">
                  Đã thu hồi các mã chưa dùng. Bạn có thể cấp mã mới khi cần.
                </p>
              )}
              <p>
                Nhân viên dùng mã tại trang{" "}
                <strong>Đăng ký nhân viên (/register-employee)</strong>, tự đặt
                tài khoản và mật khẩu. Mã dùng một lần trong 7 ngày; tạo mã mới
                sẽ vô hiệu mã cũ.
              </p>
              <Button variant="secondary" onClick={() => setRevoking(true)}>
                Thu hồi mã đã cấp
              </Button>
            </Form>
          ))}
      </Modal>
      <Modal
        open={editing !== undefined}
        onClose={closeEditor}
        title={editing ? "Cập nhật thành viên" : "Thêm thành viên mới"}
        description="Thiết lập hồ sơ và năng lực để phân công đúng người."
        wide
      >
        {editing !== undefined && (
          <Form
            key={editingGeneration}
            label={editing ? "Lưu thay đổi" : "Tạo nhân viên"}
            disabled={!skills.data || !!skills.error}
            onSubmit={async (f) => {
              const generation = editingGeneration;
              const body = {
                code: f.get("code"),
                name: f.get("name"),
                position: f.get("position"),
                target_minutes: Number(f.get("target")) * 60,
                weekly_minutes: Number(f.get("limit")) * 60,
                skills: (skills.data || []).flatMap((s) =>
                  f.get("skill-" + s.id)
                    ? [
                        {
                          skill_id: s.id,
                          level: Number(f.get("level-" + s.id)),
                        },
                      ]
                    : [],
                ),
                ...(editing
                  ? {
                      version: editing.version,
                      active: f.get("active") === "on",
                    }
                  : {
                      login: f.get("login") || null,
                      password: f.get("password") || null,
                    }),
              };
              await api(
                "/employees" + (editing ? "/" + editing.id : ""),
                editing ? "PATCH" : "POST",
                body,
              );
              await refresh();
              if (editingDialog.current === generation) closeEditor();
            }}
          >
            <div className="form-grid">
              <Field label="Mã nhân viên">
                <input
                  name="code"
                  defaultValue={editing?.code}
                  placeholder="NV013"
                  pattern="[A-Za-z0-9_-]+"
                  required
                  maxLength={40}
                />
              </Field>
              <Field label="Họ và tên">
                <input
                  name="name"
                  defaultValue={editing?.name}
                  required
                  maxLength={120}
                />
              </Field>
              <Field label="Vị trí công việc">
                <input
                  name="position"
                  defaultValue={editing?.position || "Nhân viên"}
                  required
                  maxLength={80}
                />
              </Field>
              <Field label="Giờ mục tiêu / tuần">
                <input
                  type="number"
                  name="target"
                  defaultValue={(editing?.target_minutes || 1440) / 60}
                  min={1}
                  max={168}
                  step={1}
                  required
                />
              </Field>
              <Field label="Giới hạn giờ / tuần">
                <input
                  type="number"
                  name="limit"
                  defaultValue={(editing?.weekly_minutes || 2400) / 60}
                  min={1}
                  max={168}
                  required
                />
              </Field>
              {editing && (
                <label className="checkbox">
                  <input
                    name="active"
                    type="checkbox"
                    defaultChecked={editing.active}
                  />{" "}
                  Đang làm việc
                </label>
              )}
            </div>
            <fieldset>
              <legend>Kỹ năng và cấp độ</legend>
              {skills.isLoading && (
                <Loading variant="list" label="Đang tải kỹ năng…" />
              )}
              {skills.error && (
                <ErrorBox
                  error={skills.error}
                  retry={() => void skills.refetch()}
                />
              )}
              {skills.data?.map((s) => (
                <div className="skill-editor" key={s.id}>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      name={"skill-" + s.id}
                      defaultChecked={editing?.skills.some(
                        (x) => x.skill_id === s.id,
                      )}
                    />{" "}
                    {s.name}
                  </label>
                  <select
                    aria-label={"Cấp độ " + s.name}
                    name={"level-" + s.id}
                    defaultValue={
                      editing?.skills.find((x) => x.skill_id === s.id)?.level ||
                      1
                    }
                  >
                    {[1, 2, 3, 4, 5].map((v) => (
                      <option key={v} value={v}>
                        Cấp {v}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </fieldset>
            {!editing && (
              <div className="form-grid">
                <Field label="Tài khoản đăng nhập (tùy chọn)">
                  <input name="login" autoComplete="off" minLength={3} />
                </Field>
                <Field label="Mật khẩu khởi tạo (ít nhất 12 ký tự)">
                  <input
                    name="password"
                    type="password"
                    minLength={12}
                    autoComplete="new-password"
                  />
                </Field>
              </div>
            )}
          </Form>
        )}
      </Modal>
      <Modal
        open={!!archive}
        onClose={closeArchive}
        title="Lưu trữ nhân viên"
        description="Hồ sơ và lịch sử được giữ lại. Nhân viên có lịch công bố cần được thay thế trước."
      >
        {archive && (
          <Form
            key={archiveGeneration}
            label="Xác nhận lưu trữ"
            onSubmit={async () => {
              const generation = archiveGeneration;
              await api(
                "/employees/" + archive.id + "?version=" + archive.version,
                "DELETE",
              );
              await refresh();
              if (archiveDialog.current === generation) closeArchive();
            }}
          >
            <p>
              Lưu trữ <strong>{archive.name}</strong> và khóa tài khoản liên
              kết?
            </p>
          </Form>
        )}
      </Modal>
    </>
  );
}
