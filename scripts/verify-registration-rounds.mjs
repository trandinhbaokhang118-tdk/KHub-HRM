import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const branch = { id: "branch", name: "KHub", active: true, demo: true };
    const period = {
      id: "period",
      start_at: "2030-01-07T00:00:00+07:00",
      end_at: "2030-01-14T00:00:00+07:00",
      deadline: "2030-01-06T23:59:00+07:00",
      registration_open: false,
    };
    const row = {
      employee_id: "e",
      employee_name: "Nhân viên A",
      shift_id: "s",
      label: "Ca sáng",
      start_at: "2030-01-07T08:00:00+07:00",
      end_at: "2030-01-07T12:00:00+07:00",
    };
    const history = [
      {
        number: 1,
        created_at: period.deadline,
        count: 1,
        added: [row],
        removed: [],
        actor_id: "owner",
        warnings: [],
      },
    ];
    let reopened = false,
      deadline = period.deadline;
    const writes = [];
    await page.route("**/api/**", (route) => {
      const req = route.request(),
        p = new URL(req.url()).pathname.replace("/api/v1", "");
      let body = [];
      if (p === "/auth/refresh") body = { access_token: "fixture" };
      else if (p === "/me")
        body = {
          id: "owner",
          role: "owner",
          name: "Chủ cơ sở",
          can_manage_branch: true,
          branch,
          mfa_verified: true,
          mfa_enabled: true,
        };
      else if (p === "/branches") body = [branch];
      else if (p === "/periods") body = [period];
      else if (p === "/registration-settings")
        body = { enabled: true, version: 1 };
      else if (p === "/periods/period/registrations")
        body = reopened || history.length > 1 ? [] : [row];
      else if (p === "/registration-settings/period/reopen") {
        writes.push(req.postDataJSON());
        deadline = writes[0].deadline;
        reopened = true;
      } else if (p === "/registration-settings/period/review") {
        if (req.method() === "POST") {
          writes.push(req.postDataJSON());
          reopened = false;
          history.push({
            ...history[0],
            number: 2,
            count: 0,
            added: [],
            removed: [row],
          });
        }
        body = {
          version: history.length,
          can_reopen: !reopened,
          reviewed: !reopened,
          reopened,
          token: "sample",
          count: history.at(-1).count,
          added: [],
          removed: reopened ? [row] : [],
          warnings: [],
          closes_at: deadline,
          history,
        };
      }
      return route.fulfill({ json: body });
    });
    await page.goto(
      (process.env.KHUB_TEST_ORIGIN || "http://127.0.0.1:5187") +
        "/schedule/review",
      { waitUntil: "domcontentloaded" },
    );
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click({ timeout: 35000 });
    await click("Mở lại đăng ký");
    await page.locator("input[name=deadline]").fill("2030-01-07T07:00");
    await click("Xác nhận mở lại");
    await click("Duyệt thay đổi");
    await expect(page.getByRole("dialog")).toContainText("Hủy (1)");
    await click("Xác nhận duyệt đăng ký");
    await expect(page.locator(".rr-round details")).toHaveCount(2);
    await page.locator(".rr-round summary").first().click();
    await expect(page.locator(".rr-round details").first()).toContainText(
      "Nhân viên A",
    );
    expect(writes).toEqual([
      { version: 1, deadline: "2030-01-07T00:00:00.000Z" },
      { token: "sample", close_unchanged: false },
    ]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
    console.log(width, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
