import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
type Job = {
  id: string;
  status: string;
  created_at: string;
  reason: string;
  size_bytes: number | null;
  sha256: string | null;
  archive_checked: boolean;
  encrypted: boolean;
  restore_verified: boolean;
  error_code: string | null;
};
export function AdminBackup() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<unknown>(null);
  const q = useQuery({
    queryKey: ["admin-backups"],
    queryFn: () =>
      api<{ provider: { configured: boolean; reason: string }; items: Job[] }>(
        "/admin/backups",
      ),
    refetchInterval: 5000,
  });
  async function manifest(job: Job) {
    setError(null);
    try {
      const data = await api(`/admin/backups/${job.id}/manifest`);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `khub-backup-${job.id}-manifest.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e);
    }
  }
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Sao lưu dữ liệu hệ thống</h2>
          <p>
            Tạo archive mã hóa tại máy chủ, kiểm danh mục archive và checksum.
            Không khôi phục đè database.
          </p>
        </div>
        <button
          className="ac-button"
          disabled={!q.data?.provider.configured}
          onClick={() => setOpen(true)}
        >
          Tạo bản sao lưu
        </button>
      </div>
      {q.isLoading ? (
        <Loading />
      ) : q.error ? (
        <ErrorBox error={q.error} retry={() => void q.refetch()} />
      ) : (
        <>
          <p className="acd-caption">
            {q.data?.provider.configured
              ? "Dịch vụ local đã cấu hình. Mỗi lần tạo cần xác nhận mật khẩu quản trị."
              : "Chưa cấu hình tài khoản backup và khóa mã hóa riêng. Nút tạo sẽ mở khi máy chủ sẵn sàng."}
          </p>
          <div className="ac-table-scroll">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>Thời điểm</th>
                  <th>Trạng thái</th>
                  <th>Kiểm tra</th>
                  <th>Dung lượng</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {q.data?.items.map((j) => (
                  <tr key={j.id}>
                    <td>
                      {new Date(j.created_at).toLocaleString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                      })}
                    </td>
                    <td>
                      {(
                        {
                          queued: "Đang chờ",
                          running: "Đang tạo",
                          succeeded: "Đã tạo",
                          failed: "Thất bại",
                        } as Record<string, string>
                      )[j.status] || j.status}
                      {j.error_code && <small> · {j.error_code}</small>}
                    </td>
                    <td>
                      {j.archive_checked
                        ? "Archive đã kiểm tra"
                        : "Chưa xác minh archive"}
                      <br />
                      {j.encrypted ? "Đã mã hóa" : "Chưa có bản mã hóa"}
                      <br />
                      Chưa diễn tập khôi phục
                    </td>
                    <td>
                      {j.size_bytes
                        ? `${(j.size_bytes / 1024 / 1024).toFixed(2)} MB`
                        : "—"}
                    </td>
                    <td>
                      <button
                        className="ac-button"
                        onClick={() => void manifest(j)}
                      >
                        Tải biên bản
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!q.data?.items.length && (
            <p className="acd-caption">Chưa có tác vụ sao lưu.</p>
          )}
        </>
      )}
      {notice && (
        <p role="status" className="ac-notice">
          {notice}
        </p>
      )}
      {!!error && <ErrorBox error={error} />}
      {open && (
        <Modal
          open
          title="Tạo bản sao lưu mã hóa"
          onClose={() => setOpen(false)}
        >
          <Form
            label="Xác nhận tạo backup"
            onSubmit={async (f) => {
              await api("/admin/backups", "POST", {
                password: f.get("password"),
                reason: f.get("reason"),
              });
              setOpen(false);
              setNotice(
                "Đã tiếp nhận tác vụ. Theo dõi trạng thái trong danh sách.",
              );
              await client.invalidateQueries({ queryKey: ["admin-backups"] });
            }}
          >
            <Field label="Mật khẩu quản trị">
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                maxLength={128}
              />
            </Field>
            <Field label="Lý do sao lưu">
              <textarea name="reason" required minLength={10} maxLength={300} />
            </Field>
            <p>
              Archive không tải qua trình duyệt. Biên bản chỉ chứa trạng thái và
              checksum, không có dữ liệu riêng hoặc khóa.
            </p>
          </Form>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Hủy
          </Button>
        </Modal>
      )}
    </section>
  );
}
