import { CalendarField } from "../CalendarField";
import {
  ApprovalStatusFilter,
  approvalFilterLabel,
  approvalStatusLabel,
  isPendingApproval,
  type ApprovalFilterStatus,
} from "../ApprovalStatusFilter";
import { BranchFilter } from "../BranchFilter";
import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Home,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ChevronRight,
  Clock3,
  Fingerprint,
  CalendarDays,
  UserRound,
  ArrowLeftRight,
  ClipboardCheck,
} from "lucide-react";
import { api } from "../api";
import {
  useApprovalSummary,
  visibleApprovalCategories,
} from "../approval-categories";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox, Field, Loading, Modal } from "../components";
import type { Approval, ApprovalInbox } from "../types";
import { date, clock } from "../time";
import { PageNavigation } from "../PageNavigation";

const icons = {
  outside: Clock3,
  rotate: ArrowLeftRight,
  advance: ClipboardCheck,
  salary: ClipboardCheck,
  position: UserRound,
  early: Clock3,
  late: Clock3,
  cover: UserRound,
  attendance: Fingerprint,
  leave: CalendarDays,
  swap: ArrowLeftRight,
  profile: UserRound,
  task: ClipboardCheck,
};
export function OwnerApprovalsMobile({
  onDecision,
  onInspect,
}: {
  onInspect: (item: Approval) => void;
  onDecision: (item: Approval, action: "approve" | "reject") => void;
}) {
  const { me } = useWorkspace();
  const categories = visibleApprovalCategories(me).filter((c) => "kind" in c);
  const [params, setParams] = useSearchParams();
  const initial = categories.some((c) => c.id === params.get("category"))
    ? params.get("category")!
    : "all";
  const [detail, setDetail] = useState(false);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const summary = useApprovalSummary();
  const [filters, setFilters] = useState({
    category: initial,
    status: "pending" as ApprovalFilterStatus,
    q: "",
    from: "",
    to: "",
  });
  const [draft, setDraft] = useState(filters);
  const suffix = `&status=${filters.status}&q=${encodeURIComponent(filters.q)}${filters.from ? `&date_from=${filters.from}` : ""}${filters.to ? `&date_to=${filters.to}` : ""}`;
  const groups = useQueries({
    queries: categories.map((c) => ({
      queryKey: ["approvals", "mobile-count", me.branch.id, c.id, suffix],
      queryFn: () =>
        api<ApprovalInbox>(`/approvals?category=${c.id}&page_size=1${suffix}`),
      refetchInterval: 15000,
    })),
  });
  const query = useQuery({
    queryKey: ["approvals", "mobile-detail", me.branch.id, filters, page],
    queryFn: () =>
      api<ApprovalInbox>(
        `/approvals?category=${filters.category}&page_size=20&page=${page}${suffix}`,
      ),
    enabled: detail,
    refetchInterval: 15000,
  });
  const count = Object.values(summary.data?.category_counts ?? {}).reduce(
    (sum, total) => sum + total,
    0,
  );
  const filtered =
    filters.q ||
    filters.from ||
    filters.to ||
    filters.category !== "all" ||
    filters.status !== "pending";
  return (
    <div className="owner-approvals-mobile">
      <header className="oam-header">
        <Link to="/app" aria-label="Quay lại">
          <ArrowLeft />
        </Link>
        <h1>Trung tâm yêu cầu</h1>
        <Link to="/app" aria-label="Về trang chủ">
          <Home />
        </Link>
      </header>
      <nav className="oam-tabs" aria-label="Nhóm yêu cầu">
        <span aria-current="page">
          Phê duyệt <b>{count}</b>
        </span>
        <Link to="/employee/messages">Tin nhắn</Link>
      </nav>
      <div className="oam-toolbar">
        <div className="oam-views" role="group" aria-label="Chế độ xem">
          <button
            aria-label="Xem tổng quát"
            aria-pressed={!detail}
            onClick={() => setDetail(false)}
          >
            <LayoutGrid />
          </button>
          <button
            aria-label="Xem chi tiết"
            aria-pressed={detail}
            onClick={() => setDetail(true)}
          >
            <List />
          </button>
        </div>
        <button
          className="oam-filter"
          aria-label="Mở bộ lọc"
          aria-haspopup="dialog"
          onClick={() => {
            setDraft(filters);
            setOpen(true);
          }}
        >
          <SlidersHorizontal />
          {filtered && <i />}
        </button>
        <button
          onClick={() => {
            setDraft(filters);
            setOpen(true);
          }}
        >
          {me.branch.name}
        </button>
        <button
          onClick={() => {
            setDraft(filters);
            setOpen(true);
          }}
        >
          {categories.find((c) => c.id === filters.category)?.label ||
            "Tất cả loại yêu cầu"}
        </button>
        <button
          onClick={() => {
            setDraft(filters);
            setOpen(true);
          }}
        >
          {approvalFilterLabel(filters.status)}
        </button>
      </div>
      <main className="oam-results">
        {!detail ? (
          <>
            {groups.some((g) => g.isLoading) ? (
              <Loading />
            ) : groups.some((g) => g.error) ? (
              <ErrorBox
                error={groups.find((g) => g.error)!.error}
                retry={() => {
                  groups.forEach((g) => void g.refetch());
                }}
              />
            ) : (
              <>
                {categories.map((c, i) => {
                  const total = groups[i].data?.total || 0;
                  if (
                    !total ||
                    (filters.category !== "all" && filters.category !== c.id)
                  )
                    return null;
                  const Icon = icons[c.kind as keyof typeof icons];
                  return (
                    <button
                      className="oam-group"
                      key={c.id}
                      onClick={() => {
                        setFilters({ ...filters, category: c.id });
                        setParams({ category: c.id });
                        setPage(1);
                        setDetail(true);
                      }}
                    >
                      <span className="oam-icon">
                        <Icon />
                      </span>
                      <strong>
                        {c.id === "attendance" ? "Bổ sung / sửa công" : c.label}
                      </strong>
                      <b>{total}</b>
                      <ChevronRight />
                    </button>
                  );
                })}
                {!groups.some(
                  (g, i) =>
                    (filters.category === "all" ||
                      filters.category === categories[i].id) &&
                    (g.data?.total || 0) > 0,
                ) && <p className="oam-empty">Không có yêu cầu phù hợp.</p>}
              </>
            )}
          </>
        ) : query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : (
          <>
            {query.data?.items.map((item) => {
              const Icon = icons[item.kind];
              return (
                <article className="oam-card" key={`${item.kind}:${item.id}`}>
                  <span className="oam-icon">
                    <Icon />
                  </span>
                  <div>
                    <h2>
                      {categories.find((c) => c.id === item.category)?.label ||
                        item.label}
                    </h2>
                    <p className="oam-name">
                      {item.name}
                      {item.recipient_name ? ` ↔ ${item.recipient_name}` : ""}
                    </p>
                    <p>
                      {date(item.start_at)} · {["cover", "rotate", "advance", "salary", "position"].includes(item.kind) ? item.label : clock(item.start_at)}
                      {!["early", "late", "cover", "rotate", "advance", "salary", "position"].includes(item.kind) &&
                        ` → ${date(item.end_at)} ${clock(item.end_at)}`}
                    </p>
                    <p>{item.reason || item.label}</p>
                    <small>{approvalStatusLabel(item)}</small>
                    <div className="oam-actions">
                      {isPendingApproval(item) ? (
                        <>
                          <Button onClick={() => onDecision(item, "approve")}>
                            Duyệt
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => onDecision(item, "reject")}
                          >
                            {item.kind === "task" ? "Trả lại" : "Từ chối"}
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="secondary"
                          onClick={() => onInspect(item)}
                        >
                          Xem
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            {!query.data?.items.length && (
              <p className="oam-empty">Không có yêu cầu phù hợp.</p>
            )}
            <PageNavigation
              page={page}
              pages={Math.max(1, Math.ceil((query.data?.total || 0) / 20))}
              onChange={setPage}
            />
          </>
        )}
      </main>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Bộ lọc"
        description={null}
        className="oam-sheet"
        overlayClassName="oam-overlay"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFilters({ ...draft, q: draft.q.trim() });
            setParams(
              draft.category === "all" ? {} : { category: draft.category },
            );
            setPage(1);
            setOpen(false);
          }}
        >
          <Field label="Chi nhánh hiện tại">
            <BranchFilter label="Chi nhánh hiện tại" />
          </Field>
          <Field label="Loại yêu cầu">
            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            >
              <option value="all">Tất cả loại yêu cầu</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Trạng thái">
            <ApprovalStatusFilter
              value={draft.status}
              onChange={(status) => setDraft({ ...draft, status })}
            />
          </Field>
          <Field label="Tìm nhân viên">
            <input
              maxLength={120}
              placeholder="Tìm nhân viên"
              value={draft.q}
              onChange={(e) => setDraft({ ...draft, q: e.target.value })}
            />
          </Field>
          <div className="oam-dates">
            <Field label="Gửi từ ngày">
              <CalendarField
                type="date"
                max={draft.to || undefined}
                value={draft.from}
                onChange={(e) => setDraft({ ...draft, from: e.target.value })}
              />
            </Field>
            <Field label="Đến ngày">
              <CalendarField
                type="date"
                min={draft.from || undefined}
                value={draft.to}
                onChange={(e) => setDraft({ ...draft, to: e.target.value })}
              />
            </Field>
          </div>
          <div className="oam-sheet-actions">
            <Button
              variant="secondary"
              onClick={() =>
                setDraft({
                  category: "all",
                  status: "pending",
                  q: "",
                  from: "",
                  to: "",
                })
              }
            >
              Đặt lại
            </Button>
            <Button type="submit">Áp dụng</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
