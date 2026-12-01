import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Plus, Pencil, ShieldCheck } from "lucide-react";
import { api } from "../api";
import {
  Badge,
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { date, clock } from "../time";
import { RecoveryGrant } from "./Mfa";

type Organization = {
  id: string;
  name: string;
  active: boolean;
  version: number;
  owner_name: string;
  owner_active: boolean;
  owner_id: string;
  branch_count: number;
};
export function OrganizationsPage({ admin = false }: { admin?: boolean }) {
  const client = useQueryClient();
  const [recovering, setRecovering] = useState<string | null>(null);
  const [page, setPage] = useState(1),
    [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false),
    [editing, setEditing] = useState<Organization | null>(null);
  const [activation, setActivation] = useState<{
    activation: string;
    expires_at: string;
  } | null>(null);
  const query = useQuery({
    queryKey: ["organizations", page, search],
    queryFn: () =>
      api<{ items: Organization[]; total: number }>(
        `/organizations?page=${page}&search=${encodeURIComponent(search)}`,
      ),
  });
  const refresh = () =>
    client.invalidateQueries({ queryKey: ["organizations"] });
  return (
    <>
      <PageHeading
        eyebrow={admin ? "QUẢN TRỊ NỀN TẢNG" : "THÔNG TIN DOANH NGHIỆP"}
        title={admin ? "Doanh nghiệp & chủ cơ sở." : "Một chuỗi. Một đội ngũ."}
        description={
          admin
            ? "Cấp doanh nghiệp và tài khoản chủ cơ sở bằng mã kích hoạt dùng một lần. Dữ liệu vận hành được phân quyền riêng."
            : "Các cơ sở của bạn được quản lý trong cùng một doanh nghiệp."
        }
        action={
          admin ? (
            <Button onClick={() => setCreating(true)}>
              <Plus size={18} />
              Cấp doanh nghiệp
            </Button>
          ) : undefined
        }
      />
      <Field label="Tìm doanh nghiệp">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Tên doanh nghiệp…"
        />
      </Field>
      {query.isLoading ? (
        <Loading variant="cards" label="Đang tải doanh nghiệp…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Empty
          title="Chưa có doanh nghiệp"
          description="Doanh nghiệp được cấp sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="task-list">
          {query.data.items.map((o) => (
            <article className="panel padded" key={o.id}>
              <Building2 size={28} />
              <h2>{o.name}</h2>
              <p>
                {o.owner_name} · {o.branch_count} cơ sở
              </p>
              <Badge tone={o.owner_active ? "green" : "amber"}>
                {o.owner_active ? "Chủ đã kích hoạt" : "Chờ chủ kích hoạt"}
              </Badge>
              {!admin && (
                <div className="row-actions">
                  <Button variant="secondary" onClick={() => setEditing(o)}>
                    <Pencil size={16} />
                    Đổi tên doanh nghiệp
                  </Button>
                </div>
              )}
              {admin && o.owner_active && (
                <Button
                  variant="secondary"
                  onClick={() => setRecovering(o.owner_id)}
                >
                  Cấp mã khôi phục
                </Button>
              )}
            </article>
          ))}
        </div>
      )}
      {!!query.data && query.data.total > 30 && (
        <div className="row-actions list-pagination">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <span>Trang {page}</span>
          <Button
            variant="secondary"
            disabled={page * 30 >= query.data.total}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}
      {creating && (
        <Modal open onClose={() => setCreating(false)} title="Cấp doanh nghiệp">
          <Form
            label="Tạo và cấp mã kích hoạt"
            onSubmit={async (f) => {
              const result = await api<
                Organization & { activation: string; expires_at: string }
              >("/organizations", "POST", {
                name: f.get("name"),
                branch_name: f.get("branch_name"),
                owner_name: f.get("owner_name"),
                login: f.get("login"),
              });
              setCreating(false);
              setActivation({
                activation: result.activation,
                expires_at: result.expires_at,
              });
              await refresh();
            }}
          >
            <Field label="Tên doanh nghiệp">
              <input name="name" required minLength={2} maxLength={120} />
            </Field>
            <Field label="Cơ sở đầu tiên">
              <input
                name="branch_name"
                required
                minLength={2}
                maxLength={120}
              />
            </Field>
            <Field label="Tên chủ doanh nghiệp">
              <input name="owner_name" required minLength={2} maxLength={120} />
            </Field>
            <Field label="Tài khoản chủ">
              <input
                name="login"
                required
                minLength={3}
                maxLength={120}
                pattern="[A-Za-z0-9._@+\-]+"
              />
            </Field>
            <p className="muted">
              Chủ tự đặt mật khẩu khi kích hoạt. Hệ thống không tự gửi mã qua
              email.
            </p>
          </Form>
        </Modal>
      )}
      {recovering && (
        <RecoveryGrant
          userId={recovering}
          onClose={() => setRecovering(null)}
        />
      )}
      {activation && (
        <Modal
          open
          onClose={() => setActivation(null)}
          title="Mã kích hoạt chủ doanh nghiệp"
        >
          <ShieldCheck size={28} />
          <Field label="Mã dùng một lần">
            <input
              value={activation.activation}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <p>
            Hết hạn: {date(activation.expires_at)}{" "}
            {clock(activation.expires_at)}
          </p>
          <p>
            Giao mã qua kênh riêng đã xác minh. Chủ chọn “Kích hoạt chủ doanh
            nghiệp” trên trang đăng nhập. Mã chỉ hiện trong lần cấp này.
          </p>
        </Modal>
      )}
      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title="Đổi tên doanh nghiệp"
        >
          <Form
            label="Lưu doanh nghiệp"
            onSubmit={async (f) => {
              await api(`/organizations/${editing.id}`, "PUT", {
                name: f.get("name"),
                version: editing.version,
              });
              setEditing(null);
              await refresh();
            }}
          >
            <Field label="Tên doanh nghiệp">
              <input
                name="name"
                defaultValue={editing.name}
                required
                minLength={2}
                maxLength={120}
              />
            </Field>
          </Form>
        </Modal>
      )}
    </>
  );
}
