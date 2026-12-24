import { dayKey, toISO } from "../time";
import { addDay } from "./weekly-dates";

export function clock12(time: string) {
  const hour = Number(time.slice(0, 2));
  return (
    String(hour % 12 || 12).padStart(2, "0") +
    time.slice(2, 5) +
    (hour >= 12 ? " PM" : " AM")
  );
}

export function clock24(value: string) {
  const match = /^(0?[1-9]|1[0-2]):([0-5]\d) (AM|PM)$/.exec(value);
  if (!match) return "";
  const hour = (Number(match[1]) % 12) + (match[3] === "PM" ? 12 : 0);
  return String(hour).padStart(2, "0") + ":" + match[2];
}

function workInterval(start: string, end: string) {
  const start_at = start + ":00+07:00";
  const end_at = end + ":00+07:00";
  const minutes = (Date.parse(end_at) - Date.parse(start_at)) / 60000;
  const error =
    minutes <= 0
      ? "Giờ kết thúc phải sau giờ bắt đầu. Nếu làm qua đêm, chọn ngày hôm sau."
      : minutes > 1440
        ? "Khoảng công vượt 24 giờ. Kiểm tra ngày kết thúc và AM/PM."
        : "";
  return { start_at, end_at, minutes, error };
}

export function workSpan(start: string, end: string) {
  const { minutes, error } = workInterval(start, end);
  if (!Number.isFinite(minutes)) return "";
  if (error) return error;
  return (
    "Từ lúc bắt đầu đến kết thúc: " +
    [
      minutes >= 60 && Math.floor(minutes / 60) + " giờ",
      minutes % 60 && (minutes % 60) + " phút",
    ]
      .filter(Boolean)
      .join(" ")
  );
}

export function actualTimes(start: string, end: string, now = Date.now()) {
  const { start_at, end_at, minutes, error } = workInterval(start, end);
  if (!Number.isFinite(minutes))
    throw new Error("Nhập đủ giờ bắt đầu và kết thúc.");
  if (error) throw new Error(error);
  if (Date.parse(end_at) > now)
    throw new Error(
      "Chỉ bổ sung công đã làm. Hãy chờ đến " +
        clock12(end.slice(11, 16)) +
        " ngày " +
        end.slice(0, 10).split("-").reverse().join("/") +
        " (giờ Việt Nam) rồi gửi lại.",
    );
  return { start_at, end_at };
}

export function workTimes(
  day: string,
  start: string,
  end: string,
  next: boolean,
  now = Date.now(),
) {
  return actualTimes(
    day + "T" + start,
    (next ? addDay(day, 1) : day) + "T" + end,
    now,
  );
}

export function correctionRequest(f: FormData, now = Date.now()) {
  const value = (k: string) => String(f.get(k) ?? "").trim();
  const times = actualTimes(value("start_at"), value("end_at"), now);
  const start = value("break_start"),
    end = value("break_end");
  if (!!start !== !!end)
    throw new Error("Nhập đủ hai mốc giờ nghỉ hoặc bỏ trống cả hai.");
  if (
    start &&
    (start < value("start_at") ||
      end > value("end_at") ||
      start >= end ||
      (start === value("start_at") && end === value("end_at")))
  )
    throw new Error(
      "Giờ nghỉ phải nằm trong thời gian làm việc và ngắn hơn toàn bộ ca.",
    );
  const reason = value("reason");
  if (reason.length < 10)
    throw new Error(
      "Nhập lý do ít nhất 10 ký tự, không tính khoảng trắng ở hai đầu.",
    );
  return {
    ...times,
    break_start: start ? toISO(start) : null,
    break_end: end ? toISO(end) : null,
    reason,
  };
}

export function shiftTimes(start: string, end: string, week: string) {
  const day = start.slice(0, 10);
  if (!week || day < week || day >= addDay(week, 7))
    throw new Error("Ngày bắt đầu phải nằm trong tuần làm việc đang chọn.");
  const start_at = toISO(start);
  const end_at = toISO(end);
  const duration = Date.parse(end_at) - Date.parse(start_at);
  if (duration <= 0)
    throw new Error(
      "Giờ kết thúc phải sau giờ bắt đầu. Nếu ca qua đêm, chọn ngày hôm sau ở ô Kết thúc.",
    );
  if (duration > 86400000)
    throw new Error("Ca làm việc không được dài quá 24 giờ.");
  return { start_at, end_at };
}

export function templateDate(week: string, now = Date.now()) {
  const today = dayKey(new Date(now).toISOString());
  return today >= week && today < addDay(week, 7) ? today : week;
}

export function moveEnd(previous: string, start: string, end: string) {
  if (
    !previous ||
    !start ||
    !end ||
    previous.slice(0, 10) === start.slice(0, 10)
  )
    return end;
  const offset = previous.slice(0, 10) === end.slice(0, 10) ? 0 : 1;
  return addDay(start.slice(0, 10), offset) + end.slice(10);
}
