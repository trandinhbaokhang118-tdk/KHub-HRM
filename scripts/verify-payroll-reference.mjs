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
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const writes = [];
    const slip = {
      id: "p1",
      name: "Nhân viên mẫu",
      status: "approved",
      remaining_vnd: 300000,
      total_vnd: 300000,
      paid_vnd: 0,
      snapshot: { seconds: 36000, days: [] },
    };
    await page.route("**/api/**", async (r) => {
      const p = new URL(r.request().url()).pathname.replace("/api/v1", "");
      let body = [];
      if (p === "/auth/refresh") body = { access_token: "fixture" };
      if (p === "/me")
        body = {
          id: "owner",
          name: "Owner",
          role: "owner",
          can_manage_branch: true,
          mfa_verified: true,
          branch: { id: "b", name: "Khub", active: true },
        };
      if (p === "/branches") body = [{ id: "b", name: "Khub", active: true }];
      if (p === "/payroll/access") body = { enabled: true, plan_name: "KH10" };
      if (p === "/payroll") body = { items: [slip], total: 1 };
      if (p === "/payroll/deliveries/send") {
        writes.push(r.request().postDataJSON());
        body = { sent: 1 };
      }
      if (p === "/payroll/p1/payments") {
        writes.push(r.request().postDataJSON());
        body = { id: "receipt" };
      }
      await r.fulfill({ json: body });
    });
    await page.goto("http://localhost:5173/payroll?month=2026-12");
    await page.getByRole("button", { name: "Thao tác", exact: true }).click();
    await page
      .getByRole("button", { name: "Gửi phiếu lương", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCSS("max-width", "1000px");
    await page.getByLabel("Ngày hết hạn xác nhận").fill("2026-12-10");
    await page.getByLabel("Giờ hết hạn xác nhận").fill("10:00");
    await page.screenshot({ path: `.run/payroll-send-${width}.png` });
    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Đã gửi 1");
    expect(writes[0].deadline).toBe("2026-12-10T03:00:00.000Z");
    await page
      .getByRole("button", { name: "Đóng", exact: true })
      .last()
      .click();
    await page.getByRole("button", { name: "Thao tác", exact: true }).click();
    await page
      .getByRole("button", { name: "Thanh toán lương", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Thanh toán", exact: true }),
    ).toBeEnabled();
    await page.screenshot({ path: `.run/payroll-pay-${width}.png` });
    await page.getByRole("button", { name: "Thanh toán", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(
      "Đã ghi nhận thanh toán 1",
    );
    expect(writes[1].amount_vnd).toBe(300000);
    expect(writes[1].method).toBe("bank_transfer");
    expect(errors).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    console.log(JSON.stringify({ width, send: true, pay: true, errors }));
    await page.close();
  }
} finally {
  await browser.close();
}
