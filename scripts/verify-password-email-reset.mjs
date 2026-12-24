import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 390, 320]) {
    const p = await b.newPage({
      isMobile: width < 820,
      hasTouch: width < 820,
      viewport: { width, height: width === 390 ? 670 : 720 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    let attempts = 0;
    await p.route("**/api/**", async (r) => {
      const path = new URL(r.request().url()).pathname.replace("/api/v1", "");
      if (path === "/auth/refresh" || path === "/me")
        return r.fulfill({ status: 401, json: { message: "Not signed in" } });
      if (path === "/auth/google/status")
        return r.fulfill({ json: { configured: false } });
      if (path === "/auth/password-email/start") {
        expect(
          r.request().headers()["x-privacy-acknowledgement"],
        ).toBeUndefined();
        return r.fulfill({
          status: 201,
          json: {
            challenge: "x".repeat(43),
            expires_in: 300,
            resend_after: 60,
          },
        });
      }
      if (path === "/auth/password-email/confirm") {
        expect(
          r.request().headers()["x-privacy-acknowledgement"],
        ).toBeUndefined();
        attempts++;
        const body = r.request().postDataJSON();
        expect(body.challenge).toBe("x".repeat(43));
        if (attempts === 1)
          return r.fulfill({
            status: 422,
            json: { message: "Mã không hợp lệ, đã hết hạn hoặc đã sử dụng." },
          });
        return r.fulfill({ json: { ok: true } });
      }
      return r.fulfill({ json: [] });
    });
    async function checkWidth() {
      for (const input of await p.locator(".portal-form-card input:visible").all()) {
        await input.focus();
        if (width < 820) await expect(input).toHaveCSS("font-size", "16px");
        const box = await input.boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      const contentWidth = await p.evaluate(() => document.documentElement.scrollWidth);
      expect(contentWidth).toBeLessThanOrEqual(width);
    }
    await p.goto("http://localhost:5173/forgot-password");
    await expect(
      p.getByRole("heading", { name: "Đặt lại mật khẩu", exact: true }),
    ).toBeVisible();
    const email = width === 320 ? "a".repeat(55) + "@example.test" : "test@example.test";
    await p.locator("input[name=email]").fill(email);
    await checkWidth();
    await expect(
      p.getByRole("button", { name: "Gửi mã xác thực", exact: true }),
    ).toBeEnabled();
    await expect(p.locator(".privacy-acknowledgement")).toHaveCount(0);
    expect(
      await p.evaluate(
        () => document.documentElement.scrollHeight <= innerHeight + 1,
      ),
    ).toBe(true);
    await p.screenshot({ path: `.run/password-reset-email-${width}.png` });
    await p
      .getByRole("button", { name: "Gửi mã xác thực", exact: true })
      .click();
    await expect(
      p.getByRole("heading", { name: "Nhập mật khẩu mới", exact: true }),
    ).toBeVisible();
    await expect(
      p.getByRole("button", { name: /Gửi lại mã sau/ }),
    ).toBeDisabled();
    await expect(p.locator(".privacy-acknowledgement")).toHaveCount(0);
    await expect(
      p.getByRole("button", { name: "Đổi email", exact: true }),
    ).toHaveCount(0);
    expect(
      await p.evaluate(
        () => document.documentElement.scrollHeight <= innerHeight + 1,
      ),
    ).toBe(true);
    await checkWidth();
    await p.clock.install();
    await p.clock.fastForward(61_000);
    const resend = p.getByRole("button", { name: "Gửi lại mã", exact: true });
    await expect(resend).toBeEnabled();
    await expect(resend).toHaveCSS("color", "rgb(7, 90, 156)");
    await expect(resend).toHaveCSS("text-decoration-line", "underline");
    await resend.click();
    await expect(
      p.getByRole("button", { name: /Gửi lại mã sau/ }),
    ).toBeDisabled();
    await p.locator("input[name=code]").fill("123456");
    await p.locator("input[name=password]").fill("Reset-Password-2026!");
    await p.locator("input[name=confirm]").fill("Different-password!");
    await p.getByRole("button", { name: "Xác nhận", exact: true }).click();
    expect(attempts).toBe(0);
    await p.locator("input[name=confirm]").fill("Reset-Password-2026!");
    await p.getByRole("button", { name: "Xác nhận", exact: true }).click();
    await expect(
      p.getByText("Mã không hợp lệ, đã hết hạn hoặc đã sử dụng.", {
        exact: true,
      }),
    ).toBeVisible();
    await checkWidth();
    await p.screenshot({ path: `.run/password-reset-code-${width}.png` });
    await p.getByRole("button", { name: "Xác nhận", exact: true }).click();
    await expect(
      p.getByRole("heading", { name: "Mật khẩu đã được đổi.", exact: true }),
    ).toBeVisible();
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    ).toBe(false);
    expect(errors).toEqual([]);
    console.log(
      "PASS",
      width,
      "email/code/mismatch/error/success/cooldown/nooverflow",
    );
    await p.close();
  }
} finally {
  await b.close();
}
