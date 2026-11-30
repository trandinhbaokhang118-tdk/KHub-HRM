import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { Button, ErrorBox, Field, Form, Modal } from "./components";
import { date } from "./time";

type Certificate = {
  configured: boolean;
  version: number;
  subject: string;
  fingerprint: string;
  not_after: string | null;
};
export function SigningSettings() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [disabling, setDisabling] = useState(false);
  const query = useQuery({
    queryKey: ["signing-certificate"],
    queryFn: () => api<Certificate>("/signing-certificate"),
  });
  return (
    <section className="panel padded">
      <h2>Chứng thư ký PDF của cơ sở</h2>
      <p>
        Khóa PKCS12 được mã hóa, chỉ chủ cơ sở cấu hình và ký. Chủ cơ sở phải
        kiểm tra quyền sử dụng chứng thư; hệ thống không tự xác nhận tư cách
        pháp lý hoặc đồng ý của nhân viên.
      </p>
      {query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <>
            <p>
              {query.data.configured
                ? `${query.data.subject} · v${query.data.version}`
                : "Chưa cấu hình chứng thư."}
            </p>
            {query.data.not_after && (
              <p>
                Hết hạn{" "}
                {date(query.data.not_after, {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })}
              </p>
            )}
            <p style={{ overflowWrap: "anywhere" }}>{query.data.fingerprint}</p>
          </>
        )
      )}
      <div className="branch-card-actions">
        <Button
          disabled={!query.data}
          onClick={() => {
            setDisabling(false);
            setOpen(true);
          }}
        >
          Cấu hình chứng thư PDF
        </Button>
        {query.data?.configured && (
          <Button
            variant="secondary"
            onClick={() => {
              setDisabling(true);
              setOpen(true);
            }}
          >
            Ngừng dùng khóa ký
          </Button>
        )}
      </div>
      <Modal
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={disabling ? "Ngừng dùng khóa ký" : "Cấu hình chứng thư PDF"}
      >
        <Form
          key={`${open}-${disabling}-${query.data?.version}`}
          label={disabling ? "Xác nhận ngừng khóa ký" : "Lưu chứng thư cơ sở"}
          disabled={busy}
          onSubmit={async (data) => {
            setBusy(true);
            try {
              if (disabling)
                await api("/signing-certificate", "DELETE", {
                  version: query.data!.version,
                  password: data.get("password"),
                });
              else {
                const file = data.get("certificate");
                if (!(file instanceof File) || !file.size || file.size > 600000)
                  throw new Error("Chọn PKCS12 tối đa600000bytes.");
                let binary = "";
                for (const byte of new Uint8Array(await file.arrayBuffer()))
                  binary += String.fromCharCode(byte);
                await api("/signing-certificate", "PUT", {
                  expected_version: query.data!.version,
                  password: data.get("password"),
                  certificate_password: data.get("certificate_password"),
                  bundle_base64: btoa(binary),
                  rights_confirmed: data.get("rights") === "on",
                });
              }
              await client.invalidateQueries({
                queryKey: ["signing-certificate"],
              });
              setOpen(false);
            } finally {
              setBusy(false);
            }
          }}
        >
          {!disabling && (
            <>
              <Field label="Tệp chứng thư PKCS12">
                <input
                  type="file"
                  name="certificate"
                  accept=".p12,.pfx"
                  required
                />
              </Field>
              <Field label="Mật khẩu chứng thư">
                <input
                  type="password"
                  name="certificate_password"
                  autoComplete="off"
                  maxLength={256}
                />
              </Field>
              <label>
                <input type="checkbox" name="rights" required />
                Tôi có quyền sử dụng khóa ký này cho cơ sở và đã xác minh chủ
                thể chứng thư.
              </label>
            </>
          )}
          <Field label="Mật khẩu tài khoản xác nhận chứng thư">
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </Field>
          {disabling && (
            <p>
              Khóa riêng được xóa khỏi cấu hình; PDF đã ký vẫn được giữ nguyên
              để đối soát.
            </p>
          )}
        </Form>
      </Modal>
    </section>
  );
}

export function ContractDocuments({
  cid,
  revision,
  version,
  owner,
  published,
}: {
  cid: string;
  revision: number;
  version: number;
  owner: boolean;
  published: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [failure, setFailure] = useState<unknown>(null),
    [signing, setSigning] = useState(false);
  const cert = useQuery({
    queryKey: ["signing-certificate"],
    queryFn: () => api<Certificate>("/signing-certificate"),
    enabled: owner && signing,
  });
  const root = `/contracts/${cid}/versions/${revision}`;
  async function download(format: "pdf" | "docx" | "signed-pdf") {
    setBusy(true);
    setFailure(null);
    try {
      const data = await api<{
        filename: string;
        mime: string;
        content_base64: string;
      }>(
        format === "signed-pdf"
          ? `${root}/signed-pdf`
          : `${root}/export/${format}`,
      );
      const bytes = Uint8Array.from(atob(data.content_base64), (c) =>
        c.charCodeAt(0),
      );
      const url = URL.createObjectURL(new Blob([bytes], { type: data.mime }));
      const a = document.createElement("a");
      a.href = url;
      a.download = data.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setFailure(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="branch-card-actions">
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => void download("pdf")}
        >
          Tải PDF v{revision}
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => void download("docx")}
        >
          Tải DOCX v{revision}
        </Button>
        {published && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void download("signed-pdf")}
          >
            Tải PDF đã ký v{revision}
          </Button>
        )}
        {owner && published && (
          <Button disabled={busy} onClick={() => setSigning(true)}>
            Ký số PDF v{revision}
          </Button>
        )}
      </div>
      {failure != null && <ErrorBox error={failure} />}
      <Modal
        open={signing}
        onClose={() => {
          if (!busy) setSigning(false);
        }}
        title="Ký PDF phiên bản đã phát hành"
      >
        <p>
          Chữ ký của chủ thể chứng thư được ghi vào PDF và giữ bất biến. Đây
          không phải chữ ký của nhân viên; thời gian máy chủ chưa phải dấu thời
          gian tin cậy của nhà cung cấpTSA.
        </p>
        {cert.error ? (
          <ErrorBox error={cert.error} retry={() => cert.refetch()} />
        ) : !cert.data?.configured ? (
          <p>Cấu hình chứng thư tại Cài đặt trước khi ký.</p>
        ) : (
          <Form
            label="Xác nhận ký PDF"
            disabled={busy}
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(`${root}/sign`, "POST", {
                  version,
                  certificate_version: cert.data!.version,
                  password: data.get("password"),
                  reason: data.get("reason"),
                });
                setSigning(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              {cert.data.subject} · fingerprint{" "}
              <span style={{ overflowWrap: "anywhere" }}>
                {cert.data.fingerprint}
              </span>
            </p>
            <Field label="Lý do ký PDF">
              <textarea name="reason" required minLength={5} maxLength={500} />
            </Field>
            <Field label="Mật khẩu tài khoản xác nhận ký">
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
              />
            </Field>
          </Form>
        )}
      </Modal>
    </>
  );
}
