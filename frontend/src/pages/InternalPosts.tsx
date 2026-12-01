import "./reports-internal.css";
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

const fullDate = (value: string) =>
  `${date(value, { day: "2-digit", month: "2-digit", year: "numeric" })} ${clock(value)}`;
const eventLabels: Record<string, string> = {
  draft: "Tạo nháp",
  revise: "Tạo phiên bản",
  publish: "Phát hành",
  archive: "Lưu trữ",
  restore: "Khôi phục",
};

export function InternalPostsPage({ kind }: { kind: "bulletin" | "policy" }) {
  const { me } = useWorkspace();
  const client = useQueryClient();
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
    queryKey: ["internal-posts", kind, search, page, archived],
    queryFn: () =>
      api<{ items: InternalPostSummary[]; total: number }>(
        `/internal-posts?kind=${kind}&q=${encodeURIComponent(search)}&page=${page}&include_archived=${archived}`,
      ),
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
      <PageHeading
        eyebrow="TRUYỀN THÔNG NỘI BỘ"
        title={kind === "policy" ? "Nội quy & xác nhận đọc" : "Bản tin nội bộ"}
        description={
          kind === "policy"
            ? "Đọc đúng phiên bản nội quy đang phát hành và xác nhận đã đọc. Phiên bản mới cần xác nhận lại."
            : "Thông tin vận hành của cơ sở, được phát hành và lưu lịch sử theo phiên bản."
        }
        action={
          hasPermission(me, "internal.write") ? (
            <Button onClick={() => setEditing(null)}>Tạo nội dung</Button>
          ) : undefined
        }
      />
      <section className="panel padded">
        <div className="table-toolbar employee-filters">
          <Field label="Tìm nội dung nội bộ">
            <input
              value={draftSearch}
              placeholder="Tìm theo tiêu đề hoặc nội dung…"
              onChange={(e) => setDraftSearch(e.target.value)}
            />
          </Field>
          <Button
            onClick={() => {
              setSearch(draftSearch);
              setPage(1);
            }}
          >
            Lọc nội dung
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setSearch("");
              setDraftSearch("");
              setArchived(false);
              setPage(1);
            }}
          >
            Đặt lại bộ lọc
          </Button>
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
          <Button
            variant="secondary"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            Tải lại nội dung
          </Button>
        </div>
      </section>
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải nội dung nội bộ…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Empty
          title="Chưa có nội dung phù hợp"
          description={
            hasPermission(me, "internal.read")
              ? "Tạo nội dung mới hoặc thay đổi bộ lọc."
              : "Nội dung được quản lý phát hành cho cơ sở sẽ xuất hiện tại đây."
          }
        />
      ) : (
        <section className="panel internal-results">
          <div className="internal-results-heading">
            <h2>
              {kind === "policy" ? "Danh sách nội quy" : "Danh sách bản tin"}
            </h2>
            <span>{query.data.total} nội dung</span>
          </div>
          <div className="internal-content-list">
            {query.data.items.map((item) => (
              <article className="internal-content-row" key={item.id}>
                <div className="section-heading">
                  <h2>{item.title}</h2>
                  <Badge
                    tone={
                      item.archived
                        ? ""
                        : item.active_revision
                          ? "green"
                          : "amber"
                    }
                  >
                    {item.archived
                      ? "Đã lưu trữ"
                      : item.active_revision
                        ? `Đã phát hành v${item.active_revision}`
                        : "Bản nháp"}
                  </Badge>
                </div>
                <p className="recruitment-copy">{item.excerpt}</p>
                {hasPermission(me, "internal.read") &&
                  item.latest_revision !== item.active_revision && (
                    <p className="muted">
                      Nháp v{item.latest_revision} chưa phát hành.
                    </p>
                  )}
                {me.employee_id && item.active_revision && (
                  <p>
                    {item.acknowledged
                      ? `Đã xác nhận đọc v${item.active_revision}`
                      : `Chưa xác nhận đọc v${item.active_revision}`}
                  </p>
                )}
                <div className="branch-card-actions">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setReadError(null);
                      setReadStale(false);
                      setViewId(item.id);
                    }}
                  >
                    Đọc nội dung
                  </Button>
                  {hasPermission(me, "internal.read") && (
                    <>
                      {!item.archived &&
                        hasPermission(me, "internal.write") && (
                          <Button
                            variant="secondary"
                            onClick={() => setEditing(item)}
                          >
                            Sửa nội dung
                          </Button>
                        )}
                      {!item.archived &&
                        hasPermission(me, "internal.publish") &&
                        item.latest_revision !== item.active_revision && (
                          <Button
                            onClick={() =>
                              setDecision({ item, action: "publish" })
                            }
                          >
                            Phát hành nội dung
                          </Button>
                        )}
                      {hasPermission(me, "internal.publish") && (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            setDecision({ item, action: "archive" })
                          }
                        >
                          {item.archived
                            ? "Khôi phục nội dung"
                            : "Lưu trữ nội dung"}
                        </Button>
                      )}
                      {hasPermission(me, "internal.receipts") && (
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setReceiptId(item.id);
                            setReceiptPage(1);
                          }}
                        >
                          Tiến độ xác nhận đọc
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {query.data && query.data.total > 30 && (
        <div className="pagination list-pagination">
          <Button
            variant="secondary"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <span>
            Trang {page} / {Math.ceil(query.data.total / 30)}
          </span>
          <Button
            variant="secondary"
            disabled={page * 30 >= query.data.total || query.isFetching}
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
