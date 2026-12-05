import { PrivacyCheckbox } from "../PrivacyConsent";
import { useEffect, useState } from "react";
import { api } from "../api";
import { Form, ErrorBox } from "../components";
export type EmailVerification = {
  challenge: string;
  email: string;
  expires_in: number;
  resend_after: number;
  delivery: string;
};
export function OwnerEmailCode({
  pending,
  onVerify,
  onBack,
}: {
  pending: EmailVerification;
  onVerify: (body: { challenge: string; code: string }) => Promise<void>;
  onBack: () => void;
}) {
  const [accepted, setAccepted] = useState(false);
  const [waitUntil, setWaitUntil] = useState(
    () => Date.now() + pending.resend_after * 1000,
  );
  const [remaining, setRemaining] = useState(pending.resend_after);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const tick = () =>
      setRemaining(Math.max(0, Math.ceil((waitUntil - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [waitUntil]);
  return (
    <div className="portal-email-verification">
      <p>
        Mã xác thực được gửi về email <strong>{pending.email}</strong>
      </p>
      <div className="portal-verification-note">
        Nếu không thấy email, hãy kiểm tra thư rác. Mã có hiệu lực 5 phút và chỉ
        dùng một lần.
      </div>
      <Form
        label="Xác thực"
        pendingLabel="Đang xác thực…"
        disabled={busy || code.length !== 6 || !accepted}
        onSubmit={async (data) => {
          setBusy(true);
          try {
            await onVerify({
              challenge: pending.challenge,
              code: String(data.get("code")).trim(),
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="portal-code-label">
          <span className="sr-only">Mã xác thực</span>
          <input
            name="code"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))
            }
            readOnly={busy}
            spellCheck={false}
            aria-label="Mã xác thực"
            placeholder="Mã xác thực"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            minLength={6}
            maxLength={6}
            required
            autoFocus
          />
        </label>
        <PrivacyCheckbox checked={accepted} onChange={setAccepted} />
        <button
          className="portal-resend"
          type="button"
          disabled={remaining > 0 || busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              const result = await api<EmailVerification>(
                "/auth/register-owner/resend",
                "POST",
                { challenge: pending.challenge },
              );
              setWaitUntil(Date.now() + result.resend_after * 1000);
              setCode("");
              setSent(true);
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          {remaining > 0
            ? `Gửi lại sau ${remaining} giây`
            : "Gửi lại mã xác thực"}
        </button>
        {sent && (
          <p role="status">Đã gửi mã mới. Mã trước không còn hiệu lực.</p>
        )}
        {!!error && <ErrorBox error={error} />}
      </Form>
      <button
        type="button"
        className="portal-verification-back"
        disabled={busy}
        onClick={onBack}
      >
        ‹ Đổi email hoặc quay lại đăng ký
      </button>
    </div>
  );
}
