import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.on("pageerror", (e) => console.log(e.message));
    const branch = { id: "b", name: "KHub Coffee", active: true };
    const orders = [];
    const at = new Date().toISOString();
    await p.route("**/api/**", (r) => {
      const path = new URL(r.request().url()).pathname.replace("/api/v1", "");
      if (
        path.endsWith("/subscription/orders") &&
        r.request().method() === "POST"
      ) {
        const bid = path.split("/")[2];
        expect(r.request().headers()["x-branch-id"]).toBe(bid);
        orders.push(bid);
        return r.fulfill({ json: { order: { id: "test-" + bid } } });
      }
      return r.fulfill({
        json:
          {
            "/auth/refresh": { access_token: "fixture" },
            "/me": {
              id: "o",
              name: "Chủ quán",
              role: "owner",
              can_manage_branch: true,
              mfa_enabled: true,
              mfa_verified: true,
              branch,
            },
            "/branches": [branch, { ...branch, id: "c", name: "KHub Tea" }],
            "/notifications/unread-count": 22,
            "/brand/referrals": {
              code: "AC9327FE65",
              branch: branch.name,
              items: [],
            },
            "/brand/orders": {
              total: 1,
              items: [
                {
                  branch_id: "b",
                  branch: branch.name,
                  contact: "Chủ quán",
                  login: "demo@example.test",
                  id: "KH123456789abcdef987654321abcdef12",
                  status: "pending",
                  expires_at: "2030-12-12T00:00:00Z",
                  created_at: at,
                  amount_vnd: 150000,
                  plan_name: "KH10",
                  months: 1,
                },
              ],
            },
            "/brand/activity": {
              total: 1,
              actions: ["subscription.order.create"],
              items: [
                {
                  id: "a",
                  action: "subscription.order.create",
                  role: "owner",
                  actor: "Chủ quán",
                  branch: branch.name,
                  created_at: at,
                  resource: "KH1234",
                },
              ],
            },
          }[path] ?? [],
      });
    });
    for (const path of [
      "referral/overview",
      "license-history",
      "activity-log",
    ]) {
      await p.goto((process.argv[2] || "http://localhost:53338") + "/" + path, {
        waitUntil: "domcontentloaded",
        timeout: 100000,
      });
      await p.locator(".brand-history,.brand-ref").waitFor({ timeout: 80000 });
      await expect(p.locator(".brand-count")).toHaveText("22");
      await expect
        .poll(() => p.evaluate(() => document.body.scrollWidth))
        .toBe(width);
      console.log(
        width,
        path,
        await p.evaluate(() => [
          document.body.scrollWidth,
          document.querySelector(".brand-count")?.innerText,
          document
            .querySelector(".brand-ref,.brand-history")
            ?.getBoundingClientRect().width,
        ]),
      );
      if (path === "license-history")
        await p
          .getByRole("button", { name: "Mua bản quyền", exact: true })
          .click();
      await p.screenshot({
        path: ".run/brand-" + width + path.split("/")[0] + ".png",
      });
      if (path === "license-history") {
        await p.getByText("Mua cho nhiều chi nhánh").click();
        await expect(p.getByText("KHub Tea")).toBeVisible();
        await p.locator(".brand-choose input").first().check();
        await p.locator(".brand-choose input").last().check();
        await p.getByRole("button", { name: "Tạo đơn thanh toán" }).click();
        await expect.poll(() => orders.join(",")).toBe("b,c");
      }
      if (path === "activity-log") {
        await p.getByRole("button", { name: "Xem chi tiết" }).click();
        await expect(p.getByText(/Đối tượng:/)).toBeVisible();
      }
      if (width === 1440 && path === "referral/overview") {
        await p.getByRole("button", { name: "Mở menu tài khoản" }).click();
        await p.screenshot({ path: ".run/brand-menu.png" });
        await expect(p.getByText("Lịch sử mua bản quyền")).toBeVisible();
        await p.getByText("Xem lại hướng dẫn thiết lập").click();
        await expect(p.locator(".header-setup-steps")).toBeVisible();
      }
    }
    await p.close();
  }
} finally {
  await browser.close();
}
