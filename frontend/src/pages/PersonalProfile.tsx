import { EmployeeTerminationDialog } from "./EmployeeTerminationDialog";
import { IdentityEditor } from "./IdentityEditor";
import { EmployeeRecordForm } from "./EmployeeRecordForm";
import { useState, createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  Mail,
  ContactRound,
  FolderOpen,
  SquarePen,
  Heart,
  WalletCards,
  BriefcaseBusiness,
  Calculator,
  UserRoundX,
  Plus,
  ArrowLeft,
} from "lucide-react";
import { Avatar, ErrorBox, Loading, Button } from "../components";
import { useWorkspace } from "../workspace";
import { api } from "../api";
import "./personal-profile.css";
import { PersonalProfileEditor } from "./PersonalProfileEditor";
import { profileSections } from "./personal-profile-fields";
const EditContext = createContext<((title: string) => void) | null>(null);

type Profile = {
  code: string;
  position: string;
  department: string | null;
  level: string | null;
  personal: Record<string, string | number | null>;
  id?: string;
  name?: string;
  version: number;
  active?: boolean;
  employment_status?: "permanent" | "probation" | "unspecified" | "part_time";
  department_name?: string;
  identity_front_saved: boolean;
  identity_back_saved: boolean;
};
function Card({ title, children }: { title: string; children: ReactNode }) {
  const edit = useContext(EditContext);
  return (
    <section className="personal-card">
      <header>
        <h2>{title}</h2>
        {edit && title !== "Thông tin định danh" && profileSections[title] && (
          <button
            type="button"
            className="personal-update"
            onClick={() => edit(title)}
          >
            <SquarePen size={16} />
            Cập nhật
          </button>
        )}
      </header>
      {children}
    </section>
  );
}
function Rows({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="personal-rows">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value === null || value === undefined || value === ""
              ? "Chưa cập nhật"
              : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
function NoData({ text }: { text: string }) {
  return (
    <div className="personal-empty">
      <FolderOpen size={48} strokeWidth={1} />
      <p>{text}</p>
    </div>
  );
}
export function PersonalProfilePage({
  employeeId,
  onBack,
}: { employeeId?: string; onBack?: () => void } = {}) {
  const { me } = useWorkspace();
  const [editing, setEditing] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [recordEditing, setRecordEditing] = useState(false);
  const [recordFocus, setRecordFocus] = useState("last_name");
  const [terminating, setTerminating] = useState(false);
  const ownerProfile = useQuery({
    queryKey: ["account-profile", me.id],
    queryFn: () =>
      api<{
        personal: Record<string, string | number | null>;
        version: number;
        identity_front_saved: boolean;
        identity_back_saved: boolean;
      }>("/account/profile"),
    enabled: me.role === "owner" && !employeeId,
  });
  const [tab, setTab] = useState("personal");
  const ownEmployee = me.role === "employee" ? me.employee_id : null;
  const history = useQuery({
    queryKey: [
      "account-profile-history",
      me.branch.id,
      me.id,
      employeeId,
      ownEmployee,
      ownEmployee ? 1 : historyPage,
    ],
    staleTime: 0,
    enabled: tab === "history" && (me.role === "owner" || !!ownEmployee),
    queryFn: async (): Promise<{
      items: {
        id: string;
        section: string;
        label?: string | null;
        created_at: string;
      }[];
      total: number;
    }> => {
      if (ownEmployee) {
        const rows = await api<{ created_at: string; reason: string }[]>(
          `/employees/${ownEmployee}/profile-history`,
        );
        return {
          items: rows.map((row, index) => ({
            id: String(index),
            section: "",
            label: row.reason,
            created_at: row.created_at,
          })),
          total: rows.length,
        };
      }
      return api(
        employeeId
          ? `/employee-records/${employeeId}/activity?page=${historyPage}`
          : `/account/profile-history?page=${historyPage}`,
      );
    },
  });
  const profile = useQuery({
    queryKey: ["mobile-own-profile", employeeId || me.id, me.branch.id],
    queryFn: () =>
      api<Profile>(
        employeeId ? `/employee-records/${employeeId}` : "/mobile/own-profile",
      ),
    enabled: !!employeeId || (!!me.employee_id && me.role !== "owner"),
  });
  const data = profile.data;
  const p =
    me.role === "owner" && !employeeId
      ? (ownerProfile.data?.personal ?? {})
      : (data?.personal ?? {});
  const displayedName =
    [p.last_name, p.first_name].filter(Boolean).join(" ") ||
    data?.name ||
    me.name;
  const currentQuery =
    me.role === "owner" && !employeeId ? ownerProfile : profile;
  const role = employeeId
    ? data?.position || "Nhân viên"
    : me.role === "owner"
      ? "Chủ cơ sở"
      : me.role === "admin"
        ? "Quản trị viên"
        : "Nhân viên";
  const address = (prefix: string) =>
    [p[`${prefix}address`], p[`${prefix}ward`], p[`${prefix}province`]]
      .filter(Boolean)
      .join(", ");
  const day = (value: unknown) =>
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? value.split("-").reverse().join("/")
      : (value as string);
  const identityEndpoint = employeeId
    ? `/employee-records/${employeeId}/identity`
    : me.role === "owner"
      ? "/account/identity"
      : "/mobile/own-identity";
  const frontSaved =
    employeeId || me.role !== "owner"
      ? data?.identity_front_saved
      : ownerProfile.data?.identity_front_saved;
  const hasIdentity = !!p.identity_number || frontSaved;
  const refreshProfile = async () => {
    await Promise.all([
      employeeId || me.role !== "owner"
        ? profile.refetch()
        : ownerProfile.refetch(),
      tab === "history" ? history.refetch() : Promise.resolve(),
    ]);
  };
  const days =
    typeof p.join_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.join_date)
      ? Math.max(
          0,
          Math.floor(
            (Date.now() - new Date(`${p.join_date}T00:00:00+07:00`).getTime()) /
              86400000,
          ) + 1,
        )
      : null;
  return (
    <div className="personal-profile">
      <aside className="personal-summary">
        {onBack && (
          <button className="personal-back" type="button" onClick={onBack}>
            <ArrowLeft size={16} /> Danh sách nhân viên
          </button>
        )}
        <div className="personal-portrait">
          <Avatar name={displayedName} />
        </div>
        <h1>{displayedName}</h1>
        <p>{role}</p>
        <div className="personal-summary-details">
          {days !== null && (
            <span title="Số ngày từ ngày gia nhập, không phải số ngày chấm công thực tế">
              <Heart size={24} /> {days} ngày làm việc
            </span>
          )}
          <span>
            <ContactRound size={18} />
            {data?.code ? `Mã nhân viên ${data.code}` : role}
          </span>
          <span>
            <Mail size={18} />
            {employeeId ? p.email || "Chưa có email" : me.login}
          </span>
          <span>
            <Building2 size={18} />
            {me.branch.name}
          </span>
        </div>
        {employeeId && me.role === "owner" && (
          <div className="personal-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setRecordFocus("official_salary");
                setRecordEditing(true);
              }}
            >
              <WalletCards size={18} /> Thay đổi lương, loại nhân viên
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRecordFocus("position_id");
                setRecordEditing(true);
              }}
            >
              <BriefcaseBusiness size={18} /> Thay đổi chức vụ
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRecordFocus("salary_accounting");
                setRecordEditing(true);
              }}
            >
              <Calculator size={18} /> Đổi kiểu hạch toán lương
            </Button>
            <Button
              variant="secondary"
              className="personal-terminate"
              disabled={data?.active === false}
              onClick={() => setTerminating(true)}
            >
              <UserRoundX size={18} />{" "}
              {data?.active === false ? "Đã nghỉ việc" : "Cho nghỉ việc"}
            </Button>
          </div>
        )}
      </aside>
      <div className="personal-content">
        <nav className="personal-tabs" aria-label="Thông tin cá nhân">
          {[
            ["personal", "Cá nhân"],
            ["work", "Công việc"],
            ...(me.role === "owner" || ownEmployee
              ? [
                  [
                    "history",
                    ownEmployee ? "Lịch sử công việc" : "Lịch sử hoạt động",
                  ],
                ]
              : []),
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-current={tab === key ? "page" : undefined}
              onClick={(event) => {
                setTab(key);
                if (window.matchMedia("(max-width: 800px)").matches) {
                  const tabs = event.currentTarget.parentElement;
                  requestAnimationFrame(() =>
                    tabs?.scrollIntoView({ block: "start" }),
                  );
                }
              }}
            >
              {label}
            </button>
          ))}
        </nav>
        {currentQuery.isLoading ? (
          <Loading variant="profile" label="Đang tải thông tin cá nhân…" />
        ) : currentQuery.error ? (
          <ErrorBox
            error={currentQuery.error}
            retry={() => void currentQuery.refetch()}
          />
        ) : (
          <EditContext.Provider
            value={
              me.role === "owner"
                ? (title) =>
                    employeeId &&
                    ["Thông tin công việc", "Cấu hình lương"].includes(title)
                      ? setRecordEditing(true)
                      : setEditing(title)
                : null
            }
          >
            <div className="personal-sections">
              {tab === "history" ? (
                <Card
                  title={
                    ownEmployee
                      ? "Thay đổi công việc gần đây"
                      : "Nhật ký cập nhật hồ sơ"
                  }
                >
                  {history.isLoading ? (
                    <Loading variant="list" label="Đang tải lịch sử…" />
                  ) : history.error ? (
                    <ErrorBox
                      error={history.error}
                      retry={() => void history.refetch()}
                    />
                  ) : history.data?.items.length ? (
                    <>
                      <ol className="personal-history">
                        {history.data.items
                          .slice(
                            ownEmployee ? (historyPage - 1) * 30 : 0,
                            ownEmployee ? historyPage * 30 : 30,
                          )
                          .map((item) => (
                            <li key={item.id}>
                              <strong>
                                {item.label ||
                                  "Cập nhật " +
                                    (Object.entries(profileSections)
                                      .find(
                                        ([, spec]) => spec.key === item.section,
                                      )?.[0]
                                      .toLocaleLowerCase("vi") || "hồ sơ")}
                              </strong>
                              <time>
                                {new Intl.DateTimeFormat("vi-VN", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                  timeZone: "Asia/Ho_Chi_Minh",
                                }).format(new Date(item.created_at))}
                              </time>
                            </li>
                          ))}
                      </ol>
                      {history.data.total > 30 && (
                        <div className="row-actions">
                          <Button
                            disabled={historyPage === 1}
                            onClick={() => setHistoryPage(historyPage - 1)}
                          >
                            Trước
                          </Button>
                          <span>Trang {historyPage}</span>
                          <Button
                            disabled={historyPage * 30 >= history.data.total}
                            onClick={() => setHistoryPage(historyPage + 1)}
                          >
                            Sau
                          </Button>
                        </div>
                      )}
                    </>
                  ) : (
                    <NoData text="Chưa có hoạt động cập nhật hồ sơ được ghi nhận" />
                  )}
                </Card>
              ) : tab === "personal" ? (
                <>
                  <Card title="Thông tin cơ bản">
                    <Rows
                      items={[
                        ["Họ tên", displayedName],
                        [
                          "Email",
                          p.email ||
                            (!employeeId && me.login?.includes("@")
                              ? me.login
                              : null),
                        ],
                        ["Số điện thoại", p.phone],
                        ["Ngày sinh", day(p.birth_date)],
                        ["Giới tính", p.gender],
                        ["Nơi thường trú", address("")],
                        ["Nơi ở hiện tại", address("current_")],
                        [
                          "Tài khoản ngân hàng",
                          [p.bank, p.bank_account].filter(Boolean).join(" · "),
                        ],
                      ]}
                    />
                  </Card>
                  <Card title="Thông tin định danh">
                    {hasIdentity ? (
                      <>
                        <Rows
                          items={[
                            [
                              "Giấy tờ tùy thân",
                              p.identity_type === "passport"
                                ? "Hộ chiếu"
                                : "CCCD",
                            ],
                            [
                              p.identity_type === "passport"
                                ? "Số hộ chiếu"
                                : "Số CCCD",
                              p.identity_number,
                            ],
                            ["Ngày cấp", day(p.identity_date)],
                          ]}
                        />
                        <div className="personal-identity-status">
                          {frontSaved
                            ? "Đã lưu ảnh giấy tờ riêng tư"
                            : "Chưa bổ sung ảnh giấy tờ"}
                        </div>
                      </>
                    ) : (
                      <div className="personal-identity-empty">
                        <p>Chưa có giấy tờ định danh.</p>
                        <Button
                          onClick={() => setEditing("Thông tin định danh")}
                        >
                          <Plus size={18} /> Bổ sung giấy tờ
                        </Button>
                      </div>
                    )}
                    {hasIdentity && (
                      <Button
                        className="personal-identity-edit"
                        variant="secondary"
                        onClick={() => setEditing("Thông tin định danh")}
                      >
                        Cập nhật giấy tờ
                      </Button>
                    )}
                  </Card>
                  <Card title="Thông tin thêm">
                    <Rows
                      items={[
                        ["Số điện thoại khẩn cấp", p.emergency_phone],
                        ["Tình trạng hôn nhân", p.marital_status],
                        ["Dân tộc", p.ethnicity],
                        ["Tôn giáo", p.religion],
                      ]}
                    />
                  </Card>
                </>
              ) : (
                <>
                  <Card title="Thông tin công việc">
                    <Rows
                      items={[
                        ["Mã nhân viên", data?.code],
                        [
                          "Chức vụ",
                          String(
                            p.position ||
                              (me.role === "owner"
                                ? role
                                : data?.position || role),
                          ),
                        ],
                        [
                          "Bộ phận",
                          p.department ||
                            data?.department ||
                            data?.department_name,
                        ],
                        ["Loại nhân viên", p.work_form],
                        ["Chi nhánh", me.branch.name],
                        ["Ngày gia nhập", day(p.join_date)],
                        ["Level", p.level || data?.level],
                        ["Mức lương chính thức", p.official_salary],
                        ["Mức lương KPI", p.kpi_salary],
                        ["Kiểu hạch toán lương", p.salary_accounting],
                      ]}
                    />
                  </Card>
                  <Card title="Chấm công">
                    {p.attendance_note && <p>{p.attendance_note}</p>}
                    <Rows
                      items={[
                        [
                          "Được chấm công",
                          employeeId || me.employee_id
                            ? "Có hồ sơ nhân viên liên kết"
                            : "Chưa có hồ sơ nhân viên liên kết",
                        ],
                        ["Được tính lương", null],
                        ["Điện thoại thông minh", null],
                        ["Trả lương cơ bản không cần chấm công", null],
                        ["Thiết bị chấm công", null],
                        ["Tự động duyệt ca phát sinh", null],
                        [
                          "Chấm công bằng Wi-Fi của các chi nhánh cùng công ty",
                          null,
                        ],
                        [
                          "Chấm công bằng Wi-Fi của chi nhánh được xếp lịch làm việc",
                          null,
                        ],
                        ["Cho phép chấm công từ xa", null],
                        ["Chấm công khuôn mặt", null],
                        ["Khuôn mặt chấm công", null],
                      ]}
                    />
                  </Card>
                  <Card title="Giấy tờ đính kèm">
                    {p.documents_note ? (
                      <p>{p.documents_note}</p>
                    ) : (
                      <NoData text="Chưa có dữ liệu giấy tờ đính kèm" />
                    )}
                  </Card>
                  <Card title="Hợp đồng">
                    {p.contract_note ? (
                      <p>{p.contract_note}</p>
                    ) : (
                      <NoData text="Chưa có dữ liệu hợp đồng trên hồ sơ cá nhân" />
                    )}
                  </Card>
                  <Card title="Cấu hình lương">
                    {p.salary_note ? (
                      <p>{p.salary_note}</p>
                    ) : (
                      <NoData text="Chưa có dữ liệu cấu hình lương riêng trên hồ sơ cá nhân" />
                    )}
                  </Card>
                  <Card title="Thuế, bảo hiểm">
                    <Rows
                      items={[
                        ["Người lao động nước ngoài", p.foreign_worker],
                        ["Tham gia bảo hiểm", p.insurance],
                        ["Lương đóng bảo hiểm", p.insurance_salary],
                        ["Tham gia đóng thuế", p.tax_participation],
                        ["Phương thức tính thuế", p.tax_method],
                        ["Người phụ thuộc", p.dependants],
                        ["Mã số thuế", p.tax_code],
                        ["Ngày cấp", p.tax_date],
                        ["Địa chỉ đăng ký thuế", p.tax_address],
                      ]}
                    />
                  </Card>
                </>
              )}
            </div>
          </EditContext.Provider>
        )}
        {editing === "Thông tin định danh" && (
          <IdentityEditor
            endpoint={identityEndpoint}
            onClose={() => setEditing(null)}
            onSaved={refreshProfile}
          />
        )}
        {recordEditing && employeeId && (
          <EmployeeRecordForm
            employeeId={employeeId}
            focusField={recordFocus}
            employment={
              data?.employment_status === "probation"
                ? "probation"
                : "permanent"
            }
            onClose={() => setRecordEditing(false)}
            onSaved={refreshProfile}
          />
        )}
        {terminating && employeeId && data && (
          <EmployeeTerminationDialog
            employee={{
              id: employeeId,
              name: displayedName,
              version: data.version,
            }}
            onClose={() => setTerminating(false)}
            onSaved={refreshProfile}
          />
        )}

        {editing && editing !== "Thông tin định danh" && (
          <PersonalProfileEditor
            title={editing}
            endpointBase={
              employeeId
                ? `/employee-records/${employeeId}/sections`
                : undefined
            }
            name={displayedName}
            values={{
              ...p,
              email:
                p.email ||
                (!employeeId && me.login?.includes("@") ? me.login : ""),
            }}
            version={
              employeeId
                ? (data?.version ?? 0)
                : (ownerProfile.data?.version ?? 0)
            }
            onClose={() => setEditing(null)}
            onSaved={async () => {
              await refreshProfile();
            }}
          />
        )}
      </div>
    </div>
  );
}
