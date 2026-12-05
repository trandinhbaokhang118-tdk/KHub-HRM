export const PRIVACY_VERSION = "2026-12-05.1";
export function needsEmailAcknowledgement(
  path: string,
  method: string,
  body: unknown,
) {
  if (method !== "POST") return false;
  const data =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  return (
    path === "/auth/register-owner/resend" ||
    /^\/employees\/[^/]+\/account-invitation$/.test(path) ||
    path === "/employee-records/invitation" ||
    (path === "/employee-records" && data.send_invitation !== false) ||
    (path === "/employee-records/import" &&
      (data.send_invitation_email === true || data.create_invitations === true))
  );
}
export function requestEmailAcknowledgement(): Promise<string> {
  return new Promise((resolve, reject) => {
    window.dispatchEvent(
      new CustomEvent("khub-privacy-request", {
        detail: {
          resolve: () => resolve(PRIVACY_VERSION),
          reject: () =>
            reject(
              new Error("Chưa đồng ý chính sách bảo mật; email chưa được gửi."),
            ),
        },
      }),
    );
  });
}
