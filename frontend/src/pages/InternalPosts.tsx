import "./reports-internal.css";
import "./internal-posts.css";
import {
  Plus,
  RotateCw,
  Pencil,
  Archive,
  Eye,
  Send,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";
import type {
  InternalPostDetail,
  InternalPostSummary,
  InternalReceipts,
} from "../types";
import {
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "../components";
import { clock, date } from "../time";

const fullDate = (value: string) =>
  `${date(value, { day: "2-digit", month: "2-digit", year: "numeric" })} ${clock(value)}`;
const eventLabels: Record<string, string> = {
  draft: "Tạo nháp",
  revise: "Tạo phiên bản",
  publish: "Phát hành",
  archive: "Lưu trữ",
  restore: "Khôi phục",
};

export function InternalPostsPage({
  kind,
}: {
  kind: "bulletin" | "announcement" | "message" | "policy";
}) {
  const { me } = useWorkspace();
  const client = useQueryClient();
  const title = {
    bulletin: "Tin tức",
    announcement: "Thông báo",
    message: "Thông điệp",
    policy: "Nội quy",
  }[kind];
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<
    InternalPostSummary | null | undefined
  >();
  const [viewId, setViewId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{
    item: InternalPostSummary;
    action: "publish" | "archive";
  } | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [receiptPage, setReceiptPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [readError, setReadError] = useState<unknown>(null);
  const [readStale, setReadStale] = useState(false);
  const query = useQuery({
    queryKey: [
      "internal-posts",
      me.branch.id,
      kind,
      search,
      page,
      pageSize,
      archived,
    ],
    queryFn: () =>
      api<{ items: InternalPostSummary[]; total: number }>(
        `/internal-posts?kind=${kind}&q=${encodeURIComponent(search)}&page=${page}&page_size=${pageSize}&include_archived=${archived}`,
      ),
  });
  const policyOptions = useQuery({
    queryKey: ["internal-policy-options", me.branch.id, archived],
    queryFn: () =>
      api<{ items: InternalPostSummary[] }>(
        `/internal-posts?kind=policy&page_size=100&include_archived=${archived}`,
      ),
    enabled: kind === "policy",
  });
  const selectedId = editing?.id || viewId;
  const detail = useQuery({
    queryKey: ["internal-detail", selectedId],
    queryFn: () => api<InternalPostDetail>(`/internal-posts/${selectedId}`),
    enabled: !!selectedId,
  });
  const receipts = useQuery({
    queryKey: ["internal-receipts", receiptId, receiptPage],
    queryFn: () =>
      api<InternalReceipts>(
        `/internal-posts/${receiptId}/receipts?page=${receiptPage}`,
      ),
    enabled: !!receiptId,
  });
  const reload = () =>
    client.invalidateQueries({
      predicate: (entry) =>
        [
          "internal-posts",
          "internal-detail",
          "internal-receipts",
          "notifications",
        ].includes(String(entry.queryKey[0])),
    });
  const initial = editing
    ? detail.data?.revisions.find(
        (version) => version.revision === editing.latest_revision,
      )
    : null;
  return (
    <>
      <section
        className={`communications-page communications-${kind}`}
        aria-label={title}
      >
        <div className="communications-toolbar">
          <div className="communications-filter">
            <select
              aria-label={
                kind === "policy" ? "Chọn nội quy" : "Chi nhánh áp dụng"
              }
              value={kind === "policy" ? draftSearch : me.branch.id}
              onChange={(e) =>
                setDraftSearch(kind === "policy" ? e.target.value : "")
              }
            >
              {kind === "policy" ? (
                <>
                  <option value="">Nội quy chung của cơ sở</option>
                  {policyOptions.data?.items.map((item) => (
                    <option key={item.id} value={item.title}>
                      {item.title}
                    </option>
                  ))}
                </>
              ) : (
                <option value={me.branch.id}>{me.branch.name}</option>
              )}
            </select>
            <Button
              onClick={() => {
                setSearch(draftSearch);
                setPage(1);
              }}
            >
              Lọc
            </Button>
            <Button
              variant="secondary"
              aria-label="Đặt lại bộ lọc"
              onClick={() => {
                setSearch("");
                setDraftSearch("");
                setArchived(false);
                setPage(1);
                void query.refetch();
              }}
            >
              <RotateCw size={17} />
            </Button>
          </div>
          {hasPermission(me, "internal.read") && (
            <label className="checkbox">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => {
                  setArchived(e.target.checked);
                  setPage(1);
                }}
              />{" "}
              Hiển thị đã lưu trữ
            </label>
          )}
          {hasPermission(me, "internal.write") && (
            <Button
              className="communications-add"
              onClick={() => setEditing(null)}
            >
              <Plus size={18} /> Thêm mới
            </Button>
          )}
        </div>
        <div className="communications-table-wrap">
          <table className="communications-table">
            <thead>
              <tr>
                <th>#</th>
                {kind === "policy" ? (
                  <>
                    <th>Nội dung</th>
                    <th>Trạng thái</th>
                  </>
                ) : kind === "announcement" ? (
                  <>
                    <th>Tiêu đề</th>
                    <th>Nội dung</th>
                    <th>Chi nhánh áp dụng</th>
                    <th>Bộ phận áp dụng</th>
                    <th>Nhóm nhân viên</th>
                  </>
                ) : (
                  <>
                    <th>Tiêu đề</th>
                    <th>Chi nhánh áp dụng</th>
                    <th>Bộ phận áp dụng</th>
                    <th>Nhân viên đã xem</th>
                    <th>Trạng thái</th>
                  </>
                )}
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.items.map((item, index) => (
                <tr key={item.id}>
                  <td>{(page - 1) * pageSize + index + 1}</td>
                  <td>
                    <button
                      className="communications-title"
                      onClick={() => {
                        setReadError(null);
                        setReadStale(false);
                        setViewId(item.id);
                      }}
                    >
                      {kind === "policy" ? item.excerpt : item.title}
                    </button>
                  </td>
                  {kind !== "policy" && (
                    <>
                      {kind === "announcement" && (
                        <td className="communications-excerpt">
                          {item.excerpt}
                        </td>
                      )}
                      <td>{me.branch.name}</td>
                      <td>Tất cả bộ phận</td>
                      <td>
                        {kind === "announcement" ? (
                          "Tất cả nhân viên"
                        ) : hasPermission(me, "internal.receipts") ? (
                          <button
                            className="communications-title"
                            onClick={() => {
                              setReceiptId(item.id);
                              setReceiptPage(1);
                            }}
                          >
                            {item.read_count ?? 0}
                          </button>
                        ) : item.acknowledged ? (
                          "Đã xác nhận"
                        ) : (
                          "Chưa xác nhận"
                        )}
                      </td>
                    </>
                  )}
                  {kind !== "announcement" && (
                    <td>
                      <span
                        className={
                          item.archived
                            ? "communications-status archived"
                            : item.active_revision
                              ? "communications-status active"
                              : "communications-status draft"
                        }
                      >
                        {item.archived
                          ? "Đã lưu trữ"
                          : item.active_revision
                            ? "Đang hoạt động"
                            : "Bản nháp"}
                      </span>
                    </td>
                  )}
                  <td>
                    <div className="row-actions">
                      <Button
                        variant="secondary"
                        aria-label={`Đọc ${item.title}`}
                        onClick={() => {
                          setReadError(null);
                          setReadStale(false);
                          setViewId(item.id);
                        }}
                      >
                        <Eye size={16} />
                      </Button>
                      {!item.archived &&
                        hasPermission(me, "internal.write") && (
                          <Button
                            variant="secondary"
                            aria-label={`Sửa ${item.title}`}
                            onClick={() => setEditing(item)}
                          >
                            <Pencil size={16} />
                          </Button>
                        )}
                      {!item.archived &&
                        hasPermission(me, "internal.publish") &&
                        item.latest_revision !== item.active_revision && (
                          <Button
                            variant="secondary"
                            aria-label={`Phát hành ${item.title}`}
                            onClick={() =>
                              setDecision({ item, action: "publish" })
                            }
                          >
                            <Send size={16} />
                          </Button>
                        )}
                      {hasPermission(me, "internal.publish") && (
                        <Button
                          variant="secondary"
                          aria-label={`${item.archived ? "Khôi phục" : "Lưu trữ"} ${item.title}`}
                          onClick={() =>
                            setDecision({ item, action: "archive" })
                          }
                        >
                          <Archive size={16} />
                        </Button>
                      )}
                      {hasPermission(me, "internal.receipts") && (
                        <Button
                          variant="secondary"
                          aria-label={`Tiến độ đọc ${item.title}`}
                          onClick={() => {
                            setReceiptId(item.id);
                            setReceiptPage(1);
                          }}
                        >
                          <Users size={16} />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {query.isLoading ? (
            <Loading variant="list" label="Đang tải nội dung nội bộ…" />
          ) : query.error ? (
            <ErrorBox error={query.error} retry={() => query.refetch()} />
          ) : !query.data?.items.length ? (
            <div className="communications-empty">Chưa có dữ liệu</div>
          ) : null}
        </div>
        <div className="communications-pagination">
          <select
            aria-label="Số nội dung mỗi trang"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / trang
              </option>
            ))}
          </select>
          <span>Tổng {query.data?.total ?? 0}</span>
          <Button
            variant="secondary"
            aria-label="Trang đầu"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(1)}
          >
            «
          </Button>
          <Button
            variant="secondary"
            aria-label="Trang trước"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            ‹
          </Button>
          <span>
            {page} /{" "}
            {Math.max(1, Math.ceil((query.data?.total ?? 0) / pageSize))}
          </span>
          <Button
            variant="secondary"
            aria-label="Trang sau"
            disabled={
              page * pageSize >= (query.data?.total ?? 0) || query.isFetching
            }
            onClick={() => setPage(page + 1)}
          >
            ›
          </Button>
          <Button
            variant="secondary"
            aria-label="Trang cuối"
            disabled={
              page * pageSize >= (query.data?.total ?? 0) || query.isFetching
            }
            onClick={() =>
              setPage(
                Math.max(1, Math.ceil((query.data?.total ?? 0) / pageSize)),
              )
            }
          >
            »
          </Button>
        </div>
      </section>
      <Modal
        className="communications-modal"
        open={editing !== undefined}
        onClose={() => {
          if (!busy) setEditing(undefined);
        }}
        title={editing ? "Tạo phiên bản nội dung mới" : "Tạo nội dung nội bộ"}
        wide
      >
        {editing !== undefined &&
          (editing && detail.isLoading ? (
            <Loading variant="profile" label="Đang tải bản nháp…" />
          ) : editing && detail.error ? (
            <ErrorBox error={detail.error} retry={() => detail.refetch()} />
          ) : editing && !initial ? (
            <ErrorBox
              error={
                new Error(
                  "Phiên bản đã thay đổi. Đóng hộp thoại và tải lại danh sách.",
                )
              }
            />
          ) : (
            <Form
              key={editing ? `${editing.id}:${editing.latest_revision}` : "new"}
              label="Lưu bản nháp nội dung"
              onSubmit={async (data) => {
                setBusy(true);
                try {
                  await api(
                    `/internal-posts${editing ? `/${editing.id}` : ""}`,
                    editing ? "PUT" : "POST",
                    {
                      title: data.get("title"),
                      body: data.get("body"),
                      ...(editing ? { version: editing.version } : { kind }),
                    },
                  );
                  setEditing(undefined);
                  await reload();
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Field label="Tiêu đề nội dung">
                <input
                  name="title"
                  required
                  minLength={2}
                  maxLength={120}
                  defaultValue={initial?.title}
                />
              </Field>
              <Field label="Nội dung nội bộ">
                <textarea
                  name="body"
                  required
                  maxLength={100000}
                  rows={12}
                  defaultValue={initial?.body}
                />
              </Field>
              <p className="muted">
                Bản nháp chưa hiển thị cho nhân viên. Phát hành sau khi bạn đã
                kiểm tra nội dung.
              </p>
            </Form>
          ))}
      </Modal>
      <Modal
        className="communications-modal"
        open={!!decision}
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title={
          decision?.action === "publish"
            ? "Phát hành nội dung"
            : decision?.item.archived
              ? "Khôi phục nội dung"
              : "Lưu trữ nội dung"
        }
      >
        {decision && (
          <Form
            key={`${decision.item.id}:${decision.action}`}
            label="Xác nhận nội dung"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(
                  `/internal-posts/${decision.item.id}/${decision.action}`,
                  "POST",
                  {
                    version: decision.item.version,
                    reason: data.get("reason"),
                  },
                );
                setDecision(null);
                await reload();
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>{decision.item.title}</p>
            <Field label="Lý do xử lý nội dung">
              <textarea name="reason" required minLength={3} maxLength={500} />
            </Field>
            <p className="muted">
              Nếu dữ liệu đã thay đổi, đóng hộp thoại và tải lại danh sách trước
              khi xử lý tiếp.
            </p>
          </Form>
        )}
      </Modal>
      <Modal
        className="communications-modal"
        open={!!viewId}
        onClose={() => {
          if (!busy) setViewId(null);
        }}
        title="Đọc nội dung nội bộ"
        wide
      >
        {detail.isLoading ? (
          <Loading variant="list" label="Đang tải nội dung…" />
        ) : detail.error ? (
          <ErrorBox error={detail.error} retry={() => detail.refetch()} />
        ) : (
          detail.data && (
            <>
              {detail.data.revisions.map((version) => (
                <details
                  key={version.id}
                  open={
                    version.revision ===
                    (hasPermission(me, "internal.read")
                      ? detail.data!.latest_revision
                      : detail.data!.active_revision)
                  }
                >
                  <summary>
                    v{version.revision} ·{" "}
                    {version.published ? "Đã phát hành" : "Bản nháp"} ·{" "}
                    {version.title}
                  </summary>
                  <p className="contract-content">{version.body}</p>
                  {me.employee_id &&
                    !detail.data!.archived &&
                    version.revision === detail.data!.active_revision && (
                      <Button
                        disabled={
                          busy || readStale || detail.data!.acknowledged
                        }
                        onClick={async () => {
                          setBusy(true);
                          setReadError(null);
                          try {
                            await api(
                              `/internal-posts/${detail.data!.id}/read`,
                              "POST",
                              { revision: version.revision },
                            );
                            await reload();
                          } catch (error) {
                            setReadError(error);
                            if (
                              error instanceof ApiError &&
                              [404, 409].includes(error.status)
                            )
                              setReadStale(true);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        {detail.data!.acknowledged
                          ? "Đã xác nhận đã đọc"
                          : `Xác nhận đã đọc v${version.revision}`}
                      </Button>
                    )}
                </details>
              ))}
              {!!readError && (
                <ErrorBox
                  error={readError}
                  retry={async () => {
                    await detail.refetch();
                    setReadStale(false);
                    setReadError(null);
                  }}
                />
              )}
              {hasPermission(me, "internal.read") && (
                <>
                  <h3>Lịch sử xử lý</h3>
                  {detail.data.events.map((event, index) => (
                    <p key={index}>
                      {fullDate(event.created_at)} ·{" "}
                      {eventLabels[event.action] || event.action} v
                      {event.revision} · {event.reason}
                    </p>
                  ))}
                </>
              )}
            </>
          )
        )}
      </Modal>
      <Modal
        className="communications-modal"
        open={!!receiptId}
        onClose={() => setReceiptId(null)}
        title="Tiến độ xác nhận đọc"
      >
        {receipts.isLoading ? (
          <Loading variant="list" label="Đang tải xác nhận đọc…" />
        ) : receipts.error ? (
          <ErrorBox error={receipts.error} retry={() => receipts.refetch()} />
        ) : receipts.data?.revision == null ? (
          <Empty title="Chưa có bản phát hành" />
        ) : (
          <>
            <p>
              Phiên bản {receipts.data.revision} · {receipts.data.read}/
              {receipts.data.total} nhân viên hiện tại đã xác nhận.
            </p>
            {receipts.data.items.map((item) => (
              <p key={item.employee_id}>
                <strong>{item.name}</strong> ·{" "}
                {item.read_at ? fullDate(item.read_at) : "Chưa xác nhận"}
              </p>
            ))}
            {receipts.data.total > 30 && (
              <div className="branch-card-actions list-pagination">
                <Button
                  variant="secondary"
                  disabled={receiptPage === 1 || receipts.isFetching}
                  onClick={() => setReceiptPage(receiptPage - 1)}
                >
                  Trang xác nhận trước
                </Button>
                <span>Trang {receiptPage}</span>
                <Button
                  variant="secondary"
                  disabled={
                    receiptPage * 30 >= receipts.data.total ||
                    receipts.isFetching
                  }
                  onClick={() => setReceiptPage(receiptPage + 1)}
                >
                  Trang xác nhận sau
                </Button>
              </div>
            )}
          </>
        )}
      </Modal>
    </>
  );
}
