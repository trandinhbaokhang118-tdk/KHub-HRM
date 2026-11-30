// Navigation context only; the API still checks branch membership on every request.
export function attendanceLink(value: string) {
  try {
    const url = new URL(value);
    if (url.pathname !== "/attendance") return null;
    const branchId = new URLSearchParams(url.hash.slice(1)).get("branch") || "";
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(branchId) ? { branchId } : null;
  } catch { return null; }
}
