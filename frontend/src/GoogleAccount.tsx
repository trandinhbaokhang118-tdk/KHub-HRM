import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { Button, ErrorBox, Field, Form, Modal } from "./components";
export function GoogleAccount() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);
  const status = useQuery({
    queryKey: ["google-status"],
    queryFn: () =>
      api<{ configured: boolean; redirect_uri: string }>("/auth/google/status"),
  });
  const identity = useQuery({
    queryKey: ["google-identity"],
    queryFn: () =>
      api<{ linked: boolean; email: string | null }>("/auth/google/identity"),
  });
  const result = new URLSearchParams(window.location.search).get("google");
  return (
    <section className="panel padded">
      <h2>Liên kết tài khoản Google</h2>
      <p>
        Đăng nhập Google sử dụng quyền hiện có và vẫn yêu cầu MFA nếu đã bật.
        Email trùng không tự tạo liên kết hoặc cấp vai trò.
      </p>
      {result && (
        <p role="status">
          {result === "linked"
            ? "Đã liên kết Google với tài khoản này."
            : "Google đã liên kết với tài khoản khác hoặc liên kết đã thay đổi; kiểm tra lại."}
        </p>
      )}
      {status.error ? (
        <ErrorBox error={status.error} retry={() => status.refetch()} />
      ) : (
        !status.data?.configured && (
          <p>
            Google chưa được cấu hình. Người vận hành xem file hướng dẫn thủ
            công mụcGoogle.
          </p>
        )
      )}
      {identity.error ? (
        <ErrorBox error={identity.error} retry={() => identity.refetch()} />
      ) : (
        <p>
          {identity.data?.linked
            ? `Đã liên kết: ${identity.data.email}`
            : "Chưa liên kết Google."}
        </p>
      )}
      <Button
        disabled={
          !identity.data ||
          !!identity.error ||
          (!identity.data.linked && !status.data?.configured)
        }
        onClick={() => setOpen(true)}
      >
        {identity.data?.linked ? "Gỡ liên kết Google" : "Liên kết Google"}
      </Button>
      <Modal
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={
          identity.data?.linked
            ? "Gỡ liên kết Google"
            : "Liên kết Google với tài khoản hiện tại"
        }
      >
        <Form
          label={
            identity.data?.linked
              ? "Xác nhận gỡ Google"
              : "Xác nhận và chọn Google"
          }
          onSubmit={async (data) => {
            setBusy(true);
            try {
              if (identity.data?.linked) {
                await api("/auth/google/identity", "DELETE", {
                  password: data.get("password"),
                });
                await client.invalidateQueries({
                  queryKey: ["google-identity"],
                });
                setOpen(false);
              } else {
                const response = await api<{ authorization_url: string }>(
                  "/auth/google/link/start",
                  "POST",
                  { password: data.get("password") },
                );
                window.location.assign(response.authorization_url);
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Mật khẩu xác nhận liên kết Google">
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </Field>
          <p>
            Chọn đúng tài khoản Google của bạn ở trang đồng ý của Google. Không
            chia sẻ cookie hoặc đường dẫn xác thực.
          </p>
        </Form>
      </Modal>
    </section>
  );
}
