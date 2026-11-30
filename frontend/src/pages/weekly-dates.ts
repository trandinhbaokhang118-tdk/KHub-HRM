export function monday(day: string) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
export function addDay(day: string, n: number) {
  return new Date(new Date(day + "T00:00:00Z").getTime() + n * 86400000)
    .toISOString()
    .slice(0, 10);
}
