import { useNavigate } from "react-router-dom";
import { hasPermission } from "../access";
import { WorkTimeField } from "./WorkTimeField";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  AlarmClockPlus,
  FileSpreadsheet,
  Plus,
  UserPen,
  ImagePlus,
  TriangleAlert,
} from "lucide-react";
import { api, setActiveBranch } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import { AttendancePage } from "./Attendance";
import { WeeklyPicker } from "./WeeklyPicker";
import { monday, addDay } from "./weekly-dates";
import { downloadEmployeeFile, readBase64 } from "./employee-record-utils";
import { clock12, clock24, workSpan, workTimes } from "./shift-time";
import { dayKey, clock, localInput } from "../time";
import type { BranchOption } from "./Branches";
import type { Shift } from "../types";
import "./weekly-operations.css";
type Change = {
  actor: string;
  created_at: string;
  reason: string;
  action?: string;
  start_at?: string;
  end_at?: string;
};
type RecordItem = {
  seconds: number;
  shift_id?: string;
  shift_label?: string;
  editable?: boolean;
  managed?: boolean;
  workflow?: {
    can_act: boolean;
    label: string;
    step: number;
    total: number;
  } | null;
  break_start?: string;
  break_end?: string;
  overtime_requested?: boolean;
  history: Change[];
  revisions?: Change[];
  id: string;
  start_at: string;
  end_at: string;
  status: string;
  reason: string;
  version: number;
  name: string;
  employee_id: string;
  has_image: boolean;
  source?: "device_session" | "manual_exception";
  overtime?: unknown;
  flags: { forgot_in: boolean; forgot_out: boolean };
};
function RecordIcons({ record }: { record: RecordItem }) {
  return (
    <>
      {record.source === "manual_exception" && (
        <UserPen size={14} aria-label="Đã chỉnh sửa" />
      )}
      {!!record.overtime && <AlarmClockPlus size={14} aria-label="Tăng ca" />}
    </>
  );
}
const attendanceLabels = {
  "on-time": "Đúng giờ",
  "off-time": "Không đúng giờ",
  missed: "Quên chấm công",
  "not-due": "Chưa đến giờ",
  pending: "Chờ duyệt",
  leave: "Đã xin nghỉ",
  awaiting: "Chưa check-in",
  "checked-in": "Đã check-in",
} as const;
type ScheduledCell = {
  id: string;
  start_at: string;
  end_at: string;
  status: keyof typeof attendanceLabels;
  record_id: string | null;
};
type EmployeeWeek = {
  id: string;
  name: string;
  code: string;
  seconds: number;
  days: {
    day: string;
    seconds: number;
    records: RecordItem[];
    shifts?: ScheduledCell[];
  }[];
};
type Calendar = { items: EmployeeWeek[]; total: number; week: string };
function hours(seconds: number) {
  return (seconds / 3600).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}
export function AttendanceCalendar() {
  const { me, periods } = useWorkspace(),
    client = useQueryClient();
  const navigate = useNavigate();
  const canReview = hasPermission(me, "attendance.review");
  const [week, setWeek] = useState(monday(dayKey(new Date().toISOString()))),
    [draftWeek, setDraftWeek] = useState(week),
    [search, setSearch] = useState(""),
    [department, setDepartment] = useState(""),
    [filters, setFilters] = useState({ q: "", department_id: "" }),
    [view, setView] = useState("detail"),
    [legend, setLegend] = useState(false),
    [legacy, setLegacy] = useState(false),
    [notice, setNotice] = useState<{
      message: string;
      pending: boolean;
    } | null>(null),
    [error, setError] = useState<unknown>(null);
  const [selected, setSelected] = useState<{
      person: EmployeeWeek;
      day: string;
    } | null>(null),
    [mode, setMode] = useState<"view" | "edit" | "delete">("view"),
    [record, setRecord] = useState<RecordItem | null>(null),
    [photo, setPhoto] = useState<{ mime: string; base64: string } | null>(null);
  const query = useQuery({
    queryKey: ["attendance-calendar", me.branch.id, week, filters],
    queryFn: async () => {
      // Keep the bounded API, but show every matching employee in one table.
      const params = new URLSearchParams({
        ...filters,
        week,
        page_size: "100",
      });
      const result = await api<Calendar>(
        `/attendance-calendar?${params}&page=1`,
      );
      const items = [...result.items];
      for (let page = 2; items.length < result.total; page += 1) {
        const next = await api<Calendar>(
          `/attendance-calendar?${params}&page=${page}`,
        );
        if (!next.items.length) {
          throw new Error(
            "Danh sách nhân viên đã thay đổi. Vui lòng tải lại bảng chấm công.",
          );
        }
        items.push(...next.items);
      }
      return { ...result, items };
    },
    refetchInterval: 15000,
  });
  const branches = useQuery({
    queryKey: ["branches"],
    enabled: me.role === "owner",
    queryFn: () => api<BranchOption[]>("/branches"),
  });
  const deps = useQuery({
    queryKey: ["attendance-departments", me.branch.id],
    enabled: me.role === "owner",
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/departments"),
  });
  async function refresh() {
    await client.invalidateQueries({
      predicate: (x) =>
        [
          "attendance-calendar",
          "work-corrections",
          "approved-work",
          "approvals",
        ].includes(String(x.queryKey[0])),
    });
  }
  return (
    <div className="weekly-attendance">
      <div className="weekly-toolbar">
        <div className="weekly-view-buttons">
          <Button
            aria-label="Xem chấm công chi tiết"
            aria-pressed={view === "detail"}
            onClick={() => setView("detail")}
          >
            <CalendarDays size={19} />
          </Button>
          <Button
            aria-label="Xem chấm công tổng quan"
            aria-pressed={view === "summary"}
            onClick={() => setView("summary")}
          >
            <BarChart3 size={19} />
          </Button>
        </div>
        <form
          className="weekly-filter"
          onSubmit={(e) => {
            e.preventDefault();
            setWeek(draftWeek);
            setFilters({ q: search.trim(), department_id: department });
          }}
        >
          <WeeklyPicker value={draftWeek} onChange={setDraftWeek} />
          <select
            aria-label="Chi nhánh chấm công"
            value={me.branch.id}
            disabled={me.role !== "owner"}
            onChange={(e) => {
              setActiveBranch(e.target.value);
              window.location.assign("/attendance");
            }}
          >
            {(branches.data || [me.branch]).map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Bộ phận chấm công"
            disabled={me.role !== "owner"}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">Tất cả bộ phận</option>
            {deps.data
              ?.filter((x) => x.active)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
          <div className="weekly-filter-actions">
            <input
              aria-label="Tìm nhân viên chấm công"
              placeholder="Tìm nhân viên"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button type="submit">Lọc</Button>
            <Button
              aria-label="Xuất Excel chấm công"
              disabled={me.role !== "owner"}
              onClick={async () => {
                try {
                  await downloadEmployeeFile(
                    `/attendance-calendar/export/xlsx?week=${week}&${new URLSearchParams(filters)}`,
                  );
                } catch (e) {
                  setError(e);
                }
              }}
            >
              <FileSpreadsheet size={18} />
            </Button>
          </div>
        </form>
        <div
          className="weekly-legend"
          onKeyDown={(event) => {
            if (event.key === "Escape") setLegend(false);
          }}
        >
          <Button
            variant="secondary"
            onClick={() => setLegend(!legend)}
            aria-expanded={legend}
          >
            <span className="legend-dots" aria-hidden="true">
              {["on-time", "off-time", "missed", "leave"].map((status) => (
                <i key={status} className={`work-${status}`} />
              ))}
            </span>
            Chú thích <ChevronDown size={15} />
          </Button>
          {legend && (
            <div>
              <strong>TRẠNG THÁI</strong>
              <ul className="weekly-legend-states">
                {Object.entries(attendanceLabels)
                  .slice(0, 6)
                  .map(([status, label]) => (
                    <li className={`work-${status}`} key={status}>
                      {label}
                    </li>
                  ))}
              </ul>
              <strong>BIỂU TƯỢNG</strong>
              <ul className="weekly-legend-icons">
                <li>
                  <UserPen size={17} aria-hidden="true" /> Đã chỉnh sửa
                </li>
                <li>
                  <AlarmClockPlus size={17} aria-hidden="true" /> Tăng ca
                </li>
              </ul>
              <small>
                Chỉ giờ thực đã duyệt được cộng tổng. Dấu quên vào/ra cần xem
                xét, không tự trừ lương.
              </small>
            </div>
          )}
        </div>
      </div>
      {notice && (
        <div className="work-submit-note" role="status">
          <span>{notice.message}</span>
          {canReview && notice.pending && (
            <Button
              variant="secondary"
              onClick={() => navigate("/approvals?category=attendance")}
            >
              Mở danh sách duyệt
            </Button>
          )}
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}
      {!!error && <ErrorBox error={error} />}
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        <div className="weekly-table-wrap">
          <table className="weekly-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Nhân viên</th>
                {Array.from({ length: 7 }, (_, i) => (
                  <th key={i}>
                    {["T2", "T3", "T4", "T5", "T6", "T7", "CN"][i]} -{" "}
                    {addDay(week, i).slice(8)}/{addDay(week, i).slice(5, 7)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {query.data?.items.map((person, index) => (
                <tr key={person.id}>
                  <td>{index + 1}</td>
                  <td>
                    <span className="weekly-person">{person.name}</span>
                    <small>{person.code}</small>
                  </td>
                  {person.days.map((day) => (
                    <td key={day.day}>
                      {view === "summary" ? (
                        <strong>{hours(day.seconds)}h</strong>
                      ) : (
                        <>
                          {day.shifts?.map((shift) => {
                            const linked = day.records.find(
                              (item) => item.id === shift.record_id,
                            );
                            const span =
                              linked?.status === "approved" ? linked : shift;
                            const label = `${clock(span.start_at)} - ${clock(span.end_at)}`;
                            const status = attendanceLabels[shift.status];
                            const className = `work-cell work-${shift.status}`;
                            return linked ? (
                              <button
                                key={shift.id}
                                type="button"
                                className={className}
                                title={status}
                                onClick={() => {
                                  setRecord(linked);
                                  setPhoto(null);
                                  setMode("view");
                                }}
                              >
                                {label}
                                <RecordIcons record={linked} />
                                <span className="sr-only"> · {status}</span>
                              </button>
                            ) : (
                              <span
                                key={shift.id}
                                className={className}
                                title={status}
                              >
                                {label}
                                <span className="sr-only"> · {status}</span>
                              </span>
                            );
                          })}
                          {day.records
                            .filter(
                              (item) =>
                                !day.shifts?.some(
                                  (shift) => shift.record_id === item.id,
                                ),
                            )
                            .map((r) => (
                              <button
                                key={r.id}
                                className={`work-cell work-${r.status}`}
                                onClick={() => {
                                  setRecord(r);
                                  setPhoto(null);
                                  setMode("view");
                                }}
                              >
                                {clock(r.start_at)} - {clock(r.end_at)}
                                <RecordIcons record={r} />
                              </button>
                            ))}
                        </>
                      )}
                      <button
                        className="weekly-add-work"
                        aria-label={`Bổ sung công ${person.name} ngày ${day.day}`}
                        onClick={() => setSelected({ person, day: day.day })}
                      >
                        <Plus size={16} />
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!query.data?.items.length && (
            <p className="weekly-empty">Chưa có dữ liệu nhân viên phù hợp</p>
          )}
        </div>
      )}
      <div className="weekly-attendance-actions">
        {canReview && (
          <Button onClick={() => navigate("/approvals?category=attendance")}>
            Duyệt chấm công
          </Button>
        )}
        <Button variant="secondary" onClick={() => setLegacy(true)}>
          Duyệt công và lịch sử
        </Button>
      </div>
      {selected && (
        <WorkAddition
          key={`${week}:${selected.person.id}:${selected.day}`}
          week={week}
          people={query.data?.items ?? []}
          person={selected.person}
          day={selected.day}
          periodId={
            periods?.find(
              (p) =>
                dayKey(p.start_at) <= selected.day &&
                dayKey(p.end_at) > selected.day,
            )?.id
          }
          onClose={() => setSelected(null)}
          onSaved={async () => {
            setSelected(null);
            setNotice({
              message: "Đã gửi công bổ sung, đang chờ duyệt.",
              pending: true,
            });
            await refresh();
          }}
        />
      )}
      <Modal
        open={legacy}
        onClose={() => {
          setLegacy(false);
          void refresh();
        }}
        title="Duyệt công và lịch sử"
        wide
      >
        <AttendancePage />
      </Modal>
      {record && mode === "edit" && (
        <WorkAddition
          key={record.id}
          week={monday(dayKey(record.start_at))}
          day={dayKey(record.start_at)}
          editing={record}
          person={{
            id: record.employee_id,
            name: record.name,
            code: "",
            days: [],
            seconds: 0,
          }}
          people={[]}
          onClose={() => setMode("view")}
          onSaved={async () => {
            setRecord(null);
            setNotice({
              message: "Đã sửa công và gửi lại, đang chờ duyệt.",
              pending: true,
            });
            await refresh();
          }}
        />
      )}
      {record && mode === "delete" && (
        <Modal open title="Xóa công bổ sung" onClose={() => setMode("view")}>
          <Form
            label="Xóa công"
            footer={
              <Button variant="secondary" onClick={() => setMode("view")}>
                Quay lại
              </Button>
            }
            onSubmit={async (f) => {
              await api(`/attendance-calendar/${record.id}/remove`, "POST", {
                version: record.version,
                reason: String(f.get("reason")).trim(),
              });
              setRecord(null);
              setNotice({
                message:
                  "Đã hủy công bổ sung. Giờ công đã duyệt không thay đổi.",
                pending: false,
              });
              await refresh();
            }}
          >
            <p>
              {record.name} · {dateLabel(record.start_at)} · {interval(record)}
            </p>
            <p>Công sẽ được gỡ khỏi bảng. Lịch sử vẫn được lưu.</p>
            <Field label="Lý do xóa *">
              <textarea name="reason" required maxLength={1000} />
            </Field>
          </Form>
        </Modal>
      )}
      {record && mode === "view" && (
        <Modal
          open
          wide
          description={null}
          onClose={() => setRecord(null)}
          title="Thông tin công"
        >
          <div className="work-info">
            <div className="work-info-scroll">
              <dl>
                <dt>Chi nhánh</dt>
                <dd>{me.branch.name}</dd>
                <dt>Ngày tính công</dt>
                <dd>{dateLabel(record.start_at)}</dd>
                <dt>Nhân viên</dt>
                <dd className="work-blue">{record.name}</dd>
                <dt>Ca làm việc</dt>
                <dd className="work-blue">
                  {shiftName(record)} [{interval(record)}]
                </dd>
                <dt>Giờ check-in tính công</dt>
                <dd>{clock(record.start_at)}</dd>
                <dt>Giờ check-out tính công</dt>
                <dd>
                  {clock(record.end_at)}{" "}
                  {dayKey(record.start_at) !== dayKey(record.end_at) &&
                    "(hôm sau)"}
                </dd>
                <dt>
                  {record.status === "approved"
                    ? "Số giờ tính công"
                    : "Số giờ đề nghị"}
                </dt>
                <dd>{hours(record.seconds)} giờ</dd>
                {record.break_start && record.break_end && (
                  <>
                    <dt>Nghỉ không tính công</dt>
                    <dd>
                      {clock(record.break_start)} – {clock(record.break_end)}
                    </dd>
                  </>
                )}
                <dt>Trạng thái</dt>
                <dd className={"work-state-" + record.status}>
                  {states[record.status] ?? record.status}
                  {record.status === "pending" && record.workflow && (
                    <span>
                      {" "}
                      · Bước {record.workflow.step}/{record.workflow.total} ·{" "}
                      {record.workflow.label}
                    </span>
                  )}
                </dd>
                <dt>Nguồn công</dt>
                <dd>
                  {record.source === "device_session"
                    ? "Chấm công thiết bị"
                    : record.managed
                      ? "Quản lý bổ sung chấm công"
                      : "Bổ sung thủ công"}
                </dd>
                <dt>Ghi chú</dt>
                <dd>{record.reason}</dd>
                {record.overtime ||
                record.overtime_requested ||
                record.flags.forgot_in ||
                record.flags.forgot_out ? (
                  <>
                    <dt>Thông tin bổ sung</dt>
                    <dd>
                      {[
                        record.overtime
                          ? "Tăng ca"
                          : record.overtime_requested
                            ? "Đề nghị tăng ca"
                            : "",
                        record.flags.forgot_in ? "Quên check-in" : "",
                        record.flags.forgot_out ? "Quên check-out" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </dd>
                  </>
                ) : null}
                <dt>Lịch sử thay đổi</dt>
                <dd>
                  <details>
                    <summary>Xem chi tiết</summary>
                    {[...(record.revisions ?? []), ...record.history].map(
                      (h, i) => (
                        <p key={i}>
                          {new Date(h.created_at).toLocaleString("vi-VN", {
                            timeZone: "Asia/Ho_Chi_Minh",
                          })}{" "}
                          · {h.actor} ·{" "}
                          {h.start_at && h.end_at
                            ? clock(h.start_at) + " – " + clock(h.end_at)
                            : (states[h.action ?? ""] ?? "Cập nhật")}
                          <br />
                          {h.reason}
                        </p>
                      ),
                    )}
                  </details>
                </dd>
              </dl>
              {record?.has_image && (
                <Button
                  onClick={async () => {
                    try {
                      const result = await api<{
                        image: { mime: string; base64: string };
                      }>(`/attendance-calendar/${record.id}/image`);
                      setPhoto(result.image);
                    } catch (e) {
                      setError(e);
                    }
                  }}
                >
                  Xem ảnh chứng từ
                </Button>
              )}
              {photo && (
                <img
                  className="work-evidence"
                  src={`data:${photo.mime};base64,${photo.base64}`}
                  alt="Ảnh chứng từ bổ sung công"
                />
              )}
            </div>
            <div className="work-info-actions">
              {record.editable && (
                <Button variant="danger" onClick={() => setMode("delete")}>
                  Xóa công
                </Button>
              )}
              {record.status === "pending" &&
              canReview &&
              record.workflow?.can_act !== false &&
              record.employee_id !== me.employee_id ? (
                <Button
                  variant="secondary"
                  onClick={() =>
                    navigate(
                      `/approvals?category=attendance&work=${encodeURIComponent(record.id)}`,
                    )
                  }
                >
                  Mở duyệt công
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setRecord(null);
                    setLegacy(true);
                  }}
                >
                  Lịch sử công
                </Button>
              )}
              {record.editable && (
                <Button onClick={() => setMode("edit")}>Sửa công</Button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
const states: Record<string, string> = {
  approved: "Đã duyệt",
  pending: "Chờ duyệt",
  rejected: "Bị từ chối",
  cancelled: "Đã hủy",
  requested: "Gửi yêu cầu",
  approve: "Duyệt",
  reject: "Từ chối",
  cancel: "Hủy",
};
const dateLabel = (iso: string) => dayKey(iso).split("-").reverse().join("/");
const interval = (r: RecordItem) => clock(r.start_at) + "–" + clock(r.end_at);
const shiftName = (r: RecordItem) =>
  r.shift_label ||
  (r.source === "device_session" || r.shift_id
    ? "Ca theo lịch"
    : "Ca phát sinh");
function WorkAddition({
  people,
  editing,
  week,
  person,
  day,
  periodId,
  onClose,
  onSaved,
}: {
  people: EmployeeWeek[];
  editing?: RecordItem;
  week: string;
  person: EmployeeWeek;
  day: string;
  periodId?: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [chosen, setChosen] = useState([person]);
  const [start, setStart] = useState(editing ? clock12(localInput(editing.start_at).slice(11)) : " AM"),
    [end, setEnd] = useState(editing ? clock12(localInput(editing.end_at).slice(11)) : " AM"),
    [next, setNext] = useState(
      !!editing && dayKey(editing.start_at) !== dayKey(editing.end_at),
    ),
    [shift, setShift] = useState(editing?.shift_id ?? ""),
    [reading, setReading] = useState(false),
    [image, setImage] = useState<string | null>(null),
    [preview, setPreview] = useState(""),
    [error, setError] = useState<unknown>(null),
    [dirty, setDirty] = useState(false),
    [discard, setDiscard] = useState(false),
    [busy, setBusy] = useState(false);
  const shifts = useQuery({
    queryKey: ["attendance-shifts", periodId],
    queryFn: () => api<Shift[]>(`/periods/${periodId}/shifts`),
    enabled: !!periodId,
  });
  return (
    <>
      <Modal
        open
        onClose={() => {
          if (!busy) {
            if (dirty) setDiscard(true);
            else onClose();
          }
        }}
        description={null}
        title={`${editing ? "Sửa" : "Bổ sung"} công ngày ${day.split("-").reverse().join("/")}`}
        wide
      >
        <div className="work-addition" onChangeCapture={() => setDirty(true)}>
          <Form
            label={editing ? "Lưu lại" : "Thêm công"}
            disabled={!chosen.length || !!error || reading}
            footer={
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => (dirty ? setDiscard(true) : onClose())}
              >
                Quay lại
              </Button>
            }
            onSubmit={async (f) => {
              setBusy(true);
              try {
                await api(
                  editing
                    ? `/attendance-calendar/${editing.id}/revise`
                    : chosen.length > 1
                      ? "/attendance-calendar/batch"
                      : "/attendance-calendar",
                  "POST",
                  {
                    employee_id: chosen[0].id,
                    ...(chosen.length > 1
                      ? { others: chosen.slice(1).map((p) => p.id) }
                      : {}),
                    ...(editing
                      ? {
                          version: editing.version,
                          break_start: editing.break_start,
                          break_end: editing.break_end,
                        }
                      : {}),
                    overtime_requested: f.has("overtime"),
                    week,
                    shift_id: shift || null,
                    ...workTimes(day, clock24(start), clock24(end), next),
                    reason: String(f.get("reason") ?? "").trim(),
                    forgot_in: f.get("forgot_in") === "on",
                    forgot_out: f.get("forgot_out") === "on",
                    image_base64: image,
                  },
                );
                setDirty(false);
                await onSaved();
              } finally {
                setBusy(false);
              }
            }}
          >
            {!!error && <ErrorBox error={error} />}
            <small>Chỉ bổ sung thời gian đã làm. Để lên lịch sắp tới, vào Ca làm việc.</small>
            <Field label="Ca áp dụng *">
              <select
                disabled={!!editing}
                value={shift}
                onChange={(e) => {
                  setShift(e.target.value);
                  const item = shifts.data?.find(
                    (x) => x.id === e.target.value,
                  );
                  if (item) {
                    setStart(clock12(localInput(item.start_at).slice(11)));
                    setEnd(clock12(localInput(item.end_at).slice(11)));
                    setNext(dayKey(item.end_at) > dayKey(item.start_at));
                  } else {
                    setNext(false);
                  }
                }}
              >
                {editing ? (
                  <option value={shift}>
                    {shiftName(editing)} [{interval(editing)}]
                  </option>
                ) : (
                  <option value="">Ca phát sinh</option>
                )}
                {shifts.data
                  ?.filter((x) => dayKey(x.start_at) === day)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.label} · {clock12(localInput(x.start_at).slice(11))}–{clock12(localInput(x.end_at).slice(11))}
                    </option>
                  ))}
              </select>
            </Field>
            {editing && (
              <label className="work-toggle">
                <input
                  type="checkbox"
                  role="switch"
                  name="overtime"
                  defaultChecked={editing.overtime_requested}
                />{" "}
                Tăng ca
              </label>
            )}
            <div className="work-time-grid">
              <WorkTimeField label="Giờ bắt đầu *" value={start} onChange={setStart} />
              <WorkTimeField label="Giờ kết thúc *" value={end} onChange={setEnd} />
            </div>
            <label className="work-toggle">
              <input
                type="checkbox"
                checked={next}
                onChange={(e) => setNext(e.target.checked)}
              />{" "}
              Kết thúc vào ngày hôm sau
            </label>
            {clock24(start) && clock24(end) && (
              <output className="work-span">
                {workSpan(day + "T" + clock24(start), (next ? addDay(day, 1) : day) + "T" + clock24(end))}
              </output>
            )}
            {editing && (
              <div className="work-note">
                <TriangleAlert size={18} />
                Giờ chỉnh sửa sẽ được gửi duyệt lại. Tăng ca cần được xác nhận
                khi duyệt.
              </div>
            )}
            <div className="field">
              <strong>Nhân viên cần bổ sung *</strong>
              <div className="work-people">
                {chosen.map((p) => (
                  <span key={p.id}>
                    {p.name}
                    {!editing && (
                      <button
                        type="button"
                        aria-label={"Bỏ " + p.name}
                        onClick={() => {
                          setDirty(true);
                          setChosen(chosen.filter((x) => x.id !== p.id));
                        }}
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
                {!editing && (
                  <select
                    aria-label="Chọn thêm nhân viên"
                    value=""
                    disabled={chosen.length >= 50}
                    onChange={(e) => {
                      const p = people.find((x) => x.id === e.target.value);
                      if (p) setChosen([...chosen, p]);
                    }}
                  >
                    <option value="">
                      {chosen.length ? "Chọn thêm" : "Chọn nhân viên"}
                    </option>
                    {people
                      .filter((p) => !chosen.some((x) => x.id === p.id))
                      .map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.name} · {p.code}
                        </option>
                      ))}
                  </select>
                )}
              </div>
            </div>
            <Field
              label={
                editing ? "Lý do chỉnh sửa *" : "Ghi chú / căn cứ kiểm tra *"
              }
            >
              <textarea
                name="reason"
                required
                maxLength={1000}
                rows={3}
                placeholder={editing ? "Nhập lý do chỉnh sửa" : "Nhập ghi chú"}
              />
            </Field>
            <div className="field">
              <strong>Ảnh</strong>
              <label className="work-upload">
                <ImagePlus size={28} />
                <span>{editing?.has_image ? "Thay ảnh" : "Thêm ảnh"}</span>
                <input
                  type="file"
                  disabled={reading || busy}
                  accept="image/jpeg,image/png"
                  onChange={async (e) => {
                    setError(null);
                    const file = e.target.files?.[0];
                    setImage(null);
                    setPreview("");
                    if (!file) return;
                    if (file.size > 300000) {
                      setError(new Error("Chọn ảnh PNG/JPEG tối đa 300 KB."));
                      return;
                    }
                    setReading(true);
                    try {
                      const content = await readBase64(file);
                      setImage(content);
                      setPreview(`data:${file.type};base64,${content}`);
                    } catch (err) {
                      setError(err);
                    } finally {
                      setReading(false);
                    }
                  }}
                />
              </label>
              {(!!error || preview) && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setImage(null);
                    setPreview("");
                    setError(null);
                  }}
                >
                  Bỏ ảnh vừa chọn
                </Button>
              )}
              <small>PNG hoặc JPEG · tối đa 300 KB</small>
            </div>
            {preview && (
              <img
                className="work-evidence"
                src={preview}
                alt="Ảnh bổ sung công"
              />
            )}
            <label className="work-toggle">
              <input
                type="checkbox"
                role="switch"
                defaultChecked={editing?.flags.forgot_in}
                name="forgot_in"
              />{" "}
              Đánh dấu quên check-in cần xem xét
            </label>
            <label className="work-toggle">
              <input
                type="checkbox"
                role="switch"
                defaultChecked={editing?.flags.forgot_out}
                name="forgot_out"
              />{" "}
              Đánh dấu quên check-out cần xem xét
            </label>
            <p className="muted">
              Người có quyền duyệt tại Yêu cầu chờ duyệt → Duyệt chấm công. Giờ
              công chỉ được tính vào lương sau bước duyệt cuối.
            </p>
          </Form>
        </div>
      </Modal>
      <Modal
        open={discard}
        onClose={() => setDiscard(false)}
        title="Thay đổi chưa được lưu"
      >
        <p>Đóng sẽ mất thông tin bổ sung công đang nhập.</p>
        <Button onClick={() => setDiscard(false)}>Tiếp tục chỉnh sửa</Button>
        <Button variant="secondary" onClick={onClose}>
          Đóng không lưu
        </Button>
      </Modal>
    </>
  );
}
