import { ApiError } from "./api";
import { authEnglish, type AuthMessage } from "./auth-messages";
import type { Locale } from "./locale";

// Translate known server messages; unknown failures keep an honest, generic description.
export function accountError(error: unknown, locale: Locale): unknown {
  if (locale === "vi") return error;
  const original = error instanceof Error ? error.message : "";
  const message = authEnglish[original as AuthMessage];
  if (!(error instanceof ApiError))
    return new Error(
      message || "Unable to complete this action. Please try again.",
    );
  const statusMessages: Record<number, string> = {
    0: "Unable to connect to the server. Check your connection and try again.",
    401: "Unable to verify your account. Please check your credentials or code.",
    403: "Access is not allowed. Contact your administrator.",
    409: "This information already exists or conflicts with another record.",
    422: "Please check the information you entered and try again.",
    429: "Too many attempts. Please wait before trying again.",
    500: "The server encountered an error. Please try again later.",
    503: "The service is temporarily unavailable. Please try again later.",
  };
  const description =
    error.code === "MFA_INVALID"
      ? authEnglish["Mã xác thực không đúng, đã dùng hoặc hết hạn."]
      : message ||
        statusMessages[error.status] ||
        "Unable to complete this action. Please try again.";
  const wait =
    error.status === 429 && error.retryAfter
      ? ` Try again in ${error.retryAfter} seconds.`
      : "";
  // Field names are contract identifiers, never display unlocalized server validation text.
  const fieldLabels: Record<string, string> = {
    login: "Account",
    password: "Password",
    invitation: "Invitation code",
    token: "Code",
    otp: "Verification code",
  };
  return new ApiError(
    description + wait,
    error.status,
    error.fields.map((field) => ({
      field: fieldLabels[field.field] || "Field",
      message: "Please check this value.",
    })),
    error.retryAfter,
    error.code,
  );
}
