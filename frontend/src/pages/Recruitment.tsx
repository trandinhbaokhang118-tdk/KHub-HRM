import "./staff-record-tables.css";
import "./recruitment-posts.css";
import { PageNavigation } from "../PageNavigation";
import {
  Plus,
  RotateCw,
  Ellipsis,
  Eye,
  Pencil,
  Trash2,
  CalendarDays,
  Send,
  UserRoundCheck,
  UserRoundX,
  ContactRound,
  Archive,
  ArchiveRestore,
} from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api";
import type {
  RecruitmentCandidate,
  RecruitmentCandidateDetail,
  CandidateStatus,
  RecruitmentChannel,
  RecruitmentPost,
} from "../types";
import {
  Badge,
  Button,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "../components";
import { clock, date } from "../time";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";

type List<T> = { items: T[]; total: number };
const postLabels = { draft: "Bản nháp", open: "Đang tuyển", closed: "Đã đóng" };
const candidateLabels: Record<CandidateStatus, string> = {
  applied: "Tiếp nhận",
  interview: "Phỏng vấn",
  offered: "Đề nghị nhận việc",
  hired: "Đã tuyển",
  rejected: "Từ chối",
};

function RecruitmentAction({
  label,
  name = label,
  children,
  tone = "outline",
  ...action
}: {
  label: string;
  name?: string;
  children: React.ReactNode;
  tone?: "outline" | "primary" | "danger";
} & ({ onClick: () => void } | { to: string })) {
  const className = `recruitment-icon recruitment-icon--${tone}`;
  return (
    <span className="recruitment-action">
      {"to" in action ? (
        <Link to={action.to} className={className} aria-label={name}>
          {children}
        </Link>
      ) : (
        <Button
          className={className}
          aria-label={name}
          onClick={action.onClick}
        >
          {children}
        </Button>
      )}
      <span className="recruitment-action-hint" aria-hidden="true">
        {label}
      </span>
    </span>
  );
}

function RecruitmentPagination({
  page,
  total,
  busy,
  onChange,
}: {
  page: number;
  total: number;
  busy: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <footer className="recruitment-pagination list-pagination">
      <PageNavigation
        page={page}
        pages={Math.max(1, Math.ceil(total / 30))}
        busy={busy}
        onChange={onChange}
      />
    </footer>
  );
}

function RecruitmentListToolbar({
  searchLabel,
  search,
  onSearch,
  statusLabel,
  status,
  onStatus,
  onApply,
  onReset,
  onRefresh,
  busy,
  createLabel,
  onCreate,
  children,
}: {
  searchLabel: string;
  search: string;
  onSearch: (value: string) => void;
  statusLabel: string;
  status: string;
  onStatus: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
  onRefresh: () => void;
  busy: boolean;
  createLabel: string;
  onCreate?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="recruitment-posts-toolbar">
      <form
        className="recruitment-posts-filters"
        onSubmit={(event) => {
          event.preventDefault();
          onApply();
        }}
      >
        <select
          aria-label={statusLabel}
          value={status}
          onChange={(event) => onStatus(event.target.value)}
        >
          {children}
        </select>
        <input
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={search}
          maxLength={120}
          onChange={(event) => onSearch(event.target.value)}
        />
        <details className="recruitment-filter-more">
          <summary aria-label="Tùy chọn bộ lọc" title="Tùy chọn bộ lọc">
            <Ellipsis size={18} aria-hidden="true" />
          </summary>
          <div className="recruitment-list-filter-menu">
            <Button
              type="button"
              variant="secondary"
              onClick={(event) => {
                onReset();
                event.currentTarget.closest("details")?.removeAttribute("open");
              }}
            >
              Đặt lại bộ lọc
            </Button>
          </div>
        </details>
        <Button type="submit" className="recruitment-filter-submit">
          Lọc
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="recruitment-filter-refresh"
          title="Tải lại danh sách"
          aria-label="Tải lại danh sách"
          disabled={busy}
          onClick={onRefresh}
        >
          <RotateCw size={18} aria-hidden="true" />
        </Button>
      </form>
      {onCreate && (
        <Button className="recruitment-create-post" onClick={onCreate}>
          <Plus size={20} aria-hidden="true" />
          {createLabel}
        </Button>
      )}
    </div>
  );
}

export function RecruitmentChannelsPage() {
  const { me } = useWorkspace();
  const canWrite = hasPermission(me, "recruitment.write");
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["recruitment-channels"],
    queryFn: () => api<RecruitmentChannel[]>("/recruitment/channels"),
  });
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [applied, setApplied] = useState({ search: "", status: "all" });
  const [page, setPage] = useState(1);
  const channels = (query.data || []).filter(
    (item) =>
      item.name
        .toLocaleLowerCase("vi")
        .includes(applied.search.toLocaleLowerCase("vi")) &&
      (applied.status === "all" ||
        item.active === (applied.status === "active")),
  );
  const [editing, setEditing] = useState<
    RecruitmentChannel | null | undefined
  >();
  const [viewing, setViewing] = useState<RecruitmentChannel | null>(null);
  const [changingState, setChangingState] = useState<RecruitmentChannel | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  return (
    <>
      <RecruitmentListToolbar
        searchLabel="Tìm tên kênh tuyển dụng"
        search={search}
        onSearch={setSearch}
        statusLabel="Trạng thái kênh"
        status={activeFilter}
        onStatus={setActiveFilter}
        onApply={() => {
          setApplied({ search: search.trim(), status: activeFilter });
          setPage(1);
        }}
        onReset={() => {
          setSearch("");
          setActiveFilter("all");
          setApplied({ search: "", status: "all" });
          setPage(1);
        }}
        onRefresh={() => void query.refetch()}
        busy={query.isFetching}
        createLabel="Thêm kênh"
        onCreate={canWrite ? () => setEditing(null) : undefined}
      >
        <option value="all">Tất cả trạng thái</option>
        <option value="active">Đang dùng</option>
        <option value="inactive">Đã lưu trữ</option>
      </RecruitmentListToolbar>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải kênh tuyển dụng…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div
          className="record-table-wrap recruitment-list recruitment-channel-list"
          tabIndex={0}
          role="region"
          aria-label="Danh sách kênh tuyển dụng"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Tên kênh</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!channels.length && (
                <tr>
                  <td colSpan={4}>Không có kênh tuyển dụng phù hợp.</td>
                </tr>
              )}
              {channels.slice((page - 1) * 30, page * 30).map((item, index) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 30 + index + 1}</td>
                  <td>
                    <strong>{item.name}</strong>
                  </td>
                  <td>
                    <Badge>{item.active ? "Đang dùng" : "Đã lưu trữ"}</Badge>
                  </td>
                  <td>
                    <div className="recruitment-row-actions">
                      <RecruitmentAction
                        label="Xem chi tiết"
                        name={`Xem kênh ${item.name}`}
                        onClick={() => setViewing(item)}
                      >
                        <Eye size={16} aria-hidden="true" />
                      </RecruitmentAction>
                      {canWrite && (
                        <>
                          <RecruitmentAction
                            label="Sửa kênh"
                            name={`Sửa kênh ${item.name}`}
                            onClick={() => setEditing(item)}
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </RecruitmentAction>
                          <RecruitmentAction
                            label={item.active ? "Lưu trữ" : "Kích hoạt lại"}
                            name={`${item.active ? "Lưu trữ kênh" : "Kích hoạt kênh"} ${item.name}`}
                            tone={item.active ? "danger" : "outline"}
                            onClick={() => setChangingState(item)}
                          >
                            {item.active ? (
                              <Archive size={16} aria-hidden="true" />
                            ) : (
                              <ArchiveRestore size={16} aria-hidden="true" />
                            )}
                          </RecruitmentAction>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Chi tiết kênh tuyển dụng"
        className="recruitment-dialog"
      >
        {viewing && (
          <div className="recruitment-channel-detail">
            <h3>{viewing.name}</h3>
            <Badge tone={viewing.active ? "green" : ""}>
              {viewing.active ? "Đang dùng" : "Đã lưu trữ"}
            </Badge>
            <p>
              Kênh ghi nhận nguồn tiếp nhận ứng viên. Lưu trữ kênh sẽ ngừng chọn
              cho hồ sơ mới; lịch sử ứng viên vẫn được giữ.
            </p>
            <footer className="recruitment-dialog-actions">
              <Button variant="secondary" onClick={() => setViewing(null)}>
                Đóng
              </Button>
              {canWrite && (
                <Button
                  onClick={() => {
                    setEditing(viewing);
                    setViewing(null);
                  }}
                >
                  Chỉnh sửa
                </Button>
              )}
            </footer>
          </div>
        )}
      </Modal>
      <Modal
        open={!!changingState}
        onClose={() => {
          if (!busy) setChangingState(null);
        }}
        title={
          changingState?.active
            ? "Lưu trữ kênh tuyển dụng"
            : "Kích hoạt lại kênh tuyển dụng"
        }
        className="recruitment-dialog recruitment-editor"
      >
        {changingState && (
          <Form
            key={changingState.id}
            label={changingState.active ? "Xác nhận lưu trữ" : "Kích hoạt lại"}
            footer={
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setChangingState(null)}
              >
                Hủy
              </Button>
            }
            onSubmit={async () => {
              setBusy(true);
              try {
                await api(`/recruitment/channels/${changingState.id}`, "PUT", {
                  name: changingState.name,
                  active: !changingState.active,
                  version: changingState.version,
                });
                setChangingState(null);
                await client.invalidateQueries({
                  queryKey: ["recruitment-channels"],
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {changingState.active
                ? `Lưu trữ kênh “${changingState.name}”? Các hồ sơ đã liên kết được giữ nguyên.`
                : `Kích hoạt lại kênh “${changingState.name}” để tiếp nhận ứng viên mới?`}
            </p>
          </Form>
        )}
      </Modal>
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={editing ? "Sửa kênh tuyển dụng" : "Thêm kênh tuyển dụng"}
        className="recruitment-dialog recruitment-editor"
      >
        {editing !== undefined && (
          <Form
            key={editing?.id || "new"}
            label="Lưu kênh"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/recruitment/channels${editing ? `/${editing.id}` : ""}`,
                  editing ? "PUT" : "POST",
                  {
                    name: data.get("name"),
                    ...(editing
                      ? {
                          version: editing.version,
                          active: data.get("active") === "on",
                        }
                      : {}),
                  },
                );
                setEditing(undefined);
                await client.invalidateQueries({
                  queryKey: ["recruitment-channels"],
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Tên kênh">
              <input
                name="name"
                defaultValue={editing?.name}
                required
                minLength={2}
                maxLength={80}
              />
            </Field>
            {editing && (
              <label className="checkbox">
                <input
                  name="active"
                  type="checkbox"
                  defaultChecked={editing.active}
                />{" "}
                Đang dùng
              </label>
            )}
            <p className="muted">
              Nếu dữ liệu đã thay đổi, đóng hộp thoại và tải lại trước khi sửa
              tiếp.
            </p>
          </Form>
        )}
      </Modal>
      {query.data && (
        <RecruitmentPagination
          page={page}
          total={channels.length}
          busy={query.isFetching}
          onChange={setPage}
        />
      )}
    </>
  );
}

export function RecruitmentPostsPage() {
  const { me } = useWorkspace();
  const canWrite = hasPermission(me, "recruitment.write");
  const client = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [draftQ, setDraftQ] = useState("");
  const [draftStatus, setDraftStatus] = useState("");
  const [branch, setBranch] = useState("");
  const [channel, setChannel] = useState("");
  const [moreFilters, setMoreFilters] = useState(false);
  const [recordState, setRecordState] = useState("active");
  const [appliedRecordState, setAppliedRecordState] = useState("active");
  const [deleting, setDeleting] = useState<RecruitmentPost | null>(null);
  const [viewing, setViewing] = useState<RecruitmentPost | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<RecruitmentPost | null | undefined>();
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: [
      "recruitment-posts",
      q,
      status,
      page,
      appliedRecordState,
      pageSize,
    ],
    queryFn: () =>
      api<List<RecruitmentPost>>(
        `/recruitment/posts?q=${encodeURIComponent(q)}&page=${page}&page_size=${pageSize}&deleted=${appliedRecordState === "deleted"}${status ? `&status=${status}` : ""}`,
      ),
  });
  return (
    <>
      <div className="recruitment-posts-toolbar">
        <form
          className="recruitment-posts-filters"
          aria-label="Lọc tin tuyển dụng"
          onSubmit={(event) => {
            event.preventDefault();
            setQ(draftQ.trim());
            setStatus(draftStatus);
            setAppliedRecordState(recordState);
            setPage(1);
            setSelected([]);
          }}
        >
          <select
            aria-label="Chi nhánh"
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
          >
            <option value="">Tất cả chi nhánh</option>
            <option value={me.branch.id}>{me.branch.name}</option>
          </select>
          <select
            aria-label="Trạng thái tin"
            value={draftStatus}
            onChange={(event) => setDraftStatus(event.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(postLabels).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Kênh đăng"
            value={channel}
            onChange={(event) => setChannel(event.target.value)}
          >
            <option value="">Tất cả kênh đăng</option>
            <option value="unset">Chưa thiết lập</option>
          </select>
          <input
            aria-label="Tìm kiếm tin"
            placeholder="Tìm kiếm tin"
            value={draftQ}
            maxLength={120}
            onChange={(event) => setDraftQ(event.target.value)}
          />
          <Button
            className="recruitment-filter-more"
            aria-label="Bộ lọc bổ sung"
            aria-expanded={moreFilters}
            aria-controls="recruitment-record-filter"
            onClick={() => setMoreFilters(!moreFilters)}
          >
            <Ellipsis size={18} aria-hidden="true" />
            <span
              className="recruitment-filter-count"
              aria-label="1 bộ lọc bổ sung"
            >
              1
            </span>
          </Button>
          <Button type="submit" className="recruitment-filter-submit">
            Lọc
          </Button>
          <Button
            className="recruitment-filter-refresh"
            aria-label="Tải lại tin"
            title="Tải lại tin"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            <RotateCw size={18} />
          </Button>
          {moreFilters && (
            <div
              className="recruitment-extra-filters"
              id="recruitment-record-filter"
            >
              <select
                aria-label="Trạng thái tin tuyển dụng"
                value={recordState}
                onChange={(event) => setRecordState(event.target.value)}
              >
                <option value="active">Đang hoạt động</option>
                <option value="deleted">Đã xóa</option>
              </select>
            </div>
          )}
        </form>
        {canWrite && (
          <Button
            className="recruitment-create-post"
            onClick={() => setEditing(null)}
          >
            <Plus size={20} aria-hidden="true" />
            Tạo tin tuyển dụng
          </Button>
        )}
      </div>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải tin tuyển dụng…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div
          className="record-table-wrap recruitment-list"
          tabIndex={0}
          role="region"
          aria-label="Danh sách tin tuyển dụng"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th scope="col" className="recruitment-selection-cell">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả tin trên trang"
                    checked={
                      !!query.data?.items.length &&
                      query.data.items.some((item) =>
                        selected.includes(item.id),
                      )
                    }
                    disabled={!query.data?.items.length}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked
                          ? query.data?.items.map((item) => item.id) || []
                          : [],
                      )
                    }
                  />
                </th>
                <th scope="col">#</th>
                <th scope="col">Tin tuyển dụng</th>
                <th scope="col">Chi nhánh</th>
                <th scope="col">Kênh đăng</th>
                <th scope="col">Ứng viên</th>
                <th scope="col">Hạn nhận</th>
                <th scope="col">Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!query.data?.items.length && (
                <tr>
                  <td colSpan={9}>
                    Chưa có tin tuyển dụng phù hợp. Thêm tin mới hoặc thay đổi
                    bộ lọc.
                  </td>
                </tr>
              )}
              {query.data?.items.map((item, index) => (
                <tr
                  key={item.id}
                  className={
                    selected.includes(item.id) ? "is-selected" : undefined
                  }
                >
                  <td className="recruitment-selection-cell">
                    <input
                      type="checkbox"
                      aria-label={`Chọn tin ${item.title}`}
                      checked={selected.includes(item.id)}
                      onChange={(event) =>
                        setSelected(
                          event.target.checked
                            ? [...selected, item.id]
                            : selected.filter((id) => id !== item.id),
                        )
                      }
                    />
                  </td>
                  <td>{(page - 1) * pageSize + index + 1}</td>
                  <td>
                    <button
                      type="button"
                      className="recruitment-title-link"
                      onClick={() => setViewing(item)}
                    >
                      {item.title}
                    </button>
                    <small>{item.position}</small>
                  </td>
                  <td>{me.branch.name}</td>
                  <td>
                    <span className="muted">Chưa thiết lập</span>
                  </td>
                  <td>{item.candidate_count ?? "—"}</td>
                  <td>
                    <span className="muted">Chưa thiết lập</span>
                  </td>
                  <td>
                    <Badge tone={item.status === "open" ? "green" : ""}>
                      {postLabels[item.status]}
                    </Badge>
                  </td>
                  <td>
                    <div className="recruitment-row-actions">
                      <Button
                        variant="secondary"
                        title="Xem chi tiết"
                        aria-label={`Xem tin ${item.title}`}
                        onClick={() => setViewing(item)}
                      >
                        <Eye size={17} />
                      </Button>
                      {canWrite && !item.deleted && (
                        <Button
                          variant="secondary"
                          title="Sửa tin tuyển dụng"
                          aria-label={`Sửa tin ${item.title}`}
                          onClick={() => setEditing(item)}
                        >
                          <Pencil size={16} />
                        </Button>
                      )}
                      {canWrite && !item.deleted && (
                        <Button
                          variant="secondary"
                          className="recruitment-delete-action"
                          title="Xóa tin tuyển dụng"
                          aria-label={`Xóa tin ${item.title}`}
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!!selected.length && appliedRecordState !== "deleted" && (
        <div className="recruitment-selection-summary" role="status">
          Đã chọn {selected.length} tin{" "}
          <Button variant="secondary" onClick={() => setSelected([])}>
            Bỏ chọn
          </Button>
        </div>
      )}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Chi tiết tin tuyển dụng"
        className="recruitment-dialog"
        wide
        description="Thông tin vị trí và nội dung tuyển dụng tại chi nhánh."
      >
        {viewing && (
          <div className="recruitment-post-detail">
            <header className="recruitment-article-heading">
              <Badge
                tone={
                  viewing.deleted
                    ? ""
                    : viewing.status === "open"
                      ? "green"
                      : ""
                }
              >
                {viewing.deleted ? "Đã xóa" : postLabels[viewing.status]}
              </Badge>
              <h2>{viewing.title}</h2>
              <p>{me.branch.name}</p>
            </header>
            <dl className="recruitment-facts">
              <div>
                <dt>Vị trí tuyển dụng</dt>
                <dd>{viewing.position}</dd>
              </div>
              <div>
                <dt>Chỉ tiêu tuyển</dt>
                <dd>{viewing.slots} người</dd>
              </div>
              <div>
                <dt>Hồ sơ ứng viên</dt>
                <dd>{viewing.candidate_count ?? "—"}</dd>
              </div>
              <div>
                <dt>Đã tuyển</dt>
                <dd>
                  {viewing.hired} / {viewing.slots}
                </dd>
              </div>
            </dl>
            <article className="recruitment-article">
              <h3>Nội dung tuyển dụng</h3>
              {viewing.description.trim() ? (
                viewing.description
                  .trim()
                  .split(/\n\s*\n/)
                  .map((paragraph, index) => <p key={index}>{paragraph}</p>)
              ) : (
                <p className="muted">Tin tuyển dụng chưa có nội dung mô tả.</p>
              )}
            </article>
            <section
              className="recruitment-publishing-info"
              aria-label="Thông tin đăng tin"
            >
              <span>
                Kênh đăng <strong>Chưa thiết lập</strong>
              </span>
              <span>
                Hạn nhận hồ sơ <strong>Chưa thiết lập</strong>
              </span>
              <span>
                Ngày tạo{" "}
                <strong>
                  {date(viewing.created_at, {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </strong>
              </span>
            </section>
            <footer className="recruitment-dialog-actions">
              <Button variant="secondary" onClick={() => setViewing(null)}>
                Đóng
              </Button>
              {canWrite && !viewing.deleted && (
                <Button
                  onClick={() => {
                    setEditing(viewing);
                    setViewing(null);
                  }}
                >
                  <Pencil size={16} />
                  Chỉnh sửa tin
                </Button>
              )}
            </footer>
          </div>
        )}
      </Modal>
      {query.data && (
        <footer className="recruitment-pagination list-pagination">
          <select
            aria-label="Số tin mỗi trang"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
              setSelected([]);
            }}
          >
            {[10, 20, 50, 100].map((size) => (
              <option value={size} key={size}>
                {size} / trang
              </option>
            ))}
          </select>
          <PageNavigation
            page={page}
            pages={Math.max(1, Math.ceil(query.data.total / pageSize))}
            busy={query.isFetching}
            onChange={(value) => {
              setPage(value);
              setSelected([]);
            }}
          />
        </footer>
      )}
      <Modal
        open={!!deleting}
        onClose={() => {
          if (!busy) setDeleting(null);
        }}
        title="Xóa tin tuyển dụng"
      >
        {deleting && (
          <Form
            key={deleting.id}
            label="Xác nhận xóa"
            onSubmit={async () => {
              setBusy(true);
              try {
                await api(`/recruitment/posts/${deleting.id}/delete`, "POST", {
                  version: deleting.version,
                });
                setDeleting(null);
                setSelected([]);
                setPage(1);
                await client.invalidateQueries({
                  queryKey: ["recruitment-posts"],
                });
                await client.invalidateQueries({
                  queryKey: ["recruitment-open-posts"],
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              Xóa tin “{deleting.title}”? Tin sẽ ngừng nhận hồ sơ và chuyển vào
              mục Đã xóa. Hồ sơ ứng viên vẫn được giữ.
            </p>
          </Form>
        )}
      </Modal>
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={editing ? "Sửa tin tuyển dụng" : "Tạo tin tuyển dụng"}
        wide
        className="recruitment-dialog recruitment-editor"
        description="Hoàn thiện thông tin vị trí và bài đăng trước khi tiếp nhận hồ sơ."
      >
        {editing !== undefined && (
          <Form
            key={editing?.id || "new"}
            label="Lưu tin tuyển dụng"
            footer={
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setEditing(undefined)}
              >
                Hủy thay đổi
              </Button>
            }
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/recruitment/posts${editing ? `/${editing.id}` : ""}`,
                  editing ? "PUT" : "POST",
                  {
                    title: data.get("title"),
                    position: data.get("position"),
                    description: data.get("description"),
                    slots: Number(data.get("slots")),
                    status: data.get("status"),
                    ...(editing ? { version: editing.version } : {}),
                  },
                );
                setEditing(undefined);
                await client.invalidateQueries({
                  queryKey: ["recruitment-posts"],
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            <section className="recruitment-form-section">
              <h3>Thông tin tuyển dụng</h3>
              <p>
                Chi nhánh: <strong>{me.branch.name}</strong>
              </p>
              <div className="recruitment-form-grid">
                <Field label="Tiêu đề tin">
                  <input
                    name="title"
                    required
                    minLength={2}
                    maxLength={120}
                    defaultValue={editing?.title}
                  />
                </Field>
                <Field label="Vị trí tuyển">
                  <input
                    name="position"
                    required
                    maxLength={80}
                    defaultValue={editing?.position || "Nhân viên"}
                  />
                </Field>
                <Field label="Chỉ tiêu tuyển">
                  <input
                    type="number"
                    name="slots"
                    required
                    min={Math.max(1, editing?.hired || 0)}
                    max={1000}
                    defaultValue={editing?.slots || 1}
                  />
                </Field>
                <Field label="Trạng thái tin">
                  <select
                    name="status"
                    defaultValue={editing?.status || "draft"}
                  >
                    {Object.entries(postLabels).map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </section>
            <section className="recruitment-form-section">
              <h3>Bài đăng tuyển dụng</h3>
              <p>
                Mô tả công việc, yêu cầu, quyền lợi và cách ứng tuyển. Xuống
                dòng để chia nội dung thành từng phần.
              </p>
              <Field label="Nội dung tuyển dụng">
                <textarea
                  name="description"
                  rows={10}
                  placeholder={
                    "MÔ TẢ CÔNG VIỆC\n\nYÊU CẦU ỨNG VIÊN\n\nQUYỀN LỢI\n\nCÁCH ỨNG TUYỂN"
                  }
                  maxLength={10000}
                  defaultValue={editing?.description}
                />
              </Field>
            </section>
            <p className="muted">
              Tin đang tuyển mới tiếp nhận ứng viên. Đóng tin giữ nguyên hồ sơ
              đã nhận.
            </p>
          </Form>
        )}
      </Modal>
    </>
  );
}

function PostPicker({
  value,
  onChange,
}: {
  value: { id: string; title: string } | null;
  onChange: (value: { id: string; title: string } | null) => void;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["recruitment-open-posts", q, page],
    queryFn: () =>
      api<List<RecruitmentPost>>(
        `/recruitment/posts?status=open&q=${encodeURIComponent(q)}&page=${page}`,
      ),
  });
  return (
    <>
      <Field label="Tìm vị trí đang tuyển">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
      </Field>
      {query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <>
          <Field label="Tin nhận ứng viên">
            <select
              required
              value={value?.id || ""}
              disabled={query.isLoading}
              onChange={(e) => {
                const post = query.data?.items.find(
                  (p) => p.id === e.target.value,
                );
                onChange(post ? { id: post.id, title: post.title } : null);
              }}
            >
              <option value="">Chọn tin đang tuyển</option>
              {value && !query.data?.items.some((p) => p.id === value.id) && (
                <option value={value.id}>{value.title}</option>
              )}
              {query.data?.items.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.title} ({p.hired}/{p.slots})
                </option>
              ))}
            </select>
          </Field>
          {query.data && query.data.total > 30 && (
            <RecruitmentPagination
              page={page}
              total={query.data.total}
              busy={query.isFetching}
              onChange={setPage}
            />
          )}
          {query.data?.total === 0 && (
            <p className="muted">
              Không có tin đang tuyển phù hợp. Mở tin tuyển dụng trước khi nhận
              hồ sơ.
            </p>
          )}
        </>
      )}
    </>
  );
}

export function CandidatesPage() {
  const { me } = useWorkspace();
  const canWrite = hasPermission(me, "recruitment.write");
  const canHire = hasPermission(me, "recruitment.hire");
  const client = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [applied, setApplied] = useState({ q: "", status: "" });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<
    RecruitmentCandidate | null | undefined
  >();
  const [post, setPost] = useState<{ id: string; title: string } | null>(null);
  const [decision, setDecision] = useState<{
    item: RecruitmentCandidate;
    action: "interview" | "offered" | "rejected" | "hired";
  } | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["recruitment-candidates", applied, page],
    queryFn: () =>
      api<List<RecruitmentCandidate>>(
        `/recruitment/candidates?q=${encodeURIComponent(applied.q)}&page=${page}${applied.status ? `&status=${applied.status}` : ""}`,
      ),
  });
  const channels = useQuery({
    queryKey: ["recruitment-channels"],
    queryFn: () => api<RecruitmentChannel[]>("/recruitment/channels"),
  });
  const history = useQuery({
    queryKey: ["candidate-detail", historyId],
    queryFn: () =>
      api<RecruitmentCandidateDetail>(`/recruitment/candidates/${historyId}`),
    enabled: !!historyId,
  });
  const reload = () =>
    client.invalidateQueries({
      predicate: (entry) =>
        [
          "recruitment-candidates",
          "recruitment-posts",
          "recruitment-open-posts",
          "candidate-detail",
          "employees",
          "reports",
          "notifications",
        ].includes(String(entry.queryKey[0])),
    });
  return (
    <>
      <RecruitmentListToolbar
        searchLabel="Tìm theo tên hoặc email ứng viên"
        search={q}
        onSearch={setQ}
        statusLabel="Trạng thái ứng viên"
        status={status}
        onStatus={setStatus}
        onApply={() => {
          setApplied({ q: q.trim(), status });
          setPage(1);
        }}
        onReset={() => {
          setQ("");
          setStatus("");
          setApplied({ q: "", status: "" });
          setPage(1);
        }}
        onRefresh={() => void query.refetch()}
        busy={query.isFetching}
        createLabel="Thêm ứng viên"
        onCreate={
          canWrite
            ? () => {
                setPost(null);
                setEditing(null);
              }
            : undefined
        }
      >
        <option value="">Tất cả trạng thái</option>
        {Object.entries(candidateLabels).map(([value, label]) => (
          <option value={value} key={value}>
            {label}
          </option>
        ))}
      </RecruitmentListToolbar>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải ứng viên…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div
          className="record-table-wrap recruitment-list recruitment-candidate-list"
          tabIndex={0}
          role="region"
          aria-label="Danh sách ứng viên"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Ứng viên</th>
                <th>Tin tuyển dụng</th>
                <th>Kênh</th>
                <th>Trạng thái</th>
                <th>Ghi chú</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!query.data?.items.length && (
                <tr>
                  <td colSpan={7}>Không có ứng viên phù hợp.</td>
                </tr>
              )}
              {query.data?.items.map((item, index) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 30 + index + 1}</td>
                  <td>
                    <strong>{item.name}</strong>
                    <small>{item.email || "Chưa có email"}</small>
                  </td>
                  <td>{item.post_title}</td>
                  <td>{item.channel_name || "Chưa ghi nhận kênh"}</td>
                  <td>
                    <Badge tone={item.status === "hired" ? "green" : ""}>
                      {candidateLabels[item.status]}
                    </Badge>
                  </td>
                  <td>
                    <p className="record-content">{item.notes || "—"}</p>
                  </td>
                  <td>
                    <div className="recruitment-row-actions">
                      <RecruitmentAction
                        label="Xem lịch sử"
                        name={`Lịch sử ứng viên ${item.name}`}
                        onClick={() => setHistoryId(item.id)}
                      >
                        <Eye size={17} aria-hidden="true" />
                      </RecruitmentAction>
                      {canWrite &&
                        !["hired", "rejected"].includes(item.status) && (
                          <RecruitmentAction
                            label="Sửa ứng viên"
                            name={`Sửa ứng viên ${item.name}`}
                            onClick={() => setEditing(item)}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </RecruitmentAction>
                        )}
                      {canWrite && item.status === "applied" && (
                        <RecruitmentAction
                          label="Mời phỏng vấn"
                          tone="primary"
                          onClick={() =>
                            setDecision({ item, action: "interview" })
                          }
                        >
                          <CalendarDays size={17} aria-hidden="true" />
                        </RecruitmentAction>
                      )}
                      {canWrite && item.status === "interview" && (
                        <RecruitmentAction
                          label="Đề nghị nhận việc"
                          tone="primary"
                          onClick={() =>
                            setDecision({ item, action: "offered" })
                          }
                        >
                          <Send size={17} aria-hidden="true" />
                        </RecruitmentAction>
                      )}
                      {canHire && item.status === "offered" && (
                        <RecruitmentAction
                          label="Tuyển vào đội ngũ"
                          tone="primary"
                          onClick={() => setDecision({ item, action: "hired" })}
                        >
                          <UserRoundCheck size={17} aria-hidden="true" />
                        </RecruitmentAction>
                      )}
                      {canWrite &&
                        !["hired", "rejected"].includes(item.status) && (
                          <RecruitmentAction
                            label="Từ chối ứng viên"
                            tone="danger"
                            onClick={() =>
                              setDecision({ item, action: "rejected" })
                            }
                          >
                            <UserRoundX size={17} aria-hidden="true" />
                          </RecruitmentAction>
                        )}
                      {item.employee_id &&
                        hasPermission(me, "employees.read") && (
                          <RecruitmentAction
                            label="Danh sách nhân viên"
                            to="/employees"
                          >
                            <ContactRound size={17} aria-hidden="true" />
                          </RecruitmentAction>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.data && (
        <RecruitmentPagination
          page={page}
          total={query.data.total}
          busy={query.isFetching}
          onChange={setPage}
        />
      )}
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={editing ? "Sửa ứng viên" : "Thêm ứng viên"}
        className="recruitment-dialog recruitment-editor"
      >
        {editing !== undefined && (
          <Form
            key={editing?.id || "new"}
            label="Lưu ứng viên"
            disabled={!channels.data || !!channels.error || (!editing && !post)}
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/recruitment/candidates${editing ? `/${editing.id}` : ""}`,
                  editing ? "PUT" : "POST",
                  {
                    name: data.get("name"),
                    email: data.get("email") || null,
                    notes: data.get("notes"),
                    channel_id: data.get("channel_id") || null,
                    ...(editing
                      ? { version: editing.version }
                      : { post_id: post!.id }),
                  },
                );
                setEditing(undefined);
                await reload();
              } finally {
                setBusy(false);
              }
            }}
          >
            {!editing && <PostPicker value={post} onChange={setPost} />}
            {editing && <p>Tin tuyển dụng: {editing.post_title}</p>}
            <Field label="Tên ứng viên">
              <input
                name="name"
                defaultValue={editing?.name}
                required
                minLength={2}
                maxLength={120}
              />
            </Field>
            <Field label="Email ứng viên (tùy chọn)">
              <input
                name="email"
                type="email"
                defaultValue={editing?.email || ""}
                maxLength={254}
              />
            </Field>
            <Field label="Kênh ứng viên">
              <select
                name="channel_id"
                key={channels.data ? editing?.channel_id || "none" : "loading"}
                defaultValue={editing?.channel_id || ""}
                disabled={!channels.data || !!channels.error}
              >
                <option value="">Chưa ghi nhận</option>
                {channels.data
                  ?.filter((c) => c.active || c.id === editing?.channel_id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.active ? "" : " (đã lưu trữ)"}
                    </option>
                  ))}
              </select>
            </Field>
            {!!channels.error && (
              <ErrorBox
                error={channels.error}
                retry={() => channels.refetch()}
              />
            )}
            <Field label="Ghi chú ứng viên">
              <textarea
                name="notes"
                defaultValue={editing?.notes}
                maxLength={3000}
              />
            </Field>
          </Form>
        )}
      </Modal>
      <Modal
        open={!!decision}
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title={decision ? candidateLabels[decision.action] : "Xử lý ứng viên"}
      >
        {decision && (
          <Form
            key={`${decision.item.id}:${decision.action}`}
            label="Xác nhận tuyển dụng"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/recruitment/candidates/${decision.item.id}/${decision.action === "hired" ? "hire" : "transition"}`,
                  "POST",
                  {
                    version: decision.item.version,
                    reason: data.get("reason"),
                    ...(decision.action === "hired"
                      ? {
                          code: data.get("code"),
                          weekly_minutes: Number(data.get("limit")) * 60,
                          target_minutes: Number(data.get("target")) * 60,
                        }
                      : { status: decision.action }),
                  },
                );
                setDecision(null);
                await reload();
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {decision.item.name} · {decision.item.post_title}
            </p>
            {decision.action === "hired" && (
              <>
                <Field label="Mã nhân viên mới">
                  <input
                    name="code"
                    required
                    pattern="[A-Za-z0-9_-]+"
                    maxLength={40}
                  />
                </Field>
                <Field label="Giờ mục tiêu mỗi tuần">
                  <input
                    name="target"
                    type="number"
                    min={1}
                    max={168}
                    required
                    defaultValue={24}
                  />
                </Field>
                <Field label="Giới hạn giờ mỗi tuần">
                  <input
                    name="limit"
                    type="number"
                    min={1}
                    max={168}
                    required
                    defaultValue={40}
                  />
                </Field>
                <p className="muted">
                  Hồ sơ mới chưa có kỹ năng hoặc tài khoản. Thiết lập trong mục
                  Nhân viên trước khi phân công.
                </p>
              </>
            )}
            <Field label="Lý do tuyển dụng">
              <textarea name="reason" required minLength={3} maxLength={500} />
            </Field>
            <p className="muted">
              Nếu hồ sơ đã thay đổi, đóng hộp thoại và tải lại danh sách trước
              khi xử lý tiếp.
            </p>
          </Form>
        )}
      </Modal>
      <Modal
        open={!!historyId}
        onClose={() => setHistoryId(null)}
        title="Lịch sử ứng viên"
      >
        {history.isLoading ? (
          <Loading variant="list" label="Đang tải lịch sử ứng viên…" />
        ) : history.error ? (
          <ErrorBox error={history.error} retry={() => history.refetch()} />
        ) : (
          history.data && (
            <>
              <h3>{history.data.name}</h3>
              {history.data.history.map((event) => (
                <p key={event.version}>
                  {date(event.created_at)} {clock(event.created_at)} ·{" "}
                  {event.action === "edit"
                    ? "Cập nhật hồ sơ"
                    : candidateLabels[event.action as CandidateStatus] ||
                      event.action}{" "}
                  · {event.reason}
                </p>
              ))}
            </>
          )
        )}
      </Modal>
    </>
  );
}
