import { NoticeDetail } from "./NoticeDetail";
import { PayrollConfirmations } from "./PayrollActions";
import { DevicePushSettings } from "../DevicePushSettings";
import "./employee-app.css";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Clock3,
  Bell,
  FileText,
  UserRound,
  ArrowUpRight,
} from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { Modal, ErrorBox, Loading, Badge } from "../components";
import type { OwnShift } from "../types";
import { date, clock } from "../time";

export function EmployeeHome() {
  const { me } = useWorkspace();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const query = useQuery({
    queryKey: ["employee-home-schedule", me.branch.id],
    queryFn: () => api<OwnShift[]>("/me/schedule"),
    enabled: !!me.employee_id,
    refetchInterval: 60000,
  });
  const rows = query.data || [];
  const current = rows.filter(
    (s) =>
      Date.parse(s.shift.start_at) <= now && now < Date.parse(s.shift.end_at),
  );
  const next = rows
    .filter((s) => Date.parse(s.shift.start_at) > now)
    .sort(
      (a, b) => Date.parse(a.shift.start_at) - Date.parse(b.shift.start_at),
    )[0];
  const shiftCard = (s: OwnShift, label: string) => (
    <article className="employee-shift" key={s.assignment_id}>
      <Badge>{label}</Badge>
      <h2>{s.shift.label}</h2>
      <p>
        {date(s.shift.start_at, {
          weekday: "long",
          day: "2-digit",
          month: "2-digit",
        })}
      </p>
      <strong>
        <Clock3 size={18} /> {clock(s.shift.start_at)} — {clock(s.shift.end_at)}
      </strong>
      <p>Kết thúc {date(s.shift.end_at)} · Giờ Việt Nam</p>
      <div className="employee-team">
        <span>Người làm cùng ca</span>
        {s.coworkers?.length ? (
          s.coworkers.map((name, i) => (
            <span className="employee-person" key={i}>
              {name}
            </span>
          ))
        ) : (
          <span>
            {s.coworkers
              ? "Chưa có người khác trong ca này."
              : "Chưa tải được danh sách người cùng ca."}
          </span>
        )}
      </div>
      <Link to="/my-schedule">
        Xem lịch và yêu cầu đổi ca <ArrowUpRight size={16} />
      </Link>
    </article>
  );
  return (
    <div className="employee-home">
      <header className="employee-greeting">
        <span>KHÔNG GIAN NHÂN VIÊN · {me.branch.name}</span>
        <h1>Chào {me.name}.</h1>
        <p>
          Lịch của bạn, yêu cầu của bạn. Mọi thay đổi cần người có quyền duyệt.
        </p>
      </header>
      <nav className="employee-shortcuts" aria-label="Lối tắt nhân viên">
        {[
          { to: "/my-schedule", title: "Lịch của tôi", icon: CalendarDays },
          { to: "/leave", title: "Xin nghỉ / giải trình", icon: FileText },
          { to: "/notifications", title: "Thông báo", icon: Bell },
          { to: "/profiles", title: "Hồ sơ của tôi", icon: UserRound },
        ].map((x) => (
          <Link key={x.to} to={x.to}>
            <x.icon size={22} />
            <span>{x.title}</span>
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </nav>
      <section aria-label="Ca hiện tại và sắp tới">
        {!me.employee_id ? (
          <p>Tài khoản chưa có hồ sơ nhân viên tại cơ sở này.</p>
        ) : query.isLoading ? (
          <Loading label="Đang tải ca của bạn…" />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : (
          <div className="employee-shifts">
            {current.length ? (
              current.map((s) => shiftCard(s, "ĐANG TRONG GIỜ CA"))
            ) : (
              <article className="employee-shift is-empty">
                <h2>Hiện không có ca diễn ra</h2>
                <p>
                  Chỉ hiển thị ca đã được công bố. Đây không phải trạng thái
                  check-in.
                </p>
              </article>
            )}
            {next ? (
              shiftCard(next, "CA SẮP TỚI")
            ) : (
              <article className="employee-shift is-empty">
                <h2>Chưa có ca sắp tới</h2>
                <p>Xem lịch hoặc gửi đăng ký ca để quản lý phân công.</p>
                <Link to="/availability">Đăng ký ca</Link>
              </article>
            )}
          </div>
        )}
      </section>
      <section className="employee-requests">
        <h2>Bạn cần gửi yêu cầu?</h2>
        <p>
          Theo dõi trạng thái tại từng mục. Gửi yêu cầu chưa làm thay đổi lịch
          hoặc công chính thức.
        </p>
        <div>
          {[
            { to: "/availability", name: "Đăng ký ca" },
            { to: "/leave", name: "Xin nghỉ và theo dõi duyệt" },
            { to: "/swaps", name: "Yêu cầu đổi ca" },
            { to: "/attendance", name: "Chấm công / điều chỉnh công" },
            { to: "/profiles", name: "Yêu cầu sửa hồ sơ" },
            { to: "/tasks", name: "Công việc của tôi" },
          ].map((x) => (
            <Link key={x.to} to={x.to}>
              {x.name}
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </div>
      </section>
      <section className="employee-requests">
        <h2>Thông tin từ cơ sở</h2>
        <div>
          <Link to="/internal/policies">
            Nội quy và quy định <FileText size={18} />
          </Link>
          <Link to="/internal/bulletins">
            Bản tin cơ sở <Bell size={18} />
          </Link>
          <Link to="/payroll">Phiếu lương của tôi</Link>
          <Link to="/contracts">Hợp đồng của tôi</Link>
        </div>
      </section>
    </div>
  );
}

type Notice = {
  id: string;
  message: string;
  read: boolean;
  created_at: string;
};
export function EmployeeNotifications() {
  const [error, setError] = useState<unknown>(null);
  const pending = useRef(false);
  const [reading, setReading] = useState<string | null>(null);
  const [opened, setOpened] = useState<Notice | null>(null);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<Notice[]>("/notifications"),
  });
  async function showNotice(n: Notice) {
    if (pending.current) return;
    setError(null);
    setOpened(n);
    if (n.read) return;
    pending.current = true;
    setReading(n.id);
    try {
      await api(`/notifications/${n.id}`, "PATCH");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["notifications"] }),
        client.invalidateQueries({ queryKey: ["mobile-operations"] }),
        client.invalidateQueries({ queryKey: ["message-unread"] }),
      ]);
    } catch (cause) {
      setError(cause);
    } finally {
      pending.current = false;
      setReading(null);
    }
  }
  return (
    <section className="employee-home">
      <header className="employee-greeting">
        <span>HỘP THƯ CÁ NHÂN</span>
        <h1>Thông báo của bạn</h1>
        <p>Cập nhật lịch và kết quả xử lý yêu cầu từ cơ sở.</p>
      </header>
      <PayrollConfirmations />
      <DevicePushSettings />
      {!!error && !opened && <ErrorBox error={error} />}
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.length ? (
        <p>Chưa có thông báo.</p>
      ) : (
        query.data.map((n) => (
          <button
            type="button"
            className="employee-notice khub-notice-row"
            key={n.id}
            aria-disabled={reading !== null}
            aria-busy={reading === n.id}
            onClick={() => void showNotice(n)}
          >
            <Badge tone={n.read ? "" : "amber"}>
              {n.read ? "Đã đọc" : "Chưa đọc"}
            </Badge>
            <span className="hrm-operation-preview">{n.message}</span>
            <small>
              {date(n.created_at)} · {clock(n.created_at)}
            </small>
          </button>
        ))
      )}
      <Modal
        open={opened !== null}
        title="Nội dung thông báo"
        description={null}
        backLabel="Quay lại thông báo"
        onClose={() => setOpened(null)}
      >
        {!!error && opened && (
          <ErrorBox error={error} retry={() => void showNotice(opened)} />
        )}
        {opened && (
          <NoticeDetail body={opened.message} createdAt={opened.created_at} />
        )}
      </Modal>
    </section>
  );
}
