import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { api } from "./api";
import { ErrorBox } from "./components";

export function ChatRating({ onContinue }: { onContinue: () => void }) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const requestKey = useRef<string | null>(null);
  const client = useQueryClient();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!score || busy || sent) return;
    requestKey.current ??= crypto.randomUUID();
    setBusy(true);
    setError(null);
    try {
      await api("/support/feedback", "POST", {
        kind: "suggestion",
        description: `Đánh giá Trợ lý AI KHub: ${score}/5 sao.${comment.trim() ? ` Góp ý: ${comment.trim()}` : ""}`,
        client_key: requestKey.current,
      });
      setSent(true);
      void client.invalidateQueries({ queryKey: ["support-feedback"] });
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="khub-chat-rating"
      aria-label="Đánh giá cuộc trò chuyện"
      onSubmit={submit}
    >
      <strong>Bạn hài lòng với lần hỗ trợ này chứ?</strong>
      {sent ? (
        <p role="status">KHub đã nhận đánh giá của bạn.</p>
      ) : (
        <>
          <fieldset disabled={busy}>
            <legend className="sr-only">Chọn số sao</legend>
            <div className="khub-rating-stars">
              {[1, 2, 3, 4, 5].map((value) => (
                <label
                  key={value}
                  className={value <= score ? "is-filled" : ""}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="khub-chat-score"
                    value={value}
                    checked={score === value}
                    aria-label={`${value} sao`}
                    onChange={() => {
                      setScore(value);
                      requestKey.current = null;
                    }}
                  />
                  <Star size={21} aria-hidden="true" />
                </label>
              ))}
            </div>
          </fieldset>
          <textarea
            rows={2}
            maxLength={500}
            value={comment}
            disabled={busy}
            aria-label="Góp ý về lần hỗ trợ"
            placeholder="Viết góp ý (tùy chọn)…"
            onChange={(event) => {
              setComment(event.target.value);
              requestKey.current = null;
            }}
          />
        </>
      )}
      {!!error && <ErrorBox error={error} />}
      <div className="khub-rating-actions">
        <button type="button" disabled={busy} onClick={onContinue}>
          Hỗ trợ tiếp
        </button>
        {!sent && (
          <button type="submit" disabled={busy || !score}>
            {busy ? "Đang gửi…" : "Gửi đánh giá"}
          </button>
        )}
      </div>
    </form>
  );
}
