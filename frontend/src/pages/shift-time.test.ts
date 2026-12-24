import { expect, it } from "vitest";
import {
  correctionRequest,
  clock12,
  clock24,
  workSpan,
  workTimes,
  shiftTimes,
  templateDate,
  moveEnd,
} from "./shift-time";
const day = "2026-12-25",
  now = Date.parse(day + "T04:27:00+07:00");
it("round trips all minutes in a day and separates AM from PM", () => {
  for (let i = 0; i < 1440; i++) {
    const time = new Date(i * 60000).toISOString().slice(11, 16);
    expect(clock24(clock12(time))).toBe(time);
  }
  expect(clock24("12:00 AM")).toBe("00:00");
  expect(clock24("12:00 PM")).toBe("12:00");
  expect(clock24("05:31 PM")).toBe("17:31");
  for (const invalid of ["00:30 AM", "13:00 PM", "05:60 AM", "05:31"])
    expect(clock24(invalid)).toBe("");
});
it("accepts 05:31–05:49 AM after the Vietnam end minute only", () => {
  const finish = Date.parse(day + "T05:49:00+07:00");
  const send = (at: number) =>
    workTimes(day, clock24("05:31 AM"), clock24("05:49 AM"), false, at);
  expect(() => send(finish - 1)).toThrow("05:49 AM");
  expect(send(finish).start_at).toBe(day + "T05:31:00+07:00");
  expect(workSpan(day + "T05:31", day + "T05:49")).toContain("18 phút");
  expect(workSpan(day + "T11:59", day + "T12:01")).toContain("2 phút");
  expect(workTimes("2026-12-24", "05:49", "05:49", true, finish).end_at).toBe(
    day + "T05:49:00+07:00",
  );
});
function request() {
  const f = new FormData();
  f.set("start_at", day + "T04:25");
  f.set("end_at", day + "T04:27");
  f.set("reason", "Quên chấm công");
  return f;
}
it("rechecks the minute for both forms without reopening", () => {
  const f = request();
  for (const send of [
    (at: number) => correctionRequest(f, at),
    (at: number) => workTimes(day, "04:25", "04:27", false, at),
  ]) {
    expect(() => send(now - 1)).toThrow("04:27");
    expect(Date.parse(send(now).end_at)).toBe(now);
  }
});
it("requires the trimmed reason and a complete, contained break", () => {
  const f = request();
  f.set("reason", "  ngắn       ");
  expect(() => correctionRequest(f, now)).toThrow("10 ký tự");
  f.set("reason", "Quên chấm công");
  f.set("break_start", day + "T04:25");
  expect(() => correctionRequest(f, now)).toThrow("hai mốc");
  f.set("break_end", day + "T04:28");
  expect(() => correctionRequest(f, now)).toThrow("Giờ nghỉ");
  f.set("break_end", day + "T04:26");
  expect(correctionRequest(f, now).break_end).toBe("2026-12-24T21:26:00.000Z");
});
it("requires explicit overnight work and limits duration", () => {
  const d = "2026-12-24";
  expect(() => workTimes(d, "22:00", "04:27", false, now)).toThrow("qua đêm");
  expect(Date.parse(workTimes(d, "22:00", "04:27", true, now).end_at)).toBe(
    now,
  );
  expect(() => workTimes(d, "04:00", "04:27", true, now)).toThrow("24 giờ");
});
it("moves overnight templates with the selected day and permits future shifts", () => {
  const week = "2026-12-21",
    sun = "2026-12-27T22:00";
  expect(templateDate(week, now)).toBe(day);
  expect(templateDate("2026-12-28", now)).toBe("2026-12-28");
  const end = moveEnd(day + "T22:00", sun, "2026-12-26T06:00");
  expect(shiftTimes(sun, end, week).end_at).toBe("2026-12-27T23:00:00.000Z");
  expect(() => shiftTimes(end, end, week)).toThrow("tuần");
  expect(() => shiftTimes(sun, sun, week)).toThrow("sau giờ");
});
