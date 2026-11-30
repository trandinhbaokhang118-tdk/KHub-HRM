const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function registrationLink(value: string) {
  try {
    const url = new URL(value);
    if (url.pathname !== "/availability") return null;
    const params = new URLSearchParams(url.hash.slice(1));
    const branchId = params.get("branch") || "";
    const periodId = params.get("period") || "";
    return uuid.test(branchId) && uuid.test(periodId)
      ? { branchId, periodId }
      : null;
  } catch {
    return null;
  }
}

let pendingCompanyInvitation = "";

export function stageCompanyInvitation(value: string) {
  pendingCompanyInvitation = value;
}

export function readCompanyInvitation() {
  return pendingCompanyInvitation;
}
