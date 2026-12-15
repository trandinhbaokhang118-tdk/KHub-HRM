import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  Copy,
  Gift,
  ChevronDown,
  Eye,
  RotateCw,
  Megaphone,
  Store,
  Sparkles,
} from "lucide-react";
import { api } from "../api";
import { Modal, ErrorBox, Loading } from "../components";
import { useWorkspace } from "../workspace";
import type { BranchOption } from "./Branches";
import { formatPrice, subscriptionPlans } from "./subscription-plans";
import "./brand.css";

const date = (s: string) =>
  new Date(s).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });
type Referral = {
  created: string;
  earned: string | null;
  applied: string | null;
};
function Referrals() {
  const { me } = useWorkspace();
  const { data, error } = useQuery({
    queryKey: ["referrals", me.branch.id],
    queryFn: () =>
      api<{ branch: string; code: string; items: Referral[] }>(
        "/brand/referrals",
      ),
  });
  const [show, open] = useState(false);
  const [message, set] = useState("");
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading label="Đang tải mã giới thiệu…" />;
  const success = data.items.filter((i) => i.earned);
  return (
    <section className="brand-ref">
      <button className="brand-summary" onClick={() => open(true)}>
        Đã giới thiệu · {data.items.length}
      </button>
      <div className="brand-offer">
        <h2>Giới thiệu KHub, nhận thêm 3 tháng</h2>
        <div className="brand-art" aria-hidden>
          <span>
            <Megaphone size={62} />
          </span>
          <Gift size={90} />
          <span>
            <Store size={62} />
          </span>
          <Sparkles size={34} />
        </div>
        <div className="brand-code">
          <span>Mã của {data.branch}</span>
          <strong>{data.code}</strong>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(data.code);
                set("Đã sao chép");
              } catch {
                set("Hãy chọn và sao chép mã bên cạnh");
              }
            }}
          >
            <Copy size={16} />
            {message || "Sao chép"}
          </button>
        </div>
      </div>
      <article>
        <h3>Đối tượng tham gia</h3>
        <p>
          Chủ quán, chủ thương hiệu và chủ chuỗi đang dùng KHub để quản lý nhân
          sự.
        </p>
        <h3>Phần quà cho người giới thiệu</h3>
        <p>
          Mỗi khách hàng mới mua bản quyền thành công, chi nhánh chia sẻ mã được
          tặng <b>3 tháng sử dụng KHub</b>. Không giới hạn số lượt giới thiệu.
        </p>
        <h3>Cách thức tham gia</h3>
        <ol>
          <li>Sao chép mã bên cạnh và gửi cho chủ quán bạn muốn giới thiệu.</li>
          <li>
            Người được mời nhập mã khi đăng ký tài khoản chủ cơ sở và xác thực
            email.
          </li>
          <li>
            Khi KHub xác nhận thanh toán đầu tiên, hệ thống tự động cộng thưởng
            vào gói của chi nhánh giới thiệu.
          </li>
        </ol>
        <p>
          Gói còn hạn được cộng thêm 3 tháng vào ngày hết hạn. Nếu chưa mua hoặc
          gói đã hết hạn, bạn sẽ nhận đủ thời gian tích lũy khi mua bất kỳ gói
          nào.
        </p>
        <p className="brand-note">
          Chỉ áp dụng cho tài khoản chủ mới. Mỗi tài khoản được tính một lần.
          Đơn thử nghiệm, đã hủy hoặc đang đối soát không được tính.
        </p>
      </article>
      {show && (
        <Modal open title="Đã giới thiệu" onClose={() => open(false)}>
          <p>
            {success.length} lượt thành công · {success.length * 3} tháng thưởng
            · {success.filter((i) => !i.applied).length * 3} tháng chờ cộng
          </p>
          {!data.items.length && <p>Chưa có người đăng ký bằng mã này.</p>}
          {data.items.map((r, i) => (
            <p key={i}>
              {date(r.created)} ·{" "}
              {r.applied
                ? "Đã cộng 3 tháng"
                : r.earned
                  ? "Đã tích lũy 3 tháng"
                  : "Chờ mua bản quyền"}
            </p>
          ))}
        </Modal>
      )}
    </section>
  );
}
type Order = {
  id: string;
  branch_id: string;
  branch: string;
  contact: string;
  login: string;
  amount_vnd: number;
  status: string;
  expires_at: string;
  created_at: string;
  plan_name: string;
  months: number;
  environment: string;
  method: string;
};
type Activity = {
  id: string;
  branch: string;
  actor: string;
  action: string;
  role: string;
  resource: string;
  created_at: string;
};
const roles: Record<string, string> = {
  owner: "Chủ thương hiệu",
  employee: "Nhân viên",
  admin: "Quản trị viên",
};
const terms: Record<string, string> = {
  employee: "Nhân viên",
  employees: "Nhân viên",
  auth: "Tài khoản",
  schedule: "Lịch làm việc",
  publish: "Công bố",
  create: "Tạo",
  update: "Cập nhật",
  edit: "Sửa",
  delete: "Xóa",
  invite: "Mời",
  invitation: "Lời mời",
  branch: "Chi nhánh",
  contract: "Hợp đồng",
  shift: "Ca làm",
  approve: "Duyệt",
  reject: "Từ chối",
  attendance: "Chấm công",
  payroll: "Lương",
  cancel: "Hủy",
  subscription: "Bản quyền",
  order: "Đơn hàng",
  payment: "Thanh toán",
  confirm: "Xác nhận",
  referral: "Giới thiệu",
  reward: "Cộng thưởng",
  login: "Đăng nhập",
  logout: "Đăng xuất",
  assign: "Phân công",
  register: "Đăng ký",
  owner: "Chủ thương hiệu",
  leave: "Nghỉ phép",
  task: "Công việc",
  review: "Đối soát",
  request: "Yêu cầu",
  settings: "Cài đặt",
  profile: "Hồ sơ",
  access: "Quyền truy cập",
  management: "Quản lý",
  revoke: "Thu hồi",
  sessions: "Phiên đăng nhập",
  all: "Tất cả",
  password: "Mật khẩu",
  skill: "Kỹ năng",
  archive: "Lưu trữ",
  period: "Kỳ làm việc",
  registration: "Đăng ký",
  template: "Mẫu",
  draft: "Bản nháp",
  assignment: "Phân công",
  notifications: "Thông báo",
  read: "Đã đọc",
  version: "Phiên bản",
  position: "Vị trí",
  department: "Phòng ban",
  swap: "Đổi ca",
  incident: "Sự cố",
  staff: "Nhân sự",
  catalog: "Danh mục",
  message: "Tin nhắn",
  bank: "Ngân hàng",
  amount: "Số tiền",
  timing: "Thời điểm",
  capacity: "Hạn mức",
  cancelled: "Đã hủy",
  void: "Hoàn hủy",
  send: "Gửi",
  rejects: "Từ chối",
  import: "Nhập",
  export: "Xuất",
  delete_many: "Xóa nhiều",
  restore: "Khôi phục",
  disable: "Tắt",
  enable: "Bật",
  device: "Thiết bị",
  admin: "Quản trị",
  branch_role: "Vai trò",
  role: "Vai trò",
  requester: "Người yêu cầu",
  save: "Lưu",
  remove: "Gỡ",
  permission: "Phân quyền",
  permissions: "Phân quyền",
  account: "Tài khoản",
  check: "Kiểm tra",
  change: "Thay đổi",
};
const titles: Record<string, string> = {
  "auth.invitation.create": "Mời nhân viên",
  "auth.invitation.revoke": "Thu hồi lời mời",
  "subscription.order.create": "Tạo đơn mua bản quyền",
  "subscription.order.cancel": "Hủy đơn mua bản quyền",
  "subscription.payment.confirm": "Xác nhận thanh toán bản quyền",
  "referral.reward": "Nhận thưởng giới thiệu",
  "notifications_read_all.update": "Đánh dấu tất cả thông báo đã đọc",
  "notifications_read.update": "Đọc thông báo",
  "employee.create": "Thêm nhân viên",
  "employee.update": "Sửa hồ sơ nhân viên",
  "employee.archive": "Lưu trữ nhân viên",
};
const label = (s: string) =>
  titles[s] ||
  s
    .split(/[._]/)
    .map((w) => terms[w] || w)
    .join(" · ");
const status = (o: Order) =>
  o.status === "pending" && Date.parse(o.expires_at) <= Date.now()
    ? "expired"
    : o.status;
const states: Record<string, string> = {
  pending: "Chờ thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã hủy",
  expired: "Hết hạn",
  review_required: "Chờ đối soát",
};
function Buy({
  branches,
  refresh,
}: {
  branches: BranchOption[];
  refresh: () => void;
}) {
  const nav = useNavigate();
  const [mode, set] = useState("");
  const [selected, pick] = useState<string[]>([]);
  const [plan, choose] = useState(0);
  const [months, period] = useState(1);
  const [busy, wait] = useState(false);
  const [failure, fail] = useState("");
  const current = subscriptionPlans[plan];
  const multi = mode === "multi";
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mode !== "menu") return;
    function close(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Node)) set("");
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") set("");
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [mode]);
  async function buy() {
    if (!multi) return nav("/branches/" + selected[0] + "/subscription");
    wait(true);
    const failed: string[] = [];
    const errors: string[] = [];
    for (const id of selected) {
      try {
        await api(
          "/branches/" + id + "/subscription/orders",
          "POST",
          { plan_code: current.code, months, method: "BANK_TRANSFER" },
          true,
          crypto.randomUUID(),
          id,
        );
      } catch (e) {
        failed.push(id);
        errors.push(
          branches.find((b) => b.id === id)?.name +
            " · " +
            (e as Error).message,
        );
      }
    }
    wait(false);
    refresh();
    pick(failed);
    fail(errors.join(" / "));
    if (!failed.length) set("");
  }
  return (
    <div ref={menu} className="brand-buy">
      <button
        aria-expanded={mode === "menu"}
        onClick={() => set(mode ? "" : "menu")}
      >
        <ChevronDown size={18} />
        Mua bản quyền
      </button>
      {mode === "menu" && (
        <div>
          <button
            onClick={() => {
              set("single");
              pick([]);
              fail("");
            }}
          >
            Mua cho một chi nhánh
          </button>
          <button
            onClick={() => {
              set("multi");
              pick([]);
              fail("");
            }}
          >
            Mua cho nhiều chi nhánh
          </button>
        </div>
      )}
      {(multi || mode === "single") && (
        <Modal
          open
          title={multi ? "Mua cho nhiều chi nhánh" : "Mua cho một chi nhánh"}
          onClose={() => {
            if (!busy) set("");
          }}
        >
          <fieldset className="brand-choose" disabled={busy}>
            {branches.map((b) => (
              <label key={b.id}>
                <input
                  type={multi ? "checkbox" : "radio"}
                  name="branches"
                  checked={selected.includes(b.id)}
                  onChange={(e) =>
                    pick(
                      !multi
                        ? [b.id]
                        : e.target.checked
                          ? [...selected, b.id]
                          : selected.filter((x) => x !== b.id),
                    )
                  }
                />
                {b.name}
              </label>
            ))}
            {multi && (
              <>
                <label>
                  Gói{" "}
                  <select
                    value={plan}
                    onChange={(e) => choose(+e.target.value)}
                  >
                    {subscriptionPlans.map((p, i) => (
                      <option key={p.code} value={i}>
                        {p.name} · {formatPrice(p.monthlyPrice)}/tháng
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Thời hạn{" "}
                  <select
                    value={months}
                    onChange={(e) => period(+e.target.value)}
                  >
                    {[1, 3, 6, 12].map((m) => (
                      <option key={m} value={m}>
                        {m} tháng
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  Mỗi chi nhánh có một đơn chuyển khoản riêng. Mở từng đơn trong
                  lịch sử để thanh toán. Gia hạn cùng gói cộng tiếp thời hạn còn
                  lại. Đổi gói tính từ lúc thanh toán, không hoàn hoặc bù tiền
                  gói cũ.
                </p>
                <b>
                  {selected.length} chi nhánh ·{" "}
                  {formatPrice(selected.length * months * current.monthlyPrice)}
                </b>
              </>
            )}
            {failure && <p role="alert">{failure}</p>}
            <button
              className="button"
              disabled={!selected.length || busy}
              onClick={buy}
            >
              {busy
                ? "Đang tạo đơn…"
                : multi
                  ? "Tạo đơn thanh toán"
                  : "Chọn gói"}
            </button>
          </fieldset>
        </Modal>
      )}
    </div>
  );
}

export function BrandPage({ path }: { path: string }) {
  if (path === "/referral/overview") return <Referrals />;
  return <History activity={path === "/activity-log"} />;
}
function History({ activity }: { activity: boolean }) {
  const [page, go] = useState(1);
  const [size, limit] = useState(20);
  const form = useRef<HTMLFormElement>(null);
  const [filters, apply] = useState("");
  const [detail, view] = useState<Order | Activity | null>(null);
  const [failure, fail] = useState<unknown>(null);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<BranchOption[]>("/branches"),
  });
  const endpoint = activity ? "activity" : "orders";
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["brand", endpoint, page, size, filters],
    queryFn: () =>
      api<{ total: number; actions?: string[]; items: (Order | Activity)[] }>(
        "/brand/" +
          endpoint +
          "?page=" +
          page +
          "&size=" +
          size +
          "&" +
          filters,
      ),
    refetchInterval: activity ? false : 15000,
  });
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / size));
  async function cancel(o: Order) {
    if (!confirm("Chỉ hủy nếu bạn chưa chuyển tiền. Hủy đơn " + o.id + "?"))
      return;
    try {
      fail(null);
      await api(
        "/brand/orders/" + o.id + "/cancel",
        "POST",
        undefined,
        true,
        undefined,
        o.branch_id,
      );
      await refetch();
    } catch (e) {
      fail(e);
    }
  }
  return (
    <section className="brand-history">
      <header>
        <form
          ref={form}
          onSubmit={(e) => {
            e.preventDefault();
            apply(
              new URLSearchParams(
                new FormData(e.currentTarget) as unknown as Record<
                  string,
                  string
                >,
              ).toString(),
            );
            go(1);
          }}
          onReset={() => {
            apply("");
            go(1);
          }}
        >
          {activity ? (
            <>
              <select aria-label="Chi nhánh" name="branch">
                <option value="">Tất cả chi nhánh</option>
                {branches.data?.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input name="month" type="month" aria-label="Tháng thao tác" />
              <select aria-label="Vai trò" name="role">
                <option value="">Tất cả vai trò</option>
                {Object.entries(roles).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select aria-label="Thao tác" name="action">
                <option value="">Tất cả thao tác</option>
                {data?.actions?.map((a) => (
                  <option key={a} value={a}>
                    {label(a)}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <input name="branch" placeholder="Tên hoặc mã chi nhánh" />
              <input name="invoice" placeholder="Mã đơn hàng" />
            </>
          )}
          <button>Lọc</button>
          <button
            type="reset"
            aria-label="Đặt lại"
            onClick={() => void refetch()}
          >
            <RotateCw size={16} />
          </button>
        </form>
        {!activity && (
          <Buy
            branches={branches.data?.filter((b) => b.active) ?? []}
            refresh={() => {
              form.current?.reset();
              go(1);
              apply("");
              void refetch();
            }}
          />
        )}
      </header>
      {!!(error || failure || branches.error) && (
        <ErrorBox error={error || failure || branches.error} />
      )}
      <div className="brand-grid">
        <table>
          <thead>
            <tr>
              {(activity
                ? [
                    "#",
                    "Ngày thao tác",
                    "Người thao tác",
                    "Chi nhánh",
                    "Thao tác",
                    "Xem chi tiết",
                  ]
                : [
                    "#",
                    "Mã đơn hàng",
                    "Chi nhánh",
                    "Thông tin liên hệ",
                    "Tổng tiền",
                    "Trạng thái",
                    "Thao tác",
                  ]
              ).map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.items.map((r, i) => (
              <tr key={r.id}>
                <td>{(page - 1) * size + i + 1}</td>
                {"action" in r ? (
                  <>
                    <td>{date(r.created_at)}</td>
                    <td>
                      {r.actor}
                      <small>{roles[r.role]}</small>
                    </td>
                    <td>{r.branch}</td>
                    <td>{label(r.action)}</td>
                  </>
                ) : (
                  <>
                    <td>
                      <button className="brand-id" onClick={() => view(r)}>
                        {r.id}
                      </button>
                      <small>
                        {r.plan_name} · {r.months} tháng{" "}
                        {r.environment === "sandbox" ? "· Thử nghiệm" : ""}
                      </small>
                    </td>
                    <td>{r.branch}</td>
                    <td>
                      {r.contact}
                      <small>{r.login}</small>
                    </td>
                    <td>{formatPrice(r.amount_vnd)}</td>
                    <td className={status(r)}>{states[status(r)]}</td>
                  </>
                )}
                <td>
                  <div className="brand-actions">
                    <button aria-label="Xem chi tiết" onClick={() => view(r)}>
                      <Eye size={16} />
                    </button>
                    {"status" in r && status(r) === "pending" && (
                      <>
                        <Link
                          to={
                            "/branches/" +
                            r.branch_id +
                            "/subscription?payment=" +
                            r.id
                          }
                        >
                          Thanh toán lại
                        </Link>
                        <button onClick={() => cancel(r)}>Hủy</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isLoading ? (
          <Loading label="Đang tải lịch sử…" />
        ) : (
          data && !data.items.length && <p>Chưa có dữ liệu</p>
        )}
      </div>
      <footer>
        <select
          aria-label="Số dòng"
          value={size}
          onChange={(e) => {
            limit(+e.target.value);
            go(1);
          }}
        >
          {[10, 20, 50, 100].map((n) => (
            <option key={n} value={n}>
              {n} / trang
            </option>
          ))}
        </select>
        Tổng {data?.total ?? 0}
        <button disabled={page === 1} onClick={() => go(1)}>
          «
        </button>
        <button disabled={page === 1} onClick={() => go(page - 1)}>
          ‹
        </button>
        {page} / {pages}
        <button disabled={page >= pages} onClick={() => go(page + 1)}>
          ›
        </button>
        <button disabled={page >= pages} onClick={() => go(pages)}>
          »
        </button>
      </footer>
      {detail && (
        <Modal
          open
          title={"action" in detail ? "Chi tiết thao tác" : "Chi tiết đơn hàng"}
          onClose={() => view(null)}
        >
          <p>
            {detail.branch} · {date(detail.created_at)}
          </p>
          {"action" in detail ? (
            <>
              <h3>{label(detail.action)}</h3>
              <p>
                {detail.actor} · {roles[detail.role]}
              </p>
              <p>Mã thao tác: {detail.action}</p>
              <p>Đối tượng: {detail.resource}</p>
            </>
          ) : (
            <>
              <p>{detail.id}</p>
              <h3>
                {detail.plan_name} · {detail.months} tháng ·{" "}
                {formatPrice(detail.amount_vnd)}
              </h3>
              <p>
                {states[status(detail)]} ·{" "}
                {detail.method === "CARD" ? "Thẻ quốc tế" : "Chuyển khoản"}
              </p>
              {["pending", "paid"].includes(status(detail)) && (
                <Link
                  to={
                    "/branches/" +
                    detail.branch_id +
                    "/subscription?payment=" +
                    detail.id
                  }
                >
                  {detail.status === "paid"
                    ? "Xem biên nhận"
                    : "Tiếp tục thanh toán"}
                </Link>
              )}
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
