import { CalendarField } from "../CalendarField";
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
} from "lucide-react";
import { api, setActiveBranch } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import { AttendancePage } from "./Attendance";
import { WeeklyPicker } from "./WeeklyPicker";
import { monday, addDay } from "./weekly-dates";
import { downloadEmployeeFile, readBase64 } from "./employee-record-utils";
import { dayKey, clock } from "../time";
import type { BranchOption } from "./Branches";
import type { Shift } from "../types";
import "./weekly-operations.css";
type RecordItem = {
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
  const [week, setWeek] = useState(monday(dayKey(new Date().toISOString()))),
    [draftWeek, setDraftWeek] = useState(week),
    [search, setSearch] = useState(""),
    [department, setDepartment] = useState(""),
    [filters, setFilters] = useState({ q: "", department_id: "" }),
    [view, setView] = useState("detail"),
    [legend, setLegend] = useState(false),
    [legacy, setLegacy] = useState(false),
    [error, setError] = useState<unknown>(null);
  const [selected, setSelected] = useState<{
      person: EmployeeWeek;
      day: string;
    } | null>(null),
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
                            const label = `${clock(shift.start_at)} - ${clock(shift.end_at)}`;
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
        <Button variant="secondary" onClick={() => setLegacy(true)}>
          Duyệt công và lịch sử
        </Button>
      </div>
      {selected && (
        <WorkAddition
          key={`${week}:${selected.person.id}:${selected.day}`}
          week={week}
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
      <Modal
        open={!!record}
        onClose={() => setRecord(null)}
        title="Chi tiết công thực tế"
      >
        <p>{record?.name}</p>
        <p>{record && `${clock(record.start_at)} → ${clock(record.end_at)}`}</p>
        <p>{record?.reason}</p>
        <p>Trạng thái: {record?.status}</p>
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
        <Button
          onClick={() => {
            setRecord(null);
            setLegacy(true);
          }}
        >
          Mở duyệt công
        </Button>
      </Modal>
    </div>
  );
}
function WorkAddition({
  week,
  person,
  day,
  periodId,
  onClose,
  onSaved,
}: {
  week: string;
  person: EmployeeWeek;
  day: string;
  periodId?: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [next, setNext] = useState(false),
    [shift, setShift] = useState(""),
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
        title={`Bổ sung công ngày ${day.split("-").reverse().join("/")}`}
        wide
      >
        <div className="work-addition" onChangeCapture={() => setDirty(true)}>
          <Form
            label="Thêm công"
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
                await api("/attendance-calendar", "POST", {
                  employee_id: person.id,
                  week,
                  shift_id: shift || null,
                  start_at: `${day}T${start}:00+07:00`,
                  end_at: `${next ? addDay(day, 1) : day}T${end}:00+07:00`,
                  reason: String(f.get("reason") ?? "").trim(),
                  forgot_in: f.get("forgot_in") === "on",
                  forgot_out: f.get("forgot_out") === "on",
                  image_base64: image,
                });
                setDirty(false);
                await onSaved();
              } finally {
                setBusy(false);
              }
            }}
          >
            {!!error && <ErrorBox error={error} />}
            <Field label="Ca áp dụng">
              <select
                value={shift}
                onChange={(e) => {
                  setShift(e.target.value);
                  const item = shifts.data?.find(
                    (x) => x.id === e.target.value,
                  );
                  if (item) {
                    setStart(clock(item.start_at));
                    setEnd(clock(item.end_at));
                    setNext(dayKey(item.end_at) > dayKey(item.start_at));
                  }
                }}
              >
                <option value="">Không gắn ca / chọn ca áp dụng</option>
                {shifts.data
                  ?.filter((x) => dayKey(x.start_at) === day)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.label} · {clock(x.start_at)}–{clock(x.end_at)}
                    </option>
                  ))}
              </select>
            </Field>
            <div className="work-time-grid">
              <Field label="Giờ bắt đầu *">
                <CalendarField
                  type="time"
                  required
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </Field>
              <Field label="Giờ kết thúc *">
                <CalendarField
                  type="time"
                  required
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </Field>
            </div>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={next}
                onChange={(e) => setNext(e.target.checked)}
              />{" "}
              Kết thúc vào ngày hôm sau
            </label>
            <Field label="Nhân viên cần bổ sung *">
              <input value={`${person.name} · ${person.code}`} readOnly />
            </Field>
            <Field label="Ghi chú / căn cứ kiểm tra *">
              <textarea
                name="reason"
                required
                maxLength={1000}
                rows={4}
                placeholder="Nhập lý do hoặc căn cứ kiểm tra"
              />
            </Field>
            <Field label="Ảnh chứng từ">
              <input
                type="file"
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
                  const content = await readBase64(file);
                  setImage(content);
                  setPreview(`data:${file.type};base64,${content}`);
                }}
              />
            </Field>
            {preview && (
              <img
                className="work-evidence"
                src={preview}
                alt="Ảnh bổ sung công"
              />
            )}
            <label className="checkbox">
              <input type="checkbox" name="forgot_in" /> Đánh dấu quên check-in
              cần xem xét
            </label>
            <label className="checkbox">
              <input type="checkbox" name="forgot_out" /> Đánh dấu quên
              check-out cần xem xét
            </label>
            <p className="muted">
              Yêu cầu mới chờ người có quyền duyệt; chưa cộng vào giờ công đã
              duyệt.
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
