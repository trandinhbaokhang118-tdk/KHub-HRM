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
import { Avatar, ErrorBox, Loading, Button, Form, Modal } from "../components";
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
  const [branchNotice, setBranchNotice] = useState(false);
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
  const history = useQuery({
    queryKey: ["account-profile-history", employeeId || me.id, historyPage],
    queryFn: async () => {
      if (employeeId) {
        const rows = await api<{ created_at: string; reason: string }[]>(
          `/employees/${employeeId}/profile-history`,
        );
        return {
          items: rows.map((r, i) => ({
            id: String(i),
            section: r.reason,
            created_at: r.created_at,
          })),
          total: rows.length,
        };
      }
      return api<{
        items: { id: string; section: string; created_at: string }[];
        total: number;
      }>(`/account/profile-history?page=${historyPage}`);
    },
    enabled: me.role === "owner",
  });
  const [tab, setTab] = useState("personal");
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
      me.role === "owner" ? history.refetch() : Promise.resolve(),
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
            <Button variant="secondary" onClick={() => setBranchNotice(true)}>
              <Building2 size={18} /> Đổi chi nhánh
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
            ["history", "Lịch sử hoạt động"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-current={tab === key ? "page" : undefined}
              onClick={() => setTab(key)}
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
                <>
                  <div className="personal-activity-cards">
                    {[
                      ["Thử việc", "Chưa có dữ liệu thử việc"],
                      ["Thay đổi lương", "Chưa có dữ liệu"],
                      ["Thay đổi chi nhánh", "Chưa có dữ liệu"],
                      ["Thay đổi bộ phận", "Chưa có dữ liệu"],
                    ].map(([title, text]) => (
                      <Card key={title} title={title}>
                        <div className="personal-activity-empty">
                          <svg
                            width="180"
                            height="128"
                            viewBox="0 0 180 128"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M18 100L42 34L86 19L153 57L166 106Z"
                              fill="#f5f6f7"
                            />
                            <path
                              d="M52 26L85 37L74 78L40 66Z"
                              fill="#eceff1"
                            />
                            <path
                              d="M82 16L116 28L101 70L69 57Z"
                              fill="#f1f3f4"
                            />
                            <path
                              d="M31 56Q29 50 37 50H76L84 59H137L129 114H39Z"
                              fill="#bfd7e6"
                            />
                            <path
                              d="M109 57H141L132 108Q130 116 119 114Z"
                              fill="#90b3c9"
                            />
                            <path
                              d="M64 77L83 96M83 77L64 96"
                              stroke="#eaf3f8"
                              strokeWidth="5"
                            />
                            <circle cx="145" cy="35" r="7" fill="#d7ac8b" />
                            <path
                              d="M140 29Q144 17 150 29L151 42L142 41Z"
                              fill="#3d4a50"
                            />
                            <path
                              d="M139 43L151 42L157 66L139 70Z"
                              fill="#e9bd7a"
                            />
                            <path
                              d="M140 68L155 66L153 99L139 100Z"
                              fill="#626f76"
                            />
                            <path
                              d="M141 98L138 116M152 98L156 116"
                              stroke="#bd9276"
                              strokeWidth="4"
                            />
                            <path
                              d="M132 117H143M151 117H162"
                              stroke="#48565e"
                              strokeWidth="3"
                            />
                            <path
                              d="M18 113L15 104M20 117L27 112"
                              stroke="#eea34a"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                          </svg>
                          <p>{text}</p>
                        </div>
                      </Card>
                    ))}
                  </div>
                  <details className="personal-audit-details">
                    <summary>Nhật ký cập nhật hồ sơ</summary>
                    <Card title="Nhật ký cập nhật hồ sơ">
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
                            {history.data.items.map((item) => (
                              <li key={item.id}>
                                <strong>
                                  Cập nhật{" "}
                                  {Object.entries(profileSections)
                                    .find(
                                      ([, spec]) => spec.key === item.section,
                                    )?.[0]
                                    .toLocaleLowerCase("vi") || "hồ sơ"}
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
                        </>
                      ) : (
                        <NoData text="Chưa có hoạt động cập nhật hồ sơ được ghi nhận" />
                      )}
                    </Card>
                  </details>
                </>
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
        {terminating && employeeId && (
          <Modal
            open
            title="Cho nhân viên nghỉ việc"
            onClose={() => setTerminating(false)}
          >
            <Form
              label="Xác nhận nghỉ việc"
              onSubmit={async () => {
                await api(
                  `/employees/${employeeId}?version=${data?.version}`,
                  "DELETE",
                );
                setTerminating(false);
                await refreshProfile();
              }}
            >
              <p>
                Ngừng sử dụng hồ sơ {displayedName}. Các tham chiếu lịch sử được
                giữ lại; hệ thống kiểm tra các lịch đang liên quan trước khi
                thực hiện.
              </p>
              <label>
                <input type="checkbox" required /> Tôi xác nhận thao tác này.
              </label>
            </Form>
          </Modal>
        )}
        {branchNotice && (
          <Modal
            open
            title="Đổi chi nhánh làm việc"
            onClose={() => setBranchNotice(false)}
          >
            <p>
              Chức năng chuyển hồ sơ nhân viên giữa các chi nhánh chưa được hỗ
              trợ. Chọn chi nhánh trong bộ lọc chỉ thay đổi danh sách đang xem.
            </p>
            <Button variant="secondary" onClick={() => setBranchNotice(false)}>
              Quay lại
            </Button>
          </Modal>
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
