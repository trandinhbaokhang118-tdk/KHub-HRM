import { useEffect, useState } from "react";
import { BrandLogo } from "./Brand";
import {
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  Clock3,
  ScanLine,
  KeyRound,
  ExternalLink,
  Monitor,
} from "lucide-react";
import { api, ApiError } from "./api";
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

const issues = {
  profile: {
    title: "Đăng nhập để xem mã tại quầy",
    detail:
      "Mở Điểm danh nhân viên bằng tài khoản chủ cơ sở. Chỉ máy đã kích hoạt tại quầy mới hiển thị mã sau khi đăng xuất.",
  },
  access: {
    title: "Không thể xem mã của cơ sở này",
    detail: "Kiểm tra tài khoản chủ cơ sở và chi nhánh đang chọn.",
  },
  policy: {
    title: "Mã tại quầy chưa hoạt động",
    detail:
      "Kiểm tra phương thức chấm công và thời hạn kích hoạt máy tại quầy.",
  },
  network: {
    title: "Chưa tải được mã tại quầy",
    detail: "Kiểm tra kết nối mạng. KHub sẽ tự thử lại sau 10 giây.",
  },
};

async function readDisplay(
  signal: AbortSignal,
  branchId?: string,
  embedded = false,
) {
  // A paired kiosk works without an account. A branch link must never show another branch.
  if (!embedded) {
    const response = await fetch("/api/v1/attendance-device/display", {
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
    if (response.ok) {
      const screen: Screen = await response.json();
      if (!branchId || branchId === screen.branch_id) return screen;
    } else if (response.status !== 403 && response.status !== 409) {
      throw new Error();
    }
    if (!branchId) return response.status === 409 ? "policy" : "profile";
  }
  try {
    const screen = await api<Screen>(
      "/attendance-device/owner-display",
      "GET",
      undefined,
      true,
      undefined,
      branchId,
    );
    return screen.branch_id === branchId ? screen : "access";
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return "profile";
      if (error.status === 403) return "access";
      if (error.status === 409) return "policy";
    }
    throw error;
  }
}

function DisplayLink({ branchId }: { branchId: string }) {
  return (
    <a
      className="cd-open"
      href={`/clock-display#branch=${encodeURIComponent(branchId)}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      <ExternalLink size={17} aria-hidden="true" /> Mở màn hình tại quầy
    </a>
  );
}

export function ClockDisplay({ branchId }: { branchId?: string } = {}) {
  const selectedBranch =
    branchId ||
    new URLSearchParams(window.location.hash.slice(1)).get("branch") ||
    undefined;
  const [screen, setScreen] = useState<Screen | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [issue, setIssue] = useState<keyof typeof issues | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true,
      deadline = 0,
      wallDeadline = 0,
      busy = false;
    let controller: AbortController | undefined;
    async function update() {
      if (!active || document.hidden || busy) return;
      if (deadline === Infinity) return;
      const now = performance.now();
      const wallNow = Date.now();
      // performance.now() can pause while the kiosk computer sleeps.
      const left = Math.min(deadline - now, wallDeadline - wallNow);
      if (left > 0) {
        setRemaining(Math.ceil(left / 1000));
        return;
      }
      setScreen(null);
      setIssue(null);
      busy = true;
      controller = new AbortController();
      const timer = setTimeout(() => controller?.abort(), 15000);
      try {
        const data = await readDisplay(
          controller.signal,
          selectedBranch,
          !!branchId,
        );
        if (!active || document.hidden) return;
        if (typeof data === "string") {
          setIssue(data);
          // Only retry a pairing failure on explicit request or return to this tab.
          deadline = Infinity;
          return;
        }
        deadline = now + data.remaining_ms;
        wallDeadline = wallNow + data.remaining_ms;
        if (deadline > performance.now() && wallDeadline > Date.now()) {
          setScreen(data);
          setRemaining(Math.ceil((deadline - performance.now()) / 1000));
        }
      } catch {
        if (active) {
          setIssue("network");
          deadline = performance.now() + 10000;
          wallDeadline = Date.now() + 10000;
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
    function restore(event: PageTransitionEvent) {
      if (event.persisted) resume();
    }
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", restore);
    void update();
    const id = window.setInterval(() => void update(), 500);
    return () => {
      active = false;
      clearInterval(id);
      controller?.abort();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", restore);
    };
  }, [branchId, selectedBranch, attempt]);
  const now = screen ? new Date(screen.expires_at_ms - remaining * 1000) : null;
  const zone = "Asia/Ho_Chi_Minh";
  return (
    <div className="clock-display">
      <header>
        <BrandLogo />
        <span>Chấm công tại quầy</span>
        <a className="cd-home" href="/app">
          <ArrowLeft size={17} aria-hidden="true" /> Về tổng quan
        </a>
      </header>
      {screen && now ? (
        <section>
          {branchId && <DisplayLink branchId={branchId} />}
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
                {remaining <= 8 ? (
                  <p role="status">
                    Mã sắp đổi. Chờ {remaining} giây rồi nhập mã mới.
                  </p>
                ) : (
                  <p>
                    Mở <b>Chấm công QR</b> trên thiết bị cá nhân và chọn{" "}
                    <b>Nhập mã</b>.
                  </p>
                )}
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
        <section className="cd-empty" role="status">
          {issue ? (
            <>
              <Monitor size={28} aria-hidden="true" />
              <h1>{issues[issue].title}</h1>
              <p>{issues[issue].detail}</p>
              <div className="cd-actions">
                {issue === "profile" && (
                  <a href="/attendance-qr">Điểm danh nhân viên</a>
                )}
                {branchId && issue === "policy" && (
                  <a href="/settings?section=attendance#os-device-settings">
                    Mở Cài đặt chấm công
                  </a>
                )}
                <Button
                  variant={
                    issue === "profile" || (branchId && issue === "policy")
                      ? "secondary"
                      : "primary"
                  }
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  <RefreshCw size={16} aria-hidden="true" /> Kiểm tra lại
                </Button>
              </div>
            </>
          ) : (
            <p>Đang tải mã tại quầy…</p>
          )}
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
          ? "Cơ sở đã kích hoạt đến " +
            new Date(until!).toLocaleDateString("vi-VN")
          : "Chưa kích hoạt"}{" "}
        · Chủ cơ sở có thể xem mã trên mọi trình duyệt đã đăng nhập.
      </p>
      <p>
        Chỉ cần kích hoạt một máy cố định để hiển thị mã khi đã đăng xuất. Không
        thay máy khi đổi trình duyệt cá nhân.
      </p>
      {active && <DisplayLink branchId={me.branch.id} />}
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
