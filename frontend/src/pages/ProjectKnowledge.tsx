import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ImagePlus, Paperclip, Reply, Send, X } from "lucide-react";
import { ChatRating } from "../ChatRating";
import { guideEvents } from "../api";
import "../knowledge-chat.css";

type Answer = {
  cached?: boolean;
  mode: string;
  answer: string;
  sources: { id: string; source: string; section: string; text: string }[];
};
type Attachment = { name: string; preview?: string; excerpt?: string };

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: Answer["sources"];
  mode?: string;
  error?: boolean;
  question?: string;
  quote?: string;
  animate?: boolean;
  attachment?: Attachment;
};
const quickQuestions = [
  "Tôi bắt đầu sử dụng KHub như thế nào?",
  "Làm sao để chấm công trên KHub?",
  "Hướng dẫn tạo và công bố lịch làm việc",
];

function TypedAnswer({ text, active }: { text: string; active: boolean }) {
  const [visible, setVisible] = useState(() =>
    active && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? ""
      : text,
  );
  useEffect(() => {
    if (
      !active ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const characters = Array.from(text.normalize("NFC"));
    const step = Math.max(1, Math.ceil(characters.length / 65));
    let cursor = 0;
    const timer = window.setInterval(() => {
      cursor += step;
      setVisible(characters.slice(0, cursor).join(""));
      if (cursor >= characters.length) window.clearInterval(timer);
    }, 22);
    return () => window.clearInterval(timer);
  }, [text, active]);
  return (
    <p>
      <span aria-hidden="true">{visible}</span>
      <span className="sr-only">{text}</span>
    </p>
  );
}

export function ProjectKnowledge({ compact = false }: { compact?: boolean }) {
  const [question, setQuestion] = useState("");
  const [lastAnswer, setLastAnswer] = useState(0);
  const [ratingFor, setRatingFor] = useState(0);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [attachmentError, setAttachmentError] = useState("");
  const [reading, setReading] = useState(false);
  const [showLatest, setShowLatest] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "assistant",
      text: "Chào bạn! Mình có thể hướng dẫn bạn sử dụng KHub. Bạn cần hỗ trợ gì?",
    },
  ]);
  const [pending, setPending] = useState(false);
  const [stage, setStage] = useState("connecting");
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(0);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!compact || !lastAnswer || pending || question.trim()) return;
    const timer = window.setTimeout(
      () => {
        setRatingFor(lastAnswer);
      },
      3 * 60 * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [compact, lastAnswer, pending, question]);
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(
      () => setElapsed((performance.now() - started.current) / 1000),
      100,
    );
    return () => clearInterval(timer);
  }, [pending]);
  const busy = useRef(false);
  const sequence = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const followingLatest = useRef(true);
  useEffect(() => {
    const target = log.current;
    if (!target || !content.current) return;
    const observer = new ResizeObserver(() => {
      if (followingLatest.current) target.scrollTop = target.scrollHeight;
    });
    observer.observe(content.current);
    return () => observer.disconnect();
  }, []);

  function jumpToLatest() {
    followingLatest.current = true;
    setShowLatest(false);
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }

  async function selectAttachment(file: File, image: boolean) {
    if (reading || pending) return;
    setAttachmentError("");
    if (!file.size || file.size > 700000) {
      setAttachmentError("Tệp phải có nội dung và không vượt quá 700 KB.");
      return;
    }
    if (
      image
        ? !["image/jpeg", "image/png", "image/webp"].includes(file.type)
        : !/\.(txt|md|csv|log)$/i.test(file.name)
    ) {
      setAttachmentError(
        image
          ? "Chọn ảnh JPEG, PNG hoặc WebP."
          : "Chọn tệp văn bản TXT, MD, CSV hoặc LOG.",
      );
      return;
    }
    setReading(true);
    try {
      if (image) {
        const preview = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Không đọc được ảnh."));
          reader.readAsDataURL(file);
        });
        setAttachment({ name: file.name, preview });
      } else {
        const excerpt = (await file.slice(0, 800).text())
          .replace(/[^\P{C}\n\r\t]/gu, "")
          .trim()
          .slice(0, 400);
        if (!excerpt) throw new Error("Tệp không có văn bản đọc được.");
        setAttachment({ name: file.name, excerpt });
      }
    } catch (error) {
      setAttachmentError(
        error instanceof Error ? error.message : "Không đọc được tệp.",
      );
    } finally {
      setReading(false);
    }
  }

  async function send(
    text: string,
    retry = false,
    quote?: string,
    attached?: Attachment,
  ) {
    if (busy.current || reading || !text.trim()) return;
    const value = text.trim();
    const notes = [
      attached?.excerpt &&
        `Trích đoạn tệp do người dùng chọn: «${attached.excerpt}»`,
      quote && `Tin nhắn được trích dẫn: «${quote}»`,
    ]
      .filter(Boolean)
      .join("\n");
    const request = notes
      ? Array.from(`${value}\n\n${notes}`).slice(0, 1000).join("")
      : value;
    jumpToLatest();
    setRatingFor(0);
    setLastAnswer(0);
    busy.current = true;
    setPending(true);
    setStage("connecting");
    started.current = performance.now();
    setElapsed(0);
    controller.current = new AbortController();
    if (!retry) {
      setMessages((rows) => [
        ...rows,
        {
          id: ++sequence.current,
          role: "user",
          text: value,
          quote,
          attachment: attached,
        },
      ]);
      setQuestion("");
      setReplyTo(null);
      setAttachment(null);
      setAttachmentError("");
    }
    try {
      const result = await guideEvents<Answer>(
        request,
        setStage,
        controller.current.signal,
      );
      const answerId = ++sequence.current;
      setLastAnswer(answerId);
      setMessages((rows) => [
        ...rows,
        {
          id: answerId,
          role: "assistant",
          text: result.answer,
          sources: result.sources,
          mode: result.mode,
          animate: !result.cached,
        },
      ]);
    } catch (cause) {
      setMessages((rows) => [
        ...rows,
        {
          id: ++sequence.current,
          role: "assistant",
          text:
            cause instanceof Error
              ? cause.message
              : "Chưa gửi được câu hỏi. Bạn thử lại nhé.",
          error: true,
          question: value,
          quote,
          attachment: attached,
        },
      ]);
    } finally {
      busy.current = false;
      setPending(false);
      input.current?.focus({ preventScroll: true });
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void send(question, false, replyTo?.text, attachment ?? undefined);
  }
  return (
    <section className={`knowledge-chat ${compact ? "is-compact" : ""}`}>
      {!compact && <h1>Hỏi đáp dự án KHub</h1>}
      <div className="knowledge-log-frame">
        <div
          ref={log}
          onScroll={(event) => {
            const target = event.currentTarget;
            const nearEnd =
              target.scrollHeight - target.scrollTop - target.clientHeight < 36;
            followingLatest.current = nearEnd;
            setShowLatest(!nearEnd);
          }}
          className="knowledge-chat-log"
          role="log"
          aria-label="Cuộc trò chuyện với trợ lý KHub"
          aria-live="polite"
          aria-relevant="additions"
        >
          <div className="knowledge-chat-messages" ref={content}>
            {messages.map((message) => (
              <article
                key={message.id}
                className={`knowledge-bubble ${message.role === "user" ? "is-user" : "is-assistant"} ${message.error ? "is-error" : ""}`}
                aria-label={message.role === "user" ? "Bạn" : "Trợ lý KHub"}
              >
                {message.mode === "general" && <small>Kiến thức chung</small>}
                {message.quote && (
                  <blockquote className="knowledge-quote">
                    {message.quote}
                  </blockquote>
                )}
                {message.attachment && !message.error && (
                  <div className="knowledge-message-attachment">
                    {message.attachment.preview && (
                      <img src={message.attachment.preview} alt="" />
                    )}
                    <span>{message.attachment.name}</span>
                  </div>
                )}
                {message.animate ? (
                  <TypedAnswer text={message.text} active />
                ) : (
                  <p>{message.text}</p>
                )}
                {compact && message.id === 0 && messages.length === 1 && (
                  <div className="knowledge-prompts">
                    {quickQuestions.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={pending}
                        onClick={() => void send(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}
                {!message.error && message.id !== 0 && (
                  <button
                    type="button"
                    className="knowledge-reply-button"
                    aria-label={
                      message.role === "user"
                        ? "Trả lời tin nhắn của bạn"
                        : "Trả lời trợ lý"
                    }
                    onClick={() => {
                      setReplyTo(message);
                      input.current?.focus();
                    }}
                  >
                    <Reply size={17} aria-hidden="true" />
                  </button>
                )}
                {message.error && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      void send(
                        message.question!,
                        true,
                        message.quote,
                        message.attachment,
                      )
                    }
                  >
                    Thử gửi lại
                  </button>
                )}
                {!!message.sources?.length && (
                  <details className="knowledge-sources">
                    <summary>
                      📚 Nguồn tham khảo{" "}
                      <span className="source-count">
                        {message.sources.length}
                      </span>
                    </summary>
                    <div className="source-book">
                      <strong>Hướng dẫn sử dụng KHub</strong>
                      {message.sources.map((source) => (
                        <details className="source-chapter" key={source.id}>
                          <summary>{source.section}</summary>
                          <p>{source.text}</p>
                        </details>
                      ))}
                    </div>
                  </details>
                )}
              </article>
            ))}
            {ratingFor > 0 && ratingFor === lastAnswer && !pending && (
              <ChatRating
                key={ratingFor}
                onContinue={() => {
                  setRatingFor(0);
                  setLastAnswer(0);
                  input.current?.focus({ preventScroll: true });
                }}
              />
            )}
            {pending && (
              <div className="knowledge-typing" role="status">
                {stage === "retrieving"
                  ? "Đang tra cứu tài liệu"
                  : stage === "drafting"
                    ? "Đang soạn câu trả lời"
                    : stage === "checking"
                      ? "Đang đọc câu hỏi"
                      : "Đang kết nối"}{" "}
                · {elapsed.toFixed(1)} giây
              </div>
            )}
          </div>
        </div>
        {showLatest && (
          <button
            className="knowledge-jump-latest"
            type="button"
            onClick={jumpToLatest}
            aria-label="Về tin nhắn cuối"
          >
            <ArrowDown size={19} aria-hidden="true" />
          </button>
        )}
      </div>
      {replyTo && (
        <div className="knowledge-reply-preview">
          <div>
            <strong>
              {replyTo.role === "user"
                ? "Đang trả lời chính mình"
                : "Đang trả lời Trợ lý KHub"}
            </strong>
            <span>{replyTo.text}</span>
          </div>
          <button
            type="button"
            aria-label="Bỏ trích dẫn"
            onClick={() => setReplyTo(null)}
          >
            <X size={18} />
          </button>
        </div>
      )}
      {attachment && (
        <div className="knowledge-reply-preview">
          <div>
            <strong>{attachment.name}</strong>
            <span>
              {attachment.preview
                ? "Ảnh chỉ xem trong chat. Để gửi ảnh, dùng Góp ý."
                : "AI nhận tối đa 400 ký tự trích từ tệp."}
            </span>
          </div>
          <button
            type="button"
            aria-label="Bỏ tệp đính kèm"
            onClick={() => setAttachment(null)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
      {attachmentError && (
        <p className="knowledge-attachment-error" role="alert">
          {attachmentError}
        </p>
      )}
      <form className="knowledge-chat-compose" onSubmit={submit}>
        {compact && (
          <div className="knowledge-compose-tools">
            <input
              ref={fileInput}
              type="file"
              accept=".txt,.md,.csv,.log"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void selectAttachment(file, false);
              }}
            />
            <input
              ref={imageInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void selectAttachment(file, true);
              }}
            />
            <button
              type="button"
              aria-label="Thêm tệp"
              disabled={pending || reading}
              onClick={() => fileInput.current?.click()}
            >
              <Paperclip size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Thêm ảnh"
              disabled={pending || reading}
              onClick={() => imageInput.current?.click()}
            >
              <ImagePlus size={19} aria-hidden="true" />
            </button>
          </div>
        )}
        <textarea
          ref={input}
          aria-label="Nhập tin nhắn cho trợ lý KHub"
          placeholder="Nhập tin nhắn…"
          rows={1}
          maxLength={1000}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              if (!busy.current) e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          type="submit"
          aria-label="Gửi tin nhắn"
          disabled={pending || reading || !question.trim()}
        >
          <Send size={21} />
        </button>
      </form>
    </section>
  );
}
