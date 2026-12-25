const timezone = "Asia/Ho_Chi_Minh";
export const date = (
  value: string,
  options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit" },
) =>
  new Intl.DateTimeFormat("vi-VN", { timeZone: timezone, ...options }).format(
    new Date(value),
  );
export const elapsedClock = (start: string, end: string) => {
  const seconds = Math.floor((Date.parse(end) - Date.parse(start)) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
};
export const clock = (value: string, withSeconds = false) =>
  date(value, {
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hour12: false,
  });
export const hours = (minutes: number) =>
  new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(
    minutes / 60,
  );
export function localInput(value: string) {
  const d = new Date(new Date(value).getTime() + 7 * 3600000);
  return d.toISOString().slice(0, 16);
}
export function toISO(value: string) {
  return new Date(value + ":00+07:00").toISOString();
}
export function dayKey(value: string) {
  return localInput(value).slice(0, 10);
}
export function currentMonth(previous = false) {
  const month = localInput(new Date().toISOString()).slice(0, 7);
  if (!previous) return month;
  return new Date(Date.parse(month + "-01T00:00:00Z") - 86400000)
    .toISOString()
    .slice(0, 7);
}
