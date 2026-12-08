import { CalendarField } from "../CalendarField";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  Headphones,
  Home,
  Filter,
  Info,
  Star,
} from "lucide-react";
import { api, setActiveBranch } from "../api";
import { useWorkspace } from "../workspace";
import { ErrorBox, Modal } from "../components";
import type { HrReport } from "../types";
import "./owner-branch-summary.css";

type Slip = {
  total_vnd: number;
  paid_vnd: number;
  remaining_vnd: number;
  snapshot: {
    base_vnd?: number;
    credits_vnd?: number;
    deductions_vnd?: number;
    employer_union_vnd?: number;
    adjustments?: { kind: string; amount_vnd: number }[];
  };
};
const num = (n: number) =>
  n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  return `01/${String(m).padStart(2, "0")} - ${new Date(y, m, 0).getDate()}/${String(m).padStart(2, "0")}`;
}
function useBranchSummary(month: string) {
  const { me } = useWorkspace();
  const work = useQuery({
    queryKey: ["owner-summary-work", me.branch.id, month],
    queryFn: () =>
      api<{
        seconds: number;
        days: {
          seconds: number;
          day?: string;
          name?: string;
          employee_id?: string;
        }[];
      }>(`/attendance/work?month=${month}`),
    enabled: me.role === "owner",
  });
  const pay = useQuery({
    queryKey: ["owner-summary-pay", me.branch.id, month],
    queryFn: async () => {
      const items: Slip[] = [];
      for (let page = 1; ; page++) {
        const next = await api<{ items: Slip[]; total: number }>(
          `/payroll?month=${month}&page=${page}`,
        );
        items.push(...next.items);
        if (items.length >= next.total) return items;
        if (!next.items.length)
          throw new Error("Danh sách lương đã thay đổi. Vui lòng thử lại.");
      }
    },
    enabled: me.role === "owner",
  });
  const fund = useQuery({
    queryKey: ["owner-summary-fund", me.branch.id, month],
    queryFn: () => api<HrReport>(`/hr-reports/fund?month=${month}`),
    enabled: me.role === "owner",
  });
  const punctuality = useQuery({
    queryKey: ["owner-summary-punctuality", me.branch.id, month],
    queryFn: () => api<HrReport>(`/hr-reports/punctuality?month=${month}`),
    enabled: me.role === "owner",
  });
  return { work, pay, fund, punctuality };
}
export function OwnerHomeTotals({ month }: { month: string }) {
  const { work, pay, fund } = useBranchSummary(month);
  const total = pay.data?.reduce((n, p) => n + p.total_vnd, 0);
  const budget = fund.data?.totals["Mục tiêu quỹ VND"];
  const { me } = useWorkspace();
  const fundConfig = useQuery({
    queryKey: ["payroll-fund", me.id],
    queryFn: () =>
      api<{
        data: {
          scope: string;
          branch_ids: string[];
          cycle: string;
          month: string | null;
          amount_vnd: number;
        } | null;
      }>("/payroll-policies/fund/configuration"),
  });
  const configured = fundConfig.data?.data;
  const applicable =
    configured?.branch_ids.includes(me.branch.id) &&
    (configured.cycle !== "specific_month" || configured.month === month)
      ? configured
      : null;
  return (
    <>
      <section className="omh-work obs-home-card">
        <h3>
          Tổng giờ công chi nhánh <small>({monthRange(month)})</small>
        </h3>
        <p>
          Tổng số giờ công được ghi nhận để tính lương nhân viên theo dữ liệu
          chấm công và cấu hình chấm công của công ty.
        </p>
        <div className="obs-card-footer">
          <strong>
            {work.data ? `${num(work.data.seconds / 3600)} giờ` : "—"}
          </strong>
          <Link to={`/app?summary=work&month=${month}`}>Xem chi tiết ›</Link>
        </div>
        {work.error && (
          <ErrorBox error={work.error} retry={() => work.refetch()} />
        )}
      </section>
      <section className="omh-work obs-home-card">
        <h3>
          Tổng lương chi nhánh <small>({monthRange(month)})</small>
        </h3>
        <p>
          Được tính từ công thực đã duyệt và các cấu hình tính lương của công
          ty.
        </p>
        <div className="obs-card-footer">
          <strong>{total === undefined ? "—" : `${num(total)} đ`}</strong>
          <Link to={`/app?summary=payroll&month=${month}`}>Xem chi tiết ›</Link>
        </div>
        {pay.error && (
          <ErrorBox error={pay.error} retry={() => pay.refetch()} />
        )}
      </section>
      <section className="omh-work obs-home-card obs-budget">
        <Star aria-hidden="true" />
        <h3>Quỹ lương</h3>
        <p>
          {applicable
            ? `${applicable.scope === "company" ? "Quỹ lương công ty" : "Quỹ lương chi nhánh"}: ${num(applicable.amount_vnd)} đ / ${({ weekly: "tuần", monthly: "tháng", yearly: "năm", specific_month: applicable.month } as Record<string, string | null>)[applicable.cycle]}`
            : fund.isLoading || fundConfig.isLoading
              ? "Đang tải quỹ lương…"
              : fund.error
                ? "Không tải được quỹ lương."
                : budget === undefined
                  ? "Chưa cấu hình quỹ lương. Xây dựng quỹ lương là yếu tố quan trọng để tối ưu năng suất nhân lực."
                  : `Quỹ lương tháng: ${num(budget)} đ`}
        </p>
        <Link to="/payroll-config/budget">
          {!applicable && budget === undefined
            ? "Cấu hình ngay"
            : "Xem cấu hình"}
        </Link>
        {fund.error && (
          <ErrorBox error={fund.error} retry={() => fund.refetch()} />
        )}
      </section>
    </>
  );
}
export function OwnerBranchSummary({
  kind,
  initialMonth,
}: {
  kind: "work" | "payroll";
  initialMonth: string;
}) {
  const { me } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.get("month") || "")
    ? params.get("month")!
    : initialMonth;
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [kind, month]);
  const [details, setDetails] = useState(false);
  const [filters, setFilters] = useState(false);
  const [help, setHelp] = useState(false);
  const [notice, setNotice] = useState("");
  const { work, pay, punctuality } = useBranchSummary(month);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
  });
  const sum = (fn: (p: Slip) => number) =>
    pay.data === undefined
      ? undefined
      : pay.data.reduce((n, p) => n + fn(p), 0);
  const adjustment = (kind: string) =>
    sum((p) =>
      (p.snapshot.adjustments || [])
        .filter((a) => a.kind === kind)
        .reduce((n, a) => n + a.amount_vnd, 0),
    );
  const workRows: [string, number | undefined][] = [
    ["Tổng giờ làm thực tế", work.data ? work.data.seconds / 3600 : undefined],
    [
      "Tổng thời gian đi muộn",
      punctuality.data?.availability === "available"
        ? punctuality.data.items.reduce((n, r) => n + Number(r.late || 0), 0) /
          3600
        : undefined,
    ],
    [
      "Tổng thời gian về sớm",
      punctuality.data?.availability === "available"
        ? punctuality.data.items.reduce((n, r) => n + Number(r.early || 0), 0) /
          3600
        : undefined,
    ],
    ["Tổng thời gian ra ngoài", undefined],
  ];
  const payRows: [string, number | undefined][] = [
    [
      "Tổng lương theo giờ làm việc",
      sum((p) => p.snapshot.base_vnd ?? p.total_vnd),
    ],
    ["Tổng phụ cấp", undefined],
    ["Tổng phiếu cộng tiền", adjustment("credit")],
    ["Tổng thưởng hiệu suất", adjustment("performance")],
    ["Tổng phạt", undefined],
    ["Tổng phiếu trừ tiền", sum((p) => p.snapshot.deductions_vnd ?? 0)],
    ["Tổng lương KPI", undefined],
    ["Tổng tiền công đoàn", sum((p) => p.snapshot.employer_union_vnd ?? 0)],
    ["Tổng lương", sum((p) => p.total_vnd)],
    ["Tổng hoàn giữ lương", undefined],
    ["Tổng giữ lương", undefined],
    ["Tổng ứng lương", undefined],
    ["Tổng lương phải trả", sum((p) => p.total_vnd)],
  ];
  const error = kind === "work" ? work.error || punctuality.error : pay.error;
  return (
    <div className="owner-branch-summary">
      <header className="obs-header">
        <Link to="/app" aria-label="Quay lại">
          <ChevronLeft />
        </Link>
        <h1>
          {kind === "work" ? "Giờ công theo chi nhánh" : "Lương theo chi nhánh"}
        </h1>
        <div>
          <button aria-label="Hướng dẫn" onClick={() => setHelp(true)}>
            <Headphones />
          </button>
          <Link to="/app" aria-label="Về trang chủ">
            <Home />
          </Link>
        </div>
      </header>
      <div className="obs-filters">
        <button aria-label="Bộ lọc" onClick={() => setFilters(true)}>
          <Filter />
          <i />
        </button>
        <button onClick={() => setFilters(true)}>{me.branch.name}</button>
        {kind === "work" && (
          <button onClick={() => setFilters(true)}>Xem theo kỳ lương</button>
        )}
        <button onClick={() => setFilters(true)}>
          Tháng {Number(month.slice(5))} năm {month.slice(0, 4)}
        </button>
      </div>
      <div className="obs-content">
        {error && (
          <ErrorBox
            error={error}
            retry={() =>
              kind === "work"
                ? Promise.all([work.refetch(), punctuality.refetch()])
                : pay.refetch()
            }
          />
        )}
        <section className="obs-table">
          {kind === "work" && <h2>Thông tin chấm công</h2>}
          {(kind === "work" ? workRows : payRows).map(([label, value], i) => (
            <div className="obs-row" key={label}>
              <span>
                {label}
                {kind === "work" && i === 0 && (
                  <button
                    className="obs-info"
                    aria-label="Nguồn giờ công"
                    onClick={() => setHelp(true)}
                  >
                    <Info />
                  </button>
                )}
              </span>
              <span>
                {value === undefined
                  ? "—"
                  : `${num(value)}${kind === "work" ? " giờ" : ""}`}
              </span>
            </div>
          ))}
        </section>
        {kind === "payroll" && (
          <section className="obs-table">
            {[
              ["Tổng số tiền đã thanh toán", sum((p) => p.paid_vnd)],
              ["Tổng số tiền chưa thanh toán", sum((p) => p.remaining_vnd)],
            ].map(([label, value]) => (
              <div className="obs-row" key={String(label)}>
                <span>{label}</span>
                <span>{value === undefined ? "—" : num(Number(value))}</span>
              </div>
            ))}
          </section>
        )}
        {notice && (
          <p className="obs-status" role="status">
            {notice}
          </p>
        )}
      </div>
      <footer className="obs-actions">
        {kind === "work" ? (
          <button
            disabled={work.isFetching || punctuality.isFetching}
            onClick={async () => {
              setNotice("");
              const results = await Promise.all([
                work.refetch(),
                punctuality.refetch(),
              ]);
              if (results.every((r) => !r.error))
                setNotice("Đã tổng hợp lại từ công thực được duyệt.");
            }}
          >
            Tính lại công
          </button>
        ) : (
          <Link to={`/payroll?month=${month}&calculate=1`}>Tính lại lương</Link>
        )}
        {kind === "work" ? (
          <button
            className="obs-primary"
            disabled={!work.data}
            onClick={() => setDetails(true)}
          >
            Xem chi tiết
          </button>
        ) : (
          <Link className="obs-primary" to={`/payroll?month=${month}`}>
            Xem chi tiết
          </Link>
        )}
      </footer>
      {details && (
        <Modal
          open
          title={`Chi tiết giờ công (${monthRange(month)})`}
          onClose={() => setDetails(false)}
        >
          {work.data?.days.length ? (
            work.data.days.map((day, i) => (
              <div
                className="obs-row"
                key={`${day.employee_id}:${day.day}:${i}`}
              >
                <span>
                  {day.name} {day.day}
                </span>
                <span>{num(day.seconds / 3600)} giờ</span>
              </div>
            ))
          ) : (
            <p>Chưa có công thực được duyệt trong kỳ.</p>
          )}
        </Modal>
      )}
      {filters && (
        <Modal open title="Bộ lọc" onClose={() => setFilters(false)}>
          <label className="obs-field">
            Chi nhánh
            <select
              value={me.branch.id}
              onChange={(e) => {
                setActiveBranch(e.target.value);
                window.location.assign(`/app?summary=${kind}&month=${month}`);
              }}
            >
              {(branches.data || [me.branch]).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="obs-field">
            Kỳ lương
            <CalendarField
              type="month"
              value={month}
              onChange={(e) => {
                if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)) {
                  const next = new URLSearchParams(params);
                  next.set("month", e.target.value);
                  setParams(next, { replace: true });
                }
              }}
            />
          </label>
          <button className="button" onClick={() => setFilters(false)}>
            Áp dụng
          </button>
        </Modal>
      )}
      {help && (
        <Modal
          open
          title={
            kind === "work" ? "Thông tin chấm công" : "Thông tin bảng lương"
          }
          onClose={() => setHelp(false)}
        >
          <p>
            {kind === "work"
              ? "Giờ làm thực tế chỉ tổng hợp công đã được duyệt, đã trừ nghỉ. Chênh lệch đi muộn/về sớm chỉ có khi ghép được một ca với một khoảng công."
              : "Tổng hợp phiếu lương hiện có của tháng, gồm nháp và đã chốt; chưa tính lương cho người chưa có phiếu. Tính lại lương mở quy trình chọn nhân viên và xác nhận hiện có."}{" "}
            Các mục chưa có nguồn dữ liệu hiển thị —.
          </p>
        </Modal>
      )}
    </div>
  );
}
