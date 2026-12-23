import { presenceLabels, type Presence } from "./presence";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  QrCode,
  ShieldCheck,
  RefreshCw,
  Monitor,
  ScanLine,
  Timer,
  Search,
} from "lucide-react";
import { api } from "./api";
import { useWorkspace } from "./workspace";
import { Loading, ErrorBox } from "./components";
import { ClockDisplay, DisplaySettings } from "./ClockDisplay";
import { PresenceQueue } from "./AttendanceDevice";

export function OwnerClock() {
  const { me } = useWorkspace();
  const [view, change] = useState(0);
  const policy = useQuery({
    queryKey: ["attendance-device-policy", me.branch.id],
    queryFn: () =>
      api<{
        display_until: string | null;
        config: { active: boolean; location_only?: boolean } | null;
      }>("/attendance-device/policy"),
  });
  if (policy.isLoading) return <Loading />;
  if (policy.error)
    return <ErrorBox error={policy.error} retry={() => policy.refetch()} />;
  const enabled = policy.data?.config?.active;
  if (enabled && policy.data?.config?.location_only)
    return (
      <div className="cq-page">
        <header>
          <div>
            <h2>Điểm danh nhân viên</h2>
            <p>{me.branch.name} · Chỉ dùng vị trí</p>
          </div>
          <Link to="/settings?section=attendance">Cấu hình chấm công</Link>
        </header>
        <Roster />
      </div>
    );
  return (
    <div className="cq-page">
      <header>
        <span>
          <QrCode />
        </span>
        <div>
          <h2>Chấm công QR</h2>
          <p>{me.branch.name}</p>
        </div>
      </header>
      <nav className="rc-tabs">
        {["Mã tại quầy", "Điểm danh nhân viên", "Cài đặt máy"].map(
          (label, i) => (
            <button
              key={label}
              aria-pressed={view === i}
              onClick={() => change(i)}
            >
              {label}
            </button>
          ),
        )}
      </nav>
      {view === 1 ? (
        <Roster />
      ) : view === 0 &&
        enabled &&
        policy.data?.display_until &&
        Date.parse(policy.data.display_until) > Date.now() ? (
        <div className="rc-screen">
          <a href="/clock-display" target="_blank" rel="noopener noreferrer">
            Mở màn hình tại quầy ↗
          </a>
          <ClockDisplay key={me.branch.id} branchId={me.branch.id} />
        </div>
      ) : (
        <>
          <div className="cq-columns">
            <article>
              {!enabled && (
                <p>
                  Hãy bật chấm công thiết bị trong{" "}
                  <Link to="/settings?section=attendance">
                    Cài đặt chấm công
                  </Link>
                  .
                </p>
              )}
              {(enabled || policy.data?.display_until) && (
                <DisplaySettings
                  until={policy.data?.display_until}
                  refresh={() => {
                    void policy.refetch();
                  }}
                />
              )}
            </article>
            <article className="cq-guide">
              <h3>Nhân viên tự chấm công</h3>
              <div>
                <ScanLine />
                <div>
                  <b>Quét QR hoặc nhập 4 số</b>
                  <p>Hai cách dùng chung mã tại quầy.</p>
                </div>
              </div>
              <div>
                <Timer />
                <div>
                  <b>Đổi mã mỗi phút</b>
                  <p>Thời gian tính theo máy chủ KHub.</p>
                </div>
              </div>
              <div>
                <ShieldCheck />
                <div>
                  <b>Xác minh trên thiết bị cá nhân</b>
                  <p>Vị trí, passkey và camera theo cấu hình.</p>
                </div>
              </div>
            </article>
          </div>
          {enabled && (
            <article>
              <h3>Đối chiếu trực tiếp</h3>
              <p>Dùng khi nhân viên chọn cách xác nhận với chủ cơ sở.</p>
              <PresenceQueue />
            </article>
          )}
        </>
      )}
    </div>
  );
}
type State = "location" | "active" | "off" | "unpaired";
type Row = { name: string; id: string; until: string | null; status: State };
const labels = {
  location: "Chỉ dùng vị trí",
  active: "Đã kích hoạt",
  off: "Tắt chấm công",
  unpaired: "Chưa ghép máy",
};
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
const time = (value: string | null) =>
  value
    ? new Date(value).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Ho_Chi_Minh",
      })
    : "—";
const states = {
  waiting: "Chưa vào",
  open: "Trong ca",
  pending_review: "Đã ra",
  abandoned: "Thiếu giờ ra",
};
type StateKey = keyof typeof states;
type Shift = { label: string; start_at: string; end_at: string };
type Entry = Shift & {
  presence?: Presence | null;
  name: string;
  code: string;
  shift_id: string;
  arrival: string | null;
  departure: string | null;
  status: StateKey | null;
};
type Counts = Record<StateKey, number>;
type Summary = Record<
  string,
  { owner: string | null; shifts: (Shift & Counts)[] }
>;
const keys = Object.keys(states) as StateKey[];
const range = (s: Shift) =>
  s.label + " · " + time(s.start_at) + " – " + time(s.end_at);
function totals(items: Counts[]) {
  const result = { waiting: 0, open: 0, pending_review: 0, abandoned: 0 };
  for (const row of items) for (const k of keys) result[k] += row[k];
  return result;
}
function Stats({ counts }: { counts: Counts }) {
  return (
    <div className="rc-stats">
      {keys.map((k) => (
        <div key={k}>
          <span>{states[k]}</span>
          <b>{counts[k]}</b>
        </div>
      ))}
    </div>
  );
}
function DateFilter({ day, set }: { day: string; set: (day: string) => void }) {
  return (
    <div className="rc-date">
      <label>
        Ngày bắt đầu ca{" "}
        <input
          type="date"
          value={day}
          onChange={(e) => {
            if (e.target.value) set(e.target.value);
          }}
        />
      </label>
      <button onClick={() => set(today())}>Hôm nay</button>
    </div>
  );
}
function Roster() {
  const { me } = useWorkspace();
  const [day, set] = useState(today);
  const [q, search] = useState("");
  const [filter, select] = useState("");
  const [scope, showScope] = useState("");
  const data = useQuery({
    queryKey: ["roll-call", me.branch.id, day],
    queryFn: () => api<Entry[]>("/attendance-device/roll-call?day=" + day),
    refetchInterval: 15000,
  });
  const rows = data.data || [];
  const filtered = rows
    .filter((r) => !scope || r.presence?.state === scope)
    .filter(
      (r) =>
        (!filter || (r.status || "waiting") === filter) &&
        [r.name, r.code, r.label]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    );
  const counts = totals([]);
  for (const row of rows) counts[row.status || "waiting"]++;
  return (
    <article>
      <DateFilter day={day} set={set} />
      {data.error ? (
        <ErrorBox error={data.error} retry={() => data.refetch()} />
      ) : data.isLoading ? (
        <Loading />
      ) : (
        <>
          <Stats counts={counts} />
          {(scope || rows.some((r) => r.presence)) && (
            <div className="geo-filters">
              <button aria-pressed={!scope} onClick={() => showScope("")}>
                Tất cả
              </button>
              {(Object.keys(presenceLabels) as Presence["state"][]).map((k) => (
                <button
                  key={k}
                  data-geo={k}
                  aria-pressed={scope === k}
                  onClick={() => showScope(scope === k ? "" : k)}
                >
                  {presenceLabels[k]} ·{" "}
                  {rows.filter((r) => r.presence?.state === k).length}
                </button>
              ))}
            </div>
          )}
          <div className="cq-filters">
            <label>
              <Search size={18} />
              <input
                aria-label="Tìm nhân viên hoặc ca"
                placeholder="Tên, mã nhân viên hoặc ca"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <select
              aria-label="Trạng thái điểm danh"
              value={filter}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              {keys.map((k) => (
                <option key={k} value={k}>
                  {states[k]}
                </option>
              ))}
            </select>
          </div>
          {filtered.map((r) => (
            <div className="rc-person" key={r.code + r.shift_id}>
              <div>
                <b>{r.name}</b>
                <p>
                  {r.code} · {range(r)}
                </p>
              </div>
              <span>
                Vào {time(r.arrival)} · Ra{" "}
                {time(r.status === "abandoned" ? null : r.departure)}
              </span>
              <strong data-state={r.status}>
                {states[r.status || "waiting"]}
              </strong>
              {r.presence && (
                <div className="geo-line" data-geo={r.presence.state}>
                  <b>{presenceLabels[r.presence.state]}</b>
                  {r.presence.outside_since && (
                    <span>Từ {time(r.presence.outside_since)}</span>
                  )}
                  {r.presence.alerted && <span>Đã báo chủ cơ sở</span>}
                  {r.presence.state === "inside" && r.presence.returned_at && (
                    <span>Quay lại {time(r.presence.returned_at)}</span>
                  )}
                  <span>Lần kiểm tra gần nhất {time(r.presence.last_at)}</span>
                </div>
              )}
            </div>
          ))}
          {!filtered.length && (
            <p>
              {rows.length
                ? "Không có kết quả phù hợp."
                : "Chưa có ca đã công bố trong ngày này."}
            </p>
          )}
          <p>
            Mỗi lượt tương ứng một phân công. Giờ chấm trên thiết bị chưa thay
            thế giờ công đã duyệt.
          </p>
        </>
      )}
    </article>
  );
}
export function AdminClock() {
  const [day, set] = useState(today);
  const summary = useQuery({
    queryKey: ["admin-clock-summary", day],
    queryFn: () => api<Summary>("/admin/clock-summary?day=" + day),
    refetchInterval: 30000,
  });
  const info = summary.data || {};

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<State | "">("");
  const data = useQuery({
    queryKey: ["admin-clock-displays"],
    refetchInterval: 30000,
    queryFn: () => api<Row[]>("/admin/clock-displays"),
  });
  if (data.isLoading) return <Loading />;
  if (data.error)
    return <ErrorBox error={data.error} retry={() => data.refetch()} />;
  const rows = data.data || [];
  const filtered = rows.filter(
    (r) =>
      (!filter || r.status === filter) &&
      [r.name, info[r.id]?.owner]
        .join(" ")
        .toLocaleLowerCase("vi")
        .includes(search.trim().toLocaleLowerCase("vi")),
  );
  return (
    <div className="cq-page">
      <header>
        <span>
          <Monitor />
        </span>
        <div>
          <h2>Điểm danh theo cơ sở</h2>
          <p>
            {rows.filter((r) => r.status === "active").length} / {rows.length}{" "}
            cơ sở đã kích hoạt
          </p>
        </div>
        <button
          type="button"
          aria-label="Làm mới danh sách"
          disabled={data.isFetching}
          onClick={() => {
            void data.refetch();
            void summary.refetch();
          }}
        >
          <RefreshCw size={18} />
        </button>
      </header>
      <article>
        <DateFilter day={day} set={set} />
        {summary.error ? (
          <ErrorBox error={summary.error} retry={() => summary.refetch()} />
        ) : summary.isLoading ? (
          <Loading />
        ) : (
          <>
            <h3>Lượt ca tại {filtered.length} cơ sở</h3>
            <Stats
              counts={totals(filtered.flatMap((r) => info[r.id]?.shifts || []))}
            />
          </>
        )}
        <div className="cq-filters">
          <label>
            <Search size={18} />
            <input
              placeholder="Tên cơ sở hoặc chủ cơ sở"
              aria-label="Tìm tên cơ sở"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Trạng thái máy"
            value={filter}
            onChange={(e) => setFilter(e.target.value as State | "")}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(labels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        {filtered.map((r) => {
          const item = info[r.id];
          const counts = totals(item?.shifts || []);
          const arrived =
            counts.open + counts.pending_review + counts.abandoned;
          return (
            <details key={r.id} className="rc-branch">
              <summary>
                <div>
                  <b>{r.name}</b>
                  <p>Chủ cơ sở · {item?.owner || "—"}</p>
                </div>
                <span data-state={r.status}>{labels[r.status]}</span>
                <b>
                  {summary.data
                    ? arrived + "/" + (arrived + counts.waiting) + " lượt vào"
                    : "—"}
                </b>
              </summary>
              <p>
                Máy tại quầy ·{" "}
                {r.until
                  ? "Hiệu lực đến " +
                    new Date(r.until).toLocaleDateString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                    })
                  : labels[r.status]}
              </p>
              {item?.shifts.map((s, i) => (
                <div key={i}>
                  <b>{range(s)}</b>
                  <Stats counts={s} />
                </div>
              ))}
              {summary.data && !item?.shifts.length && (
                <p>Chưa có ca đã công bố.</p>
              )}
            </details>
          );
        })}
        {!filtered.length && <p>Không tìm thấy cơ sở phù hợp.</p>}
      </article>
      <p>
        Chỉ chủ cơ sở được kích hoạt hoặc thu hồi máy. Trang quản trị không hiển
        thị mã chấm công.
      </p>
    </div>
  );
}
