import { CalendarField } from "./CalendarField";
import { useRef, useState } from "react";
import {
  AlarmClock,
  BarChart3,
  Camera,
  ChevronRight,
  FilePlus2,
  Images,
  Paperclip,
  Send,
  Smile,
} from "lucide-react";
import { api } from "./api";
import { ErrorBox, Field, Form, Modal } from "./components";
import { ChatCamera } from "./ChatCamera";
import { chatPhoto } from "./chatPhoto";
import { clock, date } from "./time";
import "./chat-reference.css";
import "./chat-interactions.css";

export type ChatPayload = {
  filename?: string;
  mime?: string;
  size?: number;
  options?: string[];
  votes?: Record<string, number>;
  due_at?: string;
};
export function ChatMessage({
  mine,
  sender,
  body,
  created,
  cid,
  mid,
  kind,
  payload,
  branch,
  refresh,
}: {
  cid: string;
  mid: string;
  mine: boolean;
  sender: string;
  body: string;
  created: string;
  kind?: string;
  payload?: ChatPayload;
  branch: string;
  refresh: () => Promise<unknown>;
}) {
  const [error, setError] = useState<unknown>(null);
  const [showTime, setShowTime] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  async function download() {
    try {
      const result = await api<{
        content_base64: string;
        mime: string;
        filename: string;
      }>(
        `/mobile/conversations/${cid}/messages/${mid}/file`,
        "GET",
        undefined,
        true,
        undefined,
        branch,
      );
      const bytes = Uint8Array.from(atob(result.content_base64), (c) =>
        c.charCodeAt(0),
      );
      if (kind === "image") {
        setPreview("data:" + result.mime + ";base64," + result.content_base64);
        return;
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: result.mime }));
      const a = document.createElement("a");
      a.href = url;
      a.download = result.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (cause) {
      setError(cause);
    }
  }
  return (
    <div
      className={`chat-entry ${kind === "poll" ? "is-poll" : mine ? "outgoing" : "incoming"}`}
    >
      <article
        className={`hrm-message ${mine && kind !== "poll" ? "is-mine" : ""}`}
        onClick={(event) => {
          if (
            !(event.target as HTMLElement).closest("button") &&
            !window.getSelection()?.toString()
          )
            setShowTime(!showTime);
        }}
      >
        {kind === "poll" ? (
          <div className="chat-poll-caption">
            <BarChart3 size={17} /> Bình chọn · {mine ? "Bạn" : sender}
          </div>
        ) : (
          <small>{sender}</small>
        )}
        <button
          type="button"
          className="chat-body"
          aria-expanded={showTime}
          title={showTime ? "Ẩn thời gian gửi" : "Xem thời gian gửi"}
          onClick={() => setShowTime(!showTime)}
        >
          {body}
        </button>
        {!!error && <ErrorBox error={error} />}
        {preview && (
          <img
            className="chat-photo-preview"
            src={preview}
            alt={payload?.filename ?? "Ảnh đính kèm"}
          />
        )}{" "}
        {kind === "image" || kind === "document" ? (
          <button
            type="button"
            className="chat-file"
            onClick={() => void download()}
          >
            <FilePlus2 size={20} />
            {payload?.filename} · {kind === "image" ? "Xem ảnh" : "Tải xuống"}
          </button>
        ) : null}
        {kind === "poll" && (
          <div className="chat-poll">
            {payload?.options?.map((option, i) => (
              <button
                type="button"
                key={i}
                onClick={async () => {
                  try {
                    await api(
                      `/mobile/conversations/${cid}/messages/${mid}/vote`,
                      "PUT",
                      { option: i },
                      true,
                      undefined,
                      branch,
                    );
                    await refresh();
                  } catch (cause) {
                    setError(cause);
                  }
                }}
              >
                {option}
                <strong>
                  {
                    Object.values(payload.votes ?? {}).filter((x) => x === i)
                      .length
                  }
                </strong>
              </button>
            ))}
          </div>
        )}
        {kind === "reminder" && payload?.due_at && (
          <small className="chat-reminder">
            <AlarmClock size={16} />
            Nhắc lúc {new Date(payload.due_at).toLocaleDateString(
              "vi-VN",
            )} · {clock(payload.due_at)}
          </small>
        )}
      </article>
      {showTime && (
        <time dateTime={created}>
          {date(created)} · {clock(created)}
        </time>
      )}
    </div>
  );
}

export function ChatComposer({
  cid,
  branch,
  onSent,
}: {
  cid: string;
  branch: string;
  onSent: () => Promise<unknown>;
}) {
  const [sheet, setSheet] = useState(false),
    [action, setAction] = useState<"poll" | "reminder" | null>(null),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const entry = useRef<HTMLInputElement>(null);
  function insertEmoji(icon: string) {
    const input = entry.current;
    if (!input) return;
    const start = input.selectionStart ?? body.length,
      end = input.selectionEnd ?? start;
    const value = body.slice(0, start) + icon + body.slice(end);
    if (value.length > 2000) {
      setError(new Error("Tin nhắn tối đa 2.000 ký tự."));
      return;
    }
    setBody(value);
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      input.focus({ preventScroll: true });
      input.setSelectionRange(start + icon.length, start + icon.length);
    });
  }
  const camera = useRef<HTMLInputElement>(null),
    gallery = useRef<HTMLInputElement>(null),
    document = useRef<HTMLInputElement>(null);
  const pending = useRef<{ signature: string; key: string } | null>(null);
  async function send(data: Record<string, unknown>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const signature = JSON.stringify(data);
    if (pending.current?.signature !== signature)
      pending.current = { signature, key: crypto.randomUUID() };
    try {
      await api(
        `/mobile/conversations/${cid}/messages`,
        "POST",
        { ...data, client_key: pending.current!.key },
        true,
        undefined,
        branch,
      );
      pending.current = null;
      if (!data.kind) setBody("");
      setEmojiOpen(false);
      setAction(null);
      await onSent();
    } catch (cause) {
      setError(cause);
      throw cause;
    } finally {
      setBusy(false);
    }
  }
  async function file(file?: File, kind = "image") {
    if (!file) return;
    setSheet(false);
    try {
      if (kind === "image" && !["image/jpeg", "image/png"].includes(file.type))
        throw new Error("Hãy chọn ảnh JPEG hoặc PNG.");
      if (kind === "document" && file.type !== "application/pdf")
        throw new Error("Hãy chọn tệp PDF.");
      if (kind === "image" && file.size > 700000) {
        const bitmap = await createImageBitmap(file);
        try {
          const name = file.name.replace(/\.[^.]+$/, "").slice(0, 150) + ".jpg";
          await send({
            kind,
            body: name,
            filename: name,
            content_base64: chatPhoto(bitmap).split(",")[1],
          });
        } finally {
          bitmap.close();
        }
        return;
      }
      if (file.size > 700000)
        throw new Error(
          "Tệp tối đa 700 KB. Chọn ảnh JPEG/PNG hoặc tài liệu PDF.",
        );
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      await send({
        kind,
        body: file.name,
        filename: file.name,
        content_base64: encoded,
      });
    } catch (cause) {
      setError(cause);
    }
  }
  const items = [
    {
      label: "Chụp ảnh",
      icon: Camera,
      color: "#209be3",
      run: () => {
        setSheet(false);
        if (typeof navigator.mediaDevices?.getUserMedia === "function")
          setCameraOpen(true);
        else camera.current?.click();
      },
    },
    {
      label: "Mở bộ sưu tập",
      icon: Images,
      color: "#24952d",
      run: () => gallery.current?.click(),
    },
    {
      label: "Tài liệu",
      icon: FilePlus2,
      color: "#e4a02a",
      run: () => document.current?.click(),
    },
    {
      label: "Tạo bình chọn",
      icon: BarChart3,
      color: "#219de0",
      run: () => {
        setSheet(false);
        setAction("poll");
      },
    },
    {
      label: "Tạo nhắc hẹn",
      icon: AlarmClock,
      color: "#ef535d",
      run: () => {
        setSheet(false);
        setAction("reminder");
      },
    },
  ];
  return (
    <div className="chat-compose-area">
      {!!error && <ErrorBox error={error} />}
      <form
        className="chat-composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) void send({ body: body.trim() }).catch(() => {});
        }}
      >
        <button
          type="button"
          aria-label="Tệp đính kèm và tác vụ"
          disabled={busy}
          onClick={() => {
            setEmojiOpen(false);
            setSheet(true);
          }}
        >
          <Paperclip />
        </button>
        <div
          className="chat-input"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setEmojiOpen(false);
              entry.current?.focus();
            }
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setEmojiOpen(false);
          }}
        >
          <input
            ref={entry}
            dir="ltr"
            disabled={busy}
            onClick={() => setEmojiOpen(false)}
            aria-label="Nội dung tin nhắn"
            placeholder="Nhập tin nhắn"
            value={body}
            maxLength={2000}
            onChange={(e) => setBody(e.target.value)}
          />
          <button
            type="button"
            aria-label="Thêm biểu tượng cảm xúc"
            disabled={busy}
            aria-expanded={emojiOpen}
            onClick={() => setEmojiOpen(!emojiOpen)}
          >
            <Smile />
          </button>
          {emojiOpen && (
            <div
              className="chat-emoji"
              role="group"
              aria-label="Chọn biểu tượng cảm xúc"
            >
              {"😀 😃 😄 😆 😂 🤣 😊 🥰 😍 😎 🤗 🤔 😅 😮 😢 😭 😡 😴 🙏 👋 👍 👎 👏 🤝 💪 👌 ❤️ 💙 💯 🎉 🔥 ⭐ ✅ 📌 ☕ 🍜"
                .split(" ")
                .map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertEmoji(icon)}
                  >
                    {icon}
                  </button>
                ))}
            </div>
          )}
        </div>
        <button
          type="submit"
          aria-label="Gửi tin nhắn"
          disabled={busy || !body.trim()}
        >
          <Send />
        </button>
      </form>
      {cameraOpen && (
        <ChatCamera
          close={() => setCameraOpen(false)}
          busy={busy}
          fallback={() => {
            setCameraOpen(false);
            gallery.current?.click();
          }}
          submit={async (jpeg) => {
            const name = "anh-" + Date.now() + ".jpg";
            await send({
              kind: "image",
              body: name,
              filename: name,
              content_base64: jpeg.split(",")[1],
            });
          }}
        />
      )}
      <input
        hidden
        ref={camera}
        capture="environment"
        type="file"
        accept="image/jpeg,image/png"
        onChange={(e) => {
          void file(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        hidden
        ref={gallery}
        type="file"
        accept="image/jpeg,image/png"
        onChange={(e) => {
          void file(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        hidden
        ref={document}
        type="file"
        accept="application/pdf"
        onChange={(e) => {
          void file(e.target.files?.[0], "document");
          e.target.value = "";
        }}
      />
      <Modal
        open={sheet}
        title="Tác vụ"
        className="chat-action-sheet"
        description={null}
        onClose={() => setSheet(false)}
      >
        <div className="chat-action-list">
          {items.map((item) => (
            <button type="button" key={item.label} onClick={item.run}>
              <item.icon style={{ color: item.color }} />
              <strong>{item.label}</strong>
              <ChevronRight />
            </button>
          ))}
        </div>
      </Modal>
      <Modal
        open={!!action}
        description={null}
        className="chat-create-action"
        title={action === "poll" ? "Tạo bình chọn" : "Tạo nhắc hẹn"}
        onClose={() => setAction(null)}
      >
        <Form
          label={action === "poll" ? "Tạo bình chọn" : "Tạo nhắc hẹn"}
          onSubmit={async (f) => {
            await send({
              kind: action,
              body: String(f.get("body")),
              ...(action === "poll"
                ? {
                    options: String(f.get("options"))
                      .split("\n")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  }
                : { due_at: new Date(String(f.get("due_at"))).toISOString() }),
            });
          }}
        >
          <Field label={action === "poll" ? "Câu hỏi" : "Nội dung nhắc"}>
            <input name="body" required maxLength={2000} />
          </Field>
          {action === "poll" ? (
            <Field label="Lựa chọn (mỗi dòng một lựa chọn, từ 2 đến 10)">
              <textarea name="options" required rows={4} />
            </Field>
          ) : (
            <Field label="Ngày và giờ nhắc">
              <CalendarField name="due_at" type="datetime-local" required />
            </Field>
          )}
          {action === "reminder" && (
            <p>
              Nhắc hẹn xuất hiện trong thông báo của thành viên khi hệ thống xử
              lý đến thời điểm đã chọn.
            </p>
          )}
        </Form>
      </Modal>
    </div>
  );
}
