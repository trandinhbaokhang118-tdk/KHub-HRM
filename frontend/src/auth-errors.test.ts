import { expect, it } from "vitest";
import { ApiError } from "./api";
import { accountError } from "./auth-errors";

it("preserves the original Vietnamese error and metadata", () => {
  const error = new ApiError("Tài khoản hoặc mật khẩu không đúng.", 401);
  expect(accountError(error, "vi")).toBe(error);
});

it("uses the MFA code and keeps structured metadata", () => {
  const translated = accountError(new ApiError("server text", 401, [], undefined, "MFA_INVALID"), "en") as ApiError;
  expect(translated.message).toBe("The verification code is incorrect, expired, or already used.");
  expect(translated.code).toBe("MFA_INVALID");
  expect(translated.status).toBe(401);
});

it("keeps retry timing in English and localizes field validation", () => {
  const translated = accountError(new ApiError("Hạn mức. Thử lại sau 18 giây.", 429,
    [{ field: "password", message: "Server validation text" }], 18), "en") as ApiError;
  expect(translated.message).toContain("Try again in 18 seconds.");
  expect(translated.retryAfter).toBe(18);
  expect(translated.fields).toEqual([{ field: "Password", message: "Please check this value." }]);
});

it("unknown failures use a neutral fallback rather than inventing a cause", () => {
  expect((accountError(new ApiError("unknown reason", 422), "en") as Error).message)
    .toBe("Please check the information you entered and try again.");
});
