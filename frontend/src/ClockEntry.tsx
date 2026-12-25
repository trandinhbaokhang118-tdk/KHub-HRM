import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { QrCode, Keyboard } from "lucide-react";
import { Button, Modal } from "./components";
import { clockLink } from "./attendance-link";

function Reader({
  branch,
  done,
  close,
}: {
  branch: string;
  done: (data: { code: string; expires: number }) => void;
  close: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [notice, setNotice] = useState(
    "Đưa mã QR tại quầy vào giữa khung hình.",
  );
  const callback = useRef(done);
  useEffect(() => {
    callback.current = done;
  }, [done]);
  useEffect(() => {
    let live = true,
      stream: MediaStream | undefined,
      timer: number | undefined;
    const stop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      window.clearTimeout(timer);
    };
    async function open() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!live || !video.current) {
          stop();
          return;
        }
        const v = video.current;
        v.srcObject = stream;
        await v.play();
        const { default: read } = await import("jsqr");
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error();
        function scan() {
          if (!live || !ctx) return;
          if (v.readyState >= 2 && v.videoWidth && v.videoHeight) {
            const side = Math.min(v.videoWidth, v.videoHeight);
            const size = Math.min(640, side);
            if (canvas.width !== size || canvas.height !== size)
              canvas.width = canvas.height = size;
            ctx.drawImage(
              v,
              (v.videoWidth - side) / 2,
              (v.videoHeight - side) / 2,
              side,
              side,
              0,
              0,
              size,
              size,
            );
            const qr = read(
              ctx.getImageData(0, 0, size, size).data,
              size,
              size,
              { inversionAttempts: "dontInvert" },
            );
            if (qr) {
              const match = clockLink(qr.data, window.location.origin, branch);
              if (match) {
                stop();
                callback.current(match);
                return;
              }
              setNotice(
                "QR không đúng cơ sở hoặc đã hết hạn. Quét lại mã mới.",
              );
            }
          }
          timer = window.setTimeout(scan, 220);
        }
        scan();
      } catch {
        stop();
        if (live)
          setNotice(
            "Không mở được camera. Hãy cấp quyền camera hoặc nhập mã 4 số.",
          );
      }
    }
    // Skip mounts already cleaned up before the camera request (StrictMode).
    queueMicrotask(() => {
      if (live) void open();
    });
    return () => {
      live = false;
      stop();
    };
  }, [branch]);
  return (
    <Modal open title="Quét QR tại quầy" onClose={close}>
      <video ref={video} autoPlay muted playsInline className="clock-video" />
      <p role="status">{notice}</p>
      <Button variant="secondary" onClick={close}>
        Nhập mã thủ công
      </Button>
    </Modal>
  );
}

export function ClockEntry({
  branch,
  branchName,
  locating,
  error,
  code,
  change,
  busy,
  blocked,
  checkingOut,
  submit,
}: {
  branch: string;
  branchName: string;
  locating: string;
  error: string;
  code: string;
  change: (value: string) => void;
  busy: boolean;
  blocked: string;
  checkingOut: boolean;
  submit: () => void;
}) {
  const [manual, setManual] = useState(false);
  const digits = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (manual && !busy && error) digits.current?.focus();
  }, [manual, busy, error]);
  const [reading, setReading] = useState(false);
  const [notice, setNotice] = useState("");
  const [expiry, setExpiry] = useState(0);
  const location = useLocation(),
    navigate = useNavigate();
  useEffect(() => {
    if (location.pathname !== "/employee" || !location.hash.includes("clock="))
      return;
    const data = clockLink(
      window.location.origin + "/attendance" + location.hash,
      window.location.origin,
      branch,
    );
    setManual(false);
    change(data?.code || "");
    setExpiry(data?.expires || 0);
    setNotice(data ? "" : "QR không hợp lệ hoặc đã hết hạn. Hãy quét lại.");
    navigate(location.pathname + location.search, { replace: true });
  }, [branch, location, change, navigate]);
  useEffect(() => {
    if (!expiry || !code || busy) return;
    const timer = window.setTimeout(
      () => {
        change("");
        setExpiry(0);
        setNotice("Mã đã hết hạn. Hãy quét lại.");
      },
      Math.max(0, expiry - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [expiry, code, change, busy]);
  // Consume one complete code once, including when React replays effects.
  const sent = useRef(false);
  useEffect(() => {
    if (code.length !== 4) {
      sent.current = false;
      return;
    }
    if (sent.current || blocked || busy || (expiry && expiry <= Date.now()))
      return;
    sent.current = true;
    submit();
  }, [code, blocked, busy, expiry, submit]);
  return (
    <div className="clock-entry">
      <b>
        {checkingOut ? "Ra ca" : "Vào ca"} · {branchName}
      </b>
      <div className="ce-tabs">
        <button
          type="button"
          disabled={busy}
          aria-pressed={!manual}
          onClick={() => {
            setManual(false);
            change("");
            setNotice("");
            setExpiry(0);
            setReading(true);
          }}
        >
          <QrCode size={18} />
          Quét mã
        </button>
        <button
          type="button"
          disabled={busy}
          aria-pressed={manual}
          onClick={() => {
            setManual(true);
            setExpiry(0);
            setNotice("");
            change("");
          }}
        >
          <Keyboard size={19} />
          Nhập mã
        </button>
      </div>
      {manual ? (
        <label className="ce-number">
          Mã 4 số tại quầy
          <input
            ref={digits}
            aria-label="Mã 4 số tại quầy"
            inputMode="numeric"
            autoComplete="off"
            placeholder="••••"
            maxLength={4}
            readOnly={busy}
            value={code}
            onPaste={(event) => {
              const text = event.clipboardData.getData("text").trim();
              if (!busy && /^\d(?:[\s-]*\d){3}$/.test(text)) {
                event.preventDefault();
                change(text.replace(/\D/g, ""));
              }
            }}
            onChange={(e) =>
              change(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))
            }
          />
        </label>
      ) : code ? (
        <div className="ce-received">{blocked || "Đang xác minh…"}</div>
      ) : (
        <button
          className="ce-scan"
          type="button"
          disabled={busy}
          onClick={() => setReading(true)}
        >
          <QrCode size={28} />
          Mở camera quét QR
        </button>
      )}
      {error && !busy && !code ? (
        <p className="ce-error" role="alert">
          {error}
        </p>
      ) : (
        <small role="status">
          {code && !manual
            ? "Chưa ghi nhận chấm công."
            : busy
              ? locating || "Đang xác minh…"
              : notice ||
                blocked ||
                (checkingOut
                  ? "Quét QR hoặc nhập đủ 4 số để ra ca ngay."
                  : "Quét QR hoặc nhập đủ 4 số để vào ca ngay.")}
        </small>
      )}
      {reading && (
        <Reader
          branch={branch}
          close={() => {
            setReading(false);
            setManual(true);
          }}
          done={(data) => {
            setReading(false);
            change(data.code);
            setExpiry(data.expires);
            setNotice("");
          }}
        />
      )}
    </div>
  );
}
