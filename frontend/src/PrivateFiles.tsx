import { useRef, useState } from "react";
import { ChatCamera } from "./ChatCamera";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "./components";
import { date } from "./time";

type FileInfo = {
  id: string;
  name: string;
  mime: string;
  size: number;
  sha256: string;
  version: number;
  created_at: string;
  expires_at: string;
  deleted_at: string | null;
};
export function PrivateFiles({
  path,
  objectVersion,
  canUpload,
  canDelete = false,
  imagesOnly = false,
  cameraOnly = false,
}: {
  path: string;
  objectVersion: number;
  canUpload: boolean;
  canDelete?: boolean;
  imagesOnly?: boolean;
  cameraOnly?: boolean;
}) {
  const [camera, setCamera] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [failure, setFailure] = useState<unknown>(null),
    [removing, setRemoving] = useState<FileInfo | null>(null);
  const query = useQuery({
    queryKey: ["private-files", path],
    queryFn: () => api<FileInfo[]>(path),
    enabled: open,
  });
  async function download(file: FileInfo) {
    setBusy(true);
    setFailure(null);
    try {
      const data = await api<FileInfo & { content_base64: string }>(
        `/private-files/${file.id}/content`,
      );
      const bytes = Uint8Array.from(atob(data.content_base64), (c) =>
        c.charCodeAt(0),
      );
      const url = URL.createObjectURL(new Blob([bytes], { type: data.mime }));
      const link = document.createElement("a");
      link.href = url;
      link.download = data.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setFailure(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {imagesOnly ? "Ảnh minh chứng công việc" : "Tệp đính kèm phiên bản"}
      </Button>
      <Modal
        open={open}
        onClose={() => {
          if (!busy) {
            setOpen(false);
            setRemoving(null);
          }
        }}
        title={imagesOnly ? "Ảnh công việc riêng tư" : "Tệp hợp đồng riêng tư"}
      >
        <p>
          Tối đa 10 tệp đang lưu, 700 KB mỗi tệp.{" "}
          {imagesOnly
            ? "Ảnh JPEG/PNG được loại metadata và chuyển JPEG."
            : "Nhận PDF, JPEG/PNG. Tệp được tải xuống riêng tư, gắn đúng phiên bản."}{" "}
          Thời gian hết hạn hiển thị cho từng tệp.
        </p>
        {failure != null && <ErrorBox error={failure} />}
        {query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : (
          <>
            {!query.data?.length && <p>Chưa có tệp đính kèm.</p>}
            {query.data?.map((file) => (
              <article className="panel padded" key={file.id}>
                <strong style={{ overflowWrap: "anywhere" }}>
                  {file.name}
                </strong>
                <p>
                  {file.size}bytes · Hết hạn{" "}
                  {date(file.expires_at, {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </p>
                <small>SHA-256: {file.sha256.slice(0, 16)}…</small>
                {file.deleted_at ? (
                  <p>Đã xóa nội dung; giữ metadata đối soát.</p>
                ) : new Date(file.expires_at) <= new Date() ? (
                  <p>Đã hết hạn lưu.</p>
                ) : (
                  <div className="branch-card-actions">
                    <Button disabled={busy} onClick={() => void download(file)}>
                      Tải tệp {file.name}
                    </Button>
                    {canDelete && (
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => setRemoving(file)}
                      >
                        Xóa tệp {file.name}
                      </Button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </>
        )}
        {removing && (
          <Form
            label="Xác nhận xóa nội dung"
            onSubmit={async (data) => {
              setBusy(true);
              try {
                await api(`/private-files/${removing.id}`, "DELETE", {
                  version: removing.version,
                  reason: data.get("reason"),
                });
                setRemoving(null);
                await client.invalidateQueries({
                  queryKey: ["private-files", path],
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              Xóa nội dung {removing.name}; không thể tải lại qua ứng dụng.
              Metadata và lịch sử được giữ.
            </p>
            <Field label="Lý do xóa tệp">
              <textarea name="reason" required minLength={5} maxLength={500} />
            </Field>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setRemoving(null)}
            >
              Hủy xóa tệp
            </Button>
          </Form>
        )}
        {canUpload && imagesOnly && (
          <Button
            disabled={busy || !query.data}
            onClick={() => setCamera(true)}
          >
            Chụp ảnh
          </Button>
        )}
        {canUpload && imagesOnly && camera && open && (
          <ChatCamera
            busy={busy}
            close={() => setCamera(false)}
            fallback={
              cameraOnly
                ? undefined
                : () => {
                    setCamera(false);
                    picker.current?.click();
                  }
            }
            submit={async (jpeg) => {
              setBusy(true);
              try {
                await api(path, "POST", {
                  name: "minh-chung.jpg",
                  content_base64: jpeg.split(",")[1],
                  object_version: objectVersion,
                  from_camera: true,
                });
                await client.invalidateQueries({
                  queryKey: ["private-files", path],
                });
              } finally {
                setBusy(false);
              }
            }}
          />
        )}
        {canUpload && !cameraOnly && (
          <Form
            label="Tải tệp riêng tư lên"
            disabled={busy || !!query.error || !query.data}
            onSubmit={async (data) => {
              const file = data.get("file");
              if (!(file instanceof File) || !file.size)
                throw new Error("Chọn tệp cần tải lên.");
              if (file.size > 700000)
                throw new Error(
                  "Tệp tối đa700000bytes; giảm kích thước trước khi tải.",
                );
              setBusy(true);
              try {
                const bytes = new Uint8Array(await file.arrayBuffer());
                let binary = "";
                for (const byte of bytes) binary += String.fromCharCode(byte);
                await api(path, "POST", {
                  name: file.name,
                  content_base64: btoa(binary),
                  object_version: objectVersion,
                });
                await client.invalidateQueries({
                  queryKey: ["private-files", path],
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Chọn tệp riêng tư">
              <input
                ref={picker}
                type="file"
                name="file"
                required
                accept={
                  imagesOnly
                    ? "image/jpeg,image/png"
                    : "application/pdf,image/jpeg,image/png"
                }
              />
            </Field>
          </Form>
        )}
      </Modal>
    </>
  );
}
