import { AttendanceSessionHistory } from "../AttendanceDevice";
import { CalendarField } from "../CalendarField";
import { WorkflowBadge, type WorkflowProgress } from "../ApprovalWorkflows";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, Plus, History } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission, permissionForEmployee } from "../access";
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
import { clock, date, hours, localInput, toISO } from "../time";

type Correction = {
  source?: string;
  workflow?: WorkflowProgress | null;
  department_id?: string | null;
  id: string;
  employee_id: string;
  name: string;
  code: string;
  start_at: string;
  end_at: string;
  break_start: string | null;
  break_end: string | null;
  seconds: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  version: number;
  history: {
    action: string;
    reason: string;
    actor: string;
    created_at: string;
  }[];
};
type Work = {
  month: string;
  seconds: number;
  days: { employee_id: string; name: string; day: string; seconds: number }[];
};
const statuses = {
  pending: "Chờ kiểm tra",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
};
const actions: Record<string, string> = {
  requested: "Gửi yêu cầu",
  approve: "Duyệt công",
  reject: "Từ chối",
  cancel: "Hủy yêu cầu",
};
const attendanceDate = (value: string) =>
  date(value, { day: "2-digit", month: "2-digit", year: "numeric" });
function csvCell(value: string | number) {
  const text = String(value);
  return (
    '"' +
    (/^\s*[-=+@]/.test(text) ? "'" + text : text).replace(/"/g, '""') +
    '"'
  );
}

export function AttendancePage({
  autoCreate = false,
  onCreated,
  onCancel,
}: {
  autoCreate?: boolean;
  onCreated?: () => void;
  onCancel?: () => void;
}) {
  const { me } = useWorkspace();
  const client = useQueryClient();
  const [month, setMonth] = useState(
    localInput(new Date().toISOString()).slice(0, 7),
  );
  const [page, setPage] = useState(1),
    [status, setStatus] = useState("all");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [creating, setCreating] = useState(autoCreate),
    [history, setHistory] = useState<Correction | null>(null);
  const [decision, setDecision] = useState<{
    item: Correction;
    action: "approve" | "reject" | "cancel";
  } | null>(null);
  const corrections = useQuery({
    queryKey: ["work-corrections", page, status, month],
    queryFn: () =>
      api<{ items: Correction[]; total: number }>(
        `/attendance/corrections?page=${page}&status=${status}&month=${month}`,
      ),
    enabled: !!month,
  });
  const work = useQuery({
    queryKey: ["approved-work", month],
    queryFn: () => api<Work>(`/attendance/work?month=${month}`),
    enabled: !!month,
  });
  const reload = () =>
    client.invalidateQueries({
      predicate: (q) =>
        [
          "work-corrections",
          "approved-work",
          "approvals",
          "attendance-calendar",
          "payroll",
          "payroll-action-slips",
        ].includes(String(q.queryKey[0])),
    });
  const visibleDays =
    work.data?.days.filter(
      (day) =>
        !hasPermission(me, "attendance.read") ||
        day.name
          .toLocaleLowerCase("vi")
          .includes(employeeSearch.trim().toLocaleLowerCase("vi")),
    ) || [];
  function download() {
    if (!month || !work.data || work.error || work.isFetching) return;
    const csv =
      "\uFEFF" +
      [
        ["Ngày", "Nhân viên", "Số giây đã duyệt", "Nguồn"],
        ...visibleDays.map((day) => [
          day.day,
          day.name,
          day.seconds,
          "Công thực đã duyệt",
        ]),
      ]
        .map((row) => row.map(csvCell).join(","))
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `khub-bang-cham-cong-${month}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <PageHeading
        eyebrow="CÔNG THỰC · THEO NGÀY VÀ THÁNG"
        title={
          hasPermission(me, "attendance.read")
            ? "Bảng chấm công"
            : "Bảng chấm công của tôi"
        }
        description="Công điều chỉnh chỉ được ghi nhận sau khi người quản lý khác kiểm tra. Giờ phân công không tự chuyển thành công thực."
        action={
          me.employee_id ? (
            <Button onClick={() => setCreating(true)}>
              <Plus size={18} />
              Đề nghị bổ sung công
            </Button>
          ) : undefined
        }
      />
      {(me.role !== "employee" || me.can_manage_branch) && (
        <AttendanceSessionHistory />
      )}
      <section className="panel padded">
        <Badge tone="amber">Công ngoại lệ và công thiết bị đều cần duyệt</Badge>
        <p>
          Luồng này dành cho quên chấm công hoặc cần điều chỉnh. Yêu cầu nhập
          tay không có bằng chứng vị trí/passkey/camera của phiên thiết bị; yêu
          cầu không tự trở thành công đã duyệt.
        </p>
      </section>
      <section className="panel padded">
        <div className="section-heading">
          <h2>
            <Clock3 size={22} /> Công đã duyệt
          </h2>
          <Field label="Tháng công">
            <CalendarField
              type="month"
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setPage(1);
              }}
              required
            />
          </Field>
        </div>
        <div className="branch-card-actions">
          {hasPermission(me, "attendance.read") && (
            <Field label="Lọc công theo tên nhân viên">
              <input
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                placeholder="Tên nhân viên…"
              />
            </Field>
          )}
          <Button
            variant="secondary"
            disabled={
              !month || !visibleDays.length || work.isFetching || !!work.error
            }
            onClick={download}
          >
            Xuất bảng công CSV
          </Button>
          <Button
            variant="secondary"
            disabled={!month || work.isFetching || corrections.isFetching}
            onClick={() => reload()}
          >
            Tải lại bảng công
          </Button>
        </div>
        {!month ? (
          <Empty
            title="Chọn tháng chấm công"
            description="Chọn tháng để xem công thực đã được duyệt."
          />
        ) : work.isLoading ? (
          <Loading variant="table" label="Đang tải công thực đã duyệt…" />
        ) : work.error ? (
          <ErrorBox error={work.error} retry={() => void work.refetch()} />
        ) : !visibleDays.length ? (
          <Empty
            title={
              hasPermission(me, "attendance.read") && employeeSearch.trim()
                ? "Không có công khớp bộ lọc"
                : "Chưa có công được duyệt trong tháng"
            }
            description="Chỉ khoảng công đã được quản lý kiểm tra mới xuất hiện. Đây chưa phải phiếu lương."
          />
        ) : (
          <>
            <p>
              <strong>
                {hours(
                  visibleDays.reduce((sum, day) => sum + day.seconds, 0) / 60,
                )}{" "}
                giờ
              </strong>{" "}
              đã duyệt trong tháng · chưa tính tiền lương.
            </p>
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Bảng dữ liệu, có thể cuộn ngang để xem đầy đủ"
            >
              <p className="mobile-table-hint">
                Vuốt ngang để xem đầy đủ bảng →
              </p>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    {hasPermission(me, "attendance.read") && <th>Nhân viên</th>}
                    <th>Giờ thực đã duyệt</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleDays.map((d) => (
                    <tr key={`${d.employee_id}-${d.day}`}>
                      <td>
                        {date(d.day + "T00:00:00+07:00", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </td>
                      {hasPermission(me, "attendance.read") && (
                        <td>{d.name}</td>
                      )}
                      <td>{hours(d.seconds / 60)} giờ</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <section className="panel padded">
        <div className="section-heading">
          <h2>Yêu cầu điều chỉnh công</h2>
          <Field label="Trạng thái công">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">Tất cả</option>
              {Object.entries(statuses).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {!month ? (
          <Empty title="Chọn tháng để xem yêu cầu" />
        ) : corrections.isLoading ? (
          <Loading variant="list" label="Đang tải yêu cầu điều chỉnh công…" />
        ) : corrections.error ? (
          <ErrorBox
            error={corrections.error}
            retry={() => void corrections.refetch()}
          />
        ) : !corrections.data?.items.length ? (
          <Empty
            title="Chưa có yêu cầu"
            description="Nhân viên gửi thời gian làm thực tế, thời gian nghỉ không hưởng lương và lý do để kiểm tra."
          />
        ) : (
          corrections.data.items.map((item) => (
            <article className="panel padded" key={item.id}>
              <div className="section-heading">
                <h3>
                  {item.code} · {item.name}
                </h3>
                <Badge
                  tone={
                    item.status === "approved"
                      ? "green"
                      : item.status === "pending"
                        ? "amber"
                        : ""
                  }
                >
                  {statuses[item.status]}
                </Badge>
              </div>
              <p>
                {attendanceDate(item.start_at)} {clock(item.start_at)} →{" "}
                {attendanceDate(item.end_at)} {clock(item.end_at)} ·{" "}
                <strong>{hours(item.seconds / 60)} giờ</strong>
              </p>
              {item.break_start && item.break_end && (
                <p className="muted">
                  Nghỉ không hưởng lương: {date(item.break_start)}{" "}
                  {clock(item.break_start)} → {date(item.break_end)}{" "}
                  {clock(item.break_end)}
                </p>
              )}
              <p>{item.reason}</p>
              <Badge>
                {item.source === "device_session"
                  ? "Phiên thiết bị · chờ đối chiếu độc lập"
                  : "Công ngoại lệ · duyệt thủ công"}
              </Badge>
              <WorkflowBadge workflow={item.workflow} />
              <div className="skill-tags">
                <Button variant="secondary" onClick={() => setHistory(item)}>
                  <History size={16} />
                  Lịch sử
                </Button>
                {item.status === "pending" && (
                  <>
                    {item.employee_id === me.employee_id ? (
                      <Button
                        variant="secondary"
                        onClick={() => setDecision({ item, action: "cancel" })}
                      >
                        Hủy yêu cầu
                      </Button>
                    ) : (
                      permissionForEmployee(
                        me,
                        "attendance.review",
                        item.department_id,
                      ) &&
                      item.workflow?.can_act !== false && (
                        <>
                          <Button
                            onClick={() =>
                              setDecision({ item, action: "approve" })
                            }
                          >
                            Kiểm tra và duyệt
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() =>
                              setDecision({ item, action: "reject" })
                            }
                          >
                            Từ chối
                          </Button>
                        </>
                      )
                    )}
                  </>
                )}
              </div>
            </article>
          ))
        )}
        {corrections.data && corrections.data.total > 30 && (
          <div className="section-heading list-pagination">
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Trang trước
            </Button>
            <span>
              Trang {page} / {Math.ceil(corrections.data.total / 30)}
            </span>
            <Button
              variant="secondary"
              disabled={page * 30 >= corrections.data.total}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </Button>
          </div>
        )}
      </section>
      {creating && (
        <Modal
          open
          title="Đề nghị bổ sung công thực"
          description="Chỉ khai báo thời gian đã làm. Quản lý cần kiểm tra độc lập trước khi duyệt."
          onClose={() => {
            setCreating(false);
            onCancel?.();
          }}
        >
          <Form
            label="Gửi yêu cầu kiểm tra"
            onSubmit={async (f) => {
              const breakStart = String(f.get("break_start") || ""),
                breakEnd = String(f.get("break_end") || "");
              const result = await api<Correction>(
                "/attendance/corrections",
                "POST",
                {
                  start_at: toISO(String(f.get("start_at"))),
                  end_at: toISO(String(f.get("end_at"))),
                  break_start: breakStart ? toISO(breakStart) : null,
                  break_end: breakEnd ? toISO(breakEnd) : null,
                  reason: f.get("reason"),
                },
              );
              setMonth(localInput(result.start_at).slice(0, 7));
              setPage(1);
              setStatus("all");
              setCreating(false);
              await reload();
              onCreated?.();
            }}
          >
            <Field label="Bắt đầu làm thực tế">
              <CalendarField
                name="start_at"
                type="datetime-local"
                max={localInput(new Date().toISOString())}
                required
              />
            </Field>
            <Field label="Kết thúc làm thực tế">
              <CalendarField
                name="end_at"
                type="datetime-local"
                max={localInput(new Date().toISOString())}
                required
              />
            </Field>
            <p className="muted">
              Giờ Việt Nam. Khoảng công không quá24giờ; nghỉ không hưởng lương
              là tùy chọn, cần điền đủ hai giờ nếu có.
            </p>
            <Field label="Bắt đầu nghỉ không hưởng lương">
              <CalendarField name="break_start" type="datetime-local" />
            </Field>
            <Field label="Kết thúc nghỉ không hưởng lương">
              <CalendarField name="break_end" type="datetime-local" />
            </Field>
            <Field label="Lý do và căn cứ kiểm tra">
              <textarea
                name="reason"
                required
                minLength={10}
                maxLength={1000}
              />
            </Field>
          </Form>
        </Modal>
      )}
      {decision && (
        <Modal
          open
          title={actions[decision.action]}
          description={`${decision.item.name} · ${hours(decision.item.seconds / 60)} giờ. Công đã duyệt sẽ được giữ nguyên làm căn cứ đối soát.`}
          onClose={() => setDecision(null)}
        >
          <p>
            {date(decision.item.start_at)} {clock(decision.item.start_at)} →{" "}
            {date(decision.item.end_at)} {clock(decision.item.end_at)}
          </p>
          <p>{decision.item.reason}</p>
          <Form
            label={actions[decision.action]}
            onSubmit={async (f) => {
              await api(
                `/attendance/corrections/${decision.item.id}/${decision.action}`,
                "POST",
                { version: decision.item.version, reason: f.get("reason") },
              );
              setDecision(null);
              await reload();
            }}
          >
            <Field label="Lý do quyết định và căn cứ">
              <textarea name="reason" required />
            </Field>
          </Form>
        </Modal>
      )}
      {history && (
        <Modal
          open
          title="Lịch sử kiểm tra công"
          onClose={() => setHistory(null)}
        >
          {history.history.map((event, i) => (
            <article className="panel padded" key={i}>
              <strong>
                {actions[event.action]} · {event.actor}
              </strong>
              <p>
                {date(event.created_at)} {clock(event.created_at)}
              </p>
              <p>{event.reason}</p>
            </article>
          ))}
        </Modal>
      )}
    </>
  );
}
