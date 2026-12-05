import { createRequire } from "node:module";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.stack));
  page.on("console", (msg) => {
    if (msg.type() === "error")
      console.log("CONSOLE", msg.text().slice(0, 600));
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let greeting = { message: "Chúc bạn một ngày làm việc hiệu quả", version: 0 },
    conflict = false,
    employee = false,
    empty = false,
    lastQuery;
  await page.route("**/api/**", async (route) => {
    const u = new URL(route.request().url()),
      p = u.pathname.replace("/api/v1", "");
    let body = [];
    if (p === "/auth/refresh") body = { access_token: "fixture" };
    else if (p === "/me")
      body = {
        id: employee ? "e" : "owner",
        name: "Nhân viên",
        role: employee ? "employee" : "owner",
        employee_id: employee ? "e" : null,
        can_manage_branch: !employee,
        mfa_verified: true,
        branch: { id: "b", name: "Khub", revision: 1 },
      };
    else if (p === "/branches")
      body = [{ id: "b", name: "Khub", active: true }];
    else if (p === "/internal-posts/greeting") {
      if (route.request().method() === "PUT") {
        const data = route.request().postDataJSON();
        if (conflict) {
          await route.fulfill({
            status: 409,
            json: { message: "Dữ liệu đã thay đổi" },
          });
          return;
        }
        expect(data.version).toBe(greeting.version);
        greeting = { message: data.message, version: greeting.version + 1 };
      }
      body = greeting;
    } else if (p === "/internal-posts") {
      lastQuery = u.searchParams;
      body = {
        items: empty
          ? []
          : [
              {
                id: "post",
                kind: u.searchParams.get("kind"),
                title: "Nội quy chung",
                excerpt:
                  "Quán có hoạt động ổn định, khách hàng có hài lòng về chất lượng dịch vụ của quán hay không phụ thuộc phần lớn vào đội ngũ nhân viên. Vì vậy, việc nhân viên luôn chăm chỉ, có trách nhiệm, tuân thủ thực hiện đầy đủ mọi quy định là vô cùng quan trọng.",
                latest_revision: 1,
                active_revision: 1,
                version: 2,
                archived: false,
                read_count: 2,
              },
            ],
        total: empty ? 0 : 1,
      };
    } else if (p === "/internal-posts/post")
      body = {
        id: "post",
        revisions: [
          {
            id: "r",
            revision: 1,
            title: "Nội quy chung",
            body: "Nội dung",
            published: true,
          },
        ],
        events: [],
      };
    else if (p === "/attendance-device/status")
      body = {
        shifts: [],
        devices: [],
        policy: null,
        face: null,
        open_session: null,
      };
    else if (p === "/staff-tasks" || p === "/payroll" || p.startsWith("/attendance-device/sessions") || p.startsWith("/attendance-device/devices") || p.startsWith("/attendance-device/faces"))
      body = { items: [], total: 0 };
    await route.fulfill({ json: body });
  });
  for (const width of [1920, 390]) {
    await page.setViewportSize({ width, height: 940 });
    for (const [route, headers] of [
      [
        "bulletins",
        [
          "#",
          "Tiêu đề",
          "Chi nhánh áp dụng",
          "Bộ phận áp dụng",
          "Nhân viên đã xem",
          "Trạng thái",
          "Thao tác",
        ],
      ],
      [
        "announcements",
        [
          "#",
          "Tiêu đề",
          "Nội dung",
          "Chi nhánh áp dụng",
          "Bộ phận áp dụng",
          "Nhóm nhân viên",
          "Thao tác",
        ],
      ],
      ["policies", ["#", "Nội dung", "Trạng thái", "Thao tác"]],
    ]) {
      empty = route === "announcements";
      await page.goto("http://localhost:5173/internal/" + route);
      await expect(page.locator(".communications-table th")).toHaveText(
        headers,
        { timeout: 30000 },
      );
      if (empty)
        await expect(
          page.getByText("Chưa có dữ liệu", { exact: true }),
        ).toBeVisible();
      else
        await expect(
          page.locator(".communications-table tbody tr"),
        ).toHaveCount(1);
      const filter = page.locator(".communications-filter > select");
      await expect(filter).toBeVisible();
      expect((await filter.boundingBox()).height).toBe(44);
      expect(
        (
          await page
            .getByRole("button", { name: "Lọc", exact: true })
            .boundingBox()
        ).height,
      ).toBe(44);
      await page.getByRole("button", { name: "Lọc", exact: true }).hover();
      await expect
        .poll(() =>
          page
            .getByRole("button", { name: "Lọc", exact: true })
            .evaluate((el) => getComputedStyle(el).backgroundColor),
        )
        .toBe("rgb(7, 85, 142)");
      if (width === 1920)
        expect(
          await page
            .locator(".sidebar a.active")
            .first()
            .evaluate((el) => getComputedStyle(el).color),
        ).toBe("rgb(8, 105, 175)");
      const over = await page.evaluate(() => ({
        width: innerWidth,
        scroll: document.documentElement.scrollWidth,
        els: [
          ...document.querySelectorAll(
            ".communications-page,.communications-table-wrap,.main-content,.route-scene,.communications-toolbar,.communications-filter",
          ),
        ].map((el) => ({
          cl: el.className,
          w: el.getBoundingClientRect().width,
          x: el.getBoundingClientRect().x,
        })),
      }));
      if (over.scroll > over.width) {
        console.log("OVERFLOW", route, width, JSON.stringify(over));
        console.log(
          await page.evaluate(() =>
            [...document.querySelectorAll("body *")]
              .map((e) => ({
                cl: e.className,
                tag: e.tagName,
                r: e.getBoundingClientRect().right,
                w: e.getBoundingClientRect().width,
              }))
              .filter((e) => e.r > innerWidth && e.r < innerWidth + 60),
          ),
        );
        await page.screenshot({
          path: ".run/communications-overflow.png",
          fullPage: true,
        });
      }
      expect(over.scroll <= over.width).toBeTruthy();
      await page.screenshot({
        path: `.run/communications-${route}-${width}.png`,
        fullPage: true,
      });
    }
    await page.goto("http://localhost:5173/internal/messages");
    const input = page.getByRole("textbox", {
      name: "Nội dung thông điệp",
      exact: true,
    });
    await expect(input).toBeVisible({ timeout: 30000 });
    await input.fill(`Chúc bạn một ca làm vui vẻ ${width}`);
    await expect(
      page.locator(".communications-message-preview > p"),
    ).toHaveText(`Chúc bạn một ca làm vui vẻ ${width}`);
    await page.getByRole("button", { name: "Cập nhật", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Đã cập nhật thông điệp" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Sử dụng thông điệp mặc định" })
      .click();
    await expect(input).toHaveValue("Chúc bạn một ngày làm việc hiệu quả");
    conflict = true;
    await input.fill("Giữ nội dung khi có xung đột");
    await page.getByRole("button", { name: "Cập nhật", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(input).toHaveValue("Giữ nội dung khi có xung đột");
    conflict = false;
    await page.reload();
    await expect(input).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: `.run/communications-message-${width}.png`,
      fullPage: true,
    });
  }
  employee = true;
  empty = false;
  await page.goto("http://localhost:5173/employee");
  await expect(page.locator(".phone-home-hero > p")).toHaveText(
    greeting.message,
    { timeout: 30000 },
  );
  expect(errors).toEqual([]);
  console.log(
    "PASS: exact headers, branch/policy selects 44px, blue hover/selection, 1920/390, greeting save/default/conflict and employee home",
  );
} finally {
  await browser.close();
}
