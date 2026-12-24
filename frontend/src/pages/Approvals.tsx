import { CalendarField } from "../CalendarField";
import {
  ApprovalStatusFilter,
  approvalStatusLabel,
  isPendingApproval,
  type ApprovalFilterStatus,
} from "../ApprovalStatusFilter";
import { BranchFilter } from "../BranchFilter";
import { ApprovalDetails as Details } from "./ApprovalDetails";
import {
  approvalTitle,
  isServiceRequest,
  completeApproval,
  intervalText,
} from "./approval-detail-utils";
import { AttendanceApprovalFields } from "./AttendanceApprovalFields";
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
import type { Approval, ApprovalInbox } from "../types";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { clock, date, toISO } from "../time";
import { useWorkspace } from "../workspace";

const paths: Record<Approval["kind"], string> = {
  outside: "/mobile/requests",
  rotate: "/mobile/requests",
  advance: "/mobile/requests",
  salary: "/mobile/requests",
  position: "/mobile/requests",
  late: "/mobile/requests",
  cover: "/mobile/requests",
  early: "/mobile/requests",
  leave: "/leave-requests",
  attendance: "/attendance/corrections",
  swap: "/swap-requests",
  profile: "/profile-requests",
  task: "/staff-tasks",
};
const requestSources: Record<Approval["kind"], string> = {
  outside: "Đơn xin ra ngoài trong ca",
  rotate: "Đơn xoay ca",
  advance: "Đơn ứng lương",
  salary: "Đơn điều chỉnh lương",
  position: "Đơn thay đổi chức vụ",
  late: "Đơn xin đi muộn",
  cover: "Đơn nhờ làm thay",
  early: "Đơn xin về sớm",
  leave: "Yêu cầu nghỉ phép",
  attendance: "Đề nghị bổ sung công",
  swap: "Yêu cầu đổi ca",
  profile: "Đề nghị cập nhật hồ sơ",
  task: "Công việc được giao",
};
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
    requestedCategory &&
    categories.some((item) => item.id === requestedCategory)
      ? requestedCategory
      : categories.find((c) => "kind" in c && c.id !== "early")?.id ||
        categories[0]?.id ||
        "none";
  const profileRequest = ["advance", "salary", "position"].includes(category);
  const selectedCategory = categories.find((c) => c.id === category);
  const available = selectedCategory && "kind" in selectedCategory;
  const summary = useApprovalSummary();
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<ApprovalFilterStatus>("pending");
  const [appliedStatus, setAppliedStatus] =
    useState<ApprovalFilterStatus>("pending");
  const [inspected, setInspected] = useState<Approval | null>(null);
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
      appliedStatus,
      page,
      pageSize,
      appliedDates,
    ],
    queryFn: () =>
      api<ApprovalInbox>(
        `/approvals?category=${encodeURIComponent(category)}&status=${appliedStatus}&q=${encodeURIComponent(filter)}&page=${page}&page_size=${pageSize}${appliedDates.from ? `&date_from=${appliedDates.from}` : ""}${appliedDates.to ? `&date_to=${appliedDates.to}` : ""}`,
      ),
    enabled: !!available && !mobile,
    refetchInterval: 15000,
  });
  const rows = available ? query.data?.items || [] : [];
  const pendingRows = rows.filter(isPendingApproval);
  const selectedItems = pendingRows.filter(
    (item) => selected[`${item.kind}:${item.id}`] === item.version,
  );
  const allSelected =
    pendingRows.length > 0 && selectedItems.length === pendingRows.length;
  useEffect(() => {
    setSelected({});
    setBatchResult(null);
  }, [
    category,
    me.branch.id,
    page,
    pageSize,
    filter,
    appliedStatus,
    appliedDates,
  ]);
  const correction = category === "attendance" ? params.get("work") : null;
  const target = useQuery({
    queryKey: ["approvals", "calendar", me.branch.id, correction],
    enabled: !!correction && available,
    staleTime: 0,
    retry: false,
    queryFn: () =>
      api<ApprovalInbox>(
        `/approvals?category=attendance&status=pending&correction_id=${encodeURIComponent(correction!)}`,
      ),
  });
  const [targetMissing, setTargetMissing] = useState(false);
  useEffect(() => {
    if (!correction || target.isFetching || !target.isSuccess) return;
    const item = target.data.items.find(
      (x) =>
        x.id === correction && x.kind === "attendance" && isPendingApproval(x),
    );
    setTargetMissing(!item);
    if (item) {
      setStale(false);
      setDecision({ items: [item], action: "approve" });
    }
    setParams({ category: "attendance" }, { replace: true });
  }, [correction, target.isFetching, target.isSuccess, target.data, setParams]);
  const counts = summary.data?.category_counts || {};
  const total = available ? query.data?.total || 0 : 0;
  const pagesCount = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => {
    if (query.data && page > pagesCount) setPage(pagesCount);
  }, [query.data, page, pagesCount]);
  function selectCategory(id: string) {
    setTargetMissing(false);
    setParams({ category: id });
    setPage(1);
    setFilter("");
    setSearch("");
    setDecision(null);
  }
  const attendanceDecision =
    decision?.items.length === 1 &&
    decision.items[0].kind === "attendance" &&
    decision.action === "approve";
  return (
    <div className={`approval-inbox ${mobile ? "approval-mobile-mode" : ""}`}>
      {correction && target.error && <ErrorBox error={target.error} />}
      {category === "attendance" && targetMissing && (
        <p role="status">
          Yêu cầu đã được xử lý hoặc không thuộc lượt duyệt của bạn.
        </p>
      )}
      {mobile && (
        <OwnerApprovalsMobile
          onInspect={setInspected}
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
            setAppliedStatus(status);
            setAppliedDates(dates);
            setAdvanced(false);
            setPage(1);
          }}
        >
          <label>
            <span className="sr-only">Chi nhánh hiện tại</span>
            <BranchFilter label="Chi nhánh hiện tại" />
          </label>
          <ApprovalStatusFilter
            value={status}
            onChange={setStatus}
            disabled={!available}
          />
          <input
            aria-label="Tìm nhân viên"
            placeholder="Tìm nhân viên"
            maxLength={120}
            disabled={!available}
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
              disabled={!available}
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
                  <CalendarField
                    type="date"
                    value={dates.from}
                    max={dates.to || undefined}
                    onChange={(e) =>
                      setDates({ ...dates, from: e.target.value })
                    }
                  />
                </Field>
                <Field label="Đến ngày">
                  <CalendarField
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
          <Button
            className="approval-filter-submit"
            type="submit"
            disabled={!available}
          >
            Lọc
          </Button>
          <Button
            variant="secondary"
            className="approval-filter-reset"
            aria-label="Đặt lại và tải lại yêu cầu"
            onClick={() => {
              setSearch("");
              setFilter("");
              setStatus("pending");
              setAppliedStatus("pending");
              setDates({ from: "", to: "" });
              setAppliedDates({ from: "", to: "" });
              setAdvanced(false);
              setPage(1);
              void client.invalidateQueries({
                queryKey: ["approvals", "inbox", me.branch.id, category],
              });
              void summary.refetch();
            }}
          >
            <RefreshCw size={17} />
          </Button>
        </form>
        {!available && (
          <div className="approval-unavailable">
            <h2>{selectedCategory?.label || "Loại yêu cầu"}</h2>
            <p>Mục này chưa có luồng duyệt trong danh sách tập trung.</p>
            <Link
              to={
                category === "new_employee"
                  ? "/employees/invitations"
                  : category === "device"
                    ? "/attendance"
                    : category === "wifi"
                      ? "/settings/wifi"
                      : "/employee/requests"
              }
            >
              Mở trang nghiệp vụ để kiểm tra ›
            </Link>
          </div>
        )}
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
              aria-label="Danh sách yêu cầu"
            >
              <table>
                <thead>
                  <tr>
                    <th className="approval-select-cell">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả yêu cầu trên trang"
                        checked={allSelected}
                        disabled={!pendingRows.length}
                        ref={(el) => {
                          if (el)
                            el.indeterminate =
                              selectedItems.length > 0 && !allSelected;
                        }}
                        onChange={(e) =>
                          setSelected(
                            e.target.checked
                              ? Object.fromEntries(
                                  pendingRows.map((item) => [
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
                    <th className="approval-employee-sticky">
                      {category === "leave_day"
                        ? "Nhân viên yêu cầu"
                        : category === "swap"
                          ? "Nhân viên yêu cầu"
                          : "Nhân viên"}
                    </th>
                    {category === "swap" && <th>Nhân viên được đổi</th>}
                    <th>
                      {category === "leave_day"
                        ? "Loại ngày nghỉ"
                        : category === "swap"
                          ? "Ca hiện tại · nhân viên yêu cầu"
                          : profileRequest ? "Nội dung đề nghị" : "Ngày làm việc & ca"}
                    </th>
                    <th>
                      {category === "leave_day"
                        ? "Thời gian nghỉ"
                        : category === "swap"
                          ? "Ca hiện tại · nhân viên được đổi"
                          : profileRequest ? "Thời gian gửi" : category === "rotate" ? "Ngày xoay ca" : category === "cover" ? "Ngày làm thay" : "Thời gian xin"}
                    </th>
                    {category === "swap" && (
                      <>
                        <th>Ca sau đổi · nhân viên yêu cầu</th>
                        <th>Ca sau đổi · nhân viên được đổi</th>
                      </>
                    )}
                    <th>
                      {category.startsWith("leave") || category === "maternity"
                        ? "Nội dung xin nghỉ"
                        : "Lý do / Ghi chú"}
                    </th>
                    {category !== "leave_day" && (
                      <>
                        <th>Nguồn</th>
                      </>
                    )}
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
                        {isPendingApproval(item) && (
                          <input
                            type="checkbox"
                            aria-label={`Chọn yêu cầu của ${item.name}`}
                            checked={
                              selected[`${item.kind}:${item.id}`] ===
                              item.version
                            }
                            onChange={(e) =>
                              setSelected((current) => {
                                const next = { ...current };
                                if (e.target.checked)
                                  next[`${item.kind}:${item.id}`] =
                                    item.version;
                                else delete next[`${item.kind}:${item.id}`];
                                return next;
                              })
                            }
                          />
                        )}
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
                          {category !== "swap" && item.recipient_name
                            ? ` ↔ ${item.recipient_name}`
                            : ""}
                        </span>
                      </td>
                      {category === "swap" && (
                        <td>{item.recipient_name || "Thiếu người nhận"}</td>
                      )}
                      <td>
                        <span className="approval-cell-text" title={item.label}>
                          {item.label}
                        </span>
                        {category !== "leave_day" && category !== "cover" && category !== "rotate" && !profileRequest && (
                          <small className="approval-date">
                            {date(item.start_at, {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })}
                          </small>
                        )}
                      </td>
                      <td className="approval-time">
                        {item.kind === "swap" ? (
                          item.target_start_at && item.target_end_at ? (
                            <>
                              {item.target_label}
                              <small>
                                {intervalText(
                                  item.target_start_at,
                                  item.target_end_at,
                                )}
                              </small>
                            </>
                          ) : (
                            "Thiếu ca được đổi"
                          )
                        ) : profileRequest ? (
                          <>{date(item.created_at, { dateStyle: "short" })} · {clock(item.created_at)}</>
                        ) : item.kind === "cover" || item.kind === "rotate" ? (
                          date(item.start_at)
                        ) : item.kind === "early" || item.kind === "late" ? (
                          clock(item.start_at)
                        ) : (
                          intervalText(item.start_at, item.end_at)
                        )}
                      </td>
                      {category === "swap" && (
                        <>
                          <td>
                            {item.target_label}
                            <small>
                              {item.target_start_at && item.target_end_at
                                ? intervalText(
                                    item.target_start_at,
                                    item.target_end_at,
                                  )
                                : "Thiếu dữ liệu"}
                            </small>
                          </td>
                          <td>
                            {item.label}
                            <small>
                              {intervalText(item.start_at, item.end_at)}
                            </small>
                          </td>
                        </>
                      )}
                      <td>
                        <span
                          className="approval-reason"
                          title={item.reason || undefined}
                        >
                          {item.reason || "—"}
                        </span>
                      </td>
                      {category !== "leave_day" && (
                        <>
                          <td className="approval-source">
                            {requestSources[item.kind]}
                          </td>
                        </>
                      )}
                      <td
                        className={
                          isPendingApproval(item)
                            ? "approval-pending-status"
                            : undefined
                        }
                      >
                        {approvalStatusLabel(item)}
                      </td>
                      <td className="approval-actions-sticky">
                        {isPendingApproval(item) ? (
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
                                setDecision({
                                  items: [item],
                                  action: "approve",
                                });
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
                                setDecision({
                                  items: [item],
                                  action: "reject",
                                });
                              }}
                            >
                              <X
                                size={17}
                                strokeWidth={2.5}
                                aria-hidden="true"
                              />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="secondary"
                            onClick={() => setInspected(item)}
                          >
                            Xem
                          </Button>
                        )}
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
        open={!!inspected}
        onClose={() => setInspected(null)}
        title={"Chi tiết yêu cầu"}
        description={inspected ? approvalStatusLabel(inspected) : null}
      >
        {inspected && <Details item={inspected} />}
      </Modal>
      <Modal
        open={!!decision}
        className={`approval-decision-modal ${decision?.action === "reject" ? "is-reject" : ""} ${attendanceDecision ? "attendance-approval-modal" : ""}`}
        wide
        onClose={() => {
          if (!busy) setDecision(null);
        }}
        title={
          decision?.items.length === 1
            ? approvalTitle(decision.items[0], decision.action)
            : decision?.action === "approve"
              ? "Duyệt các yêu cầu đã chọn"
              : "Từ chối các yêu cầu đã chọn"
        }
        description={null}
      >
        {decision && (
          <Form
            key={`${decision.items.map((item) => `${item.kind}:${item.id}`).join(",")}:${decision.action}`}
            label={
              attendanceDecision
                ? "Lưu"
                : decision.action === "approve"
                  ? "Xác nhận duyệt"
                  : decision.items[0]?.kind === "task"
                    ? "Trả lại"
                    : "Xác nhận từ chối"
            }
            footer={
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => setDecision(null)}
              >
                Quay lại
              </Button>
            }
            disabled={
              stale ||
              decision.items.some(
                (item) =>
                  !completeApproval(item) || item.workflow?.can_act === false,
              ) ||
              (decision.action === "approve" &&
                decision.items.some(
                  (item) => item.kind === "profile" || item.kind === "task",
                ))
            }
            onSubmit={async (data) => {
              if (
                decision.items.some(
                  (item) =>
                    !completeApproval(item) || item.workflow?.can_act === false,
                )
              )
                throw new Error(
                  "Yêu cầu thiếu dữ liệu hoặc không thuộc bước duyệt của bạn. Tải lại để kiểm tra.",
                );
              if (
                decision.action === "approve" &&
                decision.items.some(
                  (item) => item.kind === "profile" || item.kind === "task",
                )
              )
                throw new Error(
                  "Mở trang nghiệp vụ để kiểm tra chi tiết trước khi duyệt.",
                );
              const note = String(data.get("reason") || "").trim();
              if (decision.items.some((item) => item.kind !== "swap") && !note)
                throw new Error("Nhập ghi chú quyết định.");
              if (
                decision.items.some(isServiceRequest) &&
                (note.length < 10 || note.length > 1000)
              )
                throw new Error(
                  "Ghi chú quyết định cần từ 10 đến 1.000 ký tự.",
                );
              setBusy(true);
              const failures: Approval[] = [];
              const errors: string[] = [];
              let succeeded = 0;
              try {
                for (const item of decision.items) {
                  try {
                    const endpoint =
                      isServiceRequest(item)
                        ? "decision"
                        : item.kind === "task" && decision.action === "reject"
                          ? "return"
                          : decision.action;
                    await api(
                      `${paths[item.kind]}/${item.id}/${endpoint}`,
                      "POST",
                      item.kind === "swap"
                        ? { version: item.version }
                        : {
                            version: item.version,
                            reason: note,
                            ...(isServiceRequest(item)
                              ? { action: decision.action }
                              : {}),
                            ...(item.kind === "attendance" &&
                            decision.action === "approve" &&
                            data.get("overtime") === "on"
                              ? {
                                  overtime: {
                                    pay_type: "percentage",
                                    percent: Number(
                                      data.get("overtime_percent"),
                                    ),
                                    taxable:
                                      data.get("overtime_taxable") === "on",
                                  },
                                }
                              : {}),
                            ...(item.kind === "attendance" &&
                            data.get("convert_hours") === "on"
                              ? {
                                  approved_start_at: toISO(
                                    String(data.get("approved_start_at")),
                                  ),
                                  approved_end_at: toISO(
                                    String(data.get("approved_end_at")),
                                  ),
                                }
                              : {}),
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
            {decision.items.some(
              (item) =>
                !completeApproval(item) || item.workflow?.can_act === false,
            ) && (
              <p role="alert" className="approval-impact">
                Chưa đủ dữ liệu hoặc không thuộc bước duyệt của bạn. Tải lại
                danh sách trước khi quyết định.
              </p>
            )}
            {decision.action === "approve" &&
              decision.items.some(
                (item) => item.kind === "profile" || item.kind === "task",
              ) && (
                <p role="status" className="approval-impact">
                  Mở trang nghiệp vụ từ liên kết bên dưới để đối chiếu đầy đủ
                  trước khi duyệt.
                </p>
              )}
            {decision.items.length === 1 && (
              <WorkflowBadge workflow={decision.items[0].workflow} />
            )}
            {decision.items.length === 1 ? (
              attendanceDecision ? (
                <AttendanceApprovalFields item={decision.items[0]} />
              ) : (
                <Details item={decision.items[0]} />
              )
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
            {!attendanceDecision &&
              decision.items.some((item) => item.kind !== "swap") && (
                <Field label="Ghi chú quyết định *">
                  <textarea
                    name="reason"
                    required
                    placeholder={
                      decision.action === "approve"
                        ? "Ghi nhận kết quả đối chiếu"
                        : "Nêu lý do từ chối hoặc yêu cầu bổ sung"
                    }
                  />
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
