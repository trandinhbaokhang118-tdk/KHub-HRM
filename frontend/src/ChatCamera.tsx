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
  fallback: () => void;
  submit: (jpeg: string) => Promise<void>;
  busy: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [shot, setShot] = useState("");
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (shot) return;
    let active = true;
    let stream: MediaStream | undefined;
    const stop = (s: MediaStream) =>
      s.getTracks().forEach((track) => track.stop());
    async function start() {
      try {
        const result = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active || !video.current) {
          stop(result);
          return;
        }
        stream = result;
        video.current.srcObject = result;
        await video.current.play();
        if (active) setReady(true);
      } catch {
        if (stream) stop(stream);
        if (active)
          setNotice(
            "Không mở được camera. Kiểm tra quyền camera của trình duyệt hoặc chọn ảnh có sẵn.",
          );
      }
    }
    void start();
    return () => {
      active = false;
      if (stream) stop(stream);
    };
  }, [shot]);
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
            <Button variant="secondary" onClick={fallback}>
              Chọn ảnh từ thiết bị
            </Button>
            {!notice && (
              <Button
                disabled={!ready}
                onClick={async () => {
                  try {
                    if (video.current) setShot(chatPhoto(video.current));
                  } catch {
                    setNotice("Không chụp được ảnh. Hãy chọn ảnh từ thiết bị.");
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
