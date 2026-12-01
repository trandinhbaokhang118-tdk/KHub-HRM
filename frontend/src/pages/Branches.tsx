import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { BranchTable } from "./BranchTable";
import { api, selectBranch } from "../api";
import {
  Button,
  Empty,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
  PageHeading,
} from "../components";
import { BranchOnboarding } from "./BranchOnboarding";

export type BranchOption = {
  id: string;
  onboarding_pending?: boolean;
  name: string;
  address: string;
  province?: string;
  ward?: string;
  address_detail?: string;
  active: boolean;
  demo: boolean;
  version: number;
  owner_name: string;
  employee_count: number | null;
  wifi_configured?: boolean | null;
};
export function BranchesPage({ role = "owner" }: { role?: "owner" | "admin" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const createRequested = searchParams.get("create") === "1";
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<BranchOption[]>("/branches"),
  });
  const [editing, setEditing] = useState<BranchOption | null | undefined>();
  const [onboarding, setOnboarding] = useState<
    BranchOption | null | undefined
  >();
  const [statusBranch, setStatusBranch] = useState<BranchOption | null>(null);
  const [managing, setManaging] = useState<BranchOption | null>(null);
  const branches = query.data || [];
  async function refresh() {
    await client.invalidateQueries({ queryKey: ["branches"] });
    await client.invalidateQueries({ queryKey: ["me"] });
  }
  const pendingBranch = branches.find((branch) => branch.onboarding_pending);
  if (
    (createRequested || onboarding !== undefined || pendingBranch) &&
    role === "owner"
  ) {
    return (
      <BranchOnboarding
        branch={
          createRequested
            ? null
            : onboarding !== undefined
              ? onboarding
              : (pendingBranch ?? null)
        }
        onClose={() => {
          setOnboarding(undefined);
          if (createRequested) {
            const next = new URLSearchParams(searchParams);
            next.delete("create");
            setSearchParams(next, { replace: true });
          }
          void refresh();
        }}
        onSaved={async () => {
          // Keep the setup screen mounted after the first branch stops being pending.
          if (pendingBranch && onboarding === undefined)
            setOnboarding(pendingBranch);
          await refresh();
        }}
      />
    );
  }
  return (
    <>
      <PageHeading
        eyebrow={
          role === "admin" ? "QUẢN TRỊ HỆ THỐNG" : "KHÔNG GIAN KINH DOANH"
        }
        title="Danh sách chi nhánh"
        description={
          role === "admin"
            ? "Quản lý trạng thái cơ sở. Dữ liệu nhân viên và vận hành thuộc quyền chủ cơ sở."
            : "Chọn nơi bạn muốn làm việc. Nhân viên, lịch và báo cáo được tách theo từng cơ sở."
        }
        action={
          role === "owner" && !query.data?.length ? (
            <Button onClick={() => setOnboarding(null)}>
              <Plus size={18} /> Thêm mới
            </Button>
          ) : undefined
        }
      />
      {query.isLoading ? (
        <Loading variant="cards" label="Đang tải các cơ sở…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.length ? (
        <Empty
          title="Chưa có cơ sở"
          description="Cơ sở được cấp quyền sẽ xuất hiện ở đây."
          action={
            role === "owner" ? (
              <Button onClick={() => setOnboarding(null)}>
                <Plus size={18} />
                Tạo chi nhánh đầu tiên
              </Button>
            ) : undefined
          }
        />
      ) : (
        <BranchTable
          branches={branches}
          role={role}
          onCreate={() => setOnboarding(null)}
          onEdit={setEditing}
          onSetup={setOnboarding}
          onManage={setManaging}
          onStatus={setStatusBranch}
          onEnter={(branch) => selectBranch(branch.id)}
        />
      )}
      {editing !== undefined && (
        <Modal
          open
          title={editing ? "Chỉnh sửa cơ sở" : "Thêm một cơ sở mới"}
          onClose={() => setEditing(undefined)}
        >
          <Form
            label={editing ? "Lưu cơ sở" : "Tạo cơ sở"}
            onSubmit={async (form) => {
              const body = {
                name: String(form.get("name")),
                address: String(form.get("address") || editing?.address || ""),
                ...(editing?.province
                  ? {
                      province: String(form.get("province")),
                      ward: String(form.get("ward")),
                      address_detail: String(form.get("address_detail")),
                    }
                  : {}),
                ...(editing ? { version: editing.version } : {}),
              };
              await api(
                editing ? `/branches/${editing.id}` : "/branches",
                editing ? "PUT" : "POST",
                body,
              );
              setEditing(undefined);
              await refresh();
            }}
          >
            <Field label="Tên cơ sở">
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                defaultValue={editing?.name}
                placeholder="Ví dụ: Cà phê Vườn · Thủ Đức"
              />
            </Field>
            {editing?.province ? (
              <>
                <Field label="Tỉnh/thành phố *">
                  <input
                    name="province"
                    required
                    maxLength={80}
                    defaultValue={editing.province}
                  />
                </Field>
                <Field label="Xã/phường *">
                  <input
                    name="ward"
                    required
                    maxLength={80}
                    defaultValue={editing.ward}
                  />
                </Field>
                <Field label="Địa chỉ chi tiết *">
                  <input
                    name="address_detail"
                    required
                    maxLength={160}
                    defaultValue={editing.address_detail}
                  />
                </Field>
              </>
            ) : (
              <Field label="Địa chỉ">
                <input
                  name="address"
                  maxLength={240}
                  defaultValue={editing?.address}
                />
              </Field>
            )}
            <p className="muted">
              Bạn là chủ cơ sở này. Cơ sở mới bắt đầu với dữ liệu trống.
            </p>
          </Form>
        </Modal>
      )}
      {managing && (
        <ManagementModal branch={managing} onClose={() => setManaging(null)} />
      )}
      {statusBranch && (
        <Modal
          open
          title={statusBranch.active ? "Khóa cơ sở" : "Mở lại cơ sở"}
          onClose={() => setStatusBranch(null)}
        >
          <Form
            onSubmit={async (form) => {
              await api(`/branches/${statusBranch.id}/status`, "PATCH", {
                active: !statusBranch.active,
                version: statusBranch.version,
                reason: String(form.get("reason")),
              });
              setStatusBranch(null);
              await refresh();
            }}
          >
            <p>
              Thao tác áp dụng cho {statusBranch.name} và được ghi vào audit.
            </p>
            <Field label="Lý do">
              <textarea name="reason" required minLength={5} maxLength={60} />
            </Field>
          </Form>
        </Modal>
      )}
    </>
  );
}

type ManagementData = {
  access_grant_count?: number;
  total: number;
  page: number;
  candidates: {
    user_id: string;
    name: string;
    code: string;
    home_branch: string;
  }[];
  grants: { user_id: string; name: string; active: boolean; version: number }[];
};

export function ManagementModal({
  branch,
  onClose,
}: {
  branch: Pick<BranchOption, "id" | "name">;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1),
    [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: ["managements", branch.id, page, search],
    queryFn: () =>
      api<ManagementData>(
        `/branches/${branch.id}/managements?page=${page}&search=${encodeURIComponent(search)}`,
      ),
  });
  const [revoking, setRevoking] = useState<
    ManagementData["grants"][number] | null
  >(null);
  const reload = async () => {
    await client.invalidateQueries({ queryKey: ["managements", branch.id] });
    await client.invalidateQueries({ queryKey: ["branches"] });
  };
  return (
    <Modal
      open
      title={`Quản lý · ${branch.name}`}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <p className="muted">
        Người được giao quản lý nhân viên, ca và lịch tại cơ sở này. Chỉ bạn
        được giao hoặc thu hồi quyền. Quyền này không bao gồm lương hay quyền
        quản trị hệ thống.
      </p>
      <p>
        Thao tác tại đây cấp gói quyền quản lý rộng cho toàn cơ sở. Muốn giới
        hạn hành động hoặc bộ phận, dùng{" "}
        <Link
          to="/catalog/permissions"
          onClick={() => {
            if (!busy) onClose();
          }}
        >
          Vai trò & phân quyền
        </Link>
        .
      </p>
      <Field label="Tìm người nhận quyền">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Tên, mã hoặc cơ sở…"
        />
      </Field>
      {query.data && query.data.total > 30 && (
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
      {query.isLoading ? (
        <Loading variant="list" label="Đang tải người được giao quản lý…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <>
            <div className="management-list">
              {query.data.grants
                .filter((g) => g.active)
                .map((grant) => (
                  <div className="management-person" key={grant.user_id}>
                    <div>
                      <strong>{grant.name}</strong>
                      <span className="role-tag role-manager">
                        Quản lý cơ sở
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={() => setRevoking(grant)}
                    >
                      Thu hồi
                    </Button>
                  </div>
                ))}
              {!query.data.grants.some((g) => g.active) &&
                !query.data.access_grant_count && (
                  <p className="muted">
                    Bạn đang trực tiếp quản lý cơ sở. Chưa giao quyền cho người
                    khác.
                  </p>
                )}
              {!!query.data.access_grant_count && (
                <p>
                  Đang bật {query.data.access_grant_count} phân công quyền chi
                  tiết. Xem hiệu lực từng phân công ở Vai trò & phân quyền.
                </p>
              )}
            </div>
            {revoking ? (
              <Form
                label="Xác nhận thu hồi"
                onSubmit={async () => {
                  setBusy(true);
                  try {
                    await api(
                      `/branches/${branch.id}/managements/${revoking.user_id}`,
                      "PUT",
                      { active: false, version: revoking.version },
                    );
                    setRevoking(null);
                    await reload();
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <p>
                  Thu hồi quyền của <strong>{revoking.name}</strong>? Lịch sử
                  thao tác vẫn được giữ.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setRevoking(null)}
                >
                  Giữ quyền hiện tại
                </Button>
              </Form>
            ) : (
              <Form
                key={query.data.grants
                  .map((g) => `${g.user_id}:${g.version}`)
                  .join(",")}
                label="Giao quyền quản lý"
                onSubmit={async (form) => {
                  setBusy(true);
                  try {
                    const user = String(form.get("user"));
                    const old = query.data!.grants.find(
                      (g) => g.user_id === user,
                    );
                    await api(
                      `/branches/${branch.id}/managements/${user}`,
                      "PUT",
                      { active: true, version: old?.version || 0 },
                    );
                    await reload();
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Field label="Nhân viên có tài khoản">
                  <select name="user" required defaultValue="">
                    <option value="" disabled>
                      Chọn người tiếp quản
                    </option>
                    {query.data.candidates
                      .filter(
                        (c) =>
                          !query.data!.grants.some(
                            (g) => g.user_id === c.user_id && g.active,
                          ),
                      )
                      .map((c) => (
                        <option key={c.user_id} value={c.user_id}>
                          {c.name} · {c.code} · {c.home_branch}
                        </option>
                      ))}
                  </select>
                </Field>
                <p className="muted">
                  Chỉ nhân viên đang hoạt động thuộc các cơ sở của bạn được nhận
                  quyền. Cấp mã mời ở mục Nhân viên nếu họ chưa có tài khoản.
                </p>
              </Form>
            )}
          </>
        )
      )}
    </Modal>
  );
}
