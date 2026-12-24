import { useEffect, useState } from "react";
import { BrandLogo } from "./Brand";
import {
  RefreshCw,
  ShieldCheck,
  Clock3,
  ScanLine,
  KeyRound,
  ExternalLink,
} from "lucide-react";
import { api } from "./api";
import { Button, Field, ErrorBox, Modal } from "./components";
import { useWorkspace } from "./workspace";
import "./clock-display.css";

type Screen = {
  branch_id: string;
  expires_at_ms: number;
  qr: string;
  name: string;
  code: string;
  remaining_ms: number;
};

// No account refresh or employee data on this screen.
export function ClockDisplay({ branchId }: { branchId?: string } = {}) {
  const [screen, setScreen] = useState<Screen | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true,
      deadline = 0,
      busy = false;
    let controller: AbortController | undefined;
    async function update() {
      if (!active || document.hidden || busy) return;
      const now = performance.now();
      if (deadline > now) {
        setRemaining(Math.ceil((deadline - now) / 1000));
        return;
      }
      setScreen(null);
      busy = true;
      controller = new AbortController();
      const timer = setTimeout(() => controller?.abort(), 15000);
      try {
        const response = await fetch("/api/v1/attendance-device/display", {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 403 || response.status === 409) {
          if (!active) return;
          setMessage(
            response.status === 403
              ? "Trình duyệt này chưa được kích hoạt hoặc đã bị thu hồi."
              : "Cơ sở chưa bật chấm công bằng QR.",
          );
          deadline = performance.now() + 10000;
          return;
        }
        if (!response.ok) throw new Error();
        const data: Screen = await response.json();
        if (branchId && branchId !== data.branch_id) {
          if (!active) return;
          setMessage("Trình duyệt này đang hiển thị mã cho cơ sở khác.");
          deadline = performance.now() + 10000;
          return;
        }
        if (!active || document.hidden) return;
        deadline = now + data.remaining_ms;
        if (deadline > performance.now()) {
          setScreen(data);
          setRemaining(Math.ceil((deadline - performance.now()) / 1000));
        }
      } catch {
        if (active) {
          setMessage(
            "Không lấy được mã. Kiểm tra kết nối và quyền kích hoạt máy này.",
          );
          deadline = performance.now() + 10000;
        }
      } finally {
        clearTimeout(timer);
        busy = false;
      }
    }
    function resume() {
      deadline = 0;
      setScreen(null);
      void update();
    }
    document.addEventListener("visibilitychange", resume);
    void update();
    const id = window.setInterval(() => void update(), 500);
    return () => {
      active = false;
      clearInterval(id);
      controller?.abort();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [branchId]);
  const now = screen ? new Date(screen.expires_at_ms - remaining * 1000) : null;
  const zone = "Asia/Ho_Chi_Minh";
  return (
    <div className="clock-display">
      <header>
        <BrandLogo />
        <span>Chấm công tại quầy</span>
      </header>
      {screen && now ? (
        <section>
          <div className="cd-head">
            <div>
              <div className="cd-live">
                <i />
                Đang hoạt động
              </div>
              <h1>{screen.name}</h1>
            </div>
            <div className="cd-time">
              <b>
                <Clock3 size={22} />
                {now.toLocaleTimeString("vi-VN", {
                  timeZone: zone,
                  hourCycle: "h23",
                })}
              </b>
              <span>
                {now.toLocaleDateString("vi-VN", {
                  timeZone: zone,
                  weekday: "long",
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>
          <div className="cd-card">
            <div className="cd-content">
              <div className="cd-scan">
                <div className="cd-frame">
                  <img alt="QR chấm công tại quầy" src={screen.qr} />
                </div>
                <h2>
                  <ScanLine />
                  Quét mã QR
                </h2>
              </div>
              <div className="cd-or">
                <span>hoặc</span>
              </div>
              <div className="cd-pin">
                <h2>
                  <KeyRound />
                  Nhập mã tại quầy
                </h2>
                <strong aria-label={"Mã " + screen.code}>
                  {screen.code.split("").map((n, i) => (
                    <span key={i}>{n}</span>
                  ))}
                </strong>
                <p>
                  Mở <b>Chấm công QR</b> trên thiết bị cá nhân và chọn{" "}
                  <b>Nhập mã</b>.
                </p>
              </div>
            </div>
            <div className="cd-counter">
              <RefreshCw size={17} />
              <span>
                Đổi mã sau <b>{remaining} giây</b>
              </span>
              <div
                role="progressbar"
                aria-label="Thời gian còn lại"
                aria-valuenow={remaining}
                aria-valuemin={0}
                aria-valuemax={60}
              >
                <i style={{ width: (remaining / 60) * 100 + "%" }} />
              </div>
            </div>
          </div>
          <footer>
            <ShieldCheck size={18} />
            Chỉ sử dụng tại cơ sở. Không chia sẻ mã cho người khác.
          </footer>
        </section>
      ) : (
        <section className="cd-empty">
          <h1>{message || "Đang tải mã tại quầy…"}</h1>
          {branchId && message && (
            <a href="/settings?section=attendance#os-device-settings">
              Mở Cài đặt chấm công
            </a>
          )}
          <Button onClick={() => window.location.reload()}>Tải lại</Button>
        </section>
      )}
    </div>
  );
}

export function DisplaySettings({
  until,
  refresh,
}: {
  until?: string | null;
  refresh: () => void;
}) {
  const { me } = useWorkspace();
  const [choice, setChoice] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [result, setResult] = useState("");
  if (me.role !== "owner") return null;
  const active = !!until && Date.parse(until) > Date.now();
  async function change(password: string) {
    if (busy || choice === null) return;
    setBusy(true);
    setError(null);
    try {
      await api("/attendance-device/display", "POST", {
        enable: choice,
        password,
        version: until ?? null,
      });
      setResult(
        choice
          ? "Đã kích hoạt. Đăng xuất tài khoản chủ cơ sở trước khi để máy tại quầy."
          : "Đã thu hồi máy hiển thị.",
      );
      setChoice(null);
      refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="clock-pair">
      <h3>Máy hiển thị mã tại quầy</h3>
      <p>
        {active
          ? "Đang bật đến " + new Date(until!).toLocaleDateString("vi-VN")
          : "Chưa kích hoạt"}{" "}
        · Mỗi cơ sở dùng một trình duyệt cố định.
      </p>
      <p>
        Kích hoạt trên máy tại quầy, lưu đường dẫn bên dưới rồi đăng xuất. Nhân
        viên quét QR hoặc nhập mã đổi mỗi phút và xác minh trên thiết bị riêng.
      </p>
      <a href="/clock-display" target="_blank" rel="noopener noreferrer">
        <ExternalLink size={17} /> Mở màn hình tại quầy
      </a>
      <div>
        <Button
          variant="secondary"
          onClick={() => {
            setError(null);
            setChoice(true);
          }}
        >
          {active ? "Thay máy hiển thị" : "Kích hoạt máy này"}
        </Button>
        {active && (
          <Button
            variant="secondary"
            onClick={() => {
              setError(null);
              setChoice(false);
            }}
          >
            Thu hồi máy
          </Button>
        )}
      </div>
      {result && <p role="status">{result}</p>}
      <Modal
        open={choice !== null}
        title={choice ? "Kích hoạt máy tại quầy" : "Thu hồi máy hiển thị"}
        onClose={() => {
          if (!busy) setChoice(null);
        }}
      >
        <form
          className="clock-pair"
          onSubmit={(e) => {
            e.preventDefault();
            void change(String(new FormData(e.currentTarget).get("password")));
          }}
        >
          <p>
            {choice
              ? "Máy này sẽ được xem mã trong 90 ngày. Máy cũ mất quyền ngay. Chỉ thực hiện trên máy cố định tại cơ sở."
              : "Máy cũ và lượt xác minh bằng mã chưa hoàn tất sẽ mất hiệu lực."}
          </p>
          <Field label="Mật khẩu chủ cơ sở">
            <input
              name="password"
              autoComplete="current-password"
              type="password"
              required
            />
          </Field>
          {!!error && <ErrorBox error={error} />}
          <Button type="submit" disabled={busy}>
            {choice ? "Xác nhận kích hoạt" : "Xác nhận thu hồi"}
          </Button>
        </form>
      </Modal>
    </section>
  );
}
