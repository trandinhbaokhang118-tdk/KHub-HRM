import { Capacitor } from "@capacitor/core";
import { lazy, Suspense, useEffect, useState } from "react";
import { useLocale } from "./locale";
import { Button, Modal } from "./components";
import "./privacy.css";
const PrivacyContent = lazy(() =>
  import("./pages/PrivacyPolicy").then((m) => ({
    default: m.PrivacyPolicyContent,
  })),
);
export function PrivacyCheckbox({
  checked,
  onChange,
  purpose = "account",
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  purpose?: "account" | "registration" | "email" | "contact";
}) {
  const { locale } = useLocale();
  const en = locale === "en";
  const native = Capacitor.isNativePlatform();
  return (
    <div className="privacy-acknowledgement">
      <label>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          required
        />
        <span>
          {en ? "I have read and agree to the " : "Tôi đã đọc và đồng ý với "}
          <a
            href="/privacy"
            target={native ? undefined : "_blank"}
            rel="noopener noreferrer"
            onClick={(event) => {
              if (native) {
                event.preventDefault();
                window.dispatchEvent(new Event("khub-privacy-read"));
              }
            }}
          >
            {en ? "Privacy Policy" : "Chính sách bảo mật"}
          </a>
          {en
            ? " for this action."
            : purpose === "email"
              ? " đối với việc xử lý email và gửi thông báo dịch vụ này."
              : purpose === "registration"
                ? " đối với việc tạo tài khoản và gửi mã xác thực email theo yêu cầu của tôi."
                : purpose === "contact"
                  ? " đối với thông tin liên hệ trong yêu cầu này."
                  : " đối với việc xác thực và quản lý tài khoản của tôi."}
        </span>
      </label>
      {(purpose === "email" || purpose === "contact") && (
        <small>
          {en
            ? "This does not authorize advertising or biometric processing. Open the policy before deciding."
            : "Không bao gồm quảng cáo hoặc xử lý sinh trắc học. Mở chính sách để xem trước khi quyết định."}
        </small>
      )}
    </div>
  );
}
type Pending = { resolve: () => void; reject: () => void };
export function PrivacyConsentHost() {
  const [pending, setPending] = useState<Pending | null>(null),
    [checked, setChecked] = useState(false);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const read = () => setReading(true);
    window.addEventListener("khub-privacy-read", read);
    return () => window.removeEventListener("khub-privacy-read", read);
  }, []);
  useEffect(() => {
    let active: Pending | null = null;
    const receive = (event: Event) => {
      const next = (event as CustomEvent<Pending>).detail;
      if (active) {
        next.reject();
        return;
      }
      active = next;
      setChecked(false);
      setPending({
        resolve: () => {
          active = null;
          next.resolve();
        },
        reject: () => {
          active = null;
          next.reject();
        },
      });
    };
    window.addEventListener("khub-privacy-request", receive);
    return () => {
      window.removeEventListener("khub-privacy-request", receive);
      active?.reject();
    };
  }, []);
  return (
    <>
      {" "}
      {reading && (
        <Modal
          open
          title="Chính sách bảo mật"
          description={null}
          className="privacy-reader"
          onClose={() => setReading(false)}
        >
          <Suspense fallback={<p>Đang mở chính sách…</p>}>
            <PrivacyContent />
          </Suspense>
          <Button onClick={() => setReading(false)}>Quay lại biểu mẫu</Button>
        </Modal>
      )}{" "}
      {pending ? (
        <Modal
          open
          title="Xác nhận trước khi gửi email"
          description={null}
          className="privacy-email-modal"
          onClose={() => {
            pending.reject();
            setPending(null);
          }}
        >
          <p>
            Email được sử dụng để gửi mã xác thực, lời mời hoặc thông báo dịch
            vụ theo thao tác của bạn. Nếu nhập email người khác, bạn cần có thẩm
            quyền và căn cứ hợp lệ để sử dụng địa chỉ đó.
          </p>
          <PrivacyCheckbox
            purpose="email"
            checked={checked}
            onChange={setChecked}
          />
          <div className="row-actions">
            <Button
              variant="secondary"
              onClick={() => {
                pending.reject();
                setPending(null);
              }}
            >
              Quay lại
            </Button>
            <Button
              disabled={!checked}
              onClick={() => {
                pending.resolve();
                setPending(null);
              }}
            >
              Đồng ý và tiếp tục
            </Button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
