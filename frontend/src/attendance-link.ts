// Navigation context only; the API still checks branch membership on every request.
export function attendanceLink(value: string) {
  try {
    const url = new URL(value);
    if (url.pathname !== "/attendance") return null;
    const branchId = new URLSearchParams(url.hash.slice(1)).get("branch") || "";
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      branchId,
    )
      ? { branchId }
      : null;
  } catch {
    return null;
  }
}

export function clockLink(
  value: string,
  origin: string,
  branch: string,
  now = Date.now(),
) {
  const link = attendanceLink(value);
  if (!link || link.branchId !== branch) return null;
  const url = new URL(value);
  const params = new URLSearchParams(url.hash.slice(1));
  const code = params.get("clock") || "";
  const expires = Number(params.get("expires")) * 1000;
  if (
    url.origin !== origin ||
    url.username ||
    url.password ||
    !/^[0-9]{8}$/.test(code) ||
    !Number.isSafeInteger(expires) ||
    expires <= now ||
    expires > now + 65000
  )
    return null;
  return { code, expires };
}
