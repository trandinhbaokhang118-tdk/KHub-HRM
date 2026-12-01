import "./staff-record-tables.css";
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
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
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

function Pagination({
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
    <div className="pagination list-pagination">
      <span>
        Trang {page} · {total} kết quả
      </span>
      <Button
        variant="secondary"
        disabled={busy || page === 1}
        onClick={() => onChange(page - 1)}
      >
        Trước
      </Button>
      <Button
        variant="secondary"
        disabled={busy || page * 30 >= total}
        onClick={() => onChange(page + 1)}
      >
        Sau
      </Button>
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
  const channels = (query.data || []).filter(
    (item) =>
      item.name
        .toLocaleLowerCase("vi")
        .includes(search.trim().toLocaleLowerCase("vi")) &&
      (activeFilter === "all" || item.active === (activeFilter === "active")),
  );
  const [editing, setEditing] = useState<
    RecruitmentChannel | null | undefined
  >();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <PageHeading
        eyebrow="TUYỂN DỤNG"
        title="Kênh tuyển dụng"
        description="Theo dõi nguồn giới thiệu ứng viên. Kênh ngừng dùng vẫn được giữ trong hồ sơ lịch sử."
        action={
          canWrite && (
            <Button onClick={() => setEditing(null)}>Thêm kênh</Button>
          )
        }
      />
      <section className="panel padded record-filters">
        <Field label="Tìm kênh tuyển dụng">
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </Field>
        <Field label="Trạng thái kênh">
          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang dùng</option>
            <option value="inactive">Đã lưu trữ</option>
          </select>
        </Field>
        <Button
          variant="secondary"
          onClick={() => {
            setSearch("");
            setActiveFilter("all");
          }}
        >
          Đặt lại bộ lọc
        </Button>
      </section>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải kênh tuyển dụng…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !channels.length ? (
        <Empty
          title="Chưa có kênh tuyển dụng"
          description="Thêm kênh giới thiệu, website hoặc nguồn tuyển dụng của cơ sở."
        />
      ) : (
        <div
          className="record-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Danh sách kênh tuyển dụng"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th>Tên kênh</th>
                <th>Trạng thái</th>
                <th>Phiên bản</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                  </td>
                  <td>
                    <Badge>{item.active ? "Đang dùng" : "Đã lưu trữ"}</Badge>
                  </td>
                  <td>v{item.version}</td>
                  <td>
                    {canWrite ? (
                      <Button
                        variant="secondary"
                        onClick={() => setEditing(item)}
                      >
                        Sửa kênh {item.name}
                      </Button>
                    ) : (
                      "Chỉ xem"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={editing ? "Sửa kênh tuyển dụng" : "Thêm kênh tuyển dụng"}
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
      <Button
        variant="secondary"
        disabled={query.isFetching}
        onClick={() => query.refetch()}
      >
        Tải lại kênh
      </Button>
    </>
  );
}

export function RecruitmentPostsPage() {
  const { me } = useWorkspace();
  const canWrite = hasPermission(me, "recruitment.write");
  const client = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<RecruitmentPost | null | undefined>();
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["recruitment-posts", q, status, page],
    queryFn: () =>
      api<List<RecruitmentPost>>(
        `/recruitment/posts?q=${encodeURIComponent(q)}&page=${page}${status ? `&status=${status}` : ""}`,
      ),
  });
  return (
    <>
      <PageHeading
        eyebrow="TUYỂN DỤNG"
        title="Tin tuyển dụng"
        description="Chuẩn bị vị trí, nội dung và chỉ tiêu trước khi tiếp nhận ứng viên."
        action={
          canWrite && (
            <Button onClick={() => setEditing(null)}>
              Thêm tin tuyển dụng
            </Button>
          )
        }
      />
      <section className="panel padded">
        <div className="table-toolbar employee-filters">
          <Field label="Tìm tin tuyển dụng">
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label="Trạng thái tin">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả</option>
              {Object.entries(postLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Button
            variant="secondary"
            onClick={() => {
              setQ("");
              setStatus("");
              setPage(1);
            }}
          >
            Đặt lại bộ lọc
          </Button>
          <Button
            variant="secondary"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            Tải lại tin
          </Button>
        </div>
      </section>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải tin tuyển dụng…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Empty
          title="Chưa có tin tuyển dụng phù hợp"
          description="Thêm tin mới hoặc thay đổi bộ lọc."
        />
      ) : (
        <div
          className="record-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Danh sách tin tuyển dụng"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th>Tin tuyển dụng</th>
                <th>Vị trí</th>
                <th>Trạng thái</th>
                <th>Đã tuyển / chỉ tiêu</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {query.data.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    <details>
                      <summary>Nội dung tuyển dụng</summary>
                      <p className="record-content">
                        {item.description || "Chưa nhập nội dung."}
                      </p>
                    </details>
                  </td>
                  <td>{item.position}</td>
                  <td>
                    <Badge tone={item.status === "open" ? "green" : ""}>
                      {postLabels[item.status]}
                    </Badge>
                  </td>
                  <td>
                    {item.hired} / {item.slots}
                  </td>
                  <td>{date(item.created_at)}</td>
                  <td>
                    {canWrite ? (
                      <Button
                        variant="secondary"
                        onClick={() => setEditing(item)}
                      >
                        Sửa tin {item.title}
                      </Button>
                    ) : (
                      "Chỉ xem"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.data && (
        <Pagination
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
        title={editing ? "Sửa tin tuyển dụng" : "Thêm tin tuyển dụng"}
      >
        {editing !== undefined && (
          <Form
            key={editing?.id || "new"}
            label="Lưu tin tuyển dụng"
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
              <select name="status" defaultValue={editing?.status || "draft"}>
                {Object.entries(postLabels).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nội dung tuyển dụng">
              <textarea
                name="description"
                maxLength={10000}
                defaultValue={editing?.description}
              />
            </Field>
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
            <Pagination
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
    queryKey: ["recruitment-candidates", q, status, page],
    queryFn: () =>
      api<List<RecruitmentCandidate>>(
        `/recruitment/candidates?q=${encodeURIComponent(q)}&page=${page}${status ? `&status=${status}` : ""}`,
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
      <PageHeading
        eyebrow="TUYỂN DỤNG"
        title="Ứng viên"
        description="Theo dõi từ tiếp nhận đến nhận việc. Hồ sơ được tuyển chuyển thành nhân viên chưa có tài khoản để bạn tiếp tục thiết lập."
        action={
          canWrite && (
            <Button
              onClick={() => {
                setPost(null);
                setEditing(null);
              }}
            >
              Thêm ứng viên
            </Button>
          )
        }
      />
      <section className="panel padded">
        <div className="table-toolbar employee-filters">
          <Field label="Tìm ứng viên">
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label="Trạng thái ứng viên">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả</option>
              {Object.entries(candidateLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Button
            variant="secondary"
            onClick={() => {
              setQ("");
              setStatus("");
              setPage(1);
            }}
          >
            Đặt lại bộ lọc
          </Button>
          <Button
            variant="secondary"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            Tải lại ứng viên
          </Button>
        </div>
      </section>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải ứng viên…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Empty
          title="Chưa có ứng viên phù hợp"
          description="Tiếp nhận hồ sơ mới hoặc thay đổi bộ lọc."
        />
      ) : (
        <div
          className="record-table-wrap"
          tabIndex={0}
          role="region"
          aria-label="Danh sách ứng viên"
        >
          <table className="record-table">
            <thead>
              <tr>
                <th>Ứng viên</th>
                <th>Tin tuyển dụng</th>
                <th>Kênh</th>
                <th>Trạng thái</th>
                <th>Ghi chú</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {query.data.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    <p>{item.email || "Chưa có email"}</p>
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
                    {" "}
                    <div className="branch-card-actions">
                      {canWrite &&
                        !["hired", "rejected"].includes(item.status) && (
                          <Button
                            variant="secondary"
                            onClick={() => setEditing(item)}
                          >
                            Sửa ứng viên
                          </Button>
                        )}
                      {canWrite && item.status === "applied" && (
                        <Button
                          onClick={() =>
                            setDecision({ item, action: "interview" })
                          }
                        >
                          Mời phỏng vấn
                        </Button>
                      )}
                      {canWrite && item.status === "interview" && (
                        <Button
                          onClick={() =>
                            setDecision({ item, action: "offered" })
                          }
                        >
                          Đề nghị nhận việc
                        </Button>
                      )}
                      {canHire && item.status === "offered" && (
                        <Button
                          onClick={() => setDecision({ item, action: "hired" })}
                        >
                          Tuyển vào đội ngũ
                        </Button>
                      )}
                      {canWrite &&
                        !["hired", "rejected"].includes(item.status) && (
                          <Button
                            variant="secondary"
                            onClick={() =>
                              setDecision({ item, action: "rejected" })
                            }
                          >
                            Từ chối ứng viên
                          </Button>
                        )}
                      <Button
                        variant="secondary"
                        onClick={() => setHistoryId(item.id)}
                      >
                        Lịch sử ứng viên
                      </Button>
                      {item.employee_id &&
                        hasPermission(me, "employees.read") && (
                          <Link className="text-button" to="/employees">
                            Xem danh sách nhân viên
                          </Link>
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
        <Pagination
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
