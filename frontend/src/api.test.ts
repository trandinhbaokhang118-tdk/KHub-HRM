import { afterEach, expect, it, vi } from "vitest";
import {
  api,
  ApiError,
  setToken,
  setActiveBranch,
  refreshSession,
} from "./api";
afterEach(() => {
  vi.unstubAllGlobals();
  setToken("");
  setActiveBranch("");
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
  const fetcher = vi
    .fn()
    .mockResolvedValue(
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
