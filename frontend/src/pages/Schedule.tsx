import { CheckoutPlans } from "./CheckoutPlans";
import { addDay, monday } from "./weekly-dates";
import { moveEnd, shiftTimes, templateDate } from "./shift-time";
import { CalendarField } from "../CalendarField";
import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  Sparkles,
  ArrowRight,
  Send,
  CheckCheck,
  UserMinus,
  LoaderCircle,
  CalendarDays,
  ChevronDown,
  X,
  LockKeyhole,
  Trash2,
  Pencil,
} from "lucide-react";
import { api, ApiError } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission, routeAllowed } from "../access";
import { Avatar } from "../components";
import { ScheduleViews } from "../ScheduleViews";
import type {
  Assignment,
  Shift,
  Skill,
  Employee,
  Schedule,
  Validation,
  Requirement,
  Recommendation,
  Job,
  ShiftTemplate,
} from "../types";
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
import { date, clock, hours, toISO, dayKey, localInput } from "../time";
import "../schedule-optimizer.css";
import "./fixed-shift.css";
import "./shift-staffing.css";

function ShiftTimeFields({
  week,
  initialStart,
  initialEnd,
}: {
  week: string;
  initialStart: string;
  initialEnd: string;
}) {
  const lastStart = useRef(initialStart);
  const [end, setEnd] = useState(initialEnd);
  return (
    <div className="form-grid">
      <Field label="Bắt đầu (giờ Việt Nam)">
        <CalendarField
          name="start"
          type="datetime-local"
          required
          defaultValue={initialStart}
          min={week + "T00:00"}
          max={addDay(week, 6) + "T23:59"}
          onChange={(event) => {
            const start = event.target.value;
            if (!start) return;
            setEnd(moveEnd(lastStart.current, start, end));
            lastStart.current = start;
          }}
        />
      </Field>
      <Field label="Kết thúc (chọn đúng ngày nếu qua đêm)">
        <CalendarField
          name="end"
          type="datetime-local"
          value={end}
          onChange={(event) => setEnd(event.target.value)}
          required
        />
      </Field>
    </div>
  );
}

export function ShiftsPage() {
  const { period } = useWorkspace();
  // Keep the first week's template open, reset all editors on later week changes.
  const [firstWeek, setFirstWeek] = useState(period?.id);
  if (!firstWeek && period) setFirstWeek(period.id);
  return (
    <WeekShifts
      key={
        period && firstWeek && period.id !== firstWeek ? period.id : "initial"
      }
    />
  );
}

function WeekShifts() {
  const { period, me, refresh, selectPeriod } = useWorkspace();
  const [add, setAdd] = useState(false),
    [chosenTemplate, setChosenTemplate] = useState<ShiftTemplate | null>(null),
    [savingTemplate, setSavingTemplate] = useState<ShiftTemplate | null>(null),
    [deletingTemplate, setDeletingTemplate] = useState<ShiftTemplate | null>(
      null,
    ),
    [editingShift, setEditingShift] = useState<Shift | null>(null),
    [newPeriod, setNewPeriod] = useState(false),
    [deleting, setDeleting] = useState<Shift | null>(null);
  const query = useQuery({
    queryKey: ["shifts", period?.id],
    queryFn: () => api<Shift[]>("/periods/" + period!.id + "/shifts"),
    enabled: !!period,
  });
  const registrations = useQuery({
    queryKey: ["team-registrations", period?.id],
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
      >(`/periods/${period!.id}/registrations`),
    enabled: !!period && hasPermission(me, "schedule.read"),
    refetchInterval: 15000,
  });
  const skills = useQuery({
    queryKey: ["skills"],
    queryFn: () => api<Skill[]>("/skills"),
  });
  const positions = useQuery({
    queryKey: ["schedule-positions", me.branch.id],
    queryFn: async () => {
      const items: { id: string; name: string }[] = [];
      for (let page = 1; ; page++) {
        const result = await api<{ items: typeof items; total: number }>(
          `/catalog?kind=position&page_size=100&page=${page}`,
        );
        items.push(...result.items);
        if (items.length >= result.total || !result.items.length) return items;
      }
    },
    enabled: (add || !!savingTemplate) && hasPermission(me, "catalog.read"),
  });
  const [reqs, setReqs] = useState<
    (Omit<Requirement, "id"> & { key: number })[]
  >([
    {
      key: 0,
      label: "Phục vụ",
      headcount: 1,
      skills: {} as Record<string, number>,
    },
  ]);

  function openTemplate(template: ShiftTemplate) {
    setReqs(template.requirements.map((row, key) => ({ ...row, key })));
    setSavingTemplate(template);
  }
  const staffingRows = reqs.map(
    ({ label, headcount, skills, position_id }) => ({
      label: label.trim(),
      headcount,
      skills,
      position_id,
    }),
  );
  const total = reqs.reduce((n, r) => n + r.headcount, 0);
  const staffing = (
    <section className="shift-staffing" aria-label="Nhu cầu nhân sự">
      <div className="staffing-title">
        <h3>Nhu cầu nhân sự</h3>
        <strong aria-live="polite">
          {reqs.length} vị trí · {total} người
        </strong>
      </div>
      <p>Mỗi dòng là một nhiệm vụ. Số người của các dòng được cộng lại.</p>
      <datalist id="shift-job-names">
        {[
          ...new Set([
            "Phục vụ",
            "Barista",
            "Thu ngân",
            ...(positions.data ?? []).map((p) => p.name),
            ...(skills.data ?? []).map((s) => s.name),
          ]),
        ].map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {reqs.map((r, index) => {
        const update = (patch: Partial<Omit<Requirement, "id">>) =>
          setReqs((rows) =>
            rows.map((row) => (row.key === r.key ? { ...row, ...patch } : row)),
          );
        const levels = Object.keys(r.skills).length;
        return (
          <div className="staffing-row" key={r.key}>
            <div className="staffing-inputs">
              <Field label="Vị trí / nhiệm vụ">
                <input
                  required
                  maxLength={80}
                  pattern=".*\S.*"
                  title="Nhập tên nhiệm vụ"
                  list="shift-job-names"
                  placeholder="Ví dụ: Barista"
                  value={r.label}
                  onChange={(e) => update({ label: e.target.value })}
                />
              </Field>
              <Field label="Số người">
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={r.headcount || ""}
                  onChange={(e) =>
                    update({ headcount: Number(e.target.value) })
                  }
                />
              </Field>
              {reqs.length > 1 && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label={"Bỏ vị trí " + (r.label || index + 1)}
                  onClick={() => setReqs(reqs.filter((x) => x.key !== r.key))}
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
            <details>
              <summary>
                {r.position_id || levels
                  ? [
                      r.position_id &&
                        (positions.data?.find((p) => p.id === r.position_id)
                          ?.name ||
                          "Có yêu cầu chức vụ"),
                      levels ? levels + " kỹ năng" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "Chức vụ và kỹ năng (tùy chọn)"}
              </summary>
              <Field label="Chức vụ bắt buộc">
                <select
                  value={r.position_id ?? ""}
                  disabled={positions.isPending || positions.isError}
                  onChange={(e) =>
                    update({ position_id: e.target.value || null })
                  }
                >
                  <option value="">Mọi chức vụ</option>
                  {r.position_id &&
                    !positions.data?.some((p) => p.id === r.position_id) && (
                      <option value={r.position_id}>Chức vụ đã lưu</option>
                    )}
                  {positions.data?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
              {positions.isError && (
                <ErrorBox
                  error={positions.error}
                  retry={() => positions.refetch()}
                />
              )}
              <p>
                Mỗi người ở dòng này phải đạt tất cả kỹ năng đã chọn. Cấp 1–5 là
                mức thành thạo, không phải số người.
              </p>
              {skills.isError && (
                <ErrorBox error={skills.error} retry={() => skills.refetch()} />
              )}
              {skills.data?.map((skill) => (
                <div className="staffing-skill" key={skill.id}>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={skill.id in r.skills}
                      disabled={levels >= 20 && !(skill.id in r.skills)}
                      onChange={(e) => {
                        const next = { ...r.skills };
                        if (e.target.checked) next[skill.id] = 1;
                        else delete next[skill.id];
                        update({ skills: next });
                      }}
                    />
                    {skill.name}
                  </label>
                  {skill.id in r.skills && (
                    <select
                      aria-label={
                        "Cấp độ yêu cầu " + skill.name + " " + (index + 1)
                      }
                      value={r.skills[skill.id]}
                      onChange={(e) =>
                        update({
                          skills: {
                            ...r.skills,
                            [skill.id]: Number(e.target.value),
                          },
                        })
                      }
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          Cấp {n}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
            </details>
          </div>
        );
      })}
      <Button
        type="button"
        variant="secondary"
        disabled={reqs.length >= 10}
        onClick={() =>
          setReqs([
            ...reqs,
            { key: Date.now(), label: "", headcount: 1, skills: {} },
          ])
        }
      >
        <Plus size={16} />
        {reqs.length >= 10 ? "Tối đa 10 vị trí" : "Thêm vị trí"}
      </Button>
    </section>
  );
  const departments = useQuery({
    queryKey: ["fixed-shift-departments", me.branch.id],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/departments"),
    enabled: !!savingTemplate,
  });
  const templates = useQuery({
    queryKey: ["shift-templates"],
    queryFn: () => api<ShiftTemplate[]>("/shift-templates"),
  });
  const templateTime = (value: number) =>
    String(Math.floor(value / 60)).padStart(2, "0") +
    ":" +
    String(value % 60).padStart(2, "0");
  const minuteOf = (value: string) => {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
  };
  const weekStart = period ? dayKey(period.start_at) : "";
  const templateDay = weekStart ? templateDate(weekStart) : "";
  const overnight =
    chosenTemplate && chosenTemplate.end_minute <= chosenTemplate.start_minute;
  const templateEndDay =
    overnight && templateDay ? addDay(templateDay, 1) : templateDay;
  function beginShift(template: ShiftTemplate | null) {
    setEditingShift(null);
    setChosenTemplate(template);
    setReqs(
      template
        ? template.requirements.map((row, key) => ({ ...row, key }))
        : [{ key: 0, label: "Phục vụ", headcount: 1, skills: {} }],
    );
    if (period) setAdd(true);
    else setNewPeriod(true);
  }
  return (
    <>
      <PageHeading
        eyebrow="Danh mục"
        title="Ca làm việc"
        description="Xác định thời gian, vị trí và kỹ năng cần cho mỗi ca."
        action={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setChosenTemplate(null);
                setNewPeriod(true);
              }}
            >
              <CalendarDays size={17} /> Tạo tuần
            </Button>
            <Button onClick={() => beginShift(null)} disabled={!period}>
              <Plus size={17} /> Tạo ca
            </Button>
          </>
        }
      />
      {period && hasPermission(me, "schedule.read") && (
        <section className="panel padded">
          <h2>Nhân viên đăng ký ca</h2>
          <p>
            Đăng ký theo giờ ca của cơ sở, chưa phải lịch phân công chính thức.
          </p>
          {registrations.isLoading ? (
            <Loading />
          ) : registrations.error ? (
            <ErrorBox
              error={registrations.error}
              retry={() => registrations.refetch()}
            />
          ) : !registrations.data?.length ? (
            <Empty title="Chưa có đăng ký ca" />
          ) : (
            registrations.data.map((r) => (
              <div
                className="registration-card"
                key={`${r.employee_id}-${r.shift_id}`}
              >
                <strong>{r.employee_name}</strong>
                <span>
                  {r.label} · {date(r.start_at)} {clock(r.start_at)} —{" "}
                  {date(r.end_at)} {clock(r.end_at)}
                </span>
              </div>
            ))
          )}
        </section>
      )}
      {!!templates.error && (
        <ErrorBox error={templates.error} retry={() => templates.refetch()} />
      )}
      {!templates.error && (
        <section
          className="panel padded"
          id="fixed-shift-catalog"
          tabIndex={-1}
        >
          <div className="section-heading">
            <h2>Ca làm việc cố định</h2>
            {hasPermission(me, "schedule.write") && (
              <Button
                onClick={() =>
                  openTemplate({
                    name: "",
                    start_minute: 420,
                    end_minute:
                      420 + Math.min(me.branch.daily_minutes || 480, 480),
                    requirements: [
                      { label: "Nhân viên", headcount: 1, skills: {} },
                    ],
                  })
                }
              >
                <Plus size={16} /> Thêm ca cố định
              </Button>
            )}
          </div>
          <p className="muted">
            {period
              ? "Dùng mẫu để tạo ca trong tuần đã chọn. Nhân viên thấy lịch sau khi phân ca và công bố."
              : "Chưa có tuần làm việc. Chọn mẫu để tạo tuần trước, sau đó đặt ngày và giờ cho ca."}
          </p>
          {templates.isLoading ? (
            <Loading />
          ) : (
            !templates.data?.length && <p>Chưa có ca cố định.</p>
          )}
          <div className="skill-tags">
            {templates.data?.map((t) => (
              <div className="template-card" key={t.id}>
                <strong>{t.name}</strong>
                <small>
                  {templateTime(t.start_minute)} — {templateTime(t.end_minute)}
                  {t.end_minute <= t.start_minute ? " · qua đêm" : ""}
                  {t.settings?.active === false ? " · Ngừng hoạt động" : ""}
                </small>
                <small>
                  {t.requirements
                    .map((r) => r.label + " × " + r.headcount)
                    .join(" · ")}
                </small>
                <div className="row-actions">
                  <Button
                    variant="secondary"
                    disabled={t.settings?.active === false}
                    onClick={() => beginShift(t)}
                  >
                    {period ? "Dùng mẫu" : "Tạo tuần và dùng mẫu"}
                  </Button>
                  <button
                    className="icon-button"
                    aria-label={"Sửa mẫu " + t.name}
                    onClick={() => openTemplate(t)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={"Xóa mẫu " + t.name}
                    onClick={() => setDeletingTemplate(t)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="registration-strip panel">
        <div>
          <strong>
            {period?.registration_open
              ? "Đang mở đăng ký"
              : "Đợt đăng ký đã đóng"}
          </strong>
          <p>
            {period
              ? "Hạn đăng ký " +
                date(period.deadline, {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Tạo một tuần làm việc để bắt đầu."}
          </p>
        </div>
        <Badge tone={period?.registration_open ? "green" : ""}>
          {period ? "Theo tuần" : "Chưa có tuần"}
        </Badge>
      </div>
      <section className="panel catalog-list">
        <div className="catalog-list-heading">
          <h2>Danh sách ca làm</h2>
        </div>
        {query.isLoading ? (
          <Loading variant="list" label="Đang tải các ca làm…" />
        ) : query.error ? (
          <ErrorBox error={query.error} />
        ) : (
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Bảng dữ liệu, có thể cuộn ngang để xem đầy đủ"
          >
            <p className="mobile-table-hint">Vuốt ngang để xem đầy đủ bảng →</p>
            <table>
              <thead>
                <tr>
                  <th>Ca làm</th>
                  <th>Ngày</th>
                  <th>Thời gian</th>
                  <th>Nhu cầu theo vị trí</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {!query.data?.length && (
                  <tr>
                    <td colSpan={5} className="sidebar-list-empty">
                      Chưa có ca làm
                    </td>
                  </tr>
                )}
                {query.data?.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.label}</strong>
                      <small>
                        {hours(
                          (new Date(s.end_at).getTime() -
                            new Date(s.start_at).getTime()) /
                            60000,
                        )}{" "}
                        giờ
                      </small>
                    </td>
                    <td>
                      {date(s.start_at, {
                        weekday: "short",
                        day: "2-digit",
                        month: "2-digit",
                      })}
                    </td>
                    <td>
                      {clock(s.start_at)} → {clock(s.end_at)}
                      {dayKey(s.start_at) !== dayKey(s.end_at) && (
                        <small>Kết thúc {date(s.end_at)}</small>
                      )}
                    </td>
                    <td>
                      <div className="skill-tags">
                        {s.requirements.map((r) => (
                          <Badge key={r.id}>
                            {r.label} · {r.headcount} người
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={
                          "Lưu mẫu " + s.label + " " + date(s.start_at)
                        }
                        onClick={() =>
                          openTemplate({
                            name: s.label,
                            start_minute: minuteOf(clock(s.start_at)),
                            end_minute: minuteOf(clock(s.end_at)),
                            requirements: s.requirements.map(
                              ({ label, headcount, skills, position_id }) => ({
                                label,
                                headcount,
                                skills,
                                position_id,
                              }),
                            ),
                          })
                        }
                      >
                        <Plus size={16} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label={"Sửa " + s.label + " " + date(s.start_at)}
                        onClick={() => {
                          setEditingShift(s);
                          setReqs(
                            s.requirements.map((r, key) => ({
                              key,
                              label: r.label,
                              headcount: r.headcount,
                              skills: r.skills,
                              position_id: r.position_id,
                            })),
                          );
                          setAdd(true);
                        }}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label={"Xóa " + s.label + " " + date(s.start_at)}
                        onClick={() => setDeleting(s)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Modal
        open={!!savingTemplate}
        onClose={() => setSavingTemplate(null)}
        title={
          savingTemplate?.id
            ? "Sửa ca làm việc cố định"
            : "Thêm mới ca làm việc"
        }
        description={null}
        className="fixed-shift-modal"
        wide
      >
        {savingTemplate && (
          <Form
            label="Lưu"
            disabled={departments.isPending || departments.isError}
            footer={
              <>
                <Button
                  variant="secondary"
                  className="fixed-shift-list"
                  onClick={() => {
                    setSavingTemplate(null);
                    requestAnimationFrame(() =>
                      document.getElementById("fixed-shift-catalog")?.focus(),
                    );
                  }}
                >
                  Xem danh sách ca
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setSavingTemplate(null)}
                >
                  Quay lại
                </Button>
              </>
            }
            onSubmit={async (f) => {
              const optionalTime = (name: string) => {
                const value = String(f.get(name) ?? "");
                return value ? minuteOf(value) : null;
              };
              const body = {
                name: String(f.get("name")).trim(),
                start_minute: minuteOf(String(f.get("start"))),
                end_minute: minuteOf(String(f.get("end"))),
                requirements: staffingRows,
                settings: {
                  department_id: f.get("department") || null,
                  break_start_minute: optionalTime("break_start"),
                  break_end_minute: optionalTime("break_end"),
                  late_grace_minutes: Number(f.get("late")),
                  early_grace_minutes: Number(f.get("early")),
                  require_checkout: f.has("checkout"),
                  overtime: f.has("overtime"),
                  work_time_mode: f.get("work_time_mode"),
                  sort_order: Number(f.get("sort_order")),
                  active: f.has("active"),
                },
                ...(savingTemplate.id
                  ? { version: savingTemplate.version }
                  : {}),
              };
              await api(
                "/shift-templates" +
                  (savingTemplate.id ? "/" + savingTemplate.id : ""),
                savingTemplate.id ? "PATCH" : "POST",
                body,
              );
              await templates.refetch();
              setSavingTemplate(null);
            }}
          >
            <Field label="Tên ca làm việc">
              <input
                name="name"
                required
                maxLength={80}
                defaultValue={savingTemplate.name}
              />
            </Field>
            <div className="fixed-shift-grid">
              <Field label="Chi nhánh áp dụng">
                <input readOnly value={me.branch.name} />
              </Field>
              <Field label="Bộ phận áp dụng">
                <select
                  key={departments.data ? "ready" : "loading"}
                  name="department"
                  defaultValue={savingTemplate.settings?.department_id ?? ""}
                >
                  <option value="">Tất cả bộ phận</option>
                  {departments.data
                    ?.filter(
                      (department) =>
                        department.active ||
                        department.id ===
                          savingTemplate.settings?.department_id,
                    )
                    .map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                </select>
              </Field>
              {(
                [
                  ["start", "Giờ bắt đầu", savingTemplate.start_minute],
                  ["end", "Giờ kết thúc", savingTemplate.end_minute],
                  [
                    "break_start",
                    "Giờ bắt đầu nghỉ giữa ca",
                    savingTemplate.settings?.break_start_minute,
                  ],
                  [
                    "break_end",
                    "Giờ kết thúc nghỉ giữa ca",
                    savingTemplate.settings?.break_end_minute,
                  ],
                ] as const
              ).map(([name, label, value]) => (
                <Field key={name} label={label}>
                  <CalendarField
                    type="time"
                    name={name}
                    required={name === "start" || name === "end"}
                    defaultValue={value == null ? "" : templateTime(value)}
                  />
                </Field>
              ))}
            </div>
            {staffing}
            {departments.error && (
              <ErrorBox
                error={departments.error}
                retry={() => departments.refetch()}
              />
            )}
            <Field label="Được phép đi muộn (phút)">
              <input
                name="late"
                type="number"
                min={0}
                max={1439}
                required
                defaultValue={savingTemplate.settings?.late_grace_minutes ?? 0}
              />
            </Field>
            <Field label="Được phép về sớm (phút)">
              <input
                name="early"
                type="number"
                min={0}
                max={1439}
                required
                defaultValue={savingTemplate.settings?.early_grace_minutes ?? 0}
              />
            </Field>
            <label className="checkbox">
              <input
                name="checkout"
                type="checkbox"
                role="switch"
                defaultChecked={
                  savingTemplate.settings?.require_checkout ?? true
                }
              />{" "}
              Cần check-out
            </label>
            <label className="checkbox">
              <input
                name="overtime"
                type="checkbox"
                role="switch"
                defaultChecked={savingTemplate.settings?.overtime ?? false}
              />{" "}
              Tăng ca
            </label>
            <Field label="Cách tính giờ làm việc">
              <select
                name="work_time_mode"
                defaultValue={
                  savingTemplate.settings?.work_time_mode ?? "scheduled"
                }
              >
                <option value="scheduled">Theo ca làm việc</option>
                <option value="actual">Theo chấm công thực tế</option>
              </select>
            </Field>
            <Field label="Thứ tự trên lịch làm việc">
              <input
                name="sort_order"
                type="number"
                min={1}
                max={9999}
                required
                defaultValue={savingTemplate.settings?.sort_order ?? 1}
              />
            </Field>
            <label className="checkbox">
              <input
                name="active"
                type="checkbox"
                role="switch"
                defaultChecked={savingTemplate.settings?.active ?? true}
              />{" "}
              Đang hoạt động
            </label>
            <small className="muted">
              Thiết lập lưu trên mẫu ca. Lương dùng giờ công thực đã duyệt.
            </small>
          </Form>
        )}
      </Modal>
      <Modal
        open={!!deletingTemplate}
        onClose={() => setDeletingTemplate(null)}
        title="Xóa mẫu ca"
        description="Các ca đã tạo từ mẫu được giữ nguyên."
      >
        {deletingTemplate && (
          <Form
            label="Xác nhận xóa mẫu"
            onSubmit={async () => {
              await api(
                "/shift-templates/" +
                  deletingTemplate.id +
                  "?version=" +
                  deletingTemplate.version,
                "DELETE",
              );
              await refresh();
              setDeletingTemplate(null);
            }}
          >
            <p>{deletingTemplate.name}</p>
          </Form>
        )}
      </Modal>
      <Modal
        open={newPeriod}
        onClose={() => setNewPeriod(false)}
        title="Tạo tuần làm việc"
        description={
          chosenTemplate
            ? "Sau khi tạo tuần, bạn sẽ chọn ngày làm cho mẫu " +
              chosenTemplate.name +
              "."
            : "Tuần bắt đầu vào thứ Hai. Nhân viên đăng ký trước hạn."
        }
      >
        <Form
          label="Tạo tuần"
          onSubmit={async (f) => {
            const day = String(f.get("start"));
            if (day !== monday(day))
              throw new Error(
                "Tuần cần bắt đầu vào thứ Hai " +
                  monday(day).split("-").reverse().join("/") +
                  ".",
              );
            const start = toISO(day + "T00:00");
            const created = await api<{ id: string }>("/periods", "POST", {
              start_at: start,
              end_at: new Date(
                new Date(start).getTime() + 7 * 86400000,
              ).toISOString(),
              deadline: toISO(String(f.get("deadline"))),
            });
            await refresh();
            selectPeriod?.(created.id);
            setNewPeriod(false);
            if (chosenTemplate) setAdd(true);
          }}
        >
          <Field label="Ngày bắt đầu (thứ Hai)">
            <CalendarField
              type="date"
              name="start"
              required
              defaultValue={
                !period ? monday(dayKey(new Date().toISOString())) : undefined
              }
            />
          </Field>
          <Field label="Hạn đăng ký (giờ Việt Nam)">
            <CalendarField type="datetime-local" name="deadline" required />
          </Field>
        </Form>
      </Modal>
      <Modal
        open={add && !!period}
        onClose={() => setAdd(false)}
        title={editingShift ? "Cập nhật ca làm" : "Thiết lập ca mới"}
        description="Mỗi nhân viên chỉ được phân vào một vị trí trong ca."
        wide
      >
        <Form
          label={editingShift ? "Lưu ca làm" : "Tạo ca làm"}
          onSubmit={async (f) => {
            await api(
              editingShift
                ? "/shifts/" + editingShift.id
                : "/periods/" + period!.id + "/shifts",
              editingShift ? "PATCH" : "POST",
              {
                ...(editingShift ? { version: editingShift.version } : {}),
                label: f.get("label"),
                ...shiftTimes(
                  String(f.get("start")),
                  String(f.get("end")),
                  weekStart,
                ),
                requirements: staffingRows,
              },
            );
            await refresh();
            setAdd(false);
          }}
        >
          <Field label="Tên ca">
            <input
              name="label"
              defaultValue={editingShift?.label || chosenTemplate?.name}
              placeholder="Ca sáng"
              required
              maxLength={80}
            />
          </Field>
          {add && period && (
            <ShiftTimeFields
              week={weekStart}
              initialStart={
                editingShift
                  ? localInput(editingShift.start_at)
                  : chosenTemplate
                    ? templateDay +
                      "T" +
                      templateTime(chosenTemplate.start_minute)
                    : ""
              }
              initialEnd={
                editingShift
                  ? localInput(editingShift.end_at)
                  : chosenTemplate
                    ? templateEndDay +
                      "T" +
                      templateTime(chosenTemplate.end_minute)
                    : ""
              }
            />
          )}
          {staffing}
        </Form>
      </Modal>
      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Xóa ca chưa phân công"
        description="Ca có lịch sử phân công hoặc thuộc tuần công bố sẽ được bảo vệ."
      >
        {deleting && (
          <Form
            label="Xác nhận xóa ca"
            onSubmit={async () => {
              await api(
                "/shifts/" + deleting.id + "?version=" + deleting.version,
                "DELETE",
              );
              await refresh();
              setDeleting(null);
            }}
          >
            <p>
              {deleting.label} · {date(deleting.start_at)} ·{" "}
              {clock(deleting.start_at)}
            </p>
          </Form>
        )}
      </Modal>
      <small className="muted">
        Chính sách hiện tại: tối đa {hours(me.branch.daily_minutes)} giờ/ngày;
        nghỉ giữa ca {hours(me.branch.rest_minutes)} giờ.
      </small>
    </>
  );
}

export function SchedulePage({
  mode = "manual",
}: {
  mode?: "manual" | "review" | "automatic";
}) {
  const { period, me } = useWorkspace();
  return (
    <ScheduleContent
      key={`${me.branch.id}:${period?.id}:${mode}`}
      mode={mode}
    />
  );
}

function ScheduleContent({
  mode,
}: {
  mode: "manual" | "review" | "automatic";
}) {
  const { period, me, refresh } = useWorkspace();
  const operation = useRef(false);
  const [validatedSnapshot, setValidatedSnapshot] = useState("");
  const [showSteps, setShowSteps] = useState(false);
  const [clearing, setClearing] = useState<Schedule | null>(null);
  const [checking, setChecking] = useState(false);
  const employeeSelect = useRef<HTMLSelectElement>(null);
  const [selection, setSelection] = useState<{
      shift: Shift;
      req: Requirement;
      employeeId?: string;
    } | null>(null),
    [error, setError] = useState<unknown>(null),
    [pending, setPending] = useState(false),
    [publishing, setPublishing] = useState<{
      id: string;
      version: number;
      inputRevision: number;
    } | null>(null),
    [optimizing, setOptimizing] = useState(false),
    [validation, setValidation] = useState<Validation | null>(null),
    [rec, setRec] = useState<Recommendation | null>(null),
    [optimization, setOptimization] = useState<{
      id: string;
      draft: Schedule;
    } | null>(null),
    [preview, setPreview] = useState(false);
  const shifts = useQuery({
    queryKey: ["shifts", period?.id],
    queryFn: () => api<Shift[]>("/periods/" + period!.id + "/shifts"),
    enabled: !!period,
  });
  const schedules = useQuery({
    queryKey: ["schedules", period?.id],
    queryFn: () => api<Schedule[]>("/periods/" + period!.id + "/schedules"),
    enabled: !!period,
  });
  const employees = useQuery({
    queryKey: ["employees-all", me.branch.id],
    queryFn: async () => {
      const result = await api<{ items: Employee[]; total: number }>(
        "/employees?page_size=100",
      );
      const items = [...result.items];
      for (let page = 2; items.length < result.total; page++) {
        const next = await api<{ items: Employee[]; total: number }>(
          `/employees?page_size=100&page=${page}`,
        );
        if (!next.items.length)
          throw new Error("Danh sách nhân viên đã thay đổi. Vui lòng tải lại.");
        items.push(...next.items);
      }
      return { items, total: result.total };
    },
  });
  const skills = useQuery({
    queryKey: ["skills"],
    queryFn: () => api<Skill[]>("/skills"),
  });
  const job = useQuery({
    queryKey: ["job", optimization?.id],
    queryFn: () => api<Job>("/optimization-jobs/" + optimization!.id),
    enabled: preview && !!optimization,
    refetchInterval: (q) =>
      ["queued", "running"].includes(q.state.data?.status || "queued")
        ? 1200
        : false,
  });
  const current =
    schedules.data?.find((s) => s.state === "draft") ||
    schedules.data?.find((s) => s.state === "published");
  const draftChanged = Boolean(
    optimization &&
      (current?.id !== optimization.draft.id ||
        current.version !== optimization.draft.version ||
        current.input_revision !== optimization.draft.input_revision ||
        current.state !== "draft"),
  );
  const emptyOptimization =
    job.data?.status === "completed" &&
    job.data.result?.assignments.length === 0 &&
    optimization?.draft.assignments.length === 0;
  const canApplyOptimization =
    !draftChanged &&
    !emptyOptimization &&
    job.data?.status === "completed" &&
    ["OPTIMAL", "FEASIBLE"].includes(job.data.result?.solver_status || "");
  const overrides = current?.staffing_overrides;
  const displayShifts = useMemo(() => {
    const entries = shifts.data ?? [];
    if (!overrides) return entries;
    return entries.map((shift) => ({
      ...shift,
      requirements: shift.requirements.map((req) => ({
        ...req,
        headcount: overrides[req.id] ?? req.headcount,
      })),
    }));
  }, [overrides, shifts.data]);
  const isDraft = current?.state === "draft";
  const canEdit =
    isDraft && mode === "manual" && hasPermission(me, "schedule.write");
  const snapshot = `${current?.id}:${current?.version}:${me.branch.revision}`;
  async function run(fn: () => Promise<unknown>) {
    if (operation.current) return;
    operation.current = true;
    setPending(true);
    setError(null);
    setValidation(null);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError(e);
    } finally {
      setPending(false);
      operation.current = false;
    }
  }
  async function assignEmployee(employee: FormDataEntryValue | null, locked: boolean) {
    if (!canEdit || !selection || !employee) return;
    try {
      await api("/schedules/" + current.id + "/assignments", "POST", {
        version: current.version,
        employee_id: employee,
        requirement_id: selection.req.id,
        locked,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setRec(null);
        await schedules.refetch();
      }
      throw err;
    }
    setSelection((active) =>
      active?.req.id === selection.req.id ? { ...active, employeeId: "" } : active,
    );
    setRec(null);
  }
  function choose(shift: Shift, req: Requirement) {
    setSelection({ shift, req });
    setRec(null);
    setError(null);
  }
  if (!period)
    return (
      <Empty
        title="Chưa có tuần làm việc"
        description="Tạo tuần và ca trong mục Ca làm trước khi phân công."
        action={
          <Link className="button" to="/shifts">
            Tạo tuần và ca
          </Link>
        }
      />
    );
  if (shifts.isLoading || schedules.isLoading || employees.isLoading)
    return <Loading variant="calendar" label="Đang tải lịch tuần…" />;
  if (shifts.error || schedules.error || employees.error)
    return (
      <ErrorBox
        error={shifts.error || schedules.error || employees.error}
        retry={() => refresh()}
      />
    );
  const total =
    displayShifts.reduce(
      (n, s) => n + s.requirements.reduce((t, r) => t + r.headcount, 0),
      0,
    ) || 0;
  const missing =
    displayShifts.reduce(
      (sum, shift) =>
        sum +
        shift.requirements.reduce(
          (count, req) =>
            count +
            Math.max(
              0,
              req.headcount -
                (current?.assignments.filter((a) => a.requirement_id === req.id)
                  .length || 0),
            ),
          0,
        ),
      0,
    ) || 0;
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(new Date(period.start_at).getTime() + i * 86400000).toISOString(),
  );
  const manual = mode === "manual";
  const publishActions = (
    <>
      {mode !== "review" && hasPermission(me, "schedule.optimize") && (
        <Button
          className="schedule-optimize-trigger"
          data-compact-action
          title="Tối ưu lịch"
          aria-label="Tối ưu lịch"
          variant="secondary"
          disabled={pending || !isDraft || !shifts.data?.length}
          onClick={() => setOptimizing(true)}
        >
          <Sparkles size={17} /> <span>Tối ưu lịch</span>
        </Button>
      )}
      {hasPermission(me, "schedule.publish") ? (
        <Button
          disabled={
            pending ||
            !isDraft ||
            !current?.assignments.length ||
            (validatedSnapshot === snapshot && validation?.valid === false)
          }
          title={isDraft && !current?.assignments.length
            ? "Phân công ít nhất một nhân viên để công bố lịch"
            : undefined}
          onClick={() =>
            setPublishing({
              id: current!.id,
              version: current!.version,
              inputRevision: me.branch.revision,
            })
          }
        >
          <Send size={17} /> Công bố lịch
        </Button>
      ) : (
        routeAllowed(me, "/schedule/review") && (
          <Link
            className="button secondary"
            to="/schedule/review"
            aria-label="Chuyển sang duyệt lịch"
          >
            {mode === "automatic" ? "Duyệt lịch" : "Chuyển sang duyệt lịch"}
          </Link>
        )
      )}
    </>
  );
  const createLabel = current ? "Tạo bản điều chỉnh" : "Tạo bản nháp";
  const scheduleActions = (
    <div className="schedule-actions">
      {canEdit && (
        <Button
          variant="secondary"
          data-compact-action
          title="Bỏ gán tất cả nhân viên trong tuần"
          aria-label="Bỏ gán tất cả"
          disabled={pending || !current.assignments.length}
          onClick={() => setClearing(current)}
        >
          <UserMinus size={17} aria-hidden="true" />
          <span>Bỏ gán tất cả</span>
        </Button>
      )}
      {!isDraft && hasPermission(me, "schedule.write") && (
        <Button
          className="schedule-create-draft"
          aria-label={createLabel}
          title={createLabel}
          variant="secondary"
          disabled={pending}
          onClick={() =>
            run(async () => {
              await api("/periods/" + period.id + "/schedules", "POST");
            })
          }
        >
          <Plus size={15} />
          <span>{createLabel}</span>
        </Button>
      )}
      <Button
        variant="secondary"
        className={
          validation?.valid && validatedSnapshot === snapshot
            ? "schedule-check-complete"
            : undefined
        }
        disabled={!current || pending}
        data-compact-action
        title="Kiểm tra"
        aria-label={checking ? "Đang kiểm tra…" : "Kiểm tra"}
        aria-busy={checking}
        onClick={async () => {
          if (!current || operation.current) return;
          setChecking(true);
          try {
            await run(async () => {
              setValidation(
                await api<Validation>(
                  "/schedules/" + current.id + "/validate",
                  "POST",
                ),
              );
              setValidatedSnapshot(snapshot);
            });
          } finally {
            setChecking(false);
          }
        }}
      >
        {checking ? (
          <LoaderCircle size={16} className="spin" aria-hidden="true" />
        ) : (
          <CheckCheck size={16} aria-hidden="true" />
        )}
        <span>{checking ? "Đang kiểm tra…" : "Kiểm tra"}</span>
      </Button>
      {manual && publishActions}
    </div>
  );
  const scheduleFeedback = (
    <>
      {!!error && <ErrorBox error={error} retry={() => refresh()} />}
      {validation && validatedSnapshot !== snapshot && (
        <p role="status">
          Dữ liệu lịch đã thay đổi. Hệ thống sẽ kiểm tra lại khi bạn xác nhận.
        </p>
      )}
      {validation && validatedSnapshot === snapshot && (
        <div
          className={
            validation.valid && !validation.shortage.length
              ? manual
                ? "sr-only"
                : "validation-box success"
              : "validation-box"
          }
          role="status"
        >
          <strong>
            {validation.valid
              ? validation.shortage.length
                ? "Có thể công bố các phân công hiện tại dù còn thiếu người."
                : "Lịch đáp ứng điều kiện công bố."
              : "Lịch cần được hoàn thiện."}
          </strong>
          {(!validation.valid || validation.shortage.length > 0) && (
            <details className="schedule-validation-details">
              <summary>
                {validation.shortage.length
                  ? `Thiếu ${validation.shortage.reduce((sum, item) => sum + item.missing, 0)} vị trí trong ${new Set(validation.shortage.map((item) => item.shift_id)).size} ca · Xem chi tiết`
                  : "Xem chi tiết lỗi kiểm tra"}
              </summary>
              <div className="schedule-validation-list">
                {validation.violations
                  .map((v, i) => (
                    <p key={i}>
                      {v.employee_id && (
                        <strong>
                          {employees.data?.items.find(
                            (employee) => employee.id === v.employee_id,
                          )?.name ?? "Nhân viên"}
                          :{" "}
                        </strong>
                      )}
                      {v.shift_id && (
                        <>
                          {displayShifts.find(
                            (shift) => shift.id === v.shift_id,
                          )?.label ?? "Ca làm"}{" "}
                          ·{" "}
                        </>
                      )}
                      {v.message}
                    </p>
                  ))}
                {validation.shortage.map((item) => {
                  const shift = displayShifts.find(
                    (entry) => entry.id === item.shift_id,
                  );
                  return (
                    <p key={item.requirement_id}>
                      {shift?.label ?? "Ca làm"}
                      {shift &&
                        ` · ${date(shift.start_at)} · ${clock(shift.start_at)}–${clock(shift.end_at)}`}{" "}
                      · {item.label}: thiếu {item.missing} người.
                    </p>
                  );
                })}
              </div>
            </details>
          )}
        </div>
      )}
    </>
  );
  const scheduleSteps = (
    <nav className="branch-card-actions" aria-label="Các bước lập lịch">
      <Link className="text-button" to="/schedule">
        Lịch làm việc
      </Link>
      {routeAllowed(me, "/schedule/automatic") && (
        <Link className="text-button" to="/schedule/automatic">
          Xếp lịch tự động
        </Link>
      )}
      {routeAllowed(me, "/schedule/review") && (
        <Link className="text-button" to="/schedule/review">
          Duyệt lịch làm việc
        </Link>
      )}
    </nav>
  );
  const scheduleStatus = !current
    ? "Chưa có bản lịch"
    : isDraft
      ? "Bản nháp"
      : `Đã công bố · v${current.revision}`;
  const scheduleWeek = (
    <div className="schedule-title">
      <CalendarDays size={22} />
      <strong>
        {date(period.start_at)} — {date(days[6])}
      </strong>
      <Badge tone={isDraft ? "amber" : "green"}>{scheduleStatus}</Badge>
    </div>
  );
  return (
    <div className={`schedule-page schedule-page-${mode}`}>
      {mode === "automatic" && (
        <section className="schedule-management automatic-tools" aria-label="Thao tác lập lịch">
          <div className="automatic-bar">
            <h1>
              <button
                type="button"
                aria-expanded={showSteps}
                aria-controls="automatic-steps"
                onClick={() => setShowSteps(!showSteps)}
              >
                Xếp lịch làm việc tự động <ChevronDown size={16} />
              </button>
            </h1>
            {scheduleWeek}
            <span className="automatic-count">
              {current?.assignments.length || 0}/{total} đã phân công · Thiếu {missing}
            </span>
            <div className="automatic-actions">
              {scheduleActions}
              {publishActions}
            </div>
          </div>
          <div id="automatic-steps" hidden={!showSteps}>
            {scheduleSteps}
            <p>
              OR-Tools tìm phương án hợp lệ. Xem trước và áp dụng vào bản nháp,
              sau đó công bố ngay hoặc chuyển sang duyệt lịch. Giờ hiển thị theo Việt Nam.
            </p>
          </div>
          {scheduleFeedback}
        </section>
      )}
      {mode === "review" && (
        <details
          className="schedule-management is-expanded"
          open
          aria-label="Thao tác lập lịch"
        >
          <summary>Thao tác lịch · {scheduleStatus}</summary>
          <PageHeading
            eyebrow="CÂN BẰNG TỪNG PHÂN CÔNG"
            title="Duyệt lịch làm việc"
            description="Kiểm tra ràng buộc và số người trước khi công bố lịch cho nhân viên."
            action={publishActions}
          />
          {scheduleSteps}
          <p className="muted">
            Có thể công bố ngay khi đã phân công ít nhất một nhân viên.
            Hệ thống tự kiểm tra các phân công khi bạn xác nhận.
          </p>
          <div className="schedule-toolbar">
            {scheduleWeek}
            {scheduleActions}
          </div>
          <div className="schedule-summary">
            <span>
              <i className="dot teal" /> {current?.assignments.length || 0}/
              {total} vị trí đã phân công
            </span>
            <span>
              <i className="dot amber" /> {missing} vị trí cần bổ sung
            </span>
            <span>Giờ hiển thị theo Việt Nam</span>
          </div>
          {scheduleFeedback}
        </details>
      )}
      {manual && me.role === "owner" && <CheckoutPlans period={period.id} />}
      <ScheduleViews
        key={`${me.branch.id}:${period.id}`}
        toolbarActions={manual ? scheduleActions : undefined}
        toolbarFeedback={manual ? scheduleFeedback : undefined}
        shifts={displayShifts}
        employees={employees.data?.items || []}
        schedule={current}
        canAddEmployees={Boolean(canEdit)}
        canCopy={manual && hasPermission(me, "schedule.write")}
        canAddExtra={
          manual &&
          hasPermission(me, "schedule.write") &&
          (isDraft ||
            !schedules.data?.some((item) => item.state === "published"))
        }
        onExtraSaved={async () => {
          setValidation(null);
          setValidatedSnapshot("");
          await Promise.all([refresh(), shifts.refetch(), schedules.refetch()]);
        }}
        onChoose={choose}
        showCaption={mode === "review"}
      />
      {mode === "review" && (
        <div className="schedule-footnote">
          <LockKeyhole size={16} />
          <p>
            Lịch công bố được lưu theo phiên bản. Mọi điều chỉnh cần bản nháp
            mới và kiểm tra lại trước khi công bố.
          </p>
        </div>
      )}
      <Modal
        open={!!selection}
        onClose={() => setSelection(null)}
        title={
          selection
            ? selection.shift.label + " · " + selection.req.label
            : "Chi tiết ca"
        }
        description={
          selection
            ? date(selection.shift.start_at) +
              " · " +
              clock(selection.shift.start_at) +
              " — " +
              clock(selection.shift.end_at)
            : ""
        }
        wide
      >
        {selection && (
          <>
            <div className="detail-info">
              <Badge>{selection.req.headcount} vị trí</Badge>
              {Object.entries(selection.req.skills).map(([id, level]) => (
                <Badge key={id}>
                  {skills.data?.find((s) => s.id === id)?.name} ≥ {level}
                </Badge>
              ))}
            </div>
            <h3>Đã phân công</h3>
            {current?.assignments
              .filter((a) => a.requirement_id === selection.req.id)
              .map((a) => (
                <div className="candidate-row" key={a.id}>
                  <Avatar
                    name={
                      employees.data?.items.find((e) => e.id === a.employee_id)
                        ?.name || "?"
                    }
                  />
                  <div>
                    <strong>
                      {
                        employees.data?.items.find(
                          (e) => e.id === a.employee_id,
                        )?.name
                      }
                    </strong>
                    <small>
                      {a.locked
                        ? "Giữ cố định khi tối ưu"
                        : "Có thể sắp xếp lại"}
                    </small>
                  </div>
                  {canEdit && (
                    <Button
                      variant="secondary"
                      disabled={pending}
                      onClick={() =>
                        run(async () => {
                          await api(
                            "/schedules/" +
                              current.id +
                              "/assignments/" +
                              a.id +
                              "?version=" +
                              current.version,
                            "DELETE",
                          );
                          setRec(null);
                        })
                      }
                    >
                      <X size={15} /> Bỏ gán
                    </Button>
                  )}
                </div>
              ))}
            {!current?.assignments.some(
              (a) => a.requirement_id === selection.req.id,
            ) && <p className="muted">Vị trí này chưa có nhân viên.</p>}
            {canEdit && (
              <>
                <div className="section-heading">
                  <div>
                    <h3>Nhân viên phù hợp với ca</h3>
                    <p>
                      Gợi ý theo thời gian rảnh, kỹ năng và số giờ đã phân công.
                      Bạn kiểm tra và quyết định phân công.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    disabled={pending}
                    onClick={() =>
                      run(async () => {
                        setRec(
                          await api<Recommendation>(
                            "/recommendations",
                            "POST",
                            {
                              schedule_id: current.id,
                              requirement_id: selection.req.id,
                            },
                          ),
                        );
                      })
                    }
                  >
                    <Sparkles size={15} /> Gợi ý nhân viên
                  </Button>
                </div>
                {rec && (
                  <>
                    <div className="ai-note">
                      <Sparkles size={17} />
                      <span>{rec.message}</span>
                      <Badge tone={rec.mode === "online" ? "green" : "amber"}>
                        {rec.mode === "online"
                          ? "AI trực tuyến"
                          : "Theo quy tắc"}
                      </Badge>
                    </div>
                    {rec.candidates.map((c) => (
                      <button
                        type="button"
                        className="candidate-row candidate-choice"
                        key={c.candidate_id}
                        aria-label={`Chọn ${c.name}`}
                        aria-pressed={selection.employeeId === c.candidate_id}
                        disabled={pending}
                        onClick={() => {
                          setSelection({ ...selection, employeeId: c.candidate_id });
                          employeeSelect.current?.focus({ preventScroll: true });
                          employeeSelect.current?.scrollIntoView({ block: "center" });
                        }}
                      >
                        <Avatar name={c.name} />
                        <span className="candidate-info">
                          <strong>{c.name}</strong>
                          <small>{c.explanation}</small>
                          <span className="candidate-score">
                            {hours(c.allocated_minutes)} giờ ở bản nháp · Điểm
                            quy tắc {c.rule_score}
                          </span>
                        </span>
                        <span className="candidate-action">
                          {selection.employeeId === c.candidate_id ? "Đã chọn" : "Chọn"}
                        </span>
                      </button>
                    ))}
                    {!rec.candidates.length && (
                      <Empty
                        title="Chưa có ứng viên hợp lệ"
                        description="Kiểm tra kỹ năng, khoảng rảnh, giờ và thời gian nghỉ."
                      />
                    )}
                  </>
                )}
                <Form
                  label="Phân công thủ công"
                  onSubmit={async (f) => {
                    await assignEmployee(f.get("employee"), f.get("locked") === "on");
                    await refresh();
                  }}
                >
                  <div className="field">
                    <select
                      ref={employeeSelect}
                      aria-label="Chọn nhân viên"
                      name="employee"
                      required
                      value={selection.employeeId ?? ""}
                      onChange={(event) =>
                        setSelection({ ...selection, employeeId: event.target.value })
                      }
                    >
                      <option value="">Chọn nhân viên</option>
                      {employees.data?.items
                        .filter((e) => e.active)
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name} · {e.code}
                          </option>
                        ))}
                    </select>
                  </div>
                  <label className="checkbox">
                    <input type="checkbox" name="locked" /> Giữ phân công cố
                    định khi tối ưu
                  </label>
                </Form>
              </>
            )}
            {!!error && <ErrorBox error={error} />}
          </>
        )}
      </Modal>
      {clearing && (
        <Modal
          open
          title="Bỏ gán tất cả nhân viên?"
          onClose={() => {
            if (!pending) setClearing(null);
          }}
        >
          <Form
            label="Xác nhận bỏ gán"
            pendingLabel="Đang bỏ gán…"
            disabled={
              pending ||
              !canEdit ||
              clearing.id !== current?.id ||
              clearing.version !== current.version
            }
            footer={
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => setClearing(null)}
              >
                Hủy
              </Button>
            }
            onSubmit={async () => {
              if (operation.current) return;
              operation.current = true;
              setPending(true);
              try {
                await api(
                  `/schedules/${clearing.id}/assignments?version=${clearing.version}`,
                  "DELETE",
                );
                setClearing(null);
                setError(null);
                setValidation(null);
                setValidatedSnapshot("");
                setSelection(null);
                setRec(null);
              } finally {
                operation.current = false;
                setPending(false);
                await refresh();
              }
            }}
          >
            <strong>
              {me.branch.name} · {date(period.start_at)} –{" "}
              {date(days[6], {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </strong>
            <p>
              Gỡ <strong>{clearing.assignments.length} lượt phân công</strong>{" "}
              của{" "}
              <strong>
                {new Set(clearing.assignments.map((a) => a.employee_id)).size}{" "}
                nhân viên
              </strong>{" "}
              trong bản nháp cả tuần, kể cả phân công cố định và những người
              đang bị bộ lọc ẩn.
            </p>
            <p>
              Khung ca, số lượng cần và lịch đã công bố vẫn được giữ nguyên.
            </p>
            {(!canEdit ||
              clearing.id !== current?.id ||
              clearing.version !== current.version) && (
              <p role="alert">
                Lịch đã thay đổi. Hãy đóng và kiểm tra lại bản nháp.
              </p>
            )}
          </Form>
        </Modal>
      )}
      <Modal
        open={!!publishing}
        onClose={() => setPublishing(null)}
        title="Công bố lịch cho đội ngũ"
        description="Nhân viên sẽ nhận thông báo. Bản công bố được giữ nguyên trong lịch sử."
      >
        <Form
          label="Xác nhận công bố"
          disabled={
            !publishing ||
            publishing.id !== current?.id ||
            publishing.version !== current?.version ||
            publishing.inputRevision !== me.branch.revision
          }
          onSubmit={async () => {
            try {
              await api("/schedules/" + publishing!.id + "/publish", "POST", {
                version: publishing!.version,
                input_revision: publishing!.inputRevision,
              });
            } catch (err) {
              if (err instanceof ApiError && err.status === 409) await refresh();
              throw err;
            }
            setValidation(null);
            await refresh();
            setPublishing(null);
          }}
        >
          <p>
            {current?.assignments.length} lượt phân công trong{" "}
            {new Set(current?.assignments.map((a) => a.shift_id)).size} ca.
            Hệ thống sẽ kiểm tra lại từng phân công.
          </p>
          {missing > 0 && (
            <p role="status" className="validation-box">
              Còn thiếu {missing} vị trí. Chỉ nhân viên đã được phân ca mới nhận lịch.
              Bạn có thể bổ sung người bằng bản điều chỉnh khi tuần còn mở xếp lịch.
            </p>
          )}
          {publishing &&
            (publishing.id !== current?.id ||
              publishing.version !== current.version ||
              publishing.inputRevision !== me.branch.revision) && (
              <p role="alert">
                Lịch đã thay đổi. Hãy đóng và kiểm tra lại trước khi công bố.
              </p>
            )}
        </Form>
      </Modal>
      <Modal
        open={optimizing}
        onClose={() => setOptimizing(false)}
        title="Tối ưu lịch"
        description={null}
        className="schedule-optimize-modal"
      >
        <Form
          label="Tìm phương án"
          onSubmit={async (f) => {
            const draft = current;
            if (draft?.state !== "draft")
              throw new Error("Hãy mở bản nháp để tối ưu.");
            const r = await api<{ id: string }>(
              "/schedules/" + draft.id + "/optimization-jobs",
              "POST",
              {
                version: draft.version,
                diagnostic: f.get("require_full") !== "on",
              },
            );
            setOptimization({ id: r.id, draft });
            setPreview(true);
            setOptimizing(false);
          }}
        >
          <div className="schedule-optimize-facts">
            <span>{shifts.data?.length ?? 0} ca</span>
            <span>{missing} vị trí thiếu</span>
            <span>
              {employees.data?.items.filter((employee) => employee.active)
                .length ?? 0}{" "}
              nhân viên
            </span>
          </div>
          <p className="optimization-help">
            Ưu tiên ca thiếu người, sau đó cân bằng giờ theo mục tiêu tuần. Xem
            trước thay đổi trước khi áp dụng.
          </p>
          <label className="checkbox schedule-optimize-option">
            <input type="checkbox" name="require_full" /> Chỉ nhận lịch đủ người
          </label>
        </Form>
      </Modal>
      <Modal
        open={preview}
        onClose={() => setPreview(false)}
        title="Phương án xếp lịch"
        description={null}
        className="schedule-optimize-modal"
        wide
      >
        {job.error ? (
          <ErrorBox error={job.error} retry={() => job.refetch()} />
        ) : job.isLoading ||
          ["queued", "running"].includes(job.data?.status || "queued") ? (
          <Loading variant="report" label="Đang tìm phương án xếp lịch…" />
        ) : (
          job.data && (
            <>
              {(draftChanged || job.data.status === "stale") && (
                <ErrorBox
                  error={
                    new Error(
                      "Bản nháp hoặc dữ liệu xếp lịch đã thay đổi. Hãy chạy tối ưu lại.",
                    )
                  }
                />
              )}
              <OptimizationReview
                result={job.data.result}
                before={optimization?.draft.assignments ?? []}
                employees={employees.data?.items ?? []}
                shifts={shifts.data ?? []}
              />
              {job.data.result?.message && <p>{job.data.result.message}</p>}
              {emptyOptimization && (
                <div className="validation-box" role="status">
                  <strong>Chưa xếp được nhân viên vào ca</strong>
                  <p>
                    Kiểm tra giờ rảnh đã lưu có phủ trọn ca, đúng kỹ năng và
                    chức vụ. Sau khi bổ sung thông tin, chạy tối ưu lại.
                  </p>
                  <Link to="/schedule/review">Xem đăng ký làm việc</Link>
                </div>
              )}
              {!emptyOptimization &&
                !canApplyOptimization &&
                !draftChanged &&
                job.data.status !== "stale" && (
                  <p role="status" className="optimization-help">
                    Chưa có phương án áp dụng. Xem ca còn thiếu và đối chiếu giờ
                    rảnh bên dưới nếu có dữ liệu.
                  </p>
                )}
              {!emptyOptimization && (
                <Form
                  label="Áp dụng vào bản nháp"
                  disabled={!canApplyOptimization}
                  onSubmit={async () => {
                    if (!optimization || !canApplyOptimization) {
                      throw new Error(
                        "Hãy chạy tối ưu lại trên bản nháp hiện tại.",
                      );
                    }
                    await api(
                      "/optimization-jobs/" + optimization.id + "/apply",
                      "POST",
                      {
                        version: optimization.draft.version,
                      },
                    );
                    await refresh();
                    setValidation(null);
                    setPreview(false);
                  }}
                >
                  <p className="optimization-help">
                    Áp dụng chỉ cập nhật bản nháp.
                  </p>
                  <input type="hidden" />
                </Form>
              )}
            </>
          )
        )}
      </Modal>
    </div>
  );
}

function OptimizationReview({
  result,
  before,
  employees,
  shifts,
}: {
  result: Job["result"];
  before: Assignment[];
  employees: Employee[];
  shifts: Shift[];
}) {
  if (!result) return null;
  const employeeNames = new Map(
    employees.map((employee) => [employee.id, employee.name]),
  );
  const shiftById = new Map(shifts.map((shift) => [shift.id, shift]));
  const shiftName = (id: string) => {
    const shift = shiftById.get(id);
    return shift
      ? `${shift.label} · ${date(shift.start_at)} · ${clock(shift.start_at)}–${clock(shift.end_at)}`
      : "Ca làm";
  };
  const hasProposal = ["OPTIMAL", "FEASIBLE"].includes(result.solver_status);
  const groups = new Map<
    string,
    {
      shiftId: string;
      requirementId: string;
      current: Set<string>;
      proposed: Set<string>;
    }
  >();
  if (hasProposal) {
    for (const [side, assignments] of [
      ["current", before],
      ["proposed", result.assignments],
    ] as const) {
      for (const assignment of assignments) {
        const key = `${assignment.shift_id}:${assignment.requirement_id}`;
        const group = groups.get(key) ?? {
          shiftId: assignment.shift_id,
          requirementId: assignment.requirement_id,
          current: new Set<string>(),
          proposed: new Set<string>(),
        };
        group[side].add(assignment.employee_id);
        groups.set(key, group);
      }
    }
  }
  const changes = [...groups.values()]
    .map((group) => ({
      ...group,
      added: [...group.proposed].filter((id) => !group.current.has(id)),
      removed: [...group.current].filter((id) => !group.proposed.has(id)),
    }))
    .filter((group) => group.added.length || group.removed.length)
    .sort((left, right) =>
      (shiftById.get(left.shiftId)?.start_at ?? "").localeCompare(
        shiftById.get(right.shiftId)?.start_at ?? "",
      ),
    );
  const shortageBefore = result.current_shortage?.reduce(
    (sum, row) => sum + row.missing,
    0,
  );
  const shortageAfter = result.validation?.shortage.reduce(
    (sum, row) => sum + row.missing,
    0,
  );
  const name = (id: string) => employeeNames.get(id) || "Nhân viên";
  return (
    <div className="schedule-optimize-review">
      {hasProposal && (
        <>
          <div className="optimization-summary">
            <div>
              <span>Ca thay đổi</span>
              <strong>
                {new Set(changes.map((group) => group.shiftId)).size}
              </strong>
            </div>
            <div>
              <span>Vị trí thiếu</span>
              <strong>
                {shortageBefore ?? "—"}{" "}
                <ArrowRight aria-hidden="true" size={16} />{" "}
                {shortageAfter ?? "—"}
              </strong>
            </div>
            <div>
              <span>Phân công đề xuất</span>
              <strong>{result.assignments.length}</strong>
            </div>
          </div>
          <h3>Thay đổi nhân viên theo ca</h3>
          {changes.length ? (
            <div className="optimization-changes">
              {changes.map((group) => (
                <article key={`${group.shiftId}:${group.requirementId}`}>
                  <header>
                    <strong>{shiftName(group.shiftId)}</strong>
                    <span>
                      {shiftById
                        .get(group.shiftId)
                        ?.requirements.find(
                          (req) => req.id === group.requirementId,
                        )?.label ?? "Vị trí làm việc"}
                    </span>
                  </header>
                  <div className="optimization-comparison">
                    <div>
                      <small>Bản nháp</small>
                      {[...group.current].map((id) => (
                        <span
                          key={id}
                          className={
                            group.removed.includes(id)
                              ? "optimization-removed"
                              : undefined
                          }
                        >
                          {name(id)}
                          {group.removed.includes(id) && " · Bỏ khỏi vị trí"}
                        </span>
                      ))}
                      {!group.current.size && <span>Chưa có người</span>}
                    </div>
                    <ArrowRight aria-hidden="true" size={17} />
                    <div>
                      <small>Đề xuất</small>
                      {[...group.proposed].map((id) => (
                        <span
                          key={id}
                          className={
                            group.added.includes(id)
                              ? "optimization-added"
                              : undefined
                          }
                        >
                          {name(id)}
                          {group.added.includes(id) && " · Thêm vào vị trí"}
                        </span>
                      ))}
                      {!group.proposed.size && <span>Chưa có người</span>}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="optimization-help">
              {result.assignments.length
                ? "Phương án giữ nguyên nhân viên trong từng ca."
                : "Không có phân công trong phương án."}
            </p>
          )}
        </>
      )}
      {!!(
        result.current_shortage?.length || result.validation?.shortage.length
      ) && (
        <details>
          <summary>Ca thiếu người</summary>
          {[
            { label: "Bản nháp", rows: result.current_shortage },
            { label: "Phương án", rows: result.validation?.shortage },
          ].map(
            ({ label, rows }) =>
              rows && (
                <section key={label}>
                  <strong>{label}</strong>
                  {rows.length ? (
                    <ul>
                      {rows.map((row) => (
                        <li key={row.requirement_id}>
                          {shiftName(row.shift_id)} · {row.label} · Thiếu{" "}
                          {row.missing}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Đủ người</p>
                  )}
                </section>
              ),
          )}
        </details>
      )}
      {!!result.employee_hours?.length && (
        <details>
          <summary>Đối chiếu giờ nhân viên</summary>
          <div
            className="schedule-optimize-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Đối chiếu giờ nhân viên"
          >
            <table>
              <thead>
                <tr>
                  <th>Nhân viên</th>
                  <th>Mục tiêu</th>
                  <th>Đăng ký rảnh</th>
                  <th>Bản nháp</th>
                  <th>Đề xuất</th>
                </tr>
              </thead>
              <tbody>
                {[...result.employee_hours]
                  .sort(
                    (left, right) =>
                      Math.max(
                        0,
                        right.target_minutes - right.current_minutes,
                      ) -
                      Math.max(0, left.target_minutes - left.current_minutes),
                  )
                  .map((row) => {
                    const missingRegistration = Math.max(
                      0,
                      row.target_minutes - row.registered_minutes,
                    );
                    const missingAssignment = Math.max(
                      0,
                      row.target_minutes - row.current_minutes,
                    );
                    const remaining =
                      row.proposed_minutes === null
                        ? null
                        : Math.max(
                            0,
                            row.target_minutes - row.proposed_minutes,
                          );
                    const delta =
                      row.proposed_minutes === null
                        ? 0
                        : row.proposed_minutes - row.current_minutes;
                    return (
                      <tr key={row.employee_id}>
                        <th scope="row">
                          {employeeNames.get(row.employee_id) || "Nhân viên"}
                        </th>
                        <td data-label="Mục tiêu">
                          {hours(row.target_minutes)}h
                        </td>
                        <td data-label="Đăng ký rảnh">
                          {hours(row.registered_minutes)}h{" "}
                          <small>
                            {missingRegistration
                              ? `Thiếu ${hours(missingRegistration)}h`
                              : "Đủ"}
                          </small>
                        </td>
                        <td data-label="Bản nháp">
                          {hours(row.current_minutes)}h{" "}
                          <small>
                            {missingAssignment
                              ? `Ưu tiên · thiếu ${hours(missingAssignment)}h`
                              : "Cân nhắc"}
                          </small>
                        </td>
                        <td data-label="Đề xuất">
                          {row.proposed_minutes === null
                            ? "—"
                            : `${hours(row.proposed_minutes)}h`}{" "}
                          {delta !== 0 && (
                            <small
                              className={
                                delta > 0
                                  ? "optimization-added"
                                  : "optimization-removed"
                              }
                            >
                              {delta > 0 ? "+" : "−"}
                              {hours(Math.abs(delta))}h
                            </small>
                          )}
                          {remaining ? (
                            <small>Còn thiếu {hours(remaining)}h</small>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {!!result.assignments?.length && (
        <details>
          <summary>Phân công đề xuất</summary>
          <div className="preview-list">
            {result.assignments.map((assignment) => (
              <div
                key={`${assignment.employee_id}:${assignment.requirement_id}`}
              >
                <span>
                  {employeeNames.get(assignment.employee_id) || "Nhân viên"}
                </span>
                <small>{shiftName(assignment.shift_id)}</small>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
