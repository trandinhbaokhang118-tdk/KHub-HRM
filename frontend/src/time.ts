const timezone = "Asia/Ho_Chi_Minh";
export const date = (
  value: string,
  options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit" },
) =>
  new Intl.DateTimeFormat("vi-VN", { timeZone: timezone, ...options }).format(
    new Date(value),
  );
export const clock = (value: string) =>
  date(value, { hour: "2-digit", minute: "2-digit", hour12: false });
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
