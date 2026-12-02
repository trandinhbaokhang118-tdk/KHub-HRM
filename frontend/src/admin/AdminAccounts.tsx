import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import "./admin-accounts.css";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";

type Account = {
  id: string;
  name: string;
  role: string;
  active: boolean;
  version: number;
  branch_name: string | null;
};
export function AdminAccounts() {
  const client = useQueryClient();
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Account | null>(null);
  const [history, setHistory] = useState<Account | null>(null);
  const [notice, setNotice] = useState("");
  const query = useQuery({
    queryKey: ["admin-accounts", role, status, search, page],
    queryFn: () =>
      api<{ items: Account[]; total: number; page_size: number }>(
        `/admin/accounts?${new URLSearchParams({ page: String(page), status, search, ...(role ? { role } : {}) })}`,
      ),
  });
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Tài khoản chủ cơ sở & nhân viên</h2>
          <p>
            Quản lý truy cập nền tảng. Khóa tài khoản chấm dứt phiên đăng nhập
            hiện có.
          </p>
        </div>
      </div>
      <div className="ac-toolbar">
        <label className="ac-search">
          Tìm tên
          <input
            aria-label="Tìm tài khoản"
            value={search}
            maxLength={120}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Vai trò
          <select
            aria-label="Lọc vai trò tài khoản"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả</option>
            <option value="owner">Chủ cơ sở</option>
            <option value="employee">Nhân viên</option>
          </select>
        </label>
        <label>
          Trạng thái
          <select
            aria-label="Lọc trạng thái tài khoản"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Đã khóa</option>
          </select>
        </label>
      </div>
      {notice && (
        <p role="status" className="ac-notice">
          {notice}
        </p>
      )}
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <div className="ac-table-scroll">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Vai trò</th>
                  <th>Cơ sở liên kết</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {query.data?.items.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.name}</strong>
                    </td>
                    <td>{a.role === "owner" ? "Chủ cơ sở" : "Nhân viên"}</td>
                    <td>{a.branch_name || "Chưa liên kết"}</td>
                    <td>{a.active ? "Hoạt động" : "Đã khóa"}</td>
                    <td>
                      <button
                        className="ac-button"
                        onClick={() => setEditing(a)}
                      >
                        {a.active ? "Khóa tài khoản" : "Mở tài khoản"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!query.data?.items.length && (
            <p className="ac-empty">Không có tài khoản phù hợp.</p>
          )}
          <div className="ac-table-footer">
            <span>
              {query.data?.total || 0} tài khoản · Trang {page}
            </span>
            <Button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              Trước
            </Button>
            <Button
              disabled={
                page * (query.data?.page_size || 30) >= (query.data?.total || 0)
              }
              onClick={() => setPage((p) => p + 1)}
            >
              Sau
            </Button>
          </div>
        </>
      )}
      {editing && (
        <Modal
          open
          title={editing.active ? "Khóa tài khoản" : "Mở lại tài khoản"}
          onClose={() => setEditing(null)}
        >
          <p>
            {editing.name} ·{" "}
            {editing.active
              ? "Tài khoản sẽ không thể tiếp tục truy cập. Dữ liệu và lịch sử vẫn được giữ."
              : "Tài khoản có thể đăng nhập lại với quyền hiện tại."}
          </p>
          <Form
            label="Xác nhận thay đổi"
            onSubmit={async (f) => {
              await api(`/admin/accounts/${editing.id}/status`, "PATCH", {
                active: !editing.active,
                version: editing.version,
                reason: f.get("reason"),
              });
              setEditing(null);
              setNotice(
                "Đã cập nhật trạng thái tài khoản và ghi lịch sử quản trị.",
              );
              await Promise.all([
                client.invalidateQueries({ queryKey: ["admin-accounts"] }),
                client.invalidateQueries({ queryKey: ["admin-overview"] }),
                client.invalidateQueries({ queryKey: ["organizations"] }),
                client.invalidateQueries({
                  queryKey: ["admin-account-history"],
                }),
              ]);
            }}
          >
            <Field label="Lý do thay đổi">
              <textarea name="reason" required minLength={5} maxLength={300} />
            </Field>
          </Form>
          <Button
            variant="secondary"
            onClick={() => {
              setHistory(editing);
              setEditing(null);
            }}
          >
            Xem lịch sử trạng thái
          </Button>
          <Button variant="secondary" onClick={() => setEditing(null)}>
            Hủy
          </Button>
        </Modal>
      )}
      {history && (
        <Modal
          open
          title={`Lịch sử trạng thái · ${history.name}`}
          onClose={() => setHistory(null)}
        >
          <AccountHistory id={history.id} />
        </Modal>
      )}
    </section>
  );
}

function AccountHistory({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["admin-account-history", id],
    queryFn: () =>
      api<{
        items: {
          id: string;
          active: boolean;
          reason: string;
          actor_name: string;
          created_at: string;
        }[];
        total: number;
      }>(`/admin/accounts/${id}/history`),
  });
  return q.isLoading ? (
    <Loading />
  ) : q.error ? (
    <ErrorBox error={q.error} retry={() => void q.refetch()} />
  ) : (
    <>
      <p>
        Hiển thị {q.data?.items.length || 0}/{q.data?.total || 0} thay đổi gần
        nhất.
      </p>
      {q.data?.items.map((x) => (
        <article key={x.id}>
          <strong>{x.active ? "Mở lại" : "Khóa"}</strong>
          <p>{x.reason}</p>
          <small>
            {x.actor_name} ·{" "}
            {new Date(x.created_at).toLocaleString("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
          </small>
        </article>
      ))}
      {!q.data?.items.length && <p>Chưa có thay đổi trạng thái.</p>}
    </>
  );
}

export function AdminAccountOverview() {
  const query = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () =>
      api<{
        accounts: {
          role: string;
          total: number;
          active: number;
          inactive: number;
        }[];
        generated_at: string;
      }>("/admin/overview"),
  });
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Phân bố tài khoản theo vai trò</h2>
          <p>
            Mỗi thanh biểu thị số tài khoản hoạt động và đã khóa của một vai
            trò.
          </p>
        </div>
      </div>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div className="aca-account-chart">
          {query.data?.accounts.map((r) => (
            <div key={r.role}>
              <strong>
                {(
                  {
                    admin: "Quản trị viên",
                    owner: "Chủ cơ sở",
                    employee: "Nhân viên",
                  } as Record<string, string>
                )[r.role] || r.role}
              </strong>
              <div
                className="aca-track"
                role="img"
                aria-label={`${r.role}: ${r.active} hoạt động, ${r.inactive} đã khóa, tổng ${r.total}`}
              >
                <div
                  style={{
                    width: `${(r.total / Math.max(1, ...(query.data?.accounts.map((x) => x.total) || []))) * 100}%`,
                  }}
                >
                  <i
                    style={{
                      width: `${(r.active / Math.max(1, r.total)) * 100}%`,
                    }}
                  />
                  <i
                    style={{
                      width: `${(r.inactive / Math.max(1, r.total)) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <span>
                {r.active} hoạt động · {r.inactive} đã khóa · Tổng {r.total}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function AdminOperations() {
  const query = useQuery({
    queryKey: ["admin-operations"],
    queryFn: () =>
      api<{
        database: { status: string; schema_version: string | null };
        backup: { status: string; last_verified_at: string | null };
        generated_at: string;
      }>("/admin/operations"),
  });
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Dữ liệu & vận hành</h2>
          <p>Kiểm tra kết nối thực tế và quy trình bảo vệ dữ liệu.</p>
        </div>
        <button
          className="ac-button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Kiểm tra lại
        </button>
      </div>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => void query.refetch()} />
      ) : (
        <div className="aca-health">
          <p>
            Kết nối database:{" "}
            <strong>
              {query.data?.database.status === "ok"
                ? "Sẵn sàng"
                : "Không sẵn sàng"}
            </strong>{" "}
            · Phiên bản schema:{" "}
            {query.data?.database.schema_version || "Chưa xác định"}
          </p>
          <p>
            Sao lưu:{" "}
            <strong>
              {query.data?.backup.last_verified_at
                ? new Date(query.data.backup.last_verified_at).toLocaleString(
                    "vi-VN",
                  )
                : "Chưa có bằng chứng sao lưu đã xác minh"}
            </strong>
          </p>
          <p>
            Cập nhật:{" "}
            {query.data &&
              new Date(query.data.generated_at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
          </p>
        </div>
      )}
      <div className="ac-panel-title aca-runbook">
        <div>
          <h2>Quy trình sao lưu & khôi phục</h2>
          <ol>
            <li>
              Tạo bản sao PostgreSQL bằng tài khoản vận hành được cấp quyền.
            </li>
            <li>Mã hóa bản sao, lưu ở nơi tách biệt; giữ khóa mã hóa riêng.</li>
            <li>
              Kiểm tra checksum và danh mục archive; ghi thời điểm, phiên bản
              schema và người thực hiện.
            </li>
            <li>
              Khôi phục thử vào database độc lập, kiểm tra dữ liệu và quyền truy
              cập.
            </li>
            <li>
              Chỉ đánh dấu xác minh sau khi có kết quả diễn tập. Không khôi phục
              đè database đang chạy.
            </li>
          </ol>
          <p>
            Cài đặt lịch lưu là chính sách; chưa có worker thực thi backup tự
            động. Xuất CSV danh mục không thay thế bản sao lưu database.
          </p>
        </div>
      </div>
    </section>
  );
}
