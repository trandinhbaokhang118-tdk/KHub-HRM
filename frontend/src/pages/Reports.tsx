import { OwnerSettingsPage } from "./OwnerSettings";
import { ChangePasswordButton } from "../ChangePasswordButton";
import { WifiSettingsLink } from "./AttendanceWifi";
import { AttendanceDeviceSettings } from "../AttendanceDevice";
import { MobileInstallCard } from "../MobileApp";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  Check,
  ShieldCheck,
  Clock3,
  Plus,
  QrCode,
} from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";
import { Avatar } from "../components";
import type { Report } from "../types";
import { MfaSetup } from "./Mfa";
import { SigningSettings } from "../ContractDocuments";
import { GoogleAccount } from "../GoogleAccount";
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
import { date, hours, localInput, toISO } from "../time";
import { RegistrationQr } from "./RegistrationQr";

function csvCell(value: string | number) {
  const text = String(value);
  return (
    '"' +
    (/^\s*[-=+@]/.test(text) ? "'" + text : text).replace(/"/g, '""') +
    '"'
  );
}
export function ReportsPage() {
  const { period } = useWorkspace();
  const query = useQuery({
    queryKey: ["reports", period?.id],
    queryFn: () => api<Report>("/reports?pid=" + period!.id),
    enabled: !!period,
  });
  function download() {
    const data = query.data!;
    const csv =
      "\uFEFF" +
      [
        ["Mã", "Nhân viên", "Số ca", "Phút phân công", "Giờ mục tiêu"],
        ...data.items.map((e) => [
          e.code,
          e.name,
          e.shifts,
          e.minutes,
          e.target_minutes / 60,
        ]),
      ]
        .map((r) => r.map(csvCell).join(","))
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "khub-phan-cong-" + date(period!.start_at).replace("/", "-") + ".csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHeading
        eyebrow="NHÌN RÕ NHỊP LÀM VIỆC"
        title="Thống kê phân công."
        description="Chỉ tính lịch công bố hiện hành. Đây là giờ được phân công, chưa phải giờ công thực tế."
        action={
          <Button variant="secondary" onClick={download} disabled={!query.data}>
            <Download size={17} /> Xuất CSV
          </Button>
        }
      />
      {!period ? (
        <Empty title="Chưa có tuần làm việc" />
      ) : query.isLoading ? (
        <Loading variant="report" label="Đang tải báo cáo giờ phân công…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <>
            <div className="report-stats">
              <div>
                <small>TỔNG GIỜ PHÂN CÔNG</small>
                <strong>
                  {hours(query.data.total_minutes)}
                  <span> giờ</span>
                </strong>
              </div>
              <div>
                <small>SỐ LƯỢT PHÂN CÔNG</small>
                <strong>{query.data.total_assignments}</strong>
              </div>
              <div>
                <small>LỊCH HIỆN HÀNH</small>
                <strong>
                  {query.data.published_revision
                    ? "v" + query.data.published_revision
                    : "Chưa công bố"}
                </strong>
              </div>
            </div>
            <section className="panel padded">
              <div className="section-heading">
                <div>
                  <h2>Phân bổ theo thành viên</h2>
                  <p>So với giờ mục tiêu đã cấu hình.</p>
                </div>
                <Badge>Tuần {date(period.start_at)}</Badge>
              </div>
              <div
                className="hours-chart"
                aria-label="Giờ phân công theo nhân viên"
              >
                {query.data.items.map((e, i) => (
                  <div className="chart-row" key={e.id}>
                    <div>
                      <Avatar name={e.name} index={i} />
                      <span>{e.name}</span>
                    </div>
                    <div className="chart-track">
                      <i
                        style={{
                          width:
                            (Math.max(e.target_minutes, e.minutes) > 0
                              ? Math.min(
                                  100,
                                  (e.minutes /
                                    Math.max(e.target_minutes, e.minutes)) *
                                    100,
                                )
                              : 0) + "%",
                        }}
                      />
                    </div>
                    <strong>{hours(e.minutes)}h</strong>
                    <small>/ {hours(e.target_minutes)}h</small>
                  </div>
                ))}
              </div>
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Bảng dữ liệu, có thể cuộn ngang để xem đầy đủ"
              >
                <p className="mobile-table-hint">
                  Vuốt ngang để xem đầy đủ bảng →
                </p>
                <table>
                  <thead>
                    <tr>
                      <th>Thành viên</th>
                      <th>Số ca</th>
                      <th>Phút phân công</th>
                      <th>Giờ phân công</th>
                      <th>Giờ mục tiêu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.items.map((e) => (
                      <tr key={e.id}>
                        <td>
                          {e.name}
                          <small>{e.code}</small>
                        </td>
                        <td>{e.shifts}</td>
                        <td>{e.minutes}</td>
                        <td>{hours(e.minutes)}</td>
                        <td>{hours(e.target_minutes)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )
      )}
    </>
  );
}

export function SettingsPage() {
  const { me } = useWorkspace();
  return me.role === "owner" ? <OwnerSettingsPage /> : <LegacySettingsPage />;
}

export function LegacySettingsPage() {
  const { me, period, refresh } = useWorkspace();
  type SettingsSnapshot = {
    policy: { revision: number; rest_minutes: number; daily_minutes: number };
    registration: {
      id: string;
      revision: number;
      deadline: string;
      registration_open: boolean;
    } | null;
  };
  const [snapshotReady, setSnapshotReady] = useState(false);
  const snapshotQuery = useQuery({
    queryKey: ["settings-snapshot", period?.id],
    queryFn: () =>
      api<SettingsSnapshot>(
        `/settings-snapshot${period ? `?pid=${period.id}` : ""}`,
      ),
    enabled: me.can_manage_branch,
    refetchOnWindowFocus: false,
  });
  const [policySnapshot, setPolicySnapshot] = useState(() => ({
    revision: me.branch.revision,
    rest_minutes: me.branch.rest_minutes,
    daily_minutes: me.branch.daily_minutes,
  }));
  const [registrationSnapshot, setRegistrationSnapshot] =
    useState<SettingsSnapshot["registration"]>(null);
  useEffect(() => {
    if (!snapshotReady && snapshotQuery.data) {
      setPolicySnapshot(snapshotQuery.data.policy);
      setRegistrationSnapshot(snapshotQuery.data.registration);
      setSnapshotReady(true);
    }
  }, [snapshotReady, snapshotQuery.data]);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [reloadError, setReloadError] = useState<unknown>(null);
  async function reloadSettings() {
    setSettingsBusy(true);
    setReloadError(null);
    try {
      const fresh = await api<SettingsSnapshot>(
        `/settings-snapshot${period ? `?pid=${period.id}` : ""}`,
      );
      setPolicySnapshot(fresh.policy);
      setRegistrationSnapshot(fresh.registration);
      setSnapshotReady(true);
      setSaved(false);
      await refresh();
    } catch (error) {
      setReloadError(error);
    } finally {
      setSettingsBusy(false);
    }
  }
  const [saved, setSaved] = useState(false),
    [skillOpen, setSkillOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const audit = useQuery({
    queryKey: ["audit"],
    queryFn: () =>
      api<{ id: string; action: string; actor: string; created_at: string }[]>(
        "/audit",
      ),
    enabled: hasPermission(me, "audit.read"),
  });
  return (
    <>
      <PageHeading
        eyebrow="THIẾT LẬP KHÔNG GIAN"
        title="Hồ sơ & chính sách."
        description="Thông tin của bạn và những quy tắc giúp đội ngũ làm việc nhất quán."
        action={
          hasPermission(me, "registration.manage") && period ? (
            <Button
              variant="secondary"
              disabled={!period.registration_open}
              onClick={() => setQrOpen(true)}
            >
              <QrCode size={18} /> QR đăng ký lịch
            </Button>
          ) : undefined
        }
      />
      <MobileInstallCard />
      <WifiSettingsLink />
      <div id="general-settings" />
      {me.can_manage_branch && snapshotQuery.error && (
        <ErrorBox
          error={snapshotQuery.error}
          retry={() => snapshotQuery.refetch()}
        />
      )}
      <MfaSetup enabled={me.mfa_enabled} onSaved={refresh} />
      <GoogleAccount />
      {me.role === "owner" && <SigningSettings />}
      {me.role === "owner" && <AttendanceDeviceSettings />}
      {me.can_manage_branch && (
        <section className="panel padded">
          <h2>Quản lý nghiệp vụ</h2>
          <div className="branch-card-actions">
            <Link to="/profiles">Hồ sơ và vòng đời nhân viên</Link>
            <Link to="/swaps">Yêu cầu đổi ca</Link>
            <Link to="/leave">Nghỉ phép</Link>
            <Link to="/incidents">Sự cố và giải trình</Link>
            {me.role === "owner" && (
              <Link to="/organization">Thông tin doanh nghiệp</Link>
            )}
          </div>
          <Button
            variant="secondary"
            disabled={settingsBusy}
            onClick={() => void reloadSettings()}
          >
            Tải lại cấu hình
          </Button>
          <p>Tải lại sẽ thay giá trị chưa lưu bằng dữ liệu hiện tại.</p>
          {!!reloadError && (
            <ErrorBox error={reloadError} retry={() => void reloadSettings()} />
          )}
        </section>
      )}
      <div className="two-column">
        <section className="panel padded">
          <div className="profile-block">
            <Avatar name={me.name} />
            <div>
              <h2>{me.name}</h2>
              <p>{me.branch.name}</p>
              <Badge tone="green">
                {me.role === "owner"
                  ? "Chủ cơ sở"
                  : me.can_manage_branch
                    ? "Quản lý cơ sở"
                    : "Nhân viên"}
              </Badge>
            </div>
          </div>
          <ChangePasswordButton />
        </section>
        {me.role === "owner" ||
        hasPermission(me, "registration.manage") ||
        hasPermission(me, "skills.write") ? (
          <section className="panel padded">
            <div className="section-heading">
              <div>
                <h2>
                  <ShieldCheck size={20} />{" "}
                  {me.role === "owner"
                    ? "Chính sách lập lịch"
                    : "Đăng ký & kỹ năng được giao"}
                </h2>
                <p>Giá trị nghiệp vụ cấu hình, cần xác minh tại cơ sở.</p>
              </div>
            </div>
            {me.role === "owner" && (
              <Form
                key={`policy-${policySnapshot.revision}`}
                disabled={settingsBusy || !snapshotReady}
                label="Lưu chính sách"
                onSubmit={async (f) => {
                  setSettingsBusy(true);
                  try {
                    const result = await api<typeof policySnapshot>(
                      "/policy",
                      "PUT",
                      {
                        revision: policySnapshot.revision,
                        rest_minutes: Number(f.get("rest")) * 60,
                        daily_minutes: Number(f.get("daily")) * 60,
                      },
                    );
                    setPolicySnapshot(result);
                    await refresh();
                    setSaved(true);
                  } finally {
                    setSettingsBusy(false);
                  }
                }}
              >
                <Field label="Nghỉ tối thiểu giữa hai ca (giờ)">
                  <input
                    name="rest"
                    type="number"
                    min={0}
                    max={24}
                    step={0.5}
                    defaultValue={policySnapshot.rest_minutes / 60}
                    required
                  />
                </Field>
                <Field label="Giới hạn phân công trong ngày (giờ)">
                  <input
                    name="daily"
                    type="number"
                    min={1}
                    max={24}
                    step={0.5}
                    defaultValue={policySnapshot.daily_minutes / 60}
                    required
                  />
                </Field>
                {saved && (
                  <div className="success-note">
                    <Check size={15} /> Đã lưu chính sách.
                  </div>
                )}
              </Form>
            )}
            {hasPermission(me, "skills.write") && (
              <div className="section-heading">
                <h3>Danh mục kỹ năng</h3>
                <Button variant="secondary" onClick={() => setSkillOpen(true)}>
                  <Plus size={15} /> Thêm kỹ năng
                </Button>
              </div>
            )}
            {hasPermission(me, "registration.manage") &&
              registrationSnapshot && (
                <>
                  <div className="section-heading">
                    <h3>
                      <Clock3 size={18} /> Đăng ký tuần đang chọn
                    </h3>
                  </div>
                  <Form
                    key={`registration-${registrationSnapshot.id}-${registrationSnapshot.revision}`}
                    disabled={settingsBusy}
                    label="Cập nhật đợt đăng ký"
                    onSubmit={async (f) => {
                      setSettingsBusy(true);
                      try {
                        const deadline = toISO(String(f.get("deadline")));
                        const open = f.get("open") === "on";
                        const result = await api<{ revision: number }>(
                          "/periods/" + registrationSnapshot.id,
                          "PATCH",
                          {
                            revision: registrationSnapshot.revision,
                            deadline,
                            registration_open: open,
                          },
                        );
                        setRegistrationSnapshot({
                          ...registrationSnapshot,
                          deadline,
                          registration_open: open,
                          revision: result.revision,
                        });
                        await refresh();
                        setSaved(true);
                      } finally {
                        setSettingsBusy(false);
                      }
                    }}
                  >
                    <Field label="Hạn đăng ký (giờ Việt Nam)">
                      <input
                        name="deadline"
                        type="datetime-local"
                        defaultValue={localInput(registrationSnapshot.deadline)}
                        required
                      />
                    </Field>
                    <label className="checkbox">
                      <input
                        name="open"
                        type="checkbox"
                        defaultChecked={registrationSnapshot.registration_open}
                      />{" "}
                      Mở đăng ký cho nhân viên
                    </label>
                  </Form>
                </>
              )}
          </section>
        ) : (
          <section className="panel padded">
            <ShieldCheck size={32} />
            <h2>Thông tin được bảo vệ.</h2>
            <p>
              Chỉ quản lý xem được toàn bộ nhân sự. Bạn quản lý thời gian rảnh,
              ca mong muốn và yêu cầu đổi ca của mình.
            </p>
          </section>
        )}
      </div>
      {qrOpen && period && (
        <RegistrationQr periodId={period.id} onClose={() => setQrOpen(false)} />
      )}
      {hasPermission(me, "audit.read") && (
        <section className="panel padded">
          <div className="section-heading">
            <h2>Lịch sử thao tác</h2>
            <Badge>100 thao tác gần nhất</Badge>
          </div>
          {audit.isLoading ? (
            <Loading variant="table" label="Đang tải lịch sử thao tác…" />
          ) : audit.error ? (
            <ErrorBox error={audit.error} retry={() => audit.refetch()} />
          ) : (
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Bảng dữ liệu, có thể cuộn ngang để xem đầy đủ"
            >
              <p className="mobile-table-hint">
                Vuốt ngang để xem đầy đủ bảng →
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Thao tác</th>
                    <th>Người thực hiện</th>
                    <th>Thời điểm</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.data?.map((a) => (
                    <tr key={a.id}>
                      <td>{a.action}</td>
                      <td>{a.actor}</td>
                      <td>
                        {date(a.created_at, {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <Modal
        open={skillOpen}
        onClose={() => setSkillOpen(false)}
        title="Thêm kỹ năng"
      >
        <Form
          label="Tạo kỹ năng"
          onSubmit={async (f) => {
            await api("/skills", "POST", { name: f.get("name") });
            await refresh();
            setSkillOpen(false);
          }}
        >
          <Field label="Tên kỹ năng">
            <input name="name" required maxLength={80} />
          </Field>
        </Form>
      </Modal>
    </>
  );
}
