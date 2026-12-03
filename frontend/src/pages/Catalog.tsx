import { PositionsPage } from "./Positions";
import { DepartmentsPage } from "./Departments";
import { leaveTypeNames, leaveTypeLabel } from "../leave-label";
import {
  Plus,
  RotateCw,
  ArrowLeftRight,
  ListChecks,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
} from "lucide-react";
import "./catalog-table.css";
import { ApprovalWorkflowSettings } from "../ApprovalWorkflows";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import type { Employee } from "../types";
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
import { LeaveBalanceViewer } from "../LeaveBalanceViewer";
import { ManagementModal } from "./Branches";

type Kind = "position" | "level" | "area" | "department" | "leave";
type Entry = {
  id: string;
  name: string;
  active: boolean;
  version: number;
  description?: string;
  employee_count?: number;
  kind?: string;
  paid?: boolean;
  annual_minutes?: number | null;
};
const titles = {
  position: "Chức vụ",
  level: "Level",
  area: "Khu vực",
  department: "Bộ phận",
  leave: "Loại ngày nghỉ",
};
const root = (kind: Kind) =>
  kind === "department"
    ? "/departments"
    : kind === "leave"
      ? "/leave-types"
      : "/catalog";

function Classification({
  entry,
  kind,
  busy,
  saved,
}: {
  entry: Entry;
  kind: "position" | "level" | "area";
  busy: (b: boolean) => void;
  saved: () => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [onlyAssigned, setOnlyAssigned] = useState(false);
  const [selected, setSelected] = useState<Employee | null>(null);
  const query = useQuery({
    queryKey: ["catalog-employees", entry.id, search, page, onlyAssigned],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?page_size=30&page=${page}&q=${encodeURIComponent(search)}${onlyAssigned ? `&catalog_id=${entry.id}` : ""}`,
      ),
  });
  return (
    <>
      <p>
        {entry.name} ·{" "}
        {entry.active
          ? "Có thể gán cho hồ sơ"
          : "Đã ngừng dùng; chỉ giữ hoặc gỡ tham chiếu cũ"}
      </p>
      <Field label="Tìm nhân viên phân loại">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </Field>
      <label>
        <input
          type="checkbox"
          checked={onlyAssigned}
          onChange={(e) => {
            setOnlyAssigned(e.target.checked);
            setPage(1);
            setSelected(null);
          }}
        />{" "}
        Chỉ người đang được gán
      </label>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <>
          {query.data?.items.map((e) => (
            <div key={e.id} className="branch-card-actions">
              <span>
                {e.code} · {e.name} ·{" "}
                {e[(kind + "_id") as keyof Employee] === entry.id
                  ? "Đang gán"
                  : "Chưa gán"}
              </span>
              <Button variant="secondary" onClick={() => setSelected(e)}>
                Chọn {e.code}
              </Button>
            </div>
          ))}
          {query.data && query.data.total > 30 && (
            <div className="branch-card-actions list-pagination">
              <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
                Trước
              </Button>
              <span>Trang {page}</span>
              <Button
                disabled={page * 30 >= query.data.total}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </>
      )}
      {selected && (
        <Form
          key={`${selected.id}-${selected.version}`}
          label="Lưu phân loại nhân viên"
          disabled={
            !entry.active &&
            selected[(kind + "_id") as keyof Employee] !== entry.id
          }
          onSubmit={async (data) => {
            busy(true);
            try {
              await api(`/catalog/employees/${selected.id}`, "PUT", {
                version: selected.version,
                position_id: selected.position_id || null,
                level_id: selected.level_id || null,
                area_id: selected.area_id || null,
                [kind + "_id"]: data.get("remove") === "on" ? null : entry.id,
                reason: data.get("reason"),
              });
              await saved();
              setSelected(null);
            } finally {
              busy(false);
            }
          }}
        >
          <p>
            Đang chọn {selected.name}, phiên bản {selected.version}.
          </p>
          <label>
            <input
              type="checkbox"
              name="remove"
              disabled={selected[(kind + "_id") as keyof Employee] !== entry.id}
              defaultChecked={!entry.active}
              required={!entry.active}
            />{" "}
            Gỡ phân loại này khỏi hồ sơ
          </label>
          <Field label="Lý do phân loại">
            <input name="reason" required minLength={3} maxLength={500} />
          </Field>
        </Form>
      )}
    </>
  );
}

export function CatalogPage({ kind }: { kind: Kind }) {
  return kind === "position" ? (
    <PositionsPage />
  ) : kind === "department" ? (
    <DepartmentsPage />
  ) : (
    <OtherCatalogPage kind={kind} />
  );
}

function OtherCatalogPage({ kind }: { kind: Kind }) {
  const { me } = useWorkspace();
  const owner = me.role === "owner";
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Entry | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [assigning, setAssigning] = useState<Entry | null>(null);
  const [pageSize, setPageSize] = useState(20);
  const [leaveType, setLeaveType] = useState("");
  const [leaveStatus, setLeaveStatus] = useState("active");
  const [applied, setApplied] = useState({ type: "", status: "active" });
  const [rules, setRules] = useState(false);
  const [showBalances, setShowBalances] = useState(false);
  const leaveOptions = useQuery({
    queryKey: ["leave-types"],
    queryFn: () => api<Entry[]>("/leave-types"),
    enabled: kind === "leave",
    refetchInterval: 30000,
  });
  const simple = kind === "department" || kind === "leave";
  const query = useQuery({
    queryKey: ["catalog", kind, search, page, applied],
    refetchInterval: kind === "leave" ? 30000 : false,
    queryFn: async () => {
      if (simple) {
        const items = await api<Entry[]>(root(kind));
        const filtered = items.filter(
          (e) =>
            (!applied.type || kind !== "leave" || e.id === applied.type) &&
            (applied.status === "all" ||
              e.active === (applied.status === "active")) &&
            (kind === "leave" ? leaveTypeLabel(e.name) : e.name)
              .toLocaleLowerCase("vi")
              .includes(search.toLocaleLowerCase("vi")),
        );
        return { items: filtered, total: filtered.length };
      }
      return api<{ items: Entry[]; total: number }>(
        `/catalog?kind=${kind}&q=${encodeURIComponent(search)}&page=${page}`,
      );
    },
  });
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["catalog"] }),
      client.invalidateQueries({ queryKey: ["catalog-employees"] }),
      client.invalidateQueries({ queryKey: ["employees"] }),
      client.invalidateQueries({ queryKey: ["departments"] }),
      client.invalidateQueries({ queryKey: ["leave-types"] }),
      client.invalidateQueries({ queryKey: ["leave-balances"] }),
      client.invalidateQueries({ queryKey: ["leaves"] }),
    ]);
  };
  const totalPages = Math.max(
    1,
    Math.ceil((query.data?.total ?? 0) / pageSize),
  );
  const currentPage = Math.min(page, totalPages);
  const visibleItems =
    kind === "leave"
      ? query.data?.items.slice(
          (currentPage - 1) * pageSize,
          currentPage * pageSize,
        )
      : query.data?.items;
  return (
    <div className={kind === "leave" ? "leave-catalog" : undefined}>
      <PageHeading
        eyebrow="DANH MỤC"
        title={kind === "leave" ? "Danh sách loại ngày nghỉ" : titles[kind]}
        description={
          kind === "level"
            ? "Bậc hồ sơ nhân sự, tách khỏi mức kỹ năng dùng kiểm tra lịch."
            : kind === "area"
              ? "Khu vực vận hành trong cơ sở; chưa phải bằng chứng vị trí chấm công."
              : kind === "leave"
                ? "Loại nghỉ và hạn mức phút; yêu cầu đã gửi giữ dữ liệu nguồn của mình."
                : "Danh mục có phạm vi, phiên bản và trạng thái sử dụng; ngừng dùng giữ liên kết lịch sử."
        }
        action={
          owner &&
          kind !== "leave" && (
            <Button onClick={() => setEditing(null)}>
              Thêm {titles[kind].toLowerCase()}
            </Button>
          )
        }
      />
      {simple && (
        <section className="panel padded catalog-toolbar">
          <div className="branch-card-actions">
            {kind === "leave" && (
              <Field label="Loại ngày nghỉ">
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                >
                  <option value="">Tất cả loại ngày nghỉ</option>
                  {leaveOptions.data?.map((e) => (
                    <option key={e.id} value={e.id}>
                      {leaveTypeLabel(e.name)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Trạng thái">
              <select
                value={leaveStatus}
                onChange={(e) => setLeaveStatus(e.target.value)}
              >
                <option value="active">Đang hoạt động</option>
                <option value="inactive">Ngừng sử dụng</option>
                <option value="all">Tất cả trạng thái</option>
              </select>
            </Field>
            <Button
              onClick={() => {
                setApplied({ type: leaveType, status: leaveStatus });
                setPage(1);
              }}
            >
              Lọc
            </Button>
            <Button
              variant="secondary"
              aria-label="Đặt lại bộ lọc"
              title="Đặt lại bộ lọc và tải lại"
              onClick={() => {
                setPage(1);
                setLeaveType("");
                setLeaveStatus("active");
                setApplied({ type: "", status: "active" });
                setSearch("");
                void refresh();
              }}
            >
              {kind === "leave" ? <RotateCw size={18} /> : "Đặt lại bộ lọc"}
            </Button>
            {kind === "leave" && (
              <>
                <Button
                  className="leave-rule-button"
                  variant="secondary"
                  onClick={() => setRules(true)}
                >
                  <ArrowLeftRight size={18} /> Quy tắc chuyển đổi ngày nghỉ
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setShowBalances(true)}
                >
                  <ListChecks size={18} /> Xem ngày nghỉ còn lại
                </Button>
                {owner && (
                  <Button onClick={() => setEditing(null)}>
                    <Plus size={18} /> Thêm mới
                  </Button>
                )}
              </>
            )}
          </div>
          {!!leaveOptions.error && (
            <ErrorBox
              error={leaveOptions.error}
              retry={() => leaveOptions.refetch()}
            />
          )}
        </section>
      )}
      <Modal
        open={rules}
        onClose={() => setRules(false)}
        title="Quy tắc chuyển đổi ngày nghỉ"
      >
        <p>
          Hạn mức và thời gian nghỉ hiện lưu bằng phút; 60 phút = 1 giờ. Chỉ đơn
          đã duyệt được trừ vào số dư theo năm.
        </p>
        <p>
          Chưa cấu hình số giờ tương đương một ngày nghỉ hoặc chuyển số dư sang
          kỳ sau. Số dư hiển thị theo giờ để không quy đổi sai.
        </p>
        <p>Nhãn có hưởng lương không tự tạo khoản tiền trong bảng lương.</p>
      </Modal>
      {showBalances && (
        <Modal
          open
          onClose={() => setShowBalances(false)}
          title="Ngày nghỉ còn lại"
        >
          <LeaveBalanceViewer />
        </Modal>
      )}
      <Field label={kind === "leave" ? "Tìm loại ngày nghỉ" : "Tìm danh mục"}>
        <input
          placeholder={kind === "leave" ? "Nhập tên loại ngày nghỉ" : undefined}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </Field>
      {!simple && (
        <div className="catalog-utility">
          <Button
            variant="secondary"
            onClick={() => {
              setSearch("");
              setPage(1);
              void refresh();
            }}
          >
            Đặt lại tìm kiếm
          </Button>
          <span>Tìm kiếm trên toàn bộ danh mục trong cơ sở.</span>
        </div>
      )}
      <section className="panel catalog-list">
        <div className="catalog-list-heading">
          <h2>Danh sách {titles[kind].toLowerCase()}</h2>
          <span>{query.data?.total ?? 0} kết quả</span>
        </div>
        {query.isLoading ? (
          <Loading variant="table" label="Đang tải danh mục…" />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : (
          <div
            className="catalog-table-scroll"
            role="region"
            tabIndex={0}
            aria-label={`Danh sách ${titles[kind].toLowerCase()}`}
          >
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>#</th>
                  {kind === "leave" && <th>Mã ngày nghỉ</th>}
                  <th>Tên</th>
                  {kind === "leave" ? (
                    <>
                      <th>Loại ngày nghỉ</th>
                      <th>Tổng hạn mức nghỉ / năm</th>
                      <th>Số ngày nghỉ tối đa / tháng</th>
                    </>
                  ) : (
                    <>
                      <th>Mô tả</th>
                      {!simple && <th>Hồ sơ liên kết</th>}
                    </>
                  )}
                  <th>{kind === "leave" ? "Áp dụng" : "Trạng thái"}</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {!query.data?.items.length ? (
                  <tr>
                    <td colSpan={kind === "leave" ? 8 : simple ? 5 : 6}>
                      <Empty
                        title="Chưa có danh mục phù hợp"
                        description={
                          owner
                            ? "Thêm danh mục mới hoặc đặt lại bộ lọc để xem các mục đã lưu."
                            : "Thử thay đổi từ khóa tìm kiếm."
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  visibleItems?.map((entry, index) => (
                    <tr key={entry.id}>
                      <td>
                        {(kind === "leave"
                          ? (currentPage - 1) * pageSize
                          : simple
                            ? 0
                            : (page - 1) * 30) +
                          index +
                          1}
                      </td>
                      {kind === "leave" && (
                        <td>
                          <span className="leave-type-code" title={entry.id}>
                            {entry.id}
                          </span>
                        </td>
                      )}
                      <td>
                        <strong>
                          {kind === "leave"
                            ? leaveTypeLabel(entry.name)
                            : entry.name}
                        </strong>
                      </td>
                      {kind === "leave" ? (
                        <>
                          <td>
                            {entry.paid
                              ? "Có hưởng lương"
                              : "Không hưởng lương"}
                          </td>
                          <td>
                            {entry.annual_minutes == null
                              ? "Không giới hạn"
                              : new Intl.NumberFormat("vi-VN").format(
                                  entry.annual_minutes / 60,
                                ) + " giờ"}
                          </td>
                          <td className="muted">Chưa cấu hình</td>
                        </>
                      ) : (
                        <>
                          <td className="catalog-description">
                            {entry.description || "—"}
                          </td>
                          {!simple && (
                            <td>{entry.employee_count ?? 0} nhân viên</td>
                          )}
                        </>
                      )}
                      <td>
                        <Badge tone={entry.active ? "green" : "amber"}>
                          {entry.active ? "Đang hoạt động" : "Ngừng sử dụng"}
                        </Badge>
                      </td>
                      <td>
                        {owner ? (
                          <div className="catalog-row-actions">
                            <Button
                              variant="secondary"
                              onClick={() => setEditing(entry)}
                            >
                              Sửa
                              {entry.active ? " / ngừng dùng" : " / kích hoạt"}
                            </Button>
                            {!simple && (
                              <Button
                                variant="secondary"
                                onClick={() => setAssigning(entry)}
                              >
                                Phân loại nhân viên
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span>Chỉ xem</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {kind === "leave" && (
        <nav
          className="leave-catalog-pagination list-pagination"
          aria-label="Phân trang loại ngày nghỉ"
        >
          <label>
            <span className="sr-only">Số dòng mỗi trang</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {[20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size} / trang
                </option>
              ))}
            </select>
          </label>
          <span>Tổng {query.data?.total ?? 0}</span>
          <Button
            variant="secondary"
            aria-label="Trang đầu"
            disabled={currentPage === 1}
            onClick={() => setPage(1)}
          >
            <ChevronsLeft size={16} />
          </Button>
          <Button
            variant="secondary"
            aria-label="Trang trước"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={16} />
          </Button>
          <span aria-live="polite">
            {currentPage} / {totalPages}
          </span>
          <Button
            variant="secondary"
            aria-label="Trang sau"
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={16} />
          </Button>
          <Button
            variant="secondary"
            aria-label="Trang cuối"
            disabled={currentPage === totalPages}
            onClick={() => setPage(totalPages)}
          >
            <ChevronsRight size={16} />
          </Button>
        </nav>
      )}
      {kind === "leave" && (
        <p className="catalog-help">
          <Link to="/leave">Xem đơn nghỉ của nhân viên</Link> · Dữ liệu cập nhật
          mỗi 30 giây khi mở trang. Chỉ đơn nghỉ đã duyệt được tính vào hạn mức
          năm. Loại nghỉ ngừng dùng vẫn giữ lịch sử; nhãn hưởng lương không tự
          cộng tiền vào bảng lương.
        </p>
      )}
      {!simple && query.data && query.data.total > 30 && (
        <div className="branch-card-actions list-pagination">
          <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trước
          </Button>
          <span>Trang {page}</span>
          <Button
            disabled={page * 30 >= query.data.total}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={
          kind === "leave"
            ? editing
              ? "Sửa loại ngày nghỉ"
              : "Thêm loại ngày nghỉ"
            : editing
              ? "Sửa danh mục"
              : "Thêm danh mục"
        }
      >
        <Form
          key={`${kind}-${editing?.id || "new"}-${editing?.version}`}
          label="Lưu danh mục"
          onSubmit={async (data) => {
            setBusy(true);
            try {
              await api(
                `${root(kind)}${editing ? `/${editing.id}` : ""}`,
                editing ? "PUT" : "POST",
                {
                  name: data.get("name"),
                  ...(!simple
                    ? { kind, description: data.get("description") }
                    : {}),
                  ...(kind === "leave"
                    ? {
                        paid: data.get("paid") === "on",
                        annual_minutes:
                          data.get("annual") === ""
                            ? null
                            : Number(data.get("annual")),
                      }
                    : {}),
                  ...(editing
                    ? {
                        version: editing.version,
                        active: data.get("active") === "on",
                        ...(!simple ? { reason: data.get("reason") } : {}),
                      }
                    : {}),
                },
              );
              await refresh();
              setEditing(undefined);
            } finally {
              setBusy(false);
            }
          }}
        >
          {kind === "leave" ? (
            <Field label="Loại ngày nghỉ">
              <select
                name="name"
                required
                defaultValue={editing ? leaveTypeLabel(editing.name) : ""}
              >
                <option value="" disabled>
                  Chọn loại ngày nghỉ
                </option>
                {leaveTypeNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                {editing &&
                  !leaveTypeNames.some(
                    (name) => name === leaveTypeLabel(editing.name),
                  ) && (
                    <option value={editing.name}>
                      {editing.name} (dữ liệu cũ)
                    </option>
                  )}
              </select>
            </Field>
          ) : (
            <Field label="Tên danh mục">
              <input
                name="name"
                defaultValue={editing?.name}
                required
                minLength={2}
                maxLength={80}
              />
            </Field>
          )}
          {!simple && (
            <Field label="Mô tả danh mục">
              <textarea
                name="description"
                defaultValue={editing?.description}
                maxLength={1000}
              />
            </Field>
          )}
          {kind === "leave" && (
            <>
              <label>
                <input
                  type="checkbox"
                  name="paid"
                  defaultChecked={editing?.paid}
                />{" "}
                Có hưởng lương theo nhãn loại nghỉ
              </label>
              <Field label="Hạn mức phút mỗi năm (trống nếu không giới hạn)">
                <input
                  type="number"
                  name="annual"
                  defaultValue={editing?.annual_minutes ?? ""}
                  min={0}
                  max={527040}
                  step={1}
                />
              </Field>
            </>
          )}
          {editing && (
            <>
              <label>
                <input
                  name="active"
                  type="checkbox"
                  defaultChecked={editing.active}
                />{" "}
                Đang sử dụng
              </label>
              {!simple && (
                <Field label="Lý do cập nhật danh mục">
                  <input name="reason" required minLength={3} maxLength={500} />
                </Field>
              )}
            </>
          )}
        </Form>
      </Modal>
      <Modal
        open={!!assigning}
        onClose={() => {
          if (!busy) setAssigning(null);
        }}
        title="Phân loại nhân viên"
      >
        {assigning && !simple && (
          <Classification
            key={assigning.id}
            entry={assigning}
            kind={kind as "position" | "level" | "area"}
            busy={setBusy}
            saved={refresh}
          />
        )}
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => setAssigning(null)}
        >
          Hoàn tất phân loại
        </Button>
      </Modal>
    </div>
  );
}

export function ApprovalWorkflowPage() {
  const { me } = useWorkspace();
  const [manage, setManage] = useState(false);
  return (
    <>
      <PageHeading
        eyebrow="DANH MỤC"
        title="Quy trình phê duyệt"
        description="Cấu hình các bước duyệt độc lập và theo dõi người đang xử lý. Chủ cơ sở quản lý phiên bản quy trình và quyền được giao."
        action={
          me.role === "owner" && (
            <Button onClick={() => setManage(true)}>
              Quản lý người được ủy quyền
            </Button>
          )
        }
      />
      <section className="panel padded">
        <p>
          Khi chưa bật cấu hình nhiều bước, áp dụng quy tắc độc lập bên dưới.
          Khi bật, chỉ người còn quyền được giao ở bước hiện tại quyết định;
          bước cuối mới hoàn tất nghiệp vụ.
        </p>
        <h2>Nghỉ phép và công điều chỉnh</h2>
        <p>
          Nhân viên gửi → chủ cơ sở hoặc quản lý độc lập duyệt/từ chối. Người
          gửi không tự duyệt.
        </p>
        <h2>Đổi ca</h2>
        <p>
          Người nhận đồng ý → quản lý độc lập kiểm tra và quyết định. Hai người
          tham gia không tự duyệt cuối.
        </p>
        <h2>Công việc</h2>
        <p>
          Người nhận gửi hoàn thành → quản lý khác người nhận duyệt. Việc gửi
          duyệt chưa là hoàn thành.
        </p>
        <h2>Lương và chứng từ</h2>
        <p>
          Chủ cơ sở độc lập xử lý tiền; phiếu trừ cần xác nhận của nhân viên và
          căn cứ bồi thường. Quyền quản lý cơ sở không cấp quyền tài chính đồng
          nghiệp.
        </p>
        <h2>Hiệu lực quyền</h2>
        <p>
          Chủ cơ sở cấp riêng hành động và phạm vi bộ phận hoặc toàn cơ sở. Mỗi
          quyết định kiểm tra quyền hiện tại, phiên bản và trạng thái. Thu hồi
          không tự duyệt, hủy hay sửa nội dung yêu cầu đang chờ.
        </p>
        <Link className="text-button" to="/catalog/permissions">
          Quản lý vai trò & phân quyền chi tiết
        </Link>
        <p className="muted">
          Danh sách ủy quyền cũ là quyền quản lý rộng. Khi thay bằng vai trò hạn
          chế, cần xác nhận thu hồi quyền cũ. Chức vụ trong hồ sơ không tự cấp
          quyền duyệt.
        </p>
      </section>
      {me.role === "owner" && <ApprovalWorkflowSettings />}
      {manage && (
        <ManagementModal branch={me.branch} onClose={() => setManage(false)} />
      )}
    </>
  );
}
