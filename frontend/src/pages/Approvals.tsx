import { OwnerApprovalsMobile } from "./OwnerApprovalsMobile";
import { PageNavigation } from "../PageNavigation";
import { WorkflowBadge } from "../ApprovalWorkflows";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Check, X, MoreHorizontal, RefreshCw } from "lucide-react";
import {
  useApprovalSummary,
  visibleApprovalCategories,
} from "../approval-categories";
import "./approvals-inbox.css";
import { api, ApiError } from "../api";
import type { Approval, ApprovalInbox, ApprovalKind } from "../types";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { clock, date } from "../time";
import { useWorkspace } from "../workspace";

const paths: Record<ApprovalKind, string> = {
  leave: "/leave-requests",
  attendance: "/attendance/corrections",
  swap: "/swap-requests",
  profile: "/profile-requests",
  task: "/staff-tasks",
};
const requestSources: Record<ApprovalKind, string> = {
  leave: "Yêu cầu nghỉ phép",
  attendance: "Đề nghị bổ sung công",
  swap: "Yêu cầu đổi ca",
  profile: "Đề nghị cập nhật hồ sơ",
  task: "Công việc được giao",
};
function Details({ item }: { item: Approval }) {
  if (item.kind === "profile" || item.kind === "task")
    return (
      <>
        <p>
          <strong>{item.name}</strong> · {item.label}
        </p>
        <p>
          {item.kind === "task" ? "Hạn hoàn thành" : "Gửi đề nghị"}:{" "}
          <strong>
            {date(item.end_at)} {clock(item.end_at)}
          </strong>
        </p>
        <p>
          Lý do: <strong>{item.reason}</strong>
        </p>
        {item.kind === "profile" && (
          <Link to="/profiles">Xem các giá trị đề nghị trong hồ sơ</Link>
        )}
      </>
    );
  return (
    <>
      <p>
        <strong>
          {item.name}
          {item.recipient_name ? ` ↔ ${item.recipient_name}` : ""}
        </strong>
      </p>
      <p>
        {item.label} ·{" "}
        <strong>
          {date(item.start_at)} {clock(item.start_at)} → {date(item.end_at)}{" "}
          {clock(item.end_at)}
        </strong>
      </p>
      {item.target_start_at && item.target_end_at && (
        <p>
          {item.target_label} ·{" "}
          <strong>
            {date(item.target_start_at)} {clock(item.target_start_at)} →{" "}
            {date(item.target_end_at)} {clock(item.target_end_at)}
          </strong>
        </p>
      )}
      <p>
        Lý do: <strong>{item.reason}</strong>
      </p>
    </>
  );
}

export function ApprovalsPage() {
  const { me } = useWorkspace();
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 700px)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const change = () => setMobile(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  const categories = visibleApprovalCategories(me);
  const [params, setParams] = useSearchParams();
  const requestedCategory = params.get("category");
  const category =
    requestedCategory && requestedCategory !== "all"
      ? requestedCategory
      : categories.find((c) => "kind" in c)?.id || categories[0]?.id || "none";
  const selectedCategory = categories.find((c) => c.id === category);
  const available = selectedCategory && "kind" in selectedCategory;
  const summary = useApprovalSummary();
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [dates, setDates] = useState({ from: "", to: "" });
  const [appliedDates, setAppliedDates] = useState({ from: "", to: "" });
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [decision, setDecision] = useState<{
    items: Approval[];
    action: "approve" | "reject";
  } | null>(null);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [batchResult, setBatchResult] = useState<{
    succeeded: number;
    errors: string[];
  } | null>(null);
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setPage(1);
    setDecision(null);
  }, [category, me.branch.id]);
  const query = useQuery({
    queryKey: [
      "approvals",
      "inbox",
      me.branch.id,
      category,
      filter,
      page,
      pageSize,
      appliedDates,
    ],
    queryFn: () =>
      api<ApprovalInbox>(
        `/approvals?category=${encodeURIComponent(category)}&q=${encodeURIComponent(filter)}&page=${page}&page_size=${pageSize}${appliedDates.from ? `&date_from=${appliedDates.from}` : ""}${appliedDates.to ? `&date_to=${appliedDates.to}` : ""}`,
      ),
    enabled: !!available,
    refetchInterval: 15000,
  });
  const rows = available ? query.data?.items || [] : [];
  const selectedItems = rows.filter(
    (item) => selected[`${item.kind}:${item.id}`] === item.version,
  );
  const allSelected = rows.length > 0 && selectedItems.length === rows.length;
  useEffect(() => {
    setSelected({});
    setBatchResult(null);
  }, [category, me.branch.id, page, pageSize, filter, appliedDates]);
  const counts = summary.data?.category_counts || {};
  const total = available ? query.data?.total || 0 : 0;
  const pagesCount = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => {
    if (query.data && page > pagesCount) setPage(pagesCount);
  }, [query.data, page, pagesCount]);
  function selectCategory(id: string) {
    setParams({ category: id });
    setPage(1);
    setFilter("");
    setSearch("");
    setDecision(null);
  }
  return (
    <div className={`approval-inbox ${mobile ? "approval-mobile-mode" : ""}`}>
      {mobile && (
        <OwnerApprovalsMobile
          onDecision={(item, action) => {
            setStale(false);
            setDecision({ items: [item], action });
          }}
        />
      )}
      <aside
        className="approval-categories"
        aria-label="Loại yêu cầu cần duyệt"
      >
        <h1>Yêu cầu chờ duyệt</h1>
        {categories.map((c) => (
          <button
            key={c.id}
            className={category === c.id ? "selected" : ""}
            aria-current={category === c.id ? "page" : undefined}
            onClick={() => selectCategory(c.id)}
          >
            <span>{c.label}</span>
            {(counts[c.id] || 0) > 0 && (
              <span
                className="approval-dot"
                aria-label={`${counts[c.id]} yêu cầu chờ duyệt`}
              >
                {counts[c.id]}
              </span>
            )}
          </button>
        ))}
      </aside>
      <section
        className="approval-content"
        aria-label={selectedCategory?.label || "Tất cả yêu cầu"}
      >
        <form
          className="approval-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter(search.trim());
            setAppliedDates(dates);
            setAdvanced(false);
            setPage(1);
          }}
        >
          <label>
            <span className="sr-only">Chi nhánh hiện tại</span>
            <select value={me.branch.id} onChange={() => {}}>
              <option value={me.branch.id}>{me.branch.name}</option>
            </select>
          </label>
          <select
            className="approval-status"
            aria-label="Trạng thái yêu cầu"
            value="pending"
            onChange={() => {}}
          >
            <option value="pending">Chưa duyệt</option>
          </select>
          <input
            aria-label="Tìm nhân viên"
            placeholder="Tìm nhân viên"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="approval-more-wrapper">
            <Button
              className="approval-more"
              variant="secondary"
              aria-label="Bộ lọc nâng cao"
              aria-expanded={advanced}
              aria-controls="approval-advanced-filters"
              onClick={() => setAdvanced(!advanced)}
            >
              <MoreHorizontal size={20} />
              {(appliedDates.from || appliedDates.to) && (
                <span className="approval-filter-count">1</span>
              )}
            </Button>
            {advanced && (
              <div
                id="approval-advanced-filters"
                className="approval-advanced-filters"
              >
                <strong>Thời gian gửi yêu cầu</strong>
                <Field label="Từ ngày">
                  <input
                    type="date"
                    value={dates.from}
                    max={dates.to || undefined}
                    onChange={(e) =>
                      setDates({ ...dates, from: e.target.value })
                    }
                  />
                </Field>
                <Field label="Đến ngày">
                  <input
                    type="date"
                    value={dates.to}
                    min={dates.from || undefined}
                    onChange={(e) => setDates({ ...dates, to: e.target.value })}
                  />
                </Field>
                <small>Theo giờ Việt Nam. Bấm Lọc để áp dụng.</small>
              </div>
            )}
          </div>
          <Button className="approval-filter-submit" type="submit">
            Lọc
          </Button>
          <Button
            variant="secondary"
            className="approval-filter-reset"
            aria-label="Đặt lại và tải lại yêu cầu"
            onClick={() => {
              setSearch("");
              setFilter("");
              setDates({ from: "", to: "" });
              setAppliedDates({ from: "", to: "" });
              setAdvanced(false);
              setPage(1);
              if (available) void query.refetch();
              void summary.refetch();
            }}
          >
            <RefreshCw size={17} />
          </Button>
        </form>
        {summary.error && (
          <ErrorBox error={summary.error} retry={() => summary.refetch()} />
        )}
        {available && query.isLoading ? (
          <Loading variant="table" label="Đang tải yêu cầu…" />
        ) : available && query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : (
          <>
            <div
              className="approval-table-scroll"
              tabIndex={0}
              aria-label="Danh sách yêu cầu chờ duyệt"
            >
              <table>
                <thead>
                  <tr>
                    <th className="approval-select-cell">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả yêu cầu trên trang"
                        checked={allSelected}
                        disabled={!rows.length}
                        ref={(el) => {
                          if (el)
                            el.indeterminate =
                              selectedItems.length > 0 && !allSelected;
                        }}
                        onChange={(e) =>
                          setSelected(
                            e.target.checked
                              ? Object.fromEntries(
                                  rows.map((item) => [
                                    `${item.kind}:${item.id}`,
                                    item.version,
                                  ]),
                                )
                              : {},
                          )
                        }
                      />
                    </th>
                    <th className="approval-number-sticky">#</th>
                    <th className="approval-employee-sticky">Nhân viên</th>
                    <th>Ngày làm việc & ca / Nội dung</th>
                    <th>Thời gian xin</th>
                    <th>Lý do / Ghi chú (kèm ảnh nếu có)</th>
                    <th>Nguồn</th>
                    <th>Trạng thái</th>
                    <th className="approval-actions-sticky">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data?.items.map((item, i) => (
                    <tr
                      key={`${item.kind}:${item.id}`}
                      className={
                        selected[`${item.kind}:${item.id}`] === item.version
                          ? "approval-selected"
                          : undefined
                      }
                    >
                      <td className="approval-select-cell">
                        <input
                          type="checkbox"
                          aria-label={`Chọn yêu cầu của ${item.name}`}
                          checked={
                            selected[`${item.kind}:${item.id}`] === item.version
                          }
                          onChange={(e) =>
                            setSelected((current) => {
                              const next = { ...current };
                              if (e.target.checked)
                                next[`${item.kind}:${item.id}`] = item.version;
                              else delete next[`${item.kind}:${item.id}`];
                              return next;
                            })
                          }
                        />
                      </td>
                      <td className="approval-number-sticky">
                        {(page - 1) * pageSize + i + 1}
                      </td>
                      <td className="approval-employee-sticky">
                        <span
                          className="approval-cell-text"
                          title={
                            item.recipient_name
                              ? `${item.name} ↔ ${item.recipient_name}`
                              : item.name
                          }
                        >
                          {item.name}
                          {item.recipient_name
                            ? ` ↔ ${item.recipient_name}`
                            : ""}
                        </span>
                      </td>
                      <td>
                        <span className="approval-cell-text" title={item.label}>
                          {item.label}
                        </span>
                        <small className="approval-date">
                          {date(item.start_at, {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })}
                        </small>
                      </td>
                      <td className="approval-time">
                        {clock(item.start_at)} –{" "}
                        {item.kind === "profile" ? "—" : clock(item.end_at)}
                        {item.kind !== "profile" &&
                          item.start_at.slice(0, 10) !==
                            item.end_at.slice(0, 10) && (
                            <span title="Ngày kết thúc">
                              {" "}
                              ({date(item.end_at)})
                            </span>
                          )}
                      </td>
                      <td>
                        <span
                          className="approval-reason"
                          title={item.reason || undefined}
                        >
                          {item.reason || "—"}
                        </span>
                      </td>
                      <td className="approval-source">
                        {requestSources[item.kind]}
                      </td>
                      <td className="approval-pending-status">Chưa duyệt</td>
                      <td className="approval-actions-sticky">
                        <div className="approval-row-actions">
                          <Button
                            className="approval-approve"
                            aria-label={
                              item.workflow
                                ? `Duyệt bước ${item.workflow.step}/${item.workflow.total}`
                                : "Duyệt"
                            }
                            title="Duyệt yêu cầu"
                            onClick={() => {
                              setStale(false);
                              setDecision({ items: [item], action: "approve" });
                            }}
                          >
                            <Check
                              size={17}
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                          </Button>
                          <Button
                            className="approval-reject"
                            aria-label={
                              item.kind === "task" ? "Trả lại" : "Từ chối"
                            }
                            title={
                              item.kind === "task"
                                ? "Trả lại yêu cầu"
                                : "Từ chối yêu cầu"
                            }
                            variant="secondary"
                            onClick={() => {
                              setStale(false);
                              setDecision({ items: [item], action: "reject" });
                            }}
                          >
                            <X size={17} strokeWidth={2.5} aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && (
                <div className="approval-empty">
                  {page > 1
                    ? "Không còn yêu cầu ở trang này"
                    : "Chưa có dữ liệu"}
                </div>
              )}
            </div>
            {batchResult && (
              <div className="approval-batch-result" role="status">
                Đã xử lý {batchResult.succeeded} yêu cầu.
                {batchResult.errors.length > 0 && (
                  <>
                    <p>{batchResult.errors.length} yêu cầu chưa xử lý:</p>
                    <ul>
                      {batchResult.errors.map((message, i) => (
                        <li key={i}>{message}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            {selectedItems.length > 0 && (
              <div
                className="approval-bulk-bar"
                role="region"
                aria-label="Thao tác với yêu cầu đã chọn"
              >
                <span aria-live="polite">
                  {selectedItems.length} yêu cầu được chọn
                </span>
                <Button
                  variant="secondary"
                  aria-label="Bỏ chọn tất cả"
                  onClick={() => setSelected({})}
                >
                  <X size={18} />
                </Button>
                <Button
                  className="approval-approve"
                  onClick={() => {
                    setStale(false);
                    setDecision({ items: selectedItems, action: "approve" });
                  }}
                >
                  <Check size={19} /> Duyệt
                </Button>
                <Button
                  className="approval-reject"
                  onClick={() => {
                    setStale(false);
                    setDecision({ items: selectedItems, action: "reject" });
                  }}
                >
                  <X size={19} /> Từ chối
                </Button>
              </div>
            )}
            <footer className="approval-pagination list-pagination">
              <div className="page-size-summary">
                <select
                  aria-label="Số yêu cầu mỗi trang"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {[10, 20, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n} / trang
                    </option>
                  ))}
                </select>
                <span role="status">Tổng {total}</span>
              </div>
              <PageNavigation
                page={page}
                pages={pagesCount}
                onChange={setPage}
              />
            </footer>
          </>
        )}
      </section>
      <Modal
        open={!!decision}
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title={
          decision?.action === "approve" ? "Duyệt yêu cầu" : "Từ chối yêu cầu"
        }
        description="Hệ thống kiểm tra lại quyền, trạng thái và dữ liệu trước khi ghi quyết định."
      >
        {decision && (
          <Form
            key={`${decision.items.map((item) => `${item.kind}:${item.id}`).join(",")}:${decision.action}`}
            label="Xác nhận quyết định"
            disabled={stale}
            onSubmit={async (data) => {
              setBusy(true);
              const failures: Approval[] = [];
              const errors: string[] = [];
              let succeeded = 0;
              try {
                for (const item of decision.items) {
                  try {
                    await api(
                      `${paths[item.kind]}/${item.id}/${item.kind === "task" && decision.action === "reject" ? "return" : decision.action}`,
                      "POST",
                      item.kind === "swap"
                        ? { version: item.version }
                        : {
                            version: item.version,
                            reason: String(data.get("reason")),
                          },
                    );
                    succeeded++;
                  } catch (error) {
                    if (decision.items.length === 1) {
                      if (error instanceof ApiError && error.status === 409)
                        setStale(true);
                      throw error;
                    }
                    failures.push(item);
                    errors.push(
                      `${item.name}: ${error instanceof Error ? error.message : "Không xử lý được yêu cầu."}`,
                    );
                  }
                }
                setSelected(
                  Object.fromEntries(
                    failures.map((item) => [
                      `${item.kind}:${item.id}`,
                      item.version,
                    ]),
                  ),
                );
                setBatchResult(
                  decision.items.length > 1 ? { succeeded, errors } : null,
                );
              } finally {
                setBusy(false);
                await client.invalidateQueries();
              }
              setDecision(null);
              await client.invalidateQueries();
            }}
          >
            {decision.items.length === 1 && (
              <WorkflowBadge workflow={decision.items[0].workflow} />
            )}
            {decision.items.length === 1 ? (
              <Details item={decision.items[0]} />
            ) : (
              <>
                <p>
                  <strong>
                    {decision.items.length} yêu cầu sẽ được{" "}
                    {decision.action === "approve" ? "duyệt" : "từ chối"}.
                  </strong>
                </p>
                <ul className="approval-confirm-list">
                  {decision.items.map((item) => (
                    <li key={`${item.kind}:${item.id}`}>
                      <Details item={item} />
                    </li>
                  ))}
                </ul>
                <p>
                  Mỗi yêu cầu được kiểm tra riêng. Yêu cầu lỗi sẽ được giữ lại
                  để kiểm tra; các yêu cầu đã xử lý sẽ không gửi lại.
                </p>
              </>
            )}
            {decision.items.some((item) => item.kind !== "swap") && (
              <Field label="Lý do quyết định">
                <textarea name="reason" required />
              </Field>
            )}
            {stale && (
              <div role="alert">
                <p>
                  Yêu cầu hoặc dữ liệu liên quan đã thay đổi. Tải lại danh sách
                  và kiểm tra trước khi xử lý lại.
                </p>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    await query.refetch();
                    setDecision(null);
                  }}
                >
                  Tải lại danh sách
                </Button>
              </div>
            )}
          </Form>
        )}
      </Modal>
    </div>
  );
}
