import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const items = [
    {
      id: "p1",
      title: "Tuyển Thu ngân",
      position: "Thu ngân",
      description: "Nhận hồ sơ tại chi nhánh.",
      slots: 2,
      hired: 1,
      candidate_count: 3,
      status: "open",
      version: 1,
      created_at: "2026-12-04T00:00:00Z",
    },
    {
      id: "p2",
      title: "Tuyển Nhân viên phục vụ",
      position: "Phục vụ",
      description: "Ca sáng và ca tối.",
      slots: 4,
      hired: 0,
      candidate_count: 5,
      status: "draft",
      version: 1,
      created_at: "2026-12-04T00:00:00Z",
    },
  ];
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
    if (path === "/recruitment/posts/p2/delete") {
      items[1].deleted = true;
      items[1].status = "closed";
      items[1].version = 2;
      await route.fulfill({ json: items[1] });
      return;
    }
    let body = [];
    if (path === "/auth/refresh") body = { access_token: "fixture" };
    else if (path === "/me")
      body = {
        id: "owner",
        name: "Owner",
        role: "owner",
        can_manage_branch: true,
        mfa_enabled: true,
        mfa_verified: true,
        branch: { id: "b", name: "KHub Coffee · Nguyễn Huệ", revision: 1 },
      };
    else if (path === "/branches")
      body = [{ id: "b", name: "KHub Coffee · Nguyễn Huệ", active: true }];
    else if (path === "/recruitment/posts")
      body = {
        items: items.filter(
          (item) =>
            !!item.deleted ===
            (new URL(route.request().url()).searchParams.get("deleted") ===
              "true"),
        ),
        total: items.filter(
          (item) =>
            !!item.deleted ===
            (new URL(route.request().url()).searchParams.get("deleted") ===
              "true"),
        ).length,
      };
    await route.fulfill({ json: body });
  });
  await page.goto("http://localhost:5173/recruitment/posts");
  await expect(
    page.getByRole("button", { name: "Xem tin Tuyển Thu ngân", exact: true }),
  ).toBeVisible();
  const checkboxSizes = await page
    .locator(".recruitment-selection-cell input")
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return { width: r.width, height: r.height };
      }),
    );
  expect(checkboxSizes[0].width).toBeCloseTo(18, 1);
  expect(checkboxSizes[0].height).toBeCloseTo(18, 1);
  expect(checkboxSizes[0].width).toBeCloseTo(checkboxSizes[1].width, 1);
  expect(checkboxSizes[0].height).toBeCloseTo(checkboxSizes[1].height, 1);
  console.log("Checkbox actual sizes:", JSON.stringify(checkboxSizes));
  await page
    .getByRole("checkbox", { name: "Chọn tất cả tin trên trang" })
    .check();
  await expect(
    page.getByRole("checkbox", { name: "Chọn tin Tuyển Thu ngân" }),
  ).toBeChecked();
  await page
    .getByRole("checkbox", { name: "Chọn tin Tuyển Thu ngân" })
    .uncheck();
  expect(
    await page
      .getByRole("checkbox", { name: "Chọn tất cả tin trên trang" })
      .evaluate((el) => el.checked),
  ).toBe(true);
  await page.getByRole("button", { name: "Bỏ chọn", exact: true }).click();
  await page
    .getByRole("button", { name: "Xem tin Tuyển Thu ngân", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Nhận hồ sơ tại chi nhánh.",
  );
  await page.screenshot({ path: ".run/recruitment-detail-1600.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth > el.clientWidth),
  ).toBe(false);
  await page.screenshot({ path: ".run/recruitment-detail-390.png" });
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Sửa tin Tuyển Thu ngân", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByRole("textbox", { name: "Tiêu đề tin" }),
  ).toHaveValue("Tuyển Thu ngân");
  await page.screenshot({ path: ".run/recruitment-editor-1600.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth > el.clientWidth),
  ).toBe(false);
  await page.screenshot({ path: ".run/recruitment-editor-390.png" });
  await page.setViewportSize({ width: 1600, height: 900 });

  await page.keyboard.press("Escape");
  await expect(
    page.locator(".recruitment-pagination .page-navigation"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Trang sau", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("checkbox", { name: "Chọn tất cả tin trên trang" }),
  ).toBeVisible();
  await expect(page.locator(".app-footer")).toBeHidden();
  const sizeRequest = page.waitForRequest(
    (request) =>
      request.url().includes("/recruitment/posts?") &&
      request.url().includes("page_size=20"),
  );
  await page
    .getByRole("combobox", { name: "Số tin mỗi trang" })
    .selectOption("20");
  await sizeRequest;
  expect(
    await page
      .locator(".recruitment-list")
      .evaluate((el) => el.scrollWidth > el.clientWidth),
  ).toBe(false);
  const recordState = page.getByRole("combobox", {
    name: "Trạng thái tin tuyển dụng",
    exact: true,
  });
  await page
    .getByRole("button", { name: "Bộ lọc bổ sung", exact: true })
    .click();
  await recordState.selectOption("deleted");
  await expect(page.getByText("Không có tin đã xóa phù hợp.")).toBeVisible();
  await expect(page.getByText("Tuyển Thu ngân", { exact: true })).toHaveCount(
    0,
  );
  await recordState.selectOption("active");
  await page
    .getByRole("button", {
      name: "Xóa tin Tuyển Nhân viên phục vụ",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Xác nhận xóa", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Xem tin Tuyển Nhân viên phục vụ",
      exact: true,
    }),
  ).toHaveCount(0);
  await recordState.selectOption("deleted");
  await expect(
    page.getByRole("button", {
      name: "Xem tin Tuyển Nhân viên phục vụ",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Xóa tin Tuyển Nhân viên phục vụ",
      exact: true,
    }),
  ).toHaveCount(0);
  await recordState.selectOption("active");
  await page.screenshot({ path: ".run/recruitment-list-1600.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .locator(".recruitment-list")
    .evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect(
    page.getByRole("button", { name: "Xem tin Tuyển Thu ngân", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await page.screenshot({ path: ".run/recruitment-list-390.png" });
  await expect(page.locator(".app-footer")).toBeHidden();
  expect(errors).toEqual([]);
  console.log(
    "PASS: selection/indeterminate/clear, view modal, edit form, sticky actions, 1600/390, no page errors; API fixture",
  );
  const publicPage = await browser.newPage();
  await publicPage.goto("https://khub.io.vn/employees");
  console.log("Public employee page URL:", publicPage.url());
  console.log(
    "Public shows login:",
    (await publicPage.locator('input[type="password"]').count()) > 0,
  );
} finally {
  await browser.close();
}
