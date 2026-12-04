import { useState, type FormEvent } from "react";
import { api } from "../api";

type Answer = {
  mode: string;
  retrieval: string;
  answer: string;
  sources: { id: string; source: string; section: string; text: string }[];
};

export function ProjectKnowledge({ compact = false }: { compact?: boolean }) {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Answer | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || question.trim().length < 3) return;
    setPending(true);
    setError("");
    setResult(null);
    try {
      setResult(
        await api<Answer>("/project-knowledge/query", "POST", {
          question: question.trim(),
        }),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Chưa thể tải câu trả lời.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section
      className="card"
      style={{
        maxWidth: 900,
        margin: "16px auto",
        padding: 24,
        overflowWrap: "anywhere",
      }}
    >
      {compact ? <h2>Bạn cần hướng dẫn gì?</h2> : <h1>Hỏi đáp dự án KHub</h1>}
      <p>
        Chỉ giải thích chức năng, hướng dẫn sử dụng và chính sách đã công bố.
        Không tra cứu dữ liệu cá nhân hoặc thông tin kỹ thuật nội bộ. Mỗi câu
        trả lời kèm nguồn để kiểm tra.
      </p>
      <form onSubmit={submit}>
        <label htmlFor="project-question">Câu hỏi của bạn</label>
        <textarea
          id="project-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          minLength={3}
          maxLength={1000}
          required
          rows={3}
          style={{ width: "100%", boxSizing: "border-box", margin: "8px 0" }}
          placeholder="Ví dụ: Đăng ký ca có nghĩa đã được phân công chưa?"
        />
        <button
          type="submit"
          className="button button-primary"
          disabled={pending || question.trim().length < 3}
        >
          {pending ? "Đang tìm câu trả lời…" : "Gửi câu hỏi"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite" aria-busy={pending}>
        {result && (
          <>
            <p>
              <strong>
                {result.mode === "local" || result.mode === "online"
                  ? "AI KHub · Có nguồn"
                  : result.mode === "no_evidence"
                    ? "Chưa đủ chứng cứ"
                    : "Kết quả tra cứu tài liệu"}
              </strong>
            </p>
            <p style={{ whiteSpace: "pre-wrap" }}>{result.answer}</p>
            {result.sources.map((source, i) => (
              <details key={source.id} open={result.mode === "sources_only"}>
                <summary>
                  [{i + 1}] {source.section} · {source.source}
                </summary>
                <p style={{ whiteSpace: "pre-wrap" }}>{source.text}</p>
              </details>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
