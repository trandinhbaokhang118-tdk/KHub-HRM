import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const dir = new URL(
  "../docs/verification/remaining-hrm-2026-11-18/google-browser/",
  import.meta.url,
);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    let authenticated = false,
      configured = true,
      linked = false;
    const errors = [],
      writes = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("https://accounts.google.com/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<h1>Google consent fixture</h1>",
      }),
    );
    await page.route("**/api/**", async (route) => {
      const r = route.request(),
        u = new URL(r.url()),
        p = u.pathname.replace("/api/v1", ""),
        d = r.postData() ? r.postDataJSON() : null;
      let body = [],
        status = 200;
      const branch = {
        id: "b",
        name: "Cơ sở kiểm chứng",
        active: true,
        revision: 1,
        rest_minutes: 660,
        daily_minutes: 480,
      };
      if (p === "/auth/refresh") {
        if (authenticated) body = { access_token: "fixture" };
        else {
          status = 401;
          body = { message: "No fixture session" };
        }
      } else if (p === "/auth/google/status")
        body = {
          configured,
          redirect_uri: "http://localhost:5173/api/v1/auth/google/callback",
        };
      else if (p === "/auth/google/start" || p === "/auth/google/link/start") {
        writes.push({ path: p, ...d });
        body = {
          authorization_url:
            "https://accounts.google.com/o/oauth2/v2/auth?state=fixture",
        };
      } else if (p === "/auth/google/mfa") {
        expect(d.otp).toBe("123456");
        authenticated = true;
        writes.push(d);
        body = { access_token: "fixture" };
      } else if (p === "/me")
        body = {
          id: "actor",
          name: "Nhân viên kiểm chứng",
          role: "employee",
          permissions: [],
          permission_scopes: {},
          employee_id: "e",
          can_manage_branch: false,
          mfa_enabled: true,
          mfa_verified: true,
          branch,
        };
      else if (p === "/branches") body = [branch];
      else if (p === "/auth/google/identity") {
        if (r.method() === "DELETE") {
          expect(d.password).toBe("fixture-password");
          linked = false;
          writes.push(d);
        }
        body = { linked, email: linked ? "linked@example.test" : null };
      }
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    });
    await page.goto("http://localhost:5173/login");
    await expect(
      page.getByRole("button", { name: "Tiếp tục với Google", exact: true }),
    ).toHaveAttribute("aria-disabled", "false");
    await page
      .getByRole("button", { name: "Tiếp tục với Google", exact: true })
      .click();
    await expect(page).toHaveURL(/accounts\.google\.com/);
    expect(writes[0].path).toBe("/auth/google/start");
    await page.goto("http://localhost:5173/login?google=mfa");
    await expect(
      page.getByLabel("Mã xác thực hoặc mã khôi phục"),
    ).toBeVisible();
    await expect(page.getByLabel("Tài khoản", { exact: true })).toHaveCount(0);
    await page.getByLabel("Mã xác thực hoặc mã khôi phục").fill("123456");
    await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
    await expect(page).toHaveURL(/\/app$/);
    await page.goto("http://localhost:5173/settings");
    await page
      .getByRole("button", { name: "Liên kết Google", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByLabel("Mật khẩu xác nhận liên kết Google")
      .fill("fixture-password");
    await dialog
      .getByRole("button", { name: "Xác nhận và chọn Google", exact: true })
      .click();
    await expect(page).toHaveURL(/accounts\.google\.com/);
    expect(writes.at(-1).path).toBe("/auth/google/link/start");
    linked = true;
    await page.goto("http://localhost:5173/settings?google=linked");
    await expect(page.locator("main")).toContainText("linked@example.test");
    await page
      .getByRole("button", { name: "Gỡ liên kết Google", exact: true })
      .click();
    await dialog
      .getByLabel("Mật khẩu xác nhận liên kết Google")
      .fill("fixture-password");
    await dialog
      .getByRole("button", { name: "Xác nhận gỡ Google", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Liên kết Google", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: new URL(`google-settings-${width}.png`, dir).pathname.replace(
        /^\/(\w:)/,
        "$1",
      ),
      fullPage: true,
    });
    authenticated = false;
    configured = false;
    await page.goto("http://localhost:5173/login");
    await expect(page.getByRole("button", { name: "Tiếp tục với Google", exact: true })).toHaveAttribute("aria-disabled","true");
    await expect(page.locator("#google-status")).toContainText(
      "chưa được cấu hình",
    );
    expect(errors).toEqual([]);
    results.push({
      width,
      googleStart: true,
      mfaWithoutPasswordReplay: true,
      explicitLink: true,
      unlink: true,
      missingConfigHonest: true,
      errors,
    });
    await page.close();
  }
  await fs.writeFile(
    new URL("results.json", dir),
    JSON.stringify(
      {
        scope:
          "Browser OIDC API/consent fixtures; crypto and PostgreSQL tested separately",
        results,
      },
      null,
      2,
    ),
  );
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
