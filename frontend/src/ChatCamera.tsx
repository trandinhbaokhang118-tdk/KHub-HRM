import { useEffect, useRef, useState } from "react";
import { Button, Modal } from "./components";

import { chatPhoto } from "./chatPhoto";
export function ChatCamera({
  close,
  fallback,
  submit,
  busy,
}: {
  close: () => void;
  fallback?: () => void;
  submit: (jpeg: string) => Promise<void>;
  busy: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [shot, setShot] = useState("");
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (shot) return;
    let active = true;
    let stream: MediaStream | undefined;
    const stop = (s: MediaStream) =>
      s.getTracks().forEach((track) => track.stop());
    async function start() {
      try {
        let result: MediaStream;
        try {
          result = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } },
            audio: false,
          });
        } catch (error) {
          if (
            !active ||
            !(error instanceof DOMException) ||
            !["NotFoundError", "OverconstrainedError"].includes(error.name)
          )
            throw error;
          result = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
        if (!active || !video.current) {
          stop(result);
          return;
        }
        stream = result;
        video.current.srcObject = result;
        await video.current.play();
        if (active) setReady(true);
      } catch (error) {
        if (stream) stop(stream);
        if (!active) return;
        const reason = error instanceof DOMException ? error.name : "";
        setNotice(
          reason === "NotAllowedError"
            ? "Trình duyệt chưa cho phép dùng camera. Hãy cấp quyền rồi thử lại."
            : reason === "NotFoundError"
              ? "Không tìm thấy camera. Hãy kết nối camera rồi thử lại."
              : "Không mở được camera. Hãy đóng ứng dụng đang dùng camera rồi thử lại.",
        );
      }
    }
    queueMicrotask(() => {
      if (active) void start();
    });
    return () => {
      active = false;
      if (stream) stop(stream);
    };
  }, [shot, attempt]);
  return (
    <Modal
      open
      title="Chụp ảnh"
      description={null}
      onClose={close}
      dismissible={!busy}
      className="chat-camera"
    >
      {shot ? (
        <img src={shot} alt="Ảnh vừa chụp" />
      ) : (
        <video ref={video} autoPlay muted playsInline hidden={!!notice} />
      )}
      {notice && <p role="alert">{notice}</p>}
      <div className="row-actions">
        {shot ? (
          <>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setReady(false);
                setNotice("");
                setShot("");
              }}
            >
              Chụp lại
            </Button>
            <Button
              disabled={busy}
              onClick={async () => {
                try {
                  await submit(shot);
                  close();
                } catch {
                  setNotice("Gửi ảnh thất bại. Hãy thử lại.");
                }
              }}
            >
              Gửi ảnh
            </Button>
          </>
        ) : (
          <>
            {fallback && (
              <Button variant="secondary" onClick={fallback}>
                Chọn ảnh từ thiết bị
              </Button>
            )}
            {notice ? (
              <Button
                onClick={() => {
                  setNotice("");
                  setReady(false);
                  setAttempt((n) => n + 1);
                }}
              >
                Thử lại
              </Button>
            ) : (
              <Button
                disabled={!ready}
                onClick={async () => {
                  try {
                    if (video.current) setShot(chatPhoto(video.current));
                  } catch {
                    setNotice("Không chụp được ảnh. Hãy thử lại.");
                  }
                }}
              >
                Chụp
              </Button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
