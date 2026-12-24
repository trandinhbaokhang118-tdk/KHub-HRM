import {
  needsEmailAcknowledgement,
  requestEmailAcknowledgement,
} from "./privacy";
let token = "";
const branchStorage =
  typeof sessionStorage === "undefined" ? null : sessionStorage;
let activeBranch = branchStorage?.getItem("khub-branch") || "";
export const setActiveBranch = (value: string) => {
  activeBranch = value;
  if (value) branchStorage?.setItem("khub-branch", value);
  else branchStorage?.removeItem("khub-branch");
};
let refreshPromise: Promise<boolean> | null = null;
let sessionVersion = 0;
export type EmployeeLimit = {
  branch_id: string;
  branch_name: string;
  plan_name: string;
  limit: number;
  used: number;
  can_upgrade: boolean;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: { field: string; message: string }[] = [],
    public retryAfter?: number,
    public code?: string,
    public employeeLimit?: EmployeeLimit,
  ) {
    super(message);
  }
}
export const setToken = (value: string) => {
  sessionVersion += 1;
  token = value;
};
export async function refreshSession(resume = false) {
  if (!refreshPromise) {
    const version = sessionVersion;
    const refresh = async () => {
      if (version !== sessionVersion) return false;
      const r = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: resume ? { "X-KHub-Resume": "1" } : undefined,
        signal: AbortSignal.timeout(15000),
      });
      if (version !== sessionVersion) return false;
      if (r.status === 401) {
        token = "";
        return false;
      }
      if (!r.ok) {
        const seconds = Number(r.headers.get("Retry-After"));
        throw new ApiError(
          "Chưa thể làm mới phiên đăng nhập. Vui lòng thử lại.",
          r.status,
          [],
          Number.isFinite(seconds) && seconds > 0
            ? Math.ceil(seconds)
            : undefined,
        );
      }
      const data = await r.json();
      if (version !== sessionVersion) return false;
      if (typeof data.access_token !== "string" || !data.access_token) {
        throw new ApiError(
          "Máy chủ trả về phiên không hợp lệ. Vui lòng thử lại.",
          502,
        );
      }
      token = data.access_token;
      return true;
    };
    // Serialize across tabs, but release the lock before waiting on Retry-After.
    const locks = globalThis.navigator?.locks;
    const attempt = () =>
      locks
        ? locks.request(
            "khub-auth-refresh",
            { signal: AbortSignal.timeout(60000) },
            refresh,
          )
        : refresh();
    refreshPromise = attempt()
      .catch(async (error: unknown) => {
        if (
          !resume ||
          !(error instanceof ApiError) ||
          error.status !== 429 ||
          !error.retryAfter ||
          error.retryAfter > 60
        )
          throw error;
        const delay = error.retryAfter * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
        if (version !== sessionVersion) return false;
        return attempt();
      })
      .catch((error: unknown) => {
        if (version !== sessionVersion) return false;
        if (error instanceof ApiError) throw error;
        throw new ApiError(
          "Không kết nối được để làm mới phiên. Vui lòng thử lại.",
          0,
        );
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}
export function analyticsStream(signal: AbortSignal) {
  return eventStream("/admin/analytics/events", signal);
}

export function swapStream(branch: string, signal: AbortSignal) {
  return eventStream("/swap-requests/events", signal, branch);
}

async function eventStream(path: string, signal: AbortSignal, branch?: string) {
  const version = sessionVersion;
  const connect = () =>
    fetch("/api/v1" + path, {
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "text/event-stream",
        ...(branch ? { "X-Branch-ID": branch } : {}),
      },
    });
  let response = await connect();
  if (
    response.status === 401 &&
    version === sessionVersion &&
    !signal.aborted &&
    (await refreshSession())
  ) {
    response = await connect();
  }
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get("content-type")?.startsWith("text/event-stream")
  ) {
    throw new ApiError(
      "Không kết nối được cập nhật trực tiếp.",
      response.status,
    );
  }
  return response.body.pipeThrough(new TextDecoderStream()).getReader();
}

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  retry = true,
  idempotencyKey?: string,
  branchId = activeBranch,
  privacyVersion?: string,
): Promise<T> {
  const version = sessionVersion;
  if (!privacyVersion && needsEmailAcknowledgement(path, method, body))
    privacyVersion = await requestEmailAcknowledgement();
  if (version !== sessionVersion)
    throw new ApiError(
      "Phiên đăng nhập đã thay đổi. Vui lòng thao tác lại.",
      401,
    );
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (privacyVersion) headers["X-Privacy-Acknowledgement"] = privacyVersion;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (branchId && (!path.startsWith("/auth/") || path.startsWith("/auth/recovery-grants/")))
    headers["X-Branch-ID"] = branchId;
  if (
    !idempotencyKey &&
    method === "POST" &&
    (path.includes("/publish") ||
      path.includes("/swap-requests/") ||
      path.includes("/optimization-jobs"))
  )
    headers["Idempotency-Key"] = crypto.randomUUID();
  let response: Response;
  try {
    response = await fetch("/api/v1" + path, {
      method,
      headers,
      credentials: "include",
      signal: AbortSignal.timeout(30000),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Không kết nối được máy chủ. Kiểm tra kết nối và thử lại.",
      0,
    );
  }
  if (
    response.status === 403 &&
    typeof window !== "undefined" &&
    path !== "/me"
  )
    window.dispatchEvent(new Event("khub-permissions-changed"));
  if (response.status === 401 && retry && !path.startsWith("/auth/")) {
    if (version !== sessionVersion)
      throw new ApiError("Phiên đăng nhập đã thay đổi. Vui lòng tải lại.", 401);
    if (await refreshSession())
      return api<T>(
        path,
        method,
        body,
        false,
        headers["Idempotency-Key"],
        branchId,
        privacyVersion,
      );
    if (version === sessionVersion)
      window.dispatchEvent(new Event("khub-session-expired"));
  }
  const data = await response.json().catch(() => ({
    message: "Máy chủ đang không khả dụng. Vui lòng thử lại.",
  }));
  if (!response.ok) {
    const wait = Number(response.headers.get("Retry-After"));
    const retryAfter =
      Number.isFinite(wait) && wait > 0 ? Math.ceil(wait) : undefined;
    throw new ApiError(
      (data.message || "Không thể thực hiện thao tác.") +
        (response.status === 429 && retryAfter
          ? ` Thử lại sau ${retryAfter} giây.`
          : ""),
      response.status,
      data.field_errors || [],
      retryAfter,
      data.code,
      data.code === "EMPLOYEE_LIMIT_REACHED" ? data.employee_limit : undefined,
    );
  }
  return data;
}

// Keep the workplace resolved at login stable across refetches in this tab.
export async function loadWorkspace<T extends { role: string; branch: { id: string } }>() {
  const version = sessionVersion;
  const selected = activeBranch;
  const me = await api<T>("/me");
  if (version !== sessionVersion || selected !== activeBranch)
    throw new ApiError("Phiên làm việc đã thay đổi. Vui lòng tải lại.", 409);
  if (me.role !== "admin") {
    if (selected && selected !== me.branch.id)
      throw new ApiError("Cơ sở đã thay đổi. Vui lòng chọn lại cơ sở.", 403);
    if (!selected && me.role === "employee") setActiveBranch(me.branch.id);
  }
  return me;
}

export function sendEmployeeRequest(branchId: string, data: unknown) {
  if (!branchId || branchId !== activeBranch)
    throw new ApiError("Cơ sở đã thay đổi. Vui lòng mở lại yêu cầu.", 409);
  return api("/mobile/requests", "POST", data, true, undefined, branchId);
}

export function selectBranch(id: string, role: "owner" | "employee" = "owner") {
  setActiveBranch(id);
  window.location.assign(role === "employee" ? "/employee" : "/app");
}

export async function guideEvents<T>(
  question: string,
  onStage: (stage: string, elapsed: number) => void,
  signal?: AbortSignal,
  retry = true,
): Promise<T> {
  const version = sessionVersion;
  const response = await fetch("/api/v1/project-knowledge/stream", {
    method: "POST",
    credentials: "include",
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(30000)])
      : AbortSignal.timeout(30000),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(activeBranch ? { "X-Branch-ID": activeBranch } : {}),
    },
    body: JSON.stringify({ question }),
  });
  if (
    response.status === 401 &&
    retry &&
    version === sessionVersion &&
    (await refreshSession())
  )
    return guideEvents(question, onStage, signal, false);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(
      error.message || "Chưa gửi được câu hỏi.",
      response.status,
    );
  }
  if (!response.body) throw new Error("Không nhận được phản hồi từ trợ lý.");
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const part = await reader.read();
      buffer += decoder.decode(part.value, { stream: !part.done });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (version !== sessionVersion)
          throw new Error("Phiên đăng nhập đã thay đổi.");
        if (event.stage === "error") throw new Error(event.message);
        if (event.stage === "complete") return event.result as T;
        onStage(event.stage, event.elapsed_ms);
      }
      if (part.done) break;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  throw new Error("Phản hồi bị gián đoạn. Bạn thử gửi lại nhé.");
}
