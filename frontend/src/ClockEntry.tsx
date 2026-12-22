import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { QrCode } from "lucide-react";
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
            "Không mở được camera. Hãy cấp quyền camera hoặc nhập mã 8 số.",
          );
      }
    }
    void open();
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
  code,
  change,
  busy,
}: {
  branch: string;
  code: string;
  change: (value: string) => void;
  busy: boolean;
}) {
  const [reading, setReading] = useState(false);
  const [notice, setNotice] = useState("");
  const [expiry, setExpiry] = useState(0);
  const location = useLocation(),
    navigate = useNavigate();
  useEffect(() => {
    if (
      location.pathname !== "/attendance" ||
      !location.hash.includes("clock=")
    )
      return;
    const data = clockLink(
      window.location.origin + location.pathname + location.hash,
      window.location.origin,
      branch,
    );
    change(data?.code || "");
    setExpiry(data?.expires || 0);
    setNotice(
      data
        ? "Đã nhận QR. Xác minh ngay để ghi công."
        : "QR không hợp lệ hoặc đã hết hạn. Hãy quét lại.",
    );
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
  return (
    <div className="clock-entry">
      <Button
        variant="secondary"
        disabled={busy}
        onClick={() => setReading(true)}
      >
        <QrCode size={19} /> Quét QR tại quầy
      </Button>
      <label>
        Hoặc nhập mã 8 số
        <input
          inputMode="numeric"
          autoComplete="off"
          placeholder="Mã tại quầy"
          maxLength={8}
          disabled={busy}
          value={code}
          onChange={(e) => {
            setExpiry(0);
            setNotice("");
            change(e.target.value.replace(/[^0-9]/g, ""));
          }}
        />
      </label>
      <small role="status">
        {notice ||
          "QR và mã số đổi mỗi phút. Sau khi gửi mã, bạn có 90 giây để hoàn tất xác minh."}
      </small>
      {reading && (
        <Reader
          branch={branch}
          close={() => setReading(false)}
          done={(data) => {
            setReading(false);
            change(data.code);
            setExpiry(data.expires);
            setNotice("Đã nhận QR. Xác minh ngay để ghi công.");
          }}
        />
      )}
    </div>
  );
}
