import { CalendarField } from "../CalendarField";
import { useId, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Timer,
  TimerOff,
  Users,
  Building2,
  Wallet,
  TrendingUp,
  RotateCcw,
} from "lucide-react";
import { api } from "../api";
import { useAnalyticsStream } from "./useAnalyticsStream";
import { ErrorBox, Loading } from "../components";
import "./admin-analytics.css";

type Metric = {
  current: number;
  previous: number;
  delta: number;
  percent: number | null;
};
type Point = {
  at: string;
  observed: boolean;
  gross: number;
  reversed: number;
  net: number;
  count: number;
};
type Analytics = {
  mode: string;
  generated_at: string;
  start: string;
  end_exclusive: string;
  cutoff: string;
  previous_start: string;
  previous_end_exclusive: string;
  partial: boolean;
  future: boolean;
  grain: string;
  metrics: Record<"gross" | "reversed" | "net" | "count", Metric>;
  points: Point[];
  accounts: {
    users: number;
    employees: number;
    owners: number;
    active: number;
  };
};
const money = (v: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(v);
const short = (v: number) =>
  new Intl.NumberFormat("vi-VN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v);
const localDate = (v: string) =>
  new Date(v).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const localTime = (v: string) =>
  new Date(v).toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour12: false,
  });
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export function AnimatedNumber({
  value,
  currency = false,
}: {
  value: number;
  currency?: boolean;
}) {
  const [display, setDisplay] = useState(0);
  const previous = useRef(0);
  useEffect(() => {
    const from = previous.current;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let started = 0,
      frame = 0;
    function tick(time: number) {
      if (!started) started = time;
      const progress = reduced ? 1 : Math.min(1, (time - started) / 850);
      setDisplay(
        Math.round(from + (value - from) * (1 - Math.pow(1 - progress, 3))),
      );
      if (progress < 1) frame = requestAnimationFrame(tick);
      else previous.current = value;
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <span
      className="aan-number"
      aria-label={currency ? money(value) : value.toLocaleString("vi-VN")}
    >
      <span aria-hidden="true">
        {currency ? money(display) : display.toLocaleString("vi-VN")}
      </span>
    </span>
  );
}

export function LazyAdminRegion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="aan-lazy">
      {ready ? (
        children
      ) : (
        <div className="aan-skeleton" aria-label="Biểu đồ sẽ tải khi cuộn đến">
          <Loading label="Đang chờ tải phân tích chi tiết…" />
        </div>
      )}
    </div>
  );
}

function Delta({
  metric,
  inverse = false,
}: {
  metric: Metric;
  inverse?: boolean;
}) {
  const up = metric.delta > 0,
    down = metric.delta < 0;
  const tone =
    metric.delta === 0
      ? "neutral"
      : (inverse ? down : up)
        ? "positive"
        : "negative";
  return (
    <span className={`aan-delta ${tone}`}>
      {up ? (
        <ArrowUpRight size={16} />
      ) : down ? (
        <ArrowDownRight size={16} />
      ) : null}
      {metric.percent !== null
        ? `${metric.delta > 0 ? "+" : ""}${metric.percent.toLocaleString("vi-VN")}%`
        : metric.current === 0 && metric.previous === 0
          ? "Chưa phát sinh"
          : "Chưa có tỷ lệ so sánh"}
      <small>
        {metric.delta === 0
          ? "Không thay đổi"
          : `${up ? "Tăng" : "Giảm"} ${money(Math.abs(metric.delta))}`}
      </small>
    </span>
  );
}

function simulatedIncome(data: Analytics): Analytics {
  const fees = [249000, 399000, 699000, 999000];
  const volume = [2, 4, 3, 6, 2, 5, 1];
  const points = data.points.map((point, index) => {
    const count = point.observed
      ? volume[index % volume.length] * (data.grain === "month" ? 8 : 1)
      : 0;
    const gross = count * fees[index % fees.length];
    const reversed = count >= 4 && index % 3 === 1 ? fees[0] : 0;
    return { ...point, gross, reversed, net: gross - reversed, count };
  });
  const metrics = { ...data.metrics };
  for (const key of Object.keys(metrics) as (keyof typeof metrics)[]) {
    const current = points.reduce((sum, point) => sum + point[key], 0);
    metrics[key] = { current, previous: 0, delta: 0, percent: null };
  }
  return { ...data, points, metrics };
}

export function AdminAnalytics({ onExport }: { onExport?: () => void }) {
  const [mode, setMode] = useState("month"),
    [anchor, setAnchor] = useState(today);
  const [refresh, setRefresh] = useState(true);
  const [source, setSource] = useState<"sepay" | "receipts">("sepay");
  const [view, setView] = useState<"auto" | "actual" | "simulation">("auto");
  const [year, mo] = anchor.split("-").map(Number);
  const live = useAnalyticsStream(refresh, source);
  const q = useQuery<Analytics>({
    queryKey: ["admin-analytics", mode, anchor, source],
    queryFn: () =>
      api<Analytics>(
        `/admin/analytics?mode=${mode}&anchor=${anchor}&source=${source}`,
      ),
    refetchInterval: refresh && !live ? 15000 : false,
    refetchIntervalInBackground: false,
  });
  function shift(direction: number) {
    const d = new Date(`${anchor}T00:00:00Z`);
    if (mode === "day") d.setUTCDate(d.getUTCDate() + direction);
    else {
      d.setUTCDate(1);
      d.setUTCMonth(
        d.getUTCMonth() +
          direction * (mode === "year" ? 12 : mode === "quarter" ? 3 : 1),
      );
    }
    const next = d.toISOString().slice(0, 10);
    if (next >= "2000-01-01" && next <= "2100-12-31") setAnchor(next);
  }
  const title =
    mode === "day"
      ? localDate(`${anchor}T00:00:00+07:00`)
      : mode === "month"
        ? `Tháng ${mo}/${year}`
        : mode === "quarter"
          ? `Quý ${Math.ceil(mo / 3)}/${year}`
          : `Năm ${year}`;
  const simulate =
    view === "simulation" ||
    (view === "auto" && q.data?.metrics.count.current === 0 && !q.data.future);
  const data = q.data && simulate ? simulatedIncome(q.data) : q.data;
  return (
    <section
      className="aan-dashboard"
      aria-label="Phân tích tăng trưởng nền tảng"
    >
      <div className="aan-filters">
        <div role="group" aria-label="Nguồn dòng tiền">
          <button
            type="button"
            aria-pressed={!simulate && source === "sepay"}
            onClick={() => {
              setView("actual");
              setSource("sepay");
            }}
          >
            SePay
          </button>
          <button
            type="button"
            aria-pressed={!simulate && source === "receipts"}
            onClick={() => {
              setView("actual");
              setSource("receipts");
            }}
          >
            Sổ thu
          </button>
          <button
            type="button"
            aria-pressed={simulate}
            onClick={() => setView("simulation")}
          >
            Mô phỏng
          </button>
        </div>
        <div role="group" aria-label="Đơn vị thời gian">
          {[
            ["day", "Ngày"],
            ["month", "Tháng"],
            ["quarter", "Quý"],
            ["year", "Năm"],
          ].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="aan-date-picker">
          <button
            aria-label="Kỳ trước"
            onClick={() => shift(-1)}
            disabled={
              year === 2000 &&
              (mode === "year" || (mo === 1 && anchor.endsWith("01")))
            }
          >
            <ChevronLeft size={17} />
          </button>
          <div className="aan-calendar-control">
            {mode === "day" ? (
              <CalendarField
                aria-label="Ngày phân tích"
                type="date"
                value={anchor}
                min="2000-01-01"
                max="2100-12-31"
                onChange={(e) => {
                  if (
                    e.target.value &&
                    Number(e.target.value.slice(0, 4)) >= 2000 &&
                    Number(e.target.value.slice(0, 4)) <= 2100
                  )
                    setAnchor(e.target.value);
                }}
              />
            ) : mode === "month" ? (
              <CalendarField
                aria-label="Tháng phân tích"
                type="month"
                value={anchor.slice(0, 7)}
                min="2000-01"
                max="2100-12"
                onChange={(e) => {
                  if (
                    e.target.value &&
                    Number(e.target.value.slice(0, 4)) >= 2000 &&
                    Number(e.target.value.slice(0, 4)) <= 2100
                  )
                    setAnchor(`${e.target.value}-01`);
                }}
              />
            ) : (
              <>
                <select
                  aria-label="Năm phân tích"
                  value={year}
                  onChange={(e) =>
                    setAnchor(
                      `${e.target.value}-${String(mo).padStart(2, "0")}-01`,
                    )
                  }
                >
                  {Array.from({ length: 101 }, (_, i) => 2000 + i).map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
                {mode === "quarter" && (
                  <select
                    aria-label="Quý phân tích"
                    value={Math.ceil(mo / 3)}
                    onChange={(e) =>
                      setAnchor(
                        `${year}-${String(Number(e.target.value) * 3 - 2).padStart(2, "0")}-01`,
                      )
                    }
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        Quý {n}
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}
            {(mode === "year" || mode === "quarter") && (
              <button
                type="button"
                className="aan-calendar-trigger"
                aria-label="Mở bộ chọn thời gian"
                title="Mở bộ chọn thời gian"
                onClick={(event) => {
                  const control =
                    event.currentTarget.parentElement?.querySelector<
                      HTMLInputElement | HTMLSelectElement
                    >("input, select");
                  if (!control) return;
                  control.focus();
                  try {
                    control.showPicker();
                  } catch {
                    /* Keyboard/manual input remains available. */
                  }
                }}
              >
                <CalendarDays size={22} aria-hidden="true" />
              </button>
            )}
          </div>
          <button aria-label="Kỳ sau" onClick={() => shift(1)}>
            <ChevronRight size={17} />
          </button>
        </div>
        <button className="aan-current" onClick={() => setAnchor(today())}>
          {
            {
              day: "Hôm nay",
              month: "Tháng này",
              quarter: "Quý này",
              year: "Năm nay",
            }[mode]
          }
        </button>
        <div className="aan-actions">
          <button
            type="button"
            aria-label="Tự cập nhật"
            aria-pressed={refresh}
            title={
              refresh
                ? live
                  ? "Đang cập nhật trực tiếp · Bấm để tắt"
                  : "Đang kết nối · Tạm cập nhật mỗi 15 giây"
                : "Bật tự cập nhật trực tiếp"
            }
            onClick={() => setRefresh((enabled) => !enabled)}
          >
            {refresh ? <Timer size={18} /> : <TimerOff size={18} />}
          </button>
          <button
            type="button"
            aria-label="Làm mới dữ liệu"
            title="Làm mới dữ liệu"
            disabled={q.isFetching}
            aria-busy={q.isFetching}
            onClick={() => void q.refetch()}
          >
            <RefreshCw size={17} className={q.isFetching ? "spin" : ""} />
          </button>
          {onExport && (
            <button
              type="button"
              aria-label="Xuất dữ liệu"
              title="Xuất danh sách cơ sở (CSV)"
              onClick={onExport}
            >
              <ArrowDownToLine size={18} />
            </button>
          )}
        </div>
      </div>
      {q.error ? (
        <ErrorBox error={q.error} retry={() => void q.refetch()} />
      ) : q.isLoading ? (
        <div className="aan-loading" aria-busy="true">
          <Loading label="Đang tổng hợp xu hướng và đối chiếu kỳ trước…" />
        </div>
      ) : data && Array.isArray(data.points) ? (
        <>
          {simulate && (
            <p className="aan-period-note" role="status">
              <strong>Dòng tiền mô phỏng</strong>
              <span>Số liệu minh họa, không phải khoản thu thực tế.</span>
            </p>
          )}
          <div className="aan-period-note">
            <strong>{title}</strong>
            <span>
              {localDate(data.start)} –{" "}
              {localDate(
                new Date(
                  new Date(data.end_exclusive).getTime() - 1,
                ).toISOString(),
              )}
            </span>
            <span>
              Cập nhật {localTime(data.generated_at)} ·{" "}
              {localDate(data.generated_at)}
            </span>
          </div>
          <div className="aan-hero aan-reveal">
            <RevenueChart
              key={`${mode}-${anchor}-${source}-${simulate}`}
              data={data}
            />
            <aside className="aan-highlight">
              <div className="aan-highlight-label">
                <Wallet size={20} />
                {simulate
                  ? "Thu ròng mô phỏng"
                  : source === "sepay"
                    ? "Tiền SePay đã nhận"
                    : "Thu nhập ròng"}
              </div>
              <strong>
                <AnimatedNumber value={data.metrics.net.current} currency />
              </strong>
              {!simulate && <Delta metric={data.metrics.net} />}
              <div className="aan-breakdown">
                <span>
                  Tổng thu <b>{money(data.metrics.gross.current)}</b>
                </span>
                <span>
                  Khoản đảo <b>{money(data.metrics.reversed.current)}</b>
                </span>
                <span>
                  {simulate
                    ? "Khoản thu mô phỏng"
                    : source === "sepay"
                      ? "Giao dịch"
                      : "Bút toán"}{" "}
                  <b>{data.metrics.count.current.toLocaleString("vi-VN")}</b>
                </span>
              </div>
              {!simulate && (
                <div className="aan-conclusion">
                  <p>
                    {data.future
                      ? "Kỳ này chưa bắt đầu"
                      : data.metrics.count.current === 0
                        ? "Chưa có bút toán"
                        : data.metrics.net.delta > 0
                          ? "Thu ròng tăng"
                          : data.metrics.net.delta < 0
                            ? "Thu ròng giảm"
                            : "Thu ròng không đổi"}
                  </p>
                </div>
              )}
            </aside>
          </div>
          <div className="aan-comparison">
            {!simulate && (
              <ClockNote partial={data.partial} future={data.future} />
            )}
            {!simulate && source === "sepay" && (
              <span>Chưa tính phí và hoàn tiền SePay</span>
            )}
          </div>
          <div className="aan-cards aan-reveal">
            {[
              {
                label: "Tổng thu trong kỳ",
                value: data.metrics.gross.current,
                icon: TrendingUp,
                tone: "green",
                metric: data.metrics.gross,
              },
              {
                label: "Khoản đảo trong kỳ",
                value: data.metrics.reversed.current,
                icon: RotateCcw,
                tone: "amber",
                metric: data.metrics.reversed,
              },
            ].map((c) => (
              <article className={`aan-card ${c.tone}`} key={c.label}>
                <div>
                  <span>{c.label}</span>
                  <c.icon size={21} />
                </div>
                <strong>
                  <AnimatedNumber value={c.value} currency />
                </strong>
                {!simulate && (
                  <Delta metric={c.metric} inverse={c.tone === "amber"} />
                )}
              </article>
            ))}
            <article className="aan-card blue">
              <div>
                <span>Tổng người dùng</span>
                <Users size={21} />
              </div>
              <strong>
                <AnimatedNumber value={data.accounts.users} />
              </strong>
              <span className="aan-share">
                {data.accounts.users
                  ? Math.round(
                      (data.accounts.active / data.accounts.users) * 100,
                    )
                  : 0}
                % đang hoạt động
              </span>
            </article>
            <article className="aan-card violet">
              <div>
                <span>Chủ cơ sở</span>
                <Building2 size={21} />
              </div>
              <strong>
                <AnimatedNumber value={data.accounts.owners} />
              </strong>
              <span className="aan-share">
                {data.accounts.users
                  ? (
                      (data.accounts.owners / data.accounts.users) *
                      100
                    ).toLocaleString("vi-VN", { maximumFractionDigits: 1 })
                  : 0}
                % tổng người dùng
              </span>
            </article>
          </div>
        </>
      ) : (
        <div className="aan-loading">
          <p>Dữ liệu phân tích chưa sẵn sàng.</p>
          <button onClick={() => void q.refetch()}>Tải lại dữ liệu</button>
        </div>
      )}
    </section>
  );
}

function ClockNote({ partial, future }: { partial: boolean; future: boolean }) {
  return (
    <span>
      {future
        ? "Chưa đến kỳ"
        : partial
          ? "So với cùng thời điểm kỳ trước"
          : "So với kỳ trước"}
    </span>
  );
}

function RevenueChart({ data }: { data: Analytics }) {
  const points = data.points;
  const fillId = useId();
  const meaningful = points
    .map((p, i) => (p.observed && p.count > 0 ? i : -1))
    .filter((i) => i >= 0);
  const observed = points
    .map((p, i) => (p.observed ? i : -1))
    .filter((i) => i >= 0);
  const [selected, setSelected] = useState(
    meaningful.at(-1) ?? observed.at(-1) ?? 0,
  );
  const [details, setDetails] = useState(false);
  const width = 760,
    height = 290,
    left = 70,
    right = 20,
    top = 25,
    bottom = 48;
  const max = Math.max(
    1,
    ...points
      .filter((p) => p.observed)
      .flatMap((p) => [p.gross, p.reversed, p.net]),
  );
  const min = Math.min(
    0,
    ...points.filter((p) => p.observed).map((p) => p.net),
  );
  const padding = (max - min) * 0.12;
  const upper = max + padding,
    lower = min < 0 ? min - padding : 0;
  const y = (v: number) =>
    top + ((upper - v) / (upper - lower)) * (height - top - bottom);
  const slot = (width - left - right) / Math.max(1, points.length),
    x = (i: number) => left + slot * (i + 0.5);
  const path = observed
    .map((index, position) => {
      const nextX = x(index);
      const nextY = y(points[index].net);
      if (!position) return `M${nextX},${nextY}`;
      const previous = observed[position - 1];
      const middle = (x(previous) + nextX) / 2;
      return `C${middle},${y(points[previous].net)} ${middle},${nextY} ${nextX},${nextY}`;
    })
    .join(" ");
  const area =
    path && `${path} L${x(observed.at(-1)!)},${y(0)} H${x(observed[0])} Z`;
  function direction(index: number) {
    const previous = points[index - 1];
    if (!previous?.observed) return 0;
    return Math.sign(points[index].net - previous.net);
  }
  const label = (p: Point) =>
    data.grain === "hour"
      ? new Date(p.at).toLocaleTimeString("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      : data.grain === "month"
        ? new Date(p.at).toLocaleDateString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            month: "2-digit",
            year: "numeric",
          })
        : new Date(p.at).toLocaleDateString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            day: "2-digit",
            month: "2-digit",
          });
  const current = points[selected];
  return (
    <div className="aan-chart">
      <div className="aan-chart-heading">
        <h3>Diễn biến thu nhập</h3>
        <span className="aan-chart-chip">
          {data.partial
            ? "Đang diễn ra"
            : data.future
              ? "Chưa bắt đầu"
              : "Đã kết thúc"}
        </span>
      </div>
      <div className="aan-legend">
        <span>
          <i className="net" />
          Thu ròng
        </span>
        <span>
          <i className="rise" /> Tăng
        </span>
        <span>
          <i className="fall" /> Giảm
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label="Biểu đồ tổng thu, khoản đảo và thu ròng; chọn từng mốc để xem số liệu"
        className="aan-svg"
      >
        <defs>
          <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#158467" stopOpacity=".32" />
            <stop offset="100%" stopColor="#158467" stopOpacity=".02" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const value = lower + (upper - lower) * t;
          return (
            <g key={t}>
              <line
                x1={left}
                x2={width - right}
                y1={y(value)}
                y2={y(value)}
                stroke="#e6ebf2"
                strokeDasharray="3 4"
              />
              <text
                x={left - 10}
                y={y(value) + 4}
                textAnchor="end"
                fill="#667085"
                fontSize="12"
              >
                {short(value)}
              </text>
            </g>
          );
        })}
        <line
          x1={left}
          x2={width - right}
          y1={y(0)}
          y2={y(0)}
          stroke="#a6b4c8"
        />
        {points.map((p, i) => (
          <g key={p.at}>
            {(i % Math.ceil(points.length / 7) === 0 ||
              i === points.length - 1) && (
              <text
                x={x(i)}
                y={height - 20}
                textAnchor="middle"
                fill="#667085"
                fontSize="12"
              >
                {label(p)}
              </text>
            )}
          </g>
        ))}
        {area && <path d={area} fill={`url(#${fillId})`} />}
        {path && (
          <path d={path} fill="none" stroke="#158467" strokeWidth="2.5" />
        )}
        {points.map((p, i) => (
          <g key={p.at}>
            {p.observed && (
              <circle
                cx={x(i)}
                cy={y(p.net)}
                r={i === selected ? 6 : direction(i) ? 4 : 3}
                fill={
                  direction(i) < 0
                    ? "#bc3b43"
                    : direction(i) > 0
                      ? "#158467"
                      : "#708179"
                }
                stroke="#fff"
                strokeWidth="2"
              />
            )}
            <rect
              x={left + i * slot}
              y={top}
              width={slot}
              height={height - top - bottom}
              fill={i === selected ? "#1584670d" : "transparent"}
              tabIndex={0}
              role="button"
              aria-label={`${label(p)}: ${p.observed ? `thu ròng ${money(p.net)}, tổng thu ${money(p.gross)}, khoản đảo ${money(p.reversed)}${direction(i) > 0 ? ", tăng so với mốc trước" : direction(i) < 0 ? ", giảm so với mốc trước" : ""}` : "Chưa đến thời điểm"}`}
              onMouseEnter={() => setSelected(i)}
              onFocus={() => setSelected(i)}
              onClick={() => setSelected(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  const next = Math.min(
                    points.length - 1,
                    Math.max(0, i + (e.key === "ArrowRight" ? 1 : -1)),
                  );
                  setSelected(next);
                  const elements =
                    e.currentTarget.ownerSVGElement?.querySelectorAll<SVGRectElement>(
                      '[role="button"]',
                    );
                  elements?.[next]?.focus();
                }
              }}
            >
              <title>
                {label(p)} · {p.observed ? money(p.net) : "Chưa đến thời điểm"}
              </title>
            </rect>
          </g>
        ))}
      </svg>
      {current && (
        <div className="aan-point" aria-live="polite">
          <strong>{label(current)}</strong>
          {current.observed ? (
            <>
              <span>
                Thu <b>{money(current.gross)}</b>
              </span>
              <span>
                Đảo <b>{money(current.reversed)}</b>
              </span>
              <span>
                Ròng <b>{money(current.net)}</b>
              </span>
            </>
          ) : (
            <span>Chưa đến thời điểm · không coi là doanh thu bằng 0</span>
          )}
        </div>
      )}
      <button
        className="aan-detail-button"
        aria-expanded={details}
        onClick={() => setDetails(!details)}
      >
        {details ? "Ẩn" : "Xem"} số liệu từng mốc
      </button>
      {details && (
        <div className="aan-detail-table">
          <table>
            <thead>
              <tr>
                <th>Mốc giờ Việt Nam</th>
                <th>Tổng thu</th>
                <th>Khoản đảo</th>
                <th>Thu ròng</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.at}>
                  <td>{label(p)}</td>
                  <td>{p.observed ? money(p.gross) : "Chưa đến"}</td>
                  <td>{p.observed ? money(p.reversed) : "—"}</td>
                  <td>{p.observed ? money(p.net) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
