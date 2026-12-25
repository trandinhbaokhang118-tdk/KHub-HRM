import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarPlus } from "lucide-react";
import { api } from "./api";
import { Button, ErrorBox, Field, Form, Modal } from "./components";
import { clock, date, dayKey, toISO } from "./time";
import { addDay } from "./pages/weekly-dates";
import type { Shift } from "./types";
import { useWorkspace } from "./workspace";
import "./shift-requests.css";

import type { Item } from "./useDayRequests";
const span = (r: Pick<Item, "start_at" | "end_at">) =>
  clock(r.start_at) +
  " – " +
  clock(r.end_at) +
  (dayKey(r.start_at) !== dayKey(r.end_at) ? " (+1 ngày)" : "");
const status = (row: Item) =>
  row.status === "approved"
    ? "Đã duyệt"
    : row.status === "rejected"
      ? "Đã từ chối"
      : Date.parse(row.start_at) <= Date.now()
        ? "Đã hết hạn"
        : "Chờ duyệt";

export function DayRequestButton({
  day,
  rows,
  onClick,
}: {
  day: string;
  rows: Item[];
  onClick: () => void;
}) {
  const items = rows.filter((x) => dayKey(x.start_at) === day);
  return (
    <button
      type="button"
      className="day-request"
      onClick={onClick}
      aria-label={"Yêu cầu ca ngày " + day.split("-").reverse().join("/")}
    >
      <span>
        <CalendarPlus size={15} />
        Yêu cầu ca
      </span>
      {items.map((row) => (
        <small key={row.id}>
          {span(row)} · {status(row)}
        </small>
      ))}
    </button>
  );
}

export function DayRequestDialog({
  day,
  pid,
  close,
  submitted,
}: {
  day: string;
  pid?: string;
  close: () => void;
  submitted: () => void;
}) {
  const { me } = useWorkspace();
  const [choice, choose] = useState("");
  const [start, setStart] = useState(""),
    [end, setEnd] = useState("");
  const shifts = useQuery({
    queryKey: ["day-options", me.branch.id, pid],
    enabled: !!pid,
    queryFn: () => api<Shift[]>("/periods/" + pid + "/shifts"),
  });
  const options =
    shifts.data
      ?.filter(
        (s) =>
          dayKey(s.start_at) === day && Date.parse(s.start_at) > Date.now(),
      )
      .flatMap((s) =>
        s.requirements.map((r) => ({
          shift: s,
          id: r.id,
          label: s.label + " · " + r.label + " · " + span(s),
        })),
      ) || [];
  const selected = options.find((o) => o.id === choice);
  const evening = choice === "evening";
  const hasEvening = options.some(({ shift }) =>
    Date.parse(shift.start_at) === Date.parse(toISO(day + "T17:00")) &&
    Date.parse(shift.end_at) === Date.parse(toISO(day + "T22:00")),
  );
  return (
    <Modal
      open
      onClose={close}
      title="Yêu cầu ca làm việc"
      description={me.branch.name + " · " + day.split("-").reverse().join("/")}
    >
      <Form
        label="Gửi yêu cầu"
        disabled={!!choice && !selected && !evening}
        onSubmit={async (f) => {
          if (!selected && !evening && (!start || !end || start === end))
            throw new Error("Chọn giờ bắt đầu và kết thúc khác nhau.");
          const times = selected
            ? {
                start_at: selected.shift.start_at,
                end_at: selected.shift.end_at,
                requirement_id: selected.id,
              }
            : evening
            ? { start_at: toISO(day + "T17:00"), end_at: toISO(day + "T22:00") }
            : {
                start_at: toISO(day + "T" + start),
                end_at: toISO((end < start ? addDay(day, 1) : day) + "T" + end),
              };
          if (Date.parse(times.start_at) <= Date.now())
            throw new Error("Vui lòng chọn giờ bắt đầu trong tương lai.");
          await api("/me/shift-requests", "POST", {
            ...times,
            note: String(f.get("note") || "").trim(),
          });
          submitted();
        }}
      >
        {shifts.error && <ErrorBox error={shifts.error} />}
        <Field label="Ca làm việc">
          <select value={choice} onChange={(e) => choose(e.target.value)}>
            <option value="">Đề xuất khung giờ riêng</option>
            {!hasEvening && (
              <option value="evening" disabled={Date.parse(toISO(day + "T17:00")) <= Date.now()}>
                Ca tối · 17:00 – 22:00 (đề xuất)
              </option>
            )}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        {!choice && (
          <>
            <div className="request-hours">
              <Field label="Giờ bắt đầu">
                <input
                  required
                  type="time"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </Field>
              <Field label="Giờ kết thúc">
                <input
                  required
                  type="time"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </Field>
            </div>
            {start && end && end < start && (
              <p role="status">
                Ca kết thúc vào ngày{" "}
                {addDay(day, 1).split("-").reverse().join("/")}.
              </p>
            )}
          </>
        )}
        <Field label="Ghi chú (không bắt buộc)">
          <textarea
            rows={2}
            name="note"
            maxLength={300}
            placeholder="Lời nhắn cho chủ cơ sở"
          />
        </Field>
        <p className="request-help">
          Khi gửi, bạn xác nhận mình rảnh trong khung giờ này. Ca chỉ chính thức
          khi chủ cơ sở duyệt và công bố lịch.
        </p>
      </Form>
    </Modal>
  );
}

export function RequestInbox() {
  const { me, refresh, selectPeriod } = useWorkspace();
  const [decision, setDecision] = useState<{
    item: Item;
    approve: boolean;
  } | null>(null);
  const [result, setResult] = useState("");
  const query = useQuery({
    queryKey: ["shift-request-inbox", me.branch.id],
    queryFn: () => api<Item[]>("/shift-requests"),
    refetchInterval: 30000,
  });
  const rows = query.data || [];
  if (query.error)
    return <ErrorBox error={query.error} retry={() => query.refetch()} />;
  if (!rows.length && !result && !decision) return null;
  return (
    <section className="request-inbox" aria-label="Yêu cầu ca của nhân viên">
      <h2>Yêu cầu ca của nhân viên ({rows.length})</h2>
      {result && <p role="status">{result}</p>}
      {rows.length > 0 && (
        <p className="request-help">
          Tất cả các tuần · Duyệt để thêm vào bản nháp. Hãy kiểm tra lịch trước
          khi công bố.
        </p>
      )}
      {rows.map((item) => (
        <article key={item.id}>
          <div>
            <strong>
              {item.employee_name} ·{" "}
              {date(item.start_at, {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </strong>
            <p>
              {span(item)} · {item.label}
            </p>
            {item.note && <p>{item.note}</p>}
          </div>
          <div className="request-actions">
            <Button
              variant="secondary"
              onClick={() => setDecision({ item, approve: false })}
            >
              Từ chối
            </Button>
            <Button onClick={() => setDecision({ item, approve: true })}>
              Duyệt ca
            </Button>
          </div>
        </article>
      ))}
      {decision && (
        <Modal
          open
          onClose={() => setDecision(null)}
          title={decision.approve ? "Duyệt yêu cầu ca" : "Từ chối yêu cầu ca"}
          description={me.branch.name}
        >
          <Form
            label={decision.approve ? "Thêm vào lịch nháp" : "Xác nhận từ chối"}
            onSubmit={async () => {
              const r = await api<{ period_id: string | null }>(
                "/shift-requests/" + decision.item.id + "/decision",
                "POST",
                { decision: decision.approve ? "approved" : "rejected" },
              );
              setDecision(null);
              setResult(
                r.period_id
                  ? "Đã thêm ca vào bản nháp."
                  : "Đã từ chối yêu cầu.",
              );
              if (r.period_id) selectPeriod?.(r.period_id);
              await refresh();
            }}
          >
            <strong>
              {decision.item.employee_name} · {date(decision.item.start_at)} ·{" "}
              {span(decision.item)}
            </strong>
            <p>{decision.item.label}</p>
            {decision.approve && (
              <p>
                Ghi nhận giờ rảnh do nhân viên xác nhận và{" "}
                {decision.item.custom
                  ? "tạo ca phát sinh"
                  : "gán vào vị trí đã chọn"}{" "}
                trong tuần của ngày đã chọn. Nhân viên sẽ nhận kết quả duyệt.
              </p>
            )}
          </Form>
        </Modal>
      )}
    </section>
  );
}
