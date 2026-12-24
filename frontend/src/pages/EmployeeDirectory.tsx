import { EmployeeTerminationDialog } from "./EmployeeTerminationDialog";
import { DateInput } from "../DateInput";
import { PersonalProfilePage } from "./PersonalProfile";
import { PageNavigation } from "../PageNavigation";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  FileSpreadsheet,
  MoreHorizontal,
  ContactRound,
  Smartphone,
  Plus,
  RefreshCw,
} from "lucide-react";
import { EmployeeActions, EmployeeDevices } from "./EmployeeActions";
import { api, setActiveBranch } from "../api";
import { Avatar, Button, ErrorBox, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import type { Employee } from "../types";
import type { BranchOption } from "./Branches";
import { EmployeeRecordForm } from "./EmployeeRecordForm";
import {
  EmployeeInvitationForm,
  InvitationResult,
} from "./EmployeeInvitationForm";
import { EmployeeImport } from "./EmployeeImport";
import { downloadEmployeeFile, loadCatalog } from "./employee-record-utils";
import "./employee-directory.css";
export function EmployeeDirectory({
  invitationsOnly = false,
}: {
  invitationsOnly?: boolean;
}) {
  const { me } = useWorkspace();
  const showRoles = me.role === "owner" && !invitationsOnly;
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [active, setActive] = useState("true");
  const [status, setStatus] = useState("");
  const [position, setPosition] = useState("");
  const [level, setLevel] = useState("");
  const [workForm, setWorkForm] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    department: "",
    active: "true",
    status: "",
    position: "",
    level: "",
    workForm: "",
    birthDate: "",
  });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [more, setMore] = useState(false);
  const [addMenu, setAddMenu] = useState(false);
  const [ownerProfileOpen, setOwnerProfileOpen] = useState(false);
  const [editor, setEditor] = useState<{
    id?: string;
    employment: "permanent" | "probation";
  } | null>(null);
  const [importing, setImporting] = useState(false);
  const [invitingNew, setInvitingNew] = useState(false);
  const [issued, setIssued] = useState<{
    employee_id?: string;
    name: string;
    email?: string;
    invitation: string;
    expires_at: string;
  } | null>(null);
  const [deviceEmployee, setDeviceEmployee] = useState<Employee | null>(null);
  const [archiving, setArchiving] = useState<Employee | null>(null);
  const [error, setError] = useState<unknown>(null);
  const departments = useQuery({
    queryKey: ["employee-record-references", "departments", me.branch.id],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/departments"),
  });
  const references = useQuery({
    queryKey: ["employee-filter-catalog", me.branch.id],
    queryFn: async () => ({
      positions: await loadCatalog("position"),
      levels: await loadCatalog("level"),
    }),
  });
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<BranchOption[]>("/branches"),
  });
  const query = useQuery({
    queryKey: [
      "employees",
      "directory",
      me.branch.id,
      invitationsOnly,
      filters,
      page,
      size,
    ],
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: 15000,
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?directory=${!invitationsOnly}&page=${page}&page_size=${size}&q=${encodeURIComponent(filters.q)}${filters.department ? `&department_id=${filters.department}` : ""}${invitationsOnly ? "&has_account=false&purpose=employees.invite" : "&has_account=true"}${filters.active ? `&active=${filters.active}` : ""}${filters.status ? `&employment_status=${filters.status}` : ""}${filters.position ? `&position_id=${encodeURIComponent(filters.position)}` : ""}${filters.level ? `&level_id=${encodeURIComponent(filters.level)}` : ""}${filters.workForm ? `&work_form=${filters.workForm}` : ""}${filters.birthDate ? `&birth_date=${filters.birthDate}` : ""}`,
      ),
  });
  async function refresh() {
    await client.invalidateQueries({ queryKey: ["employees"] });
    await client.invalidateQueries({ queryKey: ["employee-record"] });
    await client.invalidateQueries({ queryKey: ["branches"] });
  }
  const total = query.data?.total || 0;
  const pages = Math.max(1, Math.ceil(total / size));
  useEffect(() => {
    if (query.data && page > pages) setPage(pages);
  }, [query.data, page, pages]);
  if (ownerProfileOpen)
    return (
      <PersonalProfilePage
        onBack={() => {
          setOwnerProfileOpen(false);
          void refresh();
        }}
      />
    );
  if (editor?.id)
    return (
      <PersonalProfilePage
        employeeId={editor.id}
        onBack={() => {
          setEditor(null);
          void refresh();
        }}
      />
    );
  return (
    <div className="employee-directory">
      <div className="employee-directory-toolbar">
        <form
          className={`employee-directory-filters${more ? " expanded" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            setFilters({
              q: search.trim(),
              department,
              active,
              status,
              position,
              level,
              workForm,
              birthDate,
            });
            setPage(1);
          }}
        >
          <select
            aria-label="Chi nhánh nhân viên"
            value={me.branch.id}
            onChange={(e) => {
              setActiveBranch(e.target.value);
              window.location.assign(
                invitationsOnly ? "/employees/invitations" : "/employees",
              );
            }}
          >
            {(
              branches.data || [
                { id: me.branch.id, name: me.branch.name, active: true },
              ]
            )
              .filter((b) => b.active)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
          </select>
          <select
            aria-label="Bộ phận nhân viên"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">Tất cả bộ phận</option>
            {departments.data
              ?.filter((d) => d.active)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>
          <input
            aria-label="Tìm nhân viên"
            placeholder="Tìm nhân viên"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="employee-directory-more">
            <Button
              variant="secondary"
              aria-label="Bộ lọc nhân viên nâng cao"
              aria-expanded={more}
              onClick={() => setMore(!more)}
            >
              <MoreHorizontal size={20} />
              <i aria-label="6 bộ lọc bổ sung">6</i>
            </Button>
          </div>
          <Button type="submit">Lọc</Button>
          <Button
            className="employee-filter-reset"
            variant="secondary"
            aria-label="Đặt lại bộ lọc nhân viên"
            onClick={() => {
              setSearch("");
              setDepartment("");
              setActive("true");
              setStatus("");
              setPosition("");
              setLevel("");
              setWorkForm("");
              setBirthDate("");
              setMore(false);
              setFilters({
                q: "",
                department: "",
                active: "true",
                status: "",
                position: "",
                level: "",
                workForm: "",
                birthDate: "",
              });
              setPage(1);
            }}
          >
            <RefreshCw size={17} />
          </Button>
          {more && (
            <div className="employee-directory-extra-filters">
              <select
                aria-label="Tình trạng làm việc"
                value={active}
                onChange={(e) => setActive(e.target.value)}
              >
                <option value="">Tất cả tình trạng làm việc</option>
                <option value="true">Đang làm việc</option>
                <option value="false">Đã lưu trữ</option>
              </select>
              <select
                aria-label="Chức vụ nhân viên"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                <option value="">Tất cả chức vụ</option>
                {references.data?.positions.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Level nhân viên"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                <option value="">Tất cả level</option>
                {references.data?.levels.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Loại nhân viên"
                value={workForm}
                onChange={(e) => setWorkForm(e.target.value)}
              >
                <option value="">Tất cả loại nhân viên</option>
                <option value="FULLTIME">FULLTIME</option>
                <option value="PARTTIME">PARTTIME</option>
              </select>
              <select
                aria-label="Trạng thái nhân viên"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="permanent">Chính thức</option>
                <option value="probation">Thử việc</option>
                <option value="part_time">Bán thời gian (dữ liệu cũ)</option>
                <option value="unspecified">Chưa phân loại</option>
              </select>
              <DateInput
                aria-label="Ngày sinh nhân viên"
                title="Chọn ngày sinh"
                value={birthDate}
                onValueChange={setBirthDate}
              />
            </div>
          )}
        </form>
        <div className="employee-directory-tools">
          <Button
            title={invitationsOnly ? "Xuất hồ sơ chưa gia nhập" : "Xuất nhân viên đã gia nhập"}
            onClick={async () => {
              setError(null);
              try {
                await downloadEmployeeFile(
                  `/employee-records/export?has_account=${!invitationsOnly}`,
                );
              } catch (e) {
                setError(e);
              }
            }}
          >
            <FileSpreadsheet size={17} /> Xuất Excel
          </Button>
          <div
            className="employee-add-menu"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setAddMenu(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setAddMenu(false);
                e.currentTarget.querySelector("button")?.focus();
              }
            }}
          >
            <Button
              aria-expanded={addMenu}
              aria-label="Thêm mới nhân viên"
              onClick={() => setAddMenu(!addMenu)}
            >
              <ChevronDown size={17} />
              <Plus size={17} />
              Thêm mới
            </Button>
            {addMenu && (
              <div>
                <button
                  onClick={() => {
                    setAddMenu(false);
                    if (invitationsOnly) setInvitingNew(true);
                    else setEditor({ employment: "permanent" });
                  }}
                >
                  {invitationsOnly ? "Thêm thủ công" : "Nhân viên chính thức"}
                </button>
                {!invitationsOnly && (
                  <button
                    onClick={() => {
                      setAddMenu(false);
                      setEditor({ employment: "probation" });
                    }}
                  >
                    Nhân viên thử việc
                  </button>
                )}
                <button
                  onClick={() => {
                    setAddMenu(false);
                    setImporting(true);
                  }}
                >
                  Thêm từ Excel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {!!error && <ErrorBox error={error} />}{" "}
      {!!departments.error && (
        <ErrorBox
          error={departments.error}
          retry={() => departments.refetch()}
        />
      )}
      {query.isLoading ? (
        <Loading variant="table" label="Đang tải danh sách nhân viên…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <>
          <div
            className="employee-directory-table"
            tabIndex={0}
            aria-label="Danh sách nhân viên"
          >
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Mã</th>
                  <th>{invitationsOnly ? "Ứng viên" : "Nhân viên"}</th>
                  <th>Số điện thoại</th>
                  <th>Chi nhánh</th>
                  <th>Bộ phận</th>
                  <th>Chức vụ</th>
                  {showRoles && <th>Vai trò được cấp</th>}
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {query.data?.items.map((e, i) => (
                  <tr key={e.id}>
                    <td>{(page - 1) * size + i + 1}</td>
                    <td>{e.code}</td>
                    <td>
                      <div className="person-cell">
                        <Avatar name={e.name} />
                        <div>
                          <strong>{e.name}</strong>
                          <small>
                            {!e.active && "Đã lưu trữ · "}
                            {e.email || "Chưa có email"}
                          </small>
                          {e.active && e.has_account === false && (
                            <small className="employee-unlinked">
                              Chưa xác nhận gia nhập
                            </small>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>{e.phone || "—"}</td>
                    <td>{e.branch_name || me.branch.name}</td>
                    <td>{e.department_name || "Chưa phân bộ phận"}</td>
                    <td>
                      {e.account_role === "owner"
                        ? "Chủ thương hiệu"
                        : e.position}
                      <small>
                        {e.employment_status === "probation"
                          ? "Thử việc"
                          : e.employment_status === "permanent"
                            ? "Chính thức"
                            : ""}
                      </small>
                    </td>
                    {showRoles && (
                      <td className="directory-roles">
                        {e.account_role === "owner" ? "—" : e.access_roles?.length
                          ? e.access_roles.map((role, i) => <span key={i}>{role}</span>)
                          : "Chưa cấp"}
                      </td>
                    )}
                    <td>
                      <div className="row-actions">
                        <Button
                          variant="secondary"
                          title="Thông tin chi tiết nhân viên"
                          aria-label={`Thông tin chi tiết ${e.name}`}
                          onClick={() =>
                            e.directory_account
                              ? setOwnerProfileOpen(true)
                              : setEditor({
                                  id: e.id,
                                  employment:
                                    e.employment_status === "probation"
                                      ? "probation"
                                      : "permanent",
                                })
                          }
                        >
                          <ContactRound size={16} />
                        </Button>
                        {me.role === "owner" && (
                          <Button
                            variant="secondary"
                            title="Thiết bị chấm công"
                            aria-label={`Thiết bị chấm công ${e.name}`}
                            onClick={() => setDeviceEmployee(e)}
                          >
                            <Smartphone size={16} />
                          </Button>
                        )}
                        <EmployeeActions
                          employee={e}
                          onArchive={() => setArchiving(e)}
                          onSaved={refresh}
                          invitationsOnly={invitationsOnly}
                          onInvite={async () => {
                            const token = await api<{
                              invitation: string;
                              expires_at: string;
                            }>(`/employees/${e.id}/account-invitation`, "POST");
                            setIssued({
                              employee_id: e.id,
                              name: e.name,
                              email: e.email,
                              ...token,
                            });
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!query.data?.items.length && (
              <div className="employee-directory-empty">Chưa có dữ liệu</div>
            )}
          </div>
          <footer className="employee-directory-pagination list-pagination">
            <select
              aria-label="Số nhân viên mỗi trang"
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / trang
                </option>
              ))}
            </select>
            <span>Tổng {total}</span>
            <PageNavigation page={page} pages={pages} onChange={setPage} />
          </footer>
        </>
      )}
      {editor && (
        <EmployeeRecordForm
          employeeId={editor.id}
          employment={editor.employment}
          onClose={() => setEditor(null)}
          onSaved={refresh}
        />
      )}{" "}
      {importing && (
        <EmployeeImport
          invite={invitationsOnly}
          onClose={() => setImporting(false)}
          onSaved={refresh}
        />
      )}
      {invitingNew && (
        <EmployeeInvitationForm
          onClose={() => setInvitingNew(false)}
          onSaved={refresh}
        />
      )}
      {issued && (
        <Modal open title="Mã mời đăng ký" onClose={() => setIssued(null)}>
          <InvitationResult invitations={[issued]} />
        </Modal>
      )}
      {deviceEmployee && (
        <EmployeeDevices
          employee={deviceEmployee}
          onClose={() => setDeviceEmployee(null)}
        />
      )}
      {archiving && (
        <EmployeeTerminationDialog
          employee={archiving}
          onClose={() => setArchiving(null)}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
