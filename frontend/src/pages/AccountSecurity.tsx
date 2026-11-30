import { useId, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Laptop, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Form, Loading, Modal } from "../components";
import "./account-security.css";
type Session = {
  id: string;
  user_agent: string | null;
  created_at: string | null;
  expires_at: string;
  current: boolean;
};
function device(ua: string | null) {
  if (!ua) return "Phiên đăng nhập chưa có thông tin thiết bị";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Trình duyệt khác";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Macintosh/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Thiết bị khác";
  return `${browser} – ${os}`;
}
function timestamp(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}
function PasswordField({ label, name }: { label: string; name: string }) {
  const [show, setShow] = useState(false);
  const id = useId();
  return (
    <div className="security-password-row">
      <label htmlFor={id}>{label}</label>
      <div className="security-password-input">
        <input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          autoComplete={
            name === "current" ? "current-password" : "new-password"
          }
          required
          minLength={name === "current" ? undefined : 12}
          maxLength={128}
        />
        <Button
          variant="secondary"
          aria-label={`${show ? "Ẩn" : "Hiện"} ${label.toLowerCase()}`}
          aria-pressed={show}
          onClick={() => setShow(!show)}
        >
          {show ? <Eye size={18} /> : <EyeOff size={18} />}
        </Button>
      </div>
    </div>
  );
}
export function PasswordChangeForm() {
  return (
    <div className="security-password">
      <Form
        label="Đồng ý"
        onSubmit={async (f) => {
          if (f.get("new") !== f.get("confirm"))
            throw new Error("Mật khẩu xác nhận chưa khớp.");
          await api("/auth/password", "PUT", {
            current_password: f.get("current"),
            new_password: f.get("new"),
          });
          window.dispatchEvent(new Event("khub-session-expired"));
        }}
      >
        <PasswordField label="Mật khẩu cũ" name="current" />
        <PasswordField label="Mật khẩu mới" name="new" />
        <PasswordField label="Xác nhận mật khẩu mới" name="confirm" />
        <p className="security-password-help">
          Mật khẩu mới từ 12 đến 128 ký tự. Sau khi đổi, bạn cần đăng nhập lại
          trên các thiết bị.
        </p>
      </Form>
    </div>
  );
}
export function AccountSecurityPage() {
  const [tab, setTab] = useState("devices");
  const [target, setTarget] = useState<Session | "all" | null>(null);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["account-sessions"],
    queryFn: () => api<Session[]>("/auth/sessions"),
    refetchInterval: 30000,
  });
  return (
    <section className="account-security">
      <h1>
        <ShieldCheck size={23} /> Bảo mật tài khoản
      </h1>
      <div className="security-layout">
        <nav aria-label="Bảo mật tài khoản">
          <button
            aria-current={tab === "devices" ? "page" : undefined}
            onClick={() => setTab("devices")}
          >
            Thiết bị đã đăng nhập
          </button>
          <button
            aria-current={tab === "password" ? "page" : undefined}
            onClick={() => setTab("password")}
          >
            Đổi mật khẩu
          </button>
        </nav>
        <div className="security-content">
          {tab === "password" ? (
            <PasswordChangeForm />
          ) : (
            <>
              <h2 className="sr-only">Thiết bị đã đăng nhập</h2>
              {query.isLoading ? (
                <Loading />
              ) : query.error ? (
                <ErrorBox error={query.error} retry={() => query.refetch()} />
              ) : (
                <>
                  <div className="security-sessions">
                    {query.data?.map((session) => (
                      <article className="security-session" key={session.id}>
                        <Laptop size={25} />
                        <div>
                          <h3>{device(session.user_agent)}</h3>
                          <p>
                            {session.created_at
                              ? `Thời gian đăng nhập ${timestamp(session.created_at)}`
                              : "Thời gian đăng nhập chưa được lưu cho phiên cũ"}
                          </p>
                          <p>Hết hạn {timestamp(session.expires_at)}</p>
                          {session.current && (
                            <span className="security-current">
                              Thiết bị hiện tại
                            </span>
                          )}
                        </div>
                        <Button
                          variant="secondary"
                          onClick={() => setTarget(session)}
                        >
                          Đăng xuất
                        </Button>
                      </article>
                    ))}
                  </div>
                  <div className="security-revoke-all">
                    <Button
                      variant="danger"
                      disabled={!query.data?.length}
                      onClick={() => setTarget("all")}
                    >
                      Đăng xuất khỏi tất cả các thiết bị
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
      <Modal
        open={target !== null}
        title="Xác nhận đăng xuất"
        onClose={() => setTarget(null)}
      >
        <Form
          label="Đăng xuất"
          onSubmit={async () => {
            if (!target) return;
            await api(
              target === "all"
                ? "/auth/sessions/revoke-all"
                : `/auth/sessions/${target.id}/revoke`,
              "POST",
            );
            if (target === "all" || target.current)
              window.dispatchEvent(new Event("khub-session-expired"));
            else {
              setTarget(null);
              await client.invalidateQueries({
                queryKey: ["account-sessions"],
              });
            }
          }}
        >
          <p>
            {target === "all"
              ? "Bạn sẽ cần đăng nhập lại trên tất cả thiết bị."
              : target?.current
                ? "Bạn sẽ đăng xuất khỏi thiết bị hiện tại."
                : "Phiên được chọn sẽ bị thu hồi; thiết bị đó cần đăng nhập lại."}
          </p>
        </Form>
      </Modal>
    </section>
  );
}
