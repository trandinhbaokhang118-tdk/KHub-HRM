import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { ErrorBox, Loading } from "../components";

export function AdminCapabilities() {
  const q = useQuery({
    queryKey: ["admin-capabilities"],
    queryFn: () =>
      api<{
        mfa_required: boolean;
        resources: {
          id: string;
          label: string;
          read: boolean;
          create: boolean;
          update: boolean;
          delete: boolean;
          rule: string;
        }[];
      }>("/admin/capabilities"),
  });
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Quyền thao tác của phiên quản trị</h2>
          <p>
            Quyền API theo tài nguyên; ẩn nút trên giao diện không thay thế kiểm
            tra ở máy chủ.
          </p>
        </div>
      </div>
      {q.isLoading ? (
        <Loading />
      ) : q.error ? (
        <ErrorBox error={q.error} retry={() => void q.refetch()} />
      ) : (
        <>
          <p className="acd-caption">
            {q.data?.mfa_required
              ? "MFA bắt buộc cho phiên quản trị."
              : "MFA đang tạm tắt trong môi trường phát triển theo cấu hình local."}{" "}
            Khóa/mở tài khoản luôn kiểm tra lại phiên, vai trò và phiên bản dữ
            liệu.
          </p>
          <div className="ac-table-scroll">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>Tài nguyên</th>
                  <th>Đọc</th>
                  <th>Tạo</th>
                  <th>Sửa</th>
                  <th>Xóa</th>
                  <th>Điều kiện</th>
                </tr>
              </thead>
              <tbody>
                {q.data?.resources.map((r) => (
                  <tr key={r.id}>
                    <th>{r.label}</th>
                    {(["read", "create", "update", "delete"] as const).map(
                      (k) => (
                        <td key={k}>{r[k] ? "Cho phép" : "Không cấp"}</td>
                      ),
                    )}
                    <td>{r.rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
