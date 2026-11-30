import { ShiftWeekCalendar } from "../ShiftWeekCalendar";
import { LeaveRequestForm } from "../LeaveRequestForm";
import { WorkflowBadge } from "../ApprovalWorkflows";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ArrowRight,
  ArrowLeftRight,
  Check,
  X,
} from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";
import type { Shift, OwnShift, SwapOption, Swap } from "../types";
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

export function MySchedulePage() {
  const { period } = useWorkspace();
  const [person, setPerson] = useState<{
    shift: OwnShift;
    employee_id: string;
    name: string;
  } | null>(null);
  const [recipient, setRecipient] = useState<{
    employee_id: string;
    name: string;
  } | null>(null);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    setPerson(null);
    setSource(null);
    setRecipient(null);
    setSent(false);
  }, [period?.id]);
  const [source, setSource] = useState<OwnShift | null>(null);
  const query = useQuery({
    queryKey: ["my-schedule", period?.id],
    queryFn: () =>
      api<OwnShift[]>("/me/schedule" + (period ? "?pid=" + period.id : "")),
  });
  const options = useQuery({
    queryKey: ["swap-options", period?.id],
    queryFn: () =>
      api<SwapOption[]>("/periods/" + period!.id + "/swap-options"),
    enabled: !!period && !!source,
  });
  const { refresh } = useWorkspace();
  const next = query.data?.find((s) => new Date(s.shift.start_at) > new Date());
  return (
    <>
      <PageHeading
        eyebrow="LỊCH ĐÃ ĐƯỢC CÔNG BỐ"
        title="Một tuần của bạn."
        description="Những ca làm chính thức và thông tin cần cho ngày tiếp theo."
      />
      {next && (
        <div className="next-shift">
          <div>
            <Badge tone="on-dark">CA SẮP TỚI</Badge>
            <h2>{next.shift.label}</h2>
            <p>
              {date(next.shift.start_at, {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
              })}{" "}
              · {clock(next.shift.start_at)} — {clock(next.shift.end_at)}
            </p>
          </div>
          <CalendarDays size={64} />
        </div>
      )}
      {query.isLoading ? (
        <Loading variant="cards" label="Đang tải lịch cá nhân…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : !query.data?.length ? (
        <section className="panel">
          <Empty
            title="Lịch của bạn chưa được công bố"
            description="Bạn có thể đăng ký ca. Quản lý sẽ công bố lịch sau khi phân công."
          />
        </section>
      ) : (
        <ShiftWeekCalendar
          shifts={query.data}
          startAt={period?.start_at}
          onSwap={(s) => {
            setRecipient(null);
            setSent(false);
            setSource(s);
          }}
          onPerson={(shift, p) => setPerson({ shift, ...p })}
        />
      )}

      {sent && (
        <p className="success-note" role="status">
          Đã gửi yêu cầu đổi ca. Chờ người nhận đồng ý, sau đó quản lý duyệt.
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
            <p>
              Chọn một ca khác của người này để đề nghị đổi. Giờ ca lấy từ lịch
              đã công bố, không tự nhập giờ mới.
            </p>
            <Button
              disabled={Date.parse(person.shift.shift.start_at) <= Date.now()}
              onClick={() => {
                setSource(person.shift);
                setRecipient({
                  employee_id: person.employee_id,
                  name: person.name,
                });
                setSent(false);
                setPerson(null);
              }}
            >
              Xin đổi ca với {person.name}
            </Button>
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
              await api("/swap-requests", "POST", {
                source_id: source.assignment_id,
                target_id: f.get("target"),
                reason: f.get("reason"),
              });
              await refresh();
              setSource(null);
              setSent(true);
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
  const { me, refresh } = useWorkspace();
  const [error, setError] = useState<unknown>(null),
    [pending, setPending] = useState(false),
    [decision, setDecision] = useState<{ item: Swap; action: string } | null>(
      null,
    );
  const query = useQuery({
    queryKey: ["swaps"],
    queryFn: () => api<Swap[]>("/swap-requests"),
  });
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
      {!!error && <ErrorBox error={error} />}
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
              setError(null);
              try {
                await api(
                  "/swap-requests/" + decision.item.id + "/" + decision.action,
                  "POST",
                  { version: decision.item.version },
                );
                await refresh();
                setDecision(null);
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
