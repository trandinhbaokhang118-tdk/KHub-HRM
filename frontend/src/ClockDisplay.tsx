import { useEffect, useState } from "react";
import { api } from "./api";
import { Button, Field, ErrorBox, Modal } from "./components";
import { useWorkspace } from "./workspace";
import "./clock-display.css";

type Screen = { qr: string; name: string; code: string; remaining_ms: number };

// No account refresh or employee data on this screen.
export function ClockDisplay() {
  const [screen, setScreen] = useState<Screen | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [message, setMessage] = useState("Đang tải mã tại quầy…");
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
        if (!response.ok) throw new Error();
        const data: Screen = await response.json();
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
  }, []);
  return (
    <main className="clock-display">
      <section>
        <p>KHub · Chấm công tại quầy</p>
        {screen ? (
          <>
            <h1>{screen.name}</h1>
            <div className="clock-display-pair">
              <img alt="QR chấm công tại quầy" src={screen.qr} />
              <div>
                <p>Quét QR hoặc nhập mã</p>
                <strong aria-label="Mã tại quầy">
                  {screen.code.slice(0, 4)} {screen.code.slice(4)}
                </strong>
              </div>
            </div>
            <progress
              max={60}
              value={remaining}
              aria-label="Thời gian còn lại"
            />
            <p>Mã đổi sau {remaining} giây</p>
            <small>
              Dùng thiết bị cá nhân. Không chụp hoặc gửi mã cho người khác.
            </small>
          </>
        ) : (
          <>
            <h1>{message}</h1>
            <button onClick={() => window.location.reload()}>Tải lại</button>
          </>
        )}
      </section>
    </main>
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
        Mở màn hình mã · /clock-display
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
