import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/**", async (route) => {
    const u = new URL(route.request().url());
    const p = u.pathname.replace("/api/v1", "");
    let body = [];
    if (p === "/auth/refresh") body = { access_token: "fixture" };
    else if (p === "/me")
      body = {
        id: "owner",
        name: "Owner",
        role: "owner",
        can_manage_branch: true,
        mfa_verified: true,
        branch: { id: "b", name: "Khub", revision: 1 },
      };
    else if (p === "/branches")
      body = [{ id: "b", name: "Khub", active: true }];
    else if (p === "/internal-posts")
      body = {
        items: [
          {
            id: "post",
            kind: u.searchParams.get("kind"),
            title: "Kỹ năng phục vụ khách hàng hiệu quả",
            excerpt: "Nội dung",
            latest_revision: 1,
            active_revision: 1,
            version: 2,
            archived: false,
            read_count: 2,
          },
        ],
        total: 1,
      };
    else if (p === "/internal-posts/post")
      body = {
        id: "post",
        revisions: [
          {
            id: "r",
            revision: 1,
            title: "Kỹ năng phục vụ khách hàng hiệu quả",
            body: "Nội dung",
            published: true,
          },
        ],
        events: [],
      };
    await route.fulfill({ json: body });
  });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "bulletins",
      "announcements",
      "messages",
      "policies",
    ]) {
      await page.goto("http://localhost:5173/internal/" + route);
      await expect(page.locator(".communications-table tbody tr")).toHaveCount(
        1,
        { timeout: 30000 },
      );
      await expect(page.locator(".communications-table th")).toHaveCount(7);
      await expect(
        page.getByRole("button", { name: "Thêm mới", exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
    }
    await page.screenshot({
      path: ".run/communications-" + width + ".png",
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Thêm mới", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Tiêu đề nội dung" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  console.log(
    "PASS four categories, seven columns, add form, 1440/390 no overflow",
  );
} finally {
  await browser.close();
}
