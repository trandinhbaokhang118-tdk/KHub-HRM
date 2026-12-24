import { afterEach, expect, it, vi } from "vitest";
import {
  api,
  ApiError,
  setToken,
  setActiveBranch,
  refreshSession,
  loadWorkspace,
  sendEmployeeRequest,
} from "./api";
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setToken("");
  setActiveBranch("");
});
it("pins the displayed employee workplace and rejects a silent switch", async () => {
  const profile = (id: string) =>
    Response.json({ role: "employee", branch: { id } });
  const fetcher = vi.fn()
    .mockResolvedValueOnce(profile("fb"))
    .mockResolvedValueOnce(new Response("{}", { status: 401 }))
    .mockResolvedValueOnce(Response.json({ access_token: "renewed" }))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(profile("coffee"));
  vi.stubGlobal("fetch", fetcher);
  await loadWorkspace();
  await sendEmployeeRequest("fb", { kind: "feedback" });
  await expect(loadWorkspace()).rejects.toMatchObject({ status: 403 });
  for (const i of [1, 3, 4])
    expect(fetcher.mock.calls[i][1].headers["X-Branch-ID"]).toBe("fb");
  setActiveBranch("coffee");
  expect(() => sendEmployeeRequest("fb", {})).toThrow("Cơ sở đã thay đổi");
  expect(fetcher).toHaveBeenCalledTimes(5);
});

it("tab restore respects Retry-After once outside the browser lock", async () => {
  vi.useFakeTimers();
  const request = vi.fn((_name, _options, callback) => callback());
  vi.stubGlobal("navigator", { locks: { request } });
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      new Response("{}", { status: 429, headers: { "Retry-After": "3" } }),
    )
    .mockResolvedValueOnce(new Response('{"access_token":"restored"}'));
  vi.stubGlobal("fetch", fetcher);
  const pending = refreshSession(true);
  await vi.advanceTimersByTimeAsync(2999);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(await pending).toBe(true);
  expect(request).toHaveBeenCalledTimes(2);
});
it("logout while refresh is pending cannot restore a bearer token", async () => {
  let complete!: (response: Response) => void;
  const fetcher = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          complete = resolve;
        }),
    )
    .mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetcher);
  setToken("old-session");
  const pending = refreshSession();
  setToken("");
  complete(new Response('{"access_token":"stale-token"}', { status: 200 }));
  expect(await pending).toBe(false);
  await api("/me");
  expect(fetcher.mock.calls[1][1].headers.Authorization).toBeUndefined();
});
it("a stale unauthorized response cannot refresh a different signed-in account", async () => {
  let complete!: (response: Response) => void;
  const fetcher = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          complete = resolve;
        }),
    )
    .mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetcher);
  setToken("first-account");
  const pending = api("/employees");
  setToken("second-account");
  complete(new Response("{}", { status: 401 }));
  await expect(pending).rejects.toMatchObject({ status: 401 });
  expect(fetcher).toHaveBeenCalledTimes(1);
  await api("/me");
  expect(fetcher.mock.calls[1][1].headers.Authorization).toBe(
    "Bearer second-account",
  );
});
it("rate limit errors expose the server wait without replaying mutations", async () => {
  const fetcher = vi.fn().mockResolvedValue(
    new Response('{"message":"Thao tác quá nhiều."}', {
      status: 429,
      headers: { "Retry-After": "12" },
    }),
  );
  vi.stubGlobal("fetch", fetcher);
  await expect(
    api("/skills", "POST", { name: "Pha chế" }),
  ).rejects.toMatchObject({
    status: 429,
    retryAfter: 12,
    message: "Thao tác quá nhiều. Thử lại sau 12 giây.",
  });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
});
it.each([401, 429, 503, 0])(
  "only a definitive refresh rejection expires the session (%s)",
  async (status) => {
    const target = new EventTarget();
    const expired = vi.fn();
    target.addEventListener("khub-session-expired", expired);
    vi.stubGlobal("window", target);
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 401 }));
    if (status === 0) fetcher.mockRejectedValueOnce(new TypeError("offline"));
    else
      fetcher.mockResolvedValueOnce(
        new Response("{}", { status, headers: { "Retry-After": "5" } }),
      );
    fetcher.mockResolvedValueOnce(new Response("{}"));
    vi.stubGlobal("fetch", fetcher);
    setToken("existing-session");
    await expect(api("/me")).rejects.toMatchObject({ status });
    expect(expired).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
    await api("/me");
    expect(fetcher.mock.calls[2][1].headers.Authorization).toBe(
      status === 401 ? undefined : "Bearer existing-session",
    );
  },
);

it("refresh waits for the shared browser lock before reading the cookie", async () => {
  let acquire = () => {};
  const request = vi.fn(
    async (
      _name: string,
      _options: LockOptions,
      callback: () => Promise<boolean>,
    ) => {
      await new Promise<void>((resolve) => {
        acquire = resolve;
      });
      return callback();
    },
  );
  vi.stubGlobal("navigator", { locks: { request } });
  const fetcher = vi
    .fn()
    .mockResolvedValue(new Response('{"access_token":"renewed"}'));
  vi.stubGlobal("fetch", fetcher);
  const first = refreshSession(true);
  const second = refreshSession();
  expect(fetcher).not.toHaveBeenCalled();
  expect(request).toHaveBeenCalledTimes(1);
  acquire();
  expect(await Promise.all([first, second])).toEqual([true, true]);
  expect(fetcher).toHaveBeenCalledTimes(1);
  const options = fetcher.mock.calls[0][1];
  expect(options.headers["X-KHub-Resume"]).toBe("1");
  expect(options.signal).not.toBe(request.mock.calls[0][1].signal);
});
it("branch context accompanies business requests but not authentication and can be cleared", async () => {
  const fetcher = vi
    .fn()
    .mockImplementation(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetcher);
  setActiveBranch("owned-branch");
  await api("/employees");
  expect(fetcher.mock.calls[0][1].headers["X-Branch-ID"]).toBe("owned-branch");
  await api("/auth/logout", "POST");
  expect(fetcher.mock.calls[1][1].headers["X-Branch-ID"]).toBeUndefined();
  setActiveBranch("");
  await api("/me");
  expect(fetcher.mock.calls[2][1].headers["X-Branch-ID"]).toBeUndefined();
});
it("network outage becomes actionable error instead of unhandled fetch exception", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
  );
  await expect(api("/employees")).rejects.toMatchObject({
    status: 0,
    message: "Không kết nối được máy chủ. Kiểm tra kết nối và thử lại.",
  });
});
it("payment retry after token refresh keeps the same idempotency key and body", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      new Response('{"message":"Expired"}', { status: 401 }),
    )
    .mockResolvedValueOnce(
      new Response('{"access_token":"renewed"}', { status: 200 }),
    )
    .mockResolvedValueOnce(new Response('{"id":"receipt"}', { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  const body = { amount_vnd: 15000, reference: "receipt-qa" };
  await api(
    "/payroll/example/payments",
    "POST",
    body,
    true,
    "stable-payment-key",
  );
  expect(fetcher.mock.calls[0][1].headers["Idempotency-Key"]).toBe(
    "stable-payment-key",
  );
  expect(fetcher.mock.calls[2][1].headers["Idempotency-Key"]).toBe(
    "stable-payment-key",
  );
  expect(fetcher.mock.calls[2][1].body).toBe(fetcher.mock.calls[0][1].body);
  expect(fetcher.mock.calls[2][1].headers.Authorization).toBe("Bearer renewed");
});
it("HTML proxy outage remains a structured retryable service error", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        new Response("<html>Unavailable</html>", { status: 503 }),
      ),
  );
  await expect(api("/employees")).rejects.toBeInstanceOf(ApiError);
  await expect(api("/employees")).rejects.toMatchObject({
    status: 503,
    message: "Máy chủ đang không khả dụng. Vui lòng thử lại.",
  });
});
it("email confirmation cancelled before approval does not send any request", async () => {
  const target = new EventTarget();
  vi.stubGlobal("window", target);
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  target.addEventListener(
    "khub-privacy-request",
    (event) => (event as CustomEvent).detail.reject(),
    { once: true },
  );
  await expect(
    api("/employees/fixture/account-invitation", "POST"),
  ).rejects.toThrow("email chưa được gửi");
  expect(fetcher).not.toHaveBeenCalled();
});
it("logout while awaiting email confirmation cannot send with another session", async () => {
  const target = new EventTarget();
  vi.stubGlobal("window", target);
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  let approve!: () => void;
  target.addEventListener(
    "khub-privacy-request",
    (event) => {
      approve = (event as CustomEvent).detail.resolve;
    },
    { once: true },
  );
  const pending = api("/employees/fixture/account-invitation", "POST");
  setToken("different-session");
  approve();
  await expect(pending).rejects.toMatchObject({ status: 401 });
  expect(fetcher).not.toHaveBeenCalled();
});
it("inline invitation consent sends the policy header without a second dialog", async () => {
  const target = new EventTarget();
  vi.stubGlobal("window", target);
  const requestConsent = vi.fn();
  target.addEventListener("khub-privacy-request", requestConsent);
  const fetcher = vi
    .fn()
    .mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetcher);
  await api(
    "/employee-records/invitation",
    "POST",
    {},
    true,
    undefined,
    undefined,
    "2026-12-05.1",
  );
  expect(requestConsent).not.toHaveBeenCalled();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0][1].headers["X-Privacy-Acknowledgement"]).toBe(
    "2026-12-05.1",
  );
});
it("email confirmation version is sent only after explicit approval", async () => {
  const target = new EventTarget();
  vi.stubGlobal("window", target);
  const fetcher = vi
    .fn()
    .mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetcher);
  let approve!: () => void;
  target.addEventListener(
    "khub-privacy-request",
    (event) => {
      approve = (event as CustomEvent).detail.resolve;
    },
    { once: true },
  );
  const pending = api("/employee-records/import", "POST", {
    create_invitations: true,
    send_invitation_email: false,
  });
  expect(fetcher).not.toHaveBeenCalled();
  approve();
  await pending;
  expect(fetcher.mock.calls[0][1].headers["X-Privacy-Acknowledgement"]).toBe(
    "2026-12-05.1",
  );
});
