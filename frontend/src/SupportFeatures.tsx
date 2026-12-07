import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Clipboard,
  History,
  ImagePlus,
  Lightbulb,
  ShieldCheck,
} from "lucide-react";
import { api } from "./api";
import { ErrorBox } from "./components";

export type SupportCode = { code: string; expires_at: string };
type Feedback = {
  id: string;
  kind: "suggestion" | "bug";
  description: string;
  has_image: boolean;
  support_code: string | null;
  created_at: string;
};

function imageData(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(new Error("Không đọc được ảnh đã chọn."));
    reader.readAsDataURL(file);
  });
}

export function SupportFeedback({
  code,
  humanRequest = false,
}: {
  code: SupportCode | null;
  humanRequest?: boolean;
}) {
  const client = useQueryClient();
  const [kind, setKind] = useState<Feedback["kind"]>("suggestion");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileVersion, setFileVersion] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState<{
    key: string;
    code: string | null;
    humanRequest: boolean;
  } | null>(null);
  const history = useQuery({
    queryKey: ["support-feedback"],
    queryFn: () => api<Feedback[]>("/support/feedback"),
    enabled: showHistory,
  });

  function edit() {
    setAttempt(null);
    setMessage("");
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || description.trim().length < 10) return;
    setBusy(true);
    setMessage("");
    setError(null);
    const current =
      attempt?.humanRequest === humanRequest
        ? attempt
        : {
            humanRequest,
            key: crypto.randomUUID(),
            code:
              code && Date.parse(code.expires_at) > Date.now()
                ? code.code
                : null,
          };
    setAttempt(current);
    try {
      await api<Feedback>("/support/feedback", "POST", {
        kind,
        description: humanRequest
          ? `Yêu cầu nhân viên hỗ trợ: ${description.trim()}`
          : description.trim(),
        client_key: current.key,
        image_base64: file ? await imageData(file) : null,
        support_code: current.code,
      });
      setDescription("");
      setFile(null);
      setFileVersion((value) => value + 1);
      setAttempt(null);
      setMessage("KHub đã ghi nhận phản hồi của bạn.");
      void client.invalidateQueries({ queryKey: ["support-feedback"] });
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="khub-support-content" aria-label="Góp ý và báo lỗi">
      <div className="khub-support-heading">
        {showHistory && <h2>Lịch sử phản hồi</h2>}
        <button
          type="button"
          disabled={busy}
          onClick={() => setShowHistory(!showHistory)}
        >
          <History size={16} aria-hidden="true" />
          {showHistory ? "Viết phản hồi" : "Lịch sử"}
        </button>
      </div>
      {showHistory ? (
        history.isPending ? (
          <p>Đang tải phản hồi…</p>
        ) : history.error ? (
          <ErrorBox error={history.error} retry={() => history.refetch()} />
        ) : !history.data?.length ? (
          <p>Bạn chưa gửi phản hồi nào.</p>
        ) : (
          <ul className="khub-support-history">
            {history.data.map((item) => (
              <li key={item.id}>
                <strong>{item.kind === "bug" ? "Báo lỗi" : "Góp ý"}</strong>
                <time dateTime={item.created_at}>
                  {new Date(item.created_at).toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </time>
                <p>{item.description}</p>
                {item.has_image && <small>Có ảnh đính kèm</small>}
                {item.support_code && (
                  <small>Mã đối chiếu {item.support_code}</small>
                )}
              </li>
            ))}
          </ul>
        )
      ) : (
        <form className="khub-support-form" onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend className="sr-only">Nội dung phản hồi</legend>
            <div className="khub-feedback-kinds">
              <label>
                <input
                  type="radio"
                  name="feedback-kind"
                  checked={kind === "suggestion"}
                  onChange={() => {
                    setKind("suggestion");
                    edit();
                  }}
                />{" "}
                Đóng góp ý kiến
              </label>
              <label>
                <input
                  type="radio"
                  name="feedback-kind"
                  checked={kind === "bug"}
                  onChange={() => {
                    setKind("bug");
                    edit();
                  }}
                />{" "}
                Báo lỗi
              </label>
            </div>
            <p className="khub-feedback-note">
              <Lightbulb size={20} aria-hidden="true" />
              {humanRequest
                ? "Gửi yêu cầu để đội hỗ trợ KHub xem và xử lý. Không có phiên trò chuyện trực tiếp ở bước này."
                : kind === "bug"
                  ? "Mô tả các bước và kết quả gặp lỗi để KHub kiểm tra."
                  : "Gợi ý thay đổi giúp bạn sử dụng KHub thuận tiện hơn."}
            </p>
            <label className="khub-support-description">
              <span>
                Mô tả <span aria-hidden="true">*</span>
              </span>
              <textarea
                required
                minLength={10}
                maxLength={humanRequest ? 1960 : 2000}
                rows={5}
                value={description}
                placeholder={
                  kind === "bug"
                    ? "Bạn làm gì và kết quả hiển thị ra sao?"
                    : "Bạn muốn KHub cải thiện điều gì?"
                }
                onChange={(event) => {
                  setDescription(event.target.value);
                  edit();
                }}
              />
            </label>
            <div className="khub-support-image-field">
              <span>Hình ảnh (nếu có)</span>
              <label className="khub-support-image">
                <ImagePlus size={26} aria-hidden="true" />
                <span className="sr-only">Thêm ảnh minh họa</span>
                <input
                  key={fileVersion}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(event) => {
                    edit();
                    const selected = event.currentTarget.files?.[0] ?? null;
                    if (
                      selected &&
                      (selected.size > 700000 ||
                        !["image/jpeg", "image/png"].includes(selected.type))
                    ) {
                      event.currentTarget.value = "";
                      setFile(null);
                      setError(
                        new Error(
                          "Chọn ảnh JPEG hoặc PNG dung lượng tối đa 700 KB.",
                        ),
                      );
                    } else setFile(selected);
                  }}
                />
              </label>
              {file && <span className="khub-image-filename">{file.name}</span>}
            </div>
            {file && (
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setFileVersion((value) => value + 1);
                  edit();
                }}
              >
                Bỏ ảnh
              </button>
            )}
          </fieldset>
          {!!error && <ErrorBox error={error} />}
          {message && <p role="status">{message}</p>}
          <button
            className="khub-support-primary"
            type="submit"
            disabled={busy || description.trim().length < 10}
          >
            {busy
              ? "Đang gửi…"
              : humanRequest
                ? "Gửi yêu cầu hỗ trợ"
                : "Gửi phản hồi"}
          </button>
        </form>
      )}
    </section>
  );
}

export function SupportCodePanel({
  value,
  onChange,
}: {
  value: SupportCode | null;
  onChange: (code: SupportCode) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [copied, setCopied] = useState(false);
  async function generate() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      onChange(await api<SupportCode>("/support/code", "POST"));
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    if (!value) return;
    setError(null);
    try {
      await navigator.clipboard.writeText(value.code);
      setCopied(true);
    } catch {
      setError(
        new Error(
          "Chưa sao chép được. Bạn có thể chọn và sao chép mã thủ công.",
        ),
      );
    }
  }
  return (
    <section className="khub-support-content" aria-label="Mã hỗ trợ">
      <p className="khub-code-note">
        <ShieldCheck size={21} aria-hidden="true" />
        <span>
          Đính kèm mã khi báo lỗi để quản trị viên KHub đối chiếu phản hồi trong
          trang quản trị. Mã có hiệu lực 15 phút và không cho phép đăng nhập vào
          tài khoản của bạn. Khi gửi nội dung hoặc ảnh, hãy che thông tin cá
          nhân.
        </span>
      </p>
      {value && (
        <>
          <div className="khub-code-value">
            <output aria-label="Mã hỗ trợ đã tạo">{value.code}</output>
            <button
              type="button"
              aria-label="Sao chép mã hỗ trợ"
              onClick={() => void copy()}
            >
              <Clipboard size={20} />
            </button>
          </div>
          <p className="khub-code-expiry" role="status">
            {copied ? "Đã sao chép. " : ""}Hết hạn lúc{" "}
            {new Date(value.expires_at).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Ho_Chi_Minh",
            })}
          </p>
        </>
      )}
      {!!error && <ErrorBox error={error} />}
      <button
        className="khub-support-primary"
        type="button"
        disabled={busy}
        onClick={() => void generate()}
      >
        {busy ? "Đang lấy mã…" : "Lấy mã hỗ trợ"}
      </button>
    </section>
  );
}
