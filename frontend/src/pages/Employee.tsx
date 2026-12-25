import { notifySwapChange } from "../useSwapUpdates";
import { EmployeeBackButton } from "../EmployeeBackButton";
import type { AttendanceDeviceStatus } from "../AttendanceDevice";
import { addDay, monday } from "./weekly-dates";
import { DayRequestDialog } from "../ShiftRequests";
import { useDayRequests } from "../useDayRequests";
import { ShiftWeekCalendar } from "../ShiftWeekCalendar";
import { LeaveRequestForm } from "../LeaveRequestForm";
import { WorkflowBadge } from "../ApprovalWorkflows";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Lightbulb,
  Bug,
  Facebook,
  Headphones,
  Home,
  ArrowRight,
  ArrowLeftRight,
  Check,
  X,
} from "lucide-react";
import { api, ApiError } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";
import type { Shift, OwnShift, SwapOption, Swap, SharedShift } from "../types";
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
import { date, clock, dayKey } from "../time";
import { Link } from "react-router-dom";

export function AvailabilityPage() {
  const { period, me, refresh } = useWorkspace();
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const shifts = useQuery({
    queryKey: ["shifts", period?.id],
    queryFn: () => api<Shift[]>("/periods/" + period!.id + "/shifts"),
    enabled: !!period,
  });
  const regs = useQuery({
    queryKey: ["registrations", period?.id],
    queryFn: () =>
      api<string[]>("/periods/" + period!.id + "/registrations/me"),
    enabled: !!period && !!me.employee_id,
  });
  if (!me.employee_id)
    return (
      <Empty
        title="Cần hồ sơ nhân viên tại cơ sở này"
        description="QR đăng ký dành cho nhân viên thuộc cơ sở. Tài khoản quản lý có thể cấp QR trong Hồ sơ & cài đặt."
      />
    );
  if (!period)
    return (
      <Empty
        title="Chưa có đợt đăng ký"
        description="Quản lý sẽ thông báo khi mở tuần làm việc mới."
      />
    );
  if (shifts.isLoading || regs.isLoading)
    return <Loading variant="calendar" label="Đang tải thời gian đăng ký…" />;
  if (shifts.error || regs.error)
    return (
      <ErrorBox error={shifts.error || regs.error} retry={() => refresh()} />
    );
  return (
    <>
      <PageHeading
        eyebrow="NHỊP LÀM VIỆC CỦA BẠN"
        title="Đăng ký ca."
        description="Chọn đúng ca do chủ cơ sở đăng. Đăng ký được lưu để quản lý xem và phân công."
        action={
          <Badge tone={period.registration_open ? "green" : "amber"}>
            {period.registration_open ? "Đang mở đăng ký" : "Đã đóng đăng ký"}
          </Badge>
        }
      />
      <section
        className="panel padded"
        aria-label="Xin nghỉ và theo dõi phê duyệt"
      >
        <h2>Đơn xin nghỉ</h2>
        <p>
          Gửi giải trình khi cần nghỉ dài hạn hoặc vượt hạn mức nghỉ thông
          thường.
        </p>
        <LeaveRequestForm key={me.branch.id} />
      </section>
      <div className="registration-strip">
        <div>
          <strong>Tuần {date(period.start_at)}</strong>
          <p>
            Hạn đăng ký:{" "}
            {date(period.deadline, {
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            })}
            . Đăng ký ca chưa phải là phân công chính thức.
          </p>
        </div>
        <CalendarDays size={24} />
      </div>
      <div>
        <section className="panel padded">
          <div className="section-heading">
            <div>
              <h2>Ca mở đăng ký</h2>
              <p>
                Giờ bắt đầu và kết thúc theo ca của cơ sở; bạn không cần nhập
                giờ riêng.
              </p>
            </div>
          </div>
          {!!actionError && <ErrorBox error={actionError} />}
          <div className="registration-list">
            {shifts.data?.map((s) => {
              const registered = regs.data?.includes(s.id);
              return (
                <div className="registration-card" key={s.id}>
                  <div>
                    <Badge>
                      {date(s.start_at, {
                        weekday: "short",
                        day: "2-digit",
                        month: "2-digit",
                      })}
                    </Badge>
                    <strong>{s.label}</strong>
                    <small>
                      {clock(s.start_at)} — {clock(s.end_at)}
                      {dayKey(s.start_at) !== dayKey(s.end_at)
                        ? ` · kết thúc ${date(s.end_at)}`
                        : ""}
                    </small>
                  </div>
                  <Button
                    variant={registered ? "secondary" : ""}
                    disabled={!period.registration_open || busy}
                    onClick={async () => {
                      setBusy(true);
                      setActionError(null);
                      try {
                        await api(
                          "/shifts/" + s.id + "/registrations/me",
                          registered ? "DELETE" : "POST",
                        );
                        await refresh();
                      } catch (e) {
                        setActionError(e);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {registered ? (
                      <>
                        <Check size={15} /> Đã đăng ký
                      </>
                    ) : (
                      "Đăng ký"
                    )}
                  </Button>
                </div>
              );
            })}
            {!shifts.data?.length && <Empty title="Chưa có ca mở đăng ký" />}
          </div>
        </section>
      </div>
    </>
  );
}

const employeeGuideTopics = [
  {
    title: "Tổng quan nhân viên",
    purpose: "Xem ca gần nhất, thông báo và lối tắt hằng ngày.",
    to: "/employee",
  },
  {
    title: "Lịch làm việc",
    purpose: "Xem lịch đã công bố, đồng nghiệp cùng ca và gửi đề nghị đổi ca.",
    to: "/my-schedule",
  },
  {
    title: "Chấm công",
    purpose: "Thực hiện vào/ra ca theo phương thức chi nhánh đã cấu hình.",
    to: "/attendance",
  },
  {
    title: "Công việc",
    purpose: "Mở tiện ích và theo dõi checklist được giao.",
    to: "/employee/work",
  },
  {
    title: "Yêu cầu cá nhân",
    purpose: "Gửi góp ý, đề nghị đối soát hoặc yêu cầu hỗ trợ theo biểu mẫu.",
    to: "/employee/requests",
  },
  {
    title: "Tin nhắn",
    purpose: "Trao đổi với đội ngũ trong phạm vi tài khoản của bạn.",
    to: "/employee/messages",
  },
  {
    title: "Bảng công",
    purpose: "Theo dõi các phiên chấm công và yêu cầu điều chỉnh của mình.",
    to: "/employee/history",
  },
  {
    title: "Thu nhập",
    purpose: "Xem thông tin thu nhập cá nhân được công bố.",
    to: "/employee/pay",
  },
  {
    title: "Tài khoản",
    purpose: "Quản lý thông tin cá nhân và bảo mật đăng nhập.",
    to: "/employee/account",
  },
];

export function MySchedulePage() {
  const { periods, me } = useWorkspace();
  const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date().toISOString()));
  const weekStart = monday(selectedDay);
  const period = periods?.find((p) => dayKey(p.start_at) === weekStart);
  const [person, setPerson] = useState<{
    shift: OwnShift;
    employee_id: string;
    name: string;
    sharedOnly?: boolean;
  } | null>(null);
  const [recipient, setRecipient] = useState<{
    employee_id: string;
    name: string;
  } | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const sentSwap = useQuery({
    queryKey: ["swaps", me.branch.id, 1],
    queryFn: () => api<Swap[]>("/swap-requests?page=1&page_size=30"),
    enabled: !!sent,
    staleTime: 0,
    select: (rows) => rows.find((row) => row.id === sent),
  });
  const [view, setView] = useState<"personal" | "shared">("personal");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [supportOpen, setSupportOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftDepartment, setDraftDepartment] = useState("");
  const [draftEmployee, setDraftEmployee] = useState("");
  useEffect(() => {
    setPerson(null);
    setSource(null);
    setRecipient(null);
    setSent(null);
  }, [period?.id]);
  const [source, setSource] = useState<OwnShift | null>(null);
  const query = useQuery({
    queryKey: ["my-schedule", me.branch.id, period?.id],
    enabled: !!period && view === "personal",
    refetchOnWindowFocus: "always",
    refetchInterval: 15000,
    queryFn: () =>
      api<OwnShift[]>("/me/schedule?pid=" + period!.id),
  });
  const attendance = useQuery({
    queryKey: ["attendance-device-status", me.branch.id],
    queryFn: () => api<AttendanceDeviceStatus>("/attendance-device/status"),
    enabled: !!me.employee_id && view === "personal",
    refetchInterval: 10000,
    refetchOnWindowFocus: "always",
  });
  const options = useQuery({
    queryKey: ["swap-options", period?.id],
    queryFn: () =>
      api<SwapOption[]>("/periods/" + period!.id + "/swap-options"),
    enabled: !!period && !!source,
  });
  const shared = useQuery({
    queryKey: ["my-schedule-shared", me.branch.id, period?.id],
    refetchOnWindowFocus: "always",
    refetchInterval: 15000,
    queryFn: async () => {
      return api<SharedShift[]>("/me/schedule/shared?pid=" + period!.id);
    },
    enabled: !!period && view === "shared",
  });
  const calendar = view === "shared" ? shared : query;
  const canRequest = view === "personal" && me.role === "employee" && !!me.employee_id;
  const requests = useDayRequests(weekStart, canRequest);
  const [requestDay, setRequestDay] = useState("");
  const [receipt, setReceipt] = useState("");
  return (
    <>
      <PageHeading
        eyebrow="LỊCH ĐÃ ĐƯỢC CÔNG BỐ"
        title="Một tuần của bạn."
        description="Những ca làm chính thức và thông tin cần cho ngày tiếp theo."
      />
      <div className="mobile-schedule-header" data-view={view}>
        <EmployeeBackButton
          className="mobile-schedule-back"
          onBack={view === "shared" ? () => setView("personal") : undefined}
        />
        <strong>
          {view === "personal"
            ? "Lịch làm việc cá nhân"
            : "Lịch làm việc chung"}
        </strong>
        {view === "personal" && (
          <button
            type="button"
            aria-label="Lịch làm việc chung"
            onClick={() => setView("shared")}
          >
            <CalendarRange />
          </button>
        )}
        <div>
          <button
            aria-label="Liên hệ hỗ trợ"
            onClick={() => {
              setShowGuide(false);
              setSupportOpen(true);
            }}
          >
            <Headphones />
          </button>
          <a aria-label="Về trang chủ" href="/employee">
            <Home />
          </a>
        </div>
      </div>
      <Modal
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        title={showGuide ? "Câu hỏi thường gặp" : "Bạn cần hỗ trợ?"}
        description={null}
        className="schedule-bottom-sheet schedule-guide-sheet"
      >
        <div className="schedule-support-options">
          {!showGuide && (
            <>
              <button
                className="schedule-help-row"
                type="button"
                onClick={() => setShowGuide(true)}
              >
                <CircleHelp />
                <div>
                  <strong>Câu hỏi thường gặp</strong>
                  <span>Hướng dẫn sử dụng các tính năng</span>
                </div>
                <b aria-hidden="true">›</b>
              </button>
              {(
                [
                  [
                    Lightbulb,
                    "Đóng góp ý kiến",
                    "Đề xuất cải thiện tính năng",
                    "/employee/messages?feedback=idea",
                  ],
                  [
                    Bug,
                    "Báo lỗi",
                    "Báo lỗi bạn gặp khi dùng ứng dụng",
                    "/employee/messages?feedback=bug",
                  ],
                  [
                    Headphones,
                    "Liên hệ hỗ trợ",
                    "Gửi yêu cầu đến cơ sở",
                    "/employee/requests?create=feedback",
                  ],
                ] as const
              ).map(([Icon, label, detail, path]) => (
                <Link
                  key={path}
                  className="schedule-help-row"
                  to={path}
                  onClick={() => setSupportOpen(false)}
                >
                  <Icon />
                  <div>
                    <strong>{label}</strong>
                    <span>{detail}</span>
                  </div>
                  <b aria-hidden="true">›</b>
                </Link>
              ))}
              <div className="schedule-help-row">
                <Facebook />
                <div>
                  <strong>Facebook</strong>
                  <span>Chưa có nhóm KHub được cấu hình</span>
                </div>
              </div>
            </>
          )}
          {showGuide &&
            employeeGuideTopics.map((topic) => (
              <Link
                key={topic.to}
                to={topic.to}
                onClick={() => setSupportOpen(false)}
              >
                <strong>{topic.title}</strong>
                <span>{topic.purpose}</span>
                <b aria-hidden="true">›</b>
              </Link>
            ))}
        </div>
      </Modal>
      {view === "personal" && attendance.data?.open_session?.planned_end && (
        <p role="status">Ca đang làm · Được về lúc {clock(attendance.data.open_session.planned_end)} ngày {date(attendance.data.open_session.planned_end)}. Lịch bên dưới giữ giờ đã công bố.</p>
      )}
      <nav className="personal-date-nav" aria-label="Chọn ngày xem lịch">
        <button type="button" aria-label="Tuần trước" onClick={() => setSelectedDay(addDay(selectedDay, -7))}>
          <ChevronLeft size={18} />
        </button>
        <input
          type="date"
          aria-label="Ngày xem lịch"
          value={selectedDay}
          min="1900-01-01"
          max="2100-12-31"
          onChange={(event) => {
            if (event.target.value && event.target.validity.valid) setSelectedDay(event.target.value);
          }}
        />
        <button type="button" aria-label="Tuần sau" onClick={() => setSelectedDay(addDay(selectedDay, 7))}>
          <ChevronRight size={18} />
        </button>
        <button type="button" onClick={() => setSelectedDay(dayKey(new Date().toISOString()))}>
          Hôm nay
        </button>
      </nav>
      {canRequest && requests.error && <ErrorBox error={requests.error} retry={() => requests.refetch()} />}
      {canRequest && receipt && <p role="status">{receipt}</p>}
      {canRequest && requestDay && (
        <DayRequestDialog
          day={requestDay}
          pid={periods?.find((p) => dayKey(p.start_at) === monday(requestDay))?.id}
          close={() => setRequestDay("")}
          submitted={() => {
            setReceipt("Đã gửi yêu cầu ngày " + requestDay.split("-").reverse().join("/") + " cho chủ cơ sở.");
            setRequestDay("");
            void requests.refetch();
          }}
        />
      )}
      {calendar.isLoading ? (
        <Loading variant="cards" label="Đang tải lịch…" />
      ) : calendar.error ? (
        <ErrorBox error={calendar.error} retry={() => calendar.refetch()} />
      ) : (
        <ShiftWeekCalendar
          requests={requests.data}
          requestDay={canRequest ? (day) => { setReceipt(""); setRequestDay(day); } : undefined}
          activeAssignmentId={
            view === "personal"
              ? query.data?.find((item) => attendance.data?.open_session &&
                  (item.assignment_id === attendance.data.open_session.assignment_id ||
                   item.shift.id === attendance.data.open_shift_id))?.assignment_id
              : null
          }
          shifts={(view === "shared" ? shared.data : query.data) || []}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          title={
            view === "personal"
              ? "Lịch làm việc cá nhân"
              : "Lịch làm việc chung"
          }
          shared={view === "shared"}
          department={departmentFilter}
          employee={employeeFilter}
          sharedShifts={view === "shared" ? shared.data || [] : []}
          onOpenFilters={() => {
            setDraftDepartment(departmentFilter);
            setDraftEmployee(employeeFilter);
            setFilterOpen(true);
          }}
          filtersActive={!!departmentFilter || !!employeeFilter}
          onSwap={(s) => {
            setRecipient(null);
            setSent(null);
            setSource(s);
          }}
          onPerson={(shift, p) => setPerson({ shift, ...p })}
          sharedPerson={(p) => {
            const target = (shared.data || []).find(
              (x) => x.employee_id === p.employee_id,
            );
            if (target)
              setPerson({
                shift: {
                  assignment_id: target.assignment_id,
                  shift: target.shift,
                  requirement_id: target.requirement_id,
                },
                ...p,
                sharedOnly: true,
              });
          }}
        />
      )}

      <Modal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Bộ lọc"
        className="schedule-bottom-sheet schedule-filter-sheet"
      >
        <div className="schedule-filter-fields">
          <label>
            <span>Tất cả bộ phận</span>
            <select
              value={draftDepartment}
              onChange={(event) => setDraftDepartment(event.target.value)}
            >
              <option value="">Tất cả bộ phận</option>
              {Array.from(
                new Set(
                  (shared.data || []).map((item) => item.department_name),
                ),
              ).map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Tìm nhân viên</span>
            <input
              value={draftEmployee}
              onChange={(event) => setDraftEmployee(event.target.value)}
              placeholder="Tất cả nhân viên"
            />
          </label>
          <Button
            className="schedule-filter-apply"
            onClick={() => {
              setDepartmentFilter(draftDepartment);
              setEmployeeFilter(draftEmployee.trim());
              setFilterOpen(false);
            }}
          >
            Áp dụng
          </Button>
        </div>
      </Modal>

      {sent && (
        <p className="success-note" role="status">
          Đã gửi yêu cầu đổi ca.{" "}
          {sentSwap.data && <strong>{statuses[sentSwap.data.status]}. </strong>}
          <Link to="/swaps">Xem yêu cầu</Link>
        </p>
      )}
      <Modal
        open={!!person}
        onClose={() => setPerson(null)}
        title="Nhân viên cùng ca"
      >
        {person && (
          <>
            <h3>{person.name}</h3>
            <p>
              Cùng làm {person.shift.shift.label} ·{" "}
              {date(person.shift.shift.start_at)}{" "}
              {clock(person.shift.shift.start_at)} —{" "}
              {date(person.shift.shift.end_at)}{" "}
              {clock(person.shift.shift.end_at)}
            </p>
            {!person.sharedOnly && (
              <>
                <p>
                  Chọn một ca khác của người này để đề nghị đổi. Giờ ca lấy từ
                  lịch đã công bố, không tự nhập giờ mới.
                </p>
                <Button
                  disabled={
                    Date.parse(person.shift.shift.start_at) <= Date.now()
                  }
                  onClick={() => {
                    setSource(person.shift);
                    setRecipient({
                      employee_id: person.employee_id,
                      name: person.name,
                    });
                    setSent(null);
                    setPerson(null);
                  }}
                >
                  Xin đổi ca với {person.name}
                </Button>
              </>
            )}
          </>
        )}
      </Modal>
      <Modal
        open={!!source}
        onClose={() => setSource(null)}
        title="Đề xuất đổi ca"
        description="Người nhận đồng ý, sau đó quản lý kiểm tra và duyệt."
      >
        {source && (
          <Form
            label="Gửi yêu cầu đổi ca"
            disabled={
              options.isLoading ||
              !!options.error ||
              !options.data?.some(
                (o) =>
                  (!recipient || o.employee_id === recipient.employee_id) &&
                  o.shift.id !== source.shift.id &&
                  Date.parse(o.shift.start_at) > Date.now(),
              )
            }
            onSubmit={async (f) => {
              const created = await api<Swap>("/swap-requests", "POST", {
                source_id: source.assignment_id,
                target_id: f.get("target"),
                reason: f.get("reason"),
              });
              notifySwapChange();
              setSource(null);
              setSent(created.id);
            }}
          >
            {recipient && (
              <p>
                Người nhận: <strong>{recipient.name}</strong>
              </p>
            )}
            <p>
              Ca của bạn:{" "}
              <strong>
                {source.shift.label} · {date(source.shift.start_at)} ·{" "}
                {clock(source.shift.start_at)}
              </strong>
            </p>
            {options.isLoading ? (
              <Loading variant="list" label="Đang tải ca có thể đổi…" />
            ) : options.error ? (
              <ErrorBox error={options.error} />
            ) : (
              <Field label="Ca muốn đổi">
                <select name="target" required>
                  <option value="">Chọn ca của đồng nghiệp</option>
                  {options.data
                    ?.filter(
                      (o) =>
                        Date.parse(o.shift.start_at) > Date.now() &&
                        o.shift.id !== source.shift.id &&
                        (!recipient || o.employee_id === recipient.employee_id),
                    )
                    .map((o) => (
                      <option key={o.assignment_id} value={o.assignment_id}>
                        {o.employee_name} · {o.shift.label} ·{" "}
                        {date(o.shift.start_at)} {clock(o.shift.start_at)} —{" "}
                        {date(o.shift.end_at)} {clock(o.shift.end_at)}
                      </option>
                    ))}
                </select>
              </Field>
            )}
            {options.data &&
              !options.data.some(
                (o) =>
                  (!recipient || o.employee_id === recipient.employee_id) &&
                  o.shift.id !== source.shift.id &&
                  Date.parse(o.shift.start_at) > Date.now(),
              ) && (
                <p role="status">
                  Không có ca khác chưa bắt đầu của người nhận trong tuần này để
                  đổi.
                </p>
              )}
            <Field label="Lý do">
              <textarea
                name="reason"
                required
                maxLength={500}
                placeholder="Giải thích ngắn gọn để đồng nghiệp và quản lý hiểu…"
              />
            </Field>
          </Form>
        )}
      </Modal>
    </>
  );
}

const statuses: Record<string, string> = {
  awaiting_recipient: "Chờ người nhận",
  awaiting_manager: "Chờ quản lý duyệt",
  approved: "Đã duyệt",
  rejected: "Đã từ chối",
  cancelled: "Đã hủy",
  expired: "Hết hiệu lực",
};
export function SwapsPage() {
  const { me } = useWorkspace();
  const [updatedId, setUpdatedId] = useState<string | null>(null),
    [pending, setPending] = useState(false),
    [decision, setDecision] = useState<{ item: Swap; action: string } | null>(
      null,
    );
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["swaps", me.branch.id, page],
    queryFn: () => api<Swap[]>(`/swap-requests?page=${page}&page_size=30`),
  });
  useEffect(() => {
    if (!decision || pending || !query.data) return;
    const latest = query.data.find((row) => row.id === decision.item.id);
    if (latest?.version === decision.item.version) return;
    setDecision(null);
    setUpdatedId(decision.item.id);
  }, [decision, pending, query.data]);
  const updated = query.data?.find((row) => row.id === updatedId);
  const waiting =
    query.data?.filter(
      (x) =>
        x.status === "awaiting_manager" || x.status === "awaiting_recipient",
    ).length || 0;
  return (
    <>
      <PageHeading
        eyebrow="LINH HOẠT CÙNG ĐỘI NGŨ"
        title="Yêu cầu đổi ca."
        description="Trao đổi rõ ràng. Duyệt có kiểm tra. Giữ mọi thay đổi trong lịch sử."
        action={
          query.data ? (
            <Badge tone="amber">{waiting} yêu cầu đang chờ</Badge>
          ) : undefined
        }
      />
      {updatedId && !decision && (
        <p className="success-note" role="status">
          {updated && statuses[updated.status]
            ? `Yêu cầu đổi ca giữa ${updated.requester_name} và ${updated.recipient_name} đã cập nhật. Trạng thái hiện tại là “${statuses[updated.status]}”.`
            : "Danh sách đã thay đổi. Vui lòng kiểm tra lại yêu cầu đổi ca."}
        </p>
      )}
      <section className="panel padded">
        {query.isLoading ? (
          <Loading variant="list" label="Đang tải yêu cầu đổi ca…" />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : !query.data?.length ? (
          <Empty
            title="Chưa có yêu cầu đổi ca"
            description="Nhân viên gửi yêu cầu từ mục Lịch của tôi."
          />
        ) : (
          <div className="swap-list">
            {query.data.map((s) => (
              <article className="swap-card" key={s.id}>
                <div className="swap-header">
                  <strong>
                    {s.requester_name} <ArrowRight size={15} />{" "}
                    {s.recipient_name}
                  </strong>
                  <Badge
                    tone={
                      s.status === "approved"
                        ? "green"
                        : s.status.startsWith("awaiting")
                          ? "amber"
                          : ""
                    }
                  >
                    {statuses[s.status] || s.status}
                  </Badge>
                </div>
                <div className="swap-shifts">
                  <div>
                    <small>CA CỦA NGƯỜI GỬI</small>
                    <strong>{s.source_shift.label}</strong>
                    <span>
                      {date(s.source_shift.start_at)} ·{" "}
                      {clock(s.source_shift.start_at)} —{" "}
                      {clock(s.source_shift.end_at)}
                    </span>
                  </div>
                  <ArrowLeftRight size={21} />
                  <div>
                    <small>CA CỦA NGƯỜI NHẬN</small>
                    <strong>{s.target_shift.label}</strong>
                    <span>
                      {date(s.target_shift.start_at)} ·{" "}
                      {clock(s.target_shift.start_at)} —{" "}
                      {clock(s.target_shift.end_at)}
                    </span>
                  </div>
                </div>
                <p className="swap-reason">“{s.reason}”</p>
                <WorkflowBadge workflow={s.workflow} />
                <div className="swap-actions">
                  {me.role === "employee" &&
                    s.recipient_id === me.employee_id &&
                    s.status === "awaiting_recipient" && (
                      <Button
                        disabled={pending}
                        onClick={() =>
                          setDecision({ item: s, action: "accept" })
                        }
                      >
                        <Check size={16} /> Đồng ý đổi
                      </Button>
                    )}
                  {s.workflow?.can_act !== false &&
                    hasPermission(me, "swaps.review") &&
                    s.requester_id !== me.employee_id &&
                    s.recipient_id !== me.employee_id &&
                    s.status === "awaiting_manager" && (
                      <Button
                        disabled={pending}
                        onClick={() =>
                          setDecision({ item: s, action: "approve" })
                        }
                      >
                        <Check size={16} /> Duyệt đổi ca
                      </Button>
                    )}
                  {s.status.startsWith("awaiting") &&
                    ((s.workflow?.can_act !== false &&
                      hasPermission(me, "swaps.review") &&
                      s.requester_id !== me.employee_id &&
                      s.recipient_id !== me.employee_id) ||
                      s.recipient_id === me.employee_id) && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          setDecision({ item: s, action: "reject" })
                        }
                      >
                        <X size={15} /> Từ chối
                      </Button>
                    )}
                  {s.status.startsWith("awaiting") &&
                    me.role === "employee" &&
                    s.requester_id === me.employee_id && (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={() =>
                          setDecision({ item: s, action: "cancel" })
                        }
                      >
                        Hủy yêu cầu
                      </Button>
                    )}
                  <small>
                    {date(s.created_at)} · {clock(s.created_at)}
                  </small>
                </div>
              </article>
            ))}
          </div>
        )}
        <nav
          className="pagination list-pagination"
          aria-label="Phân trang yêu cầu đổi ca"
        >
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage(1)}
          >
            Đầu
          </Button>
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
            disabled={query.isFetching || (query.data?.length || 0) < 30}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </nav>
      </section>
      <Modal
        open={!!decision}
        onClose={() => setDecision(null)}
        title={
          decision?.action === "approve" ? "Duyệt đổi ca" : "Xác nhận thao tác"
        }
        description="Khi duyệt, hệ thống kiểm tra lại kỹ năng, thời gian rảnh, giờ và thời gian nghỉ."
      >
        {decision && (
          <Form
            label="Xác nhận"
            onSubmit={async () => {
              setPending(true);
              setUpdatedId(null);
              try {
                await api(
                  "/swap-requests/" + decision.item.id + "/" + decision.action,
                  "POST",
                  { version: decision.item.version },
                );
                notifySwapChange();
                setDecision(null);
              } catch (error) {
                if (error instanceof ApiError && error.status === 409) {
                  notifySwapChange();
                  await query.refetch();
                }
                throw error;
              } finally {
                setPending(false);
              }
            }}
          >
            <p>
              {decision.item.requester_name} ↔ {decision.item.recipient_name}
            </p>
          </Form>
        )}
      </Modal>
    </>
  );
}
