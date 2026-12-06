import { useEffect, useRef, useState, type FormEvent } from "react";
import { Reply, Send, X } from "lucide-react";
import { guideEvents } from "../api";
import "../knowledge-chat.css";

type Answer = {
  mode: string;
  answer: string;
  sources: { id: string; source: string; section: string; text: string }[];
};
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
  const [replyTo, setReplyTo] = useState<Message | null>(null);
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
    if (!pending) return;
    const timer = setInterval(
      () => setElapsed((performance.now() - started.current) / 1000),
      100,
    );
    return () => clearInterval(timer);
  }, [pending]);
  const busy = useRef(false),
    sequence = useRef(0),
    end = useRef<HTMLDivElement>(null),
    input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, pending]);
  async function send(text: string, retry = false, quote?: string) {
    if (busy.current || !text.trim()) return;
    const value = text.trim();
    const context = quote?.slice(0, Math.max(0, 1000 - value.length - 40));
    const request = context
      ? `${value}\n\nTin nhắn được trích dẫn: «${context}»`
      : value;
    busy.current = true;
    setPending(true);
    setStage("connecting");
    started.current = performance.now();
    setElapsed(0);
    controller.current = new AbortController();
    if (!retry) {
      setMessages((rows) => [
        ...rows,
        { id: ++sequence.current, role: "user", text: value, quote: context },
      ]);
      setQuestion("");
      setReplyTo(null);
    }
    try {
      const result = await guideEvents<Answer>(
        request,
        setStage,
        controller.current.signal,
      );
      setMessages((rows) => [
        ...rows,
        {
          id: ++sequence.current,
          role: "assistant",
          text: result.answer,
          sources: result.sources,
          mode: result.mode,
          animate: true,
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
    void send(question, false, replyTo?.text);
  }
  return (
    <section className={`knowledge-chat ${compact ? "is-compact" : ""}`}>
      {!compact && <h1>Hỏi đáp dự án KHub</h1>}
      <div
        className="knowledge-chat-log"
        role="log"
        aria-label="Cuộc trò chuyện với trợ lý KHub"
        aria-live="polite"
        aria-relevant="additions"
      >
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
                  void send(message.question!, true, message.quote)
                }
              >
                Thử gửi lại
              </button>
            )}
            {!!message.sources?.length && (
              <details className="knowledge-sources">
                <summary>
                  📚 Nguồn tham khảo{" "}
                  <span className="source-count">{message.sources.length}</span>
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
        <div ref={end} />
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
      <form className="knowledge-chat-compose" onSubmit={submit}>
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
          disabled={pending || !question.trim()}
        >
          <Send size={21} />
        </button>
      </form>
    </section>
  );
}
