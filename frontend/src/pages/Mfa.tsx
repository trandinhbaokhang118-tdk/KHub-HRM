import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api } from "../api";
import { Badge, Field, Form, Modal } from "../components";

export function MfaSetup({
  enabled,
  onSaved,
}: {
  enabled: boolean;
  onSaved: () => Promise<unknown>;
}) {
  const [setup, setSetup] = useState<{ image: string; secret: string } | null>(
      null,
    ),
    [codes, setCodes] = useState<string[] | null>(null);
  if (enabled && !codes)
    return (
      <section className="panel padded">
        <ShieldCheck size={24} />
        <h2>Xác thực hai bước</h2>
        <Badge tone="green">Đã bật MFA</Badge>
        <p>
          Mỗi lần đăng nhập cần mã từ ứng dụng xác thực hoặc mã khôi phục dùng
          một lần. Khôi phục mật khẩu giữ nguyên MFA.
        </p>
      </section>
    );
  return (
    <section className="panel padded">
      <ShieldCheck size={28} />
      <h2>Bảo vệ tài khoản bằng MFA</h2>
      <p>
        Quản trị viên phải bật MFA trước khi truy cập quản trị. Dùng ứng dụng
        Authenticator và lưu mã khôi phục ở nơi riêng tư.
      </p>
      {!setup ? (
        <Form
          label="Thiết lập MFA"
          onSubmit={async (f) =>
            setSetup(
              await api("/auth/mfa/setup", "POST", {
                password: f.get("password"),
              }),
            )
          }
        >
          <Field label="Mật khẩu xác nhận MFA">
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </Field>
        </Form>
      ) : (
        <>
          <img
            src={setup.image}
            alt="QR thiết lập ứng dụng xác thực MFA"
            width={240}
            height={240}
          />
          <Field label="Khóa nhập thủ công">
            <input
              value={setup.secret}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <Form
            label="Xác nhận bật MFA"
            onSubmit={async (f) => {
              const result = await api<{ recovery_codes: string[] }>(
                "/auth/mfa/confirm",
                "POST",
                { otp: f.get("otp") },
              );
              setSetup(null);
              setCodes(result.recovery_codes);
              await onSaved();
            }}
          >
            <Field label="Mã từ ứng dụng xác thực">
              <input
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                required
                minLength={6}
                maxLength={6}
              />
            </Field>
          </Form>
        </>
      )}
      {codes && (
        <Modal open title="Lưu mã khôi phục MFA" onClose={() => setCodes(null)}>
          <p>
            Mỗi mã dùng một lần. Các mã chỉ hiển thị trong lần này; không chia
            sẻ với người khác.
          </p>
          <textarea
            readOnly
            rows={10}
            aria-label="Mã khôi phục MFA"
            value={codes.join("\n")}
            onFocus={(e) => e.target.select()}
          />
        </Modal>
      )}
    </section>
  );
}

export function RecoveryGrant({
  userId,
  onClose,
}: {
  userId: string;
  onClose: () => void;
}) {
  const [result, setResult] = useState<{
    token: string;
    expires_at: string;
  } | null>(null);
  return (
    <Modal open title="Cấp mã khôi phục mật khẩu" onClose={onClose}>
      {result ? (
        <>
          <Field label="Mã khôi phục dùng một lần">
            <input
              value={result.token}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <p>
            Mã hết hạn sau 30 phút. Giao qua kênh riêng sau khi xác minh danh
            tính. Người nhận chọn “Khôi phục mật khẩu” ở trang đăng nhập.
          </p>
          <p>Khôi phục mật khẩu không tắt MFA.</p>
        </>
      ) : (
        <Form
          label="Xác minh và cấp mã"
          onSubmit={async (f) =>
            setResult(
              await api(`/auth/recovery-grants/${userId}`, "POST", {
                password: f.get("password"),
                reason: f.get("reason"),
              }),
            )
          }
        >
          <Field label="Mật khẩu người cấp">
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </Field>
          <Field label="Lý do hỗ trợ">
            <textarea name="reason" required minLength={5} maxLength={200} />
          </Field>
        </Form>
      )}
    </Modal>
  );
}
