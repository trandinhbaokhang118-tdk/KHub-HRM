export function weekNumber(key: string) {
  const d = new Date(key + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const year = d.getUTCFullYear();
  return {
    year,
    week: Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7),
  };
}
export function weekLabel(key: string) {
  const { year, week } = weekNumber(key);
  return `Tuần ${week}/${year}`;
}
