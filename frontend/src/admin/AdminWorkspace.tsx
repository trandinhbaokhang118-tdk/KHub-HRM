import {AdminClock} from "../ClockManagement";
import { AdminAttention } from "./AdminAttention";
import { AdminBranchMetrics } from "./AdminBranchMetrics";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { api } from "../api";
import { ErrorBox, Loading } from "../components";
import { AdminBranches } from "./AdminBranches";
import { OrganizationsPage } from "../pages/Organizations";
import { MfaSetup } from "../pages/Mfa";
import { AccountSecurityPage } from "../pages/AccountSecurity";
import type { Me } from "../types";
import {
  AdminAccounts,
  AdminAccountOverview,
  AdminOperations,
} from "./AdminAccounts";
import { AdminSettings, AdminSettingsHistory } from "./AdminSettings";
import { AdminCapabilities } from "./AdminCapabilities";
import { HomepageEditor } from "./HomepageEditor";
import { AdminBackup } from "./AdminBackup";
import { AdminRevenue } from "./AdminRevenue";
import { AdminAnalytics } from "./AdminAnalytics";
import { AdminHeaderAlerts } from "./AdminHeaderAlerts";
import {
  AdminConsole,
  type AdminBranch,
  type AdminOrganization,
} from "./AdminConsole";
export function AdminWorkspace({
  me,
  logout,
}: {
  me: Me;
  logout: (avatar?: ReactNode) => ReactNode;
}) {
  const client = useQueryClient();
  const allowed =
    me.role === "admin" &&
    (me.mfa_required === false || (me.mfa_enabled && me.mfa_verified));
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () => api<AdminBranch[]>("/branches"),
    enabled: allowed,
    refetchInterval: 60_000,
  });
  const organizations = useQuery({
    queryKey: ["organizations", "admin-overview"],
    queryFn: () =>
      api<{ items: AdminOrganization[]; total: number }>(
        "/organizations?page=1&search=",
      ),
    enabled: allowed,
    refetchInterval: 60_000,
  });
  function branchReport(
    metric: "staff" | "recruitment" | "schedule" | "tasks",
  ) {
    if (branches.isPending) return <Loading />;
    if (branches.isError)
      return (
        <ErrorBox
          error={branches.error}
          retry={() => void branches.refetch()}
        />
      );
    return (
      <AdminBranchMetrics
        key={metric}
        branches={branches.data}
        metric={metric}
      />
    );
  }
  const security = (
    <MfaSetup
      enabled={me.mfa_enabled}
      onSaved={() => client.invalidateQueries({ queryKey: ["me"] })}
    />
  );
  if (!allowed)
    return (
      <div className="ac-gate">
        <section>
          <h1>Bảo mật quản trị KHub</h1>
          <p>Hoàn tất xác thực hai bước để mở không gian quản trị.</p>
          {security}
          {logout()}
        </section>
      </div>
    );
  return (
    <AdminConsole
      name={me.name}
      headerContent={
        <AdminHeaderAlerts mfaPaused={me.mfa_required === false} />
      }
      branches={branches.data || []}
      organizations={organizations.data?.items || []}
      organizationTotal={organizations.data?.total || 0}
      metadataReady={
        !!branches.data &&
        !!organizations.data &&
        !branches.error &&
        !organizations.error
      }
      metadataStatus={
        branches.error || organizations.error ? (
          <ErrorBox
            error={branches.error || organizations.error}
            retry={() => {
              void branches.refetch();
              void organizations.refetch();
            }}
          />
        ) : (
          <Loading label="Đang tải danh mục cơ sở và doanh nghiệp…" />
        )
      }
      logout={logout}
      security={
        <>
          {security}
          <AdminCapabilities />
        </>
      }
      rolesContent={
        <AdminAccounts permissions branches={branches.data || []} />
      }
      usersContent={<AdminAccounts branches={branches.data || []} />}
      expiringContractsCard={<AdminAttention />}
      overviewContent={<AdminAccountOverview />}
      revenueSummary={(onExport) => <AdminAnalytics onExport={onExport} />}
      revenueContent={<AdminRevenue />}
      operationsContent={
        <>
          <AdminBackup />
          <AdminOperations />
        </>
      }
      settingsContent={<AdminSettings mode="settings" />}
      homepageContent={<HomepageEditor />}
      dataContent={
        <>
          <AdminOperations />
          <AdminSettingsHistory />
          <AdminCapabilities />
        </>
      }
      organizationContent={<OrganizationsPage admin />}
      branchContent={(status) => (
        <AdminBranches
          initialStatus={status === "paused" ? "inactive" : status}
        />
      )}
      extraSections={{
        "branch-staff": branchReport("staff"),
        "branch-recruitment": branchReport("recruitment"),
        "branch-schedule": branchReport("schedule"),
        "branch-tasks": branchReport("tasks"),
        "branch-qr":<AdminClock/>,
        trends: <AdminAnalytics />,
        registrations: <AdminRegistrations branches={branches.data || []} />,
        sessions: <AccountSecurityPage />,
        "backup-policy": <AdminSettings mode="backup" />,
      }}
    />
  );
}

function AdminRegistrations({ branches }: { branches: AdminBranch[] }) {
  const [bid, setBid] = useState("");
  const [offset, setOffset] = useState(0);
  const query = useQuery({
    queryKey: ["admin-registrations", bid, offset],
    queryFn: () =>
      api<
        {
          employee_id: string;
          employee_name: string;
          shift_id: string;
          label: string;
          start_at: string;
          end_at: string;
        }[]
      >(`/branches/${bid}/registrations?offset=${offset}`),
    enabled: !!bid,
    refetchInterval: 15000,
  });
  const format = (value: string) =>
    new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <section className="panel padded">
      <h2>Đăng ký ca của nhân viên</h2>
      <label>
        Cơ sở{" "}
        <select
          value={bid}
          onChange={(e) => {
            setBid(e.target.value);
            setOffset(0);
          }}
        >
          <option value="">Chọn cơ sở</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        bid && (
          <>
            <p>Đăng ký chưa phải lịch phân công chính thức.</p>
            {!query.data?.length && <p>Chưa có đăng ký trong trang này.</p>}
            {query.data?.map((r) => (
              <div
                className="registration-card"
                key={`${r.employee_id}-${r.shift_id}`}
              >
                <strong>{r.employee_name}</strong>
                <span>
                  {r.label} · {format(r.start_at)} — {format(r.end_at)}
                </span>
              </div>
            ))}
            <div className="list-pagination">
              <button
                disabled={!offset}
                onClick={() => setOffset(Math.max(0, offset - 100))}
              >
                Trang trước
              </button>
              <button
                disabled={query.data?.length !== 100}
                onClick={() => setOffset(offset + 100)}
              >
                Trang sau
              </button>
            </div>
          </>
        )
      )}
    </section>
  );
}
