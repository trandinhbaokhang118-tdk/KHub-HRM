import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const [width, role] of [
    [1440, "owner"],
    [390, "employee"],
    [390, "owner"],
    [1440, "employee"],
  ]) {
    const height = 850;
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    const branch = { id: "b", name: "KHub", active: true };
    const at = new Date().toISOString();
    const group = {
      id: "g",
      title: "Tám",
      created_by: role === "owner" ? "a" : "b",
      privacy: "public",
      branch_id: "b",
      group: true,
      created_at: at,
      updated_at: at,
      creator_name: "An",
      members: [
        { id: "a", name: "An" },
        { id: "b", name: "Bình" },
      ],
    };
    const messages = Array.from({ length: 70 }, (_, i) => ({
      id: "m" + i,
      body: "Tin thử " + i,
      sender_id: i % 2 ? "a" : "b",
      sender_name: i % 2 ? "An" : "Bình",
      created_at: at,
    }));
    await page.route("**/api/**", async (r) => {
      const req = r.request(),
        url = new URL(req.url()),
        path = url.pathname.replace("/api/v1", "");
      let body =
        {
          "/auth/refresh": { access_token: "fixture" },
          "/me": {
            id: "a",
            name: "An",
            role,
            can_manage_branch: role === "owner",
            employee_id: role === "employee" ? "emp" : null,
            mfa_enabled: true,
            mfa_verified: true,
            branch,
          },
          "/branches": [branch],
          "/mobile/conversations": [group],
          "/notifications/unread-count": 0,
        }[path] ?? [];
      if (path === "/mobile/conversations/g/messages") {
        if (req.method() === "POST") {
          messages.push({
            ...messages.at(-1),
            id: "new",
            body: req.postDataJSON().body,
          });
          body = { id: "new" };
        } else
          body =
            url.searchParams.get("page") === "2"
              ? messages.slice(0, 20)
              : messages.slice(-50);
      }
      if (path === "/mobile/conversations/g" && req.method() === "PATCH") {
        Object.assign(group, req.postDataJSON());
        body = group;
      }
      await r.fulfill({ json: body });
    });
    await page.goto(
      (process.argv[2] || "http://localhost:53340") + "/employee/messages",
      { waitUntil: "domcontentloaded", timeout: 90000 },
    );
    await page
      .locator(".hrm-conversation")
      .filter({ hasText: "Tám" })
      .first()
      .click({ timeout: 60000 });
    const feed = page.locator(".hrm-message-feed"),
      input = page.getByLabel("Nội dung tin nhắn"),
      jump = page.getByLabel("Đến tin nhắn mới nhất");
    await expect(feed.locator("article")).toHaveCount(50);
    await page.waitForTimeout(500);
    const metrics = () =>
      page.evaluate(() => {
        const f = document.querySelector(".hrm-message-feed"),
          c = document.querySelector(".chat-compose-area");
        return [
          document.body.scrollWidth,
          document.documentElement.scrollHeight,
          Math.round(c.getBoundingClientRect().bottom),
          Math.round(f.scrollHeight - f.clientHeight - f.scrollTop),
          Math.round(f.getBoundingClientRect().top),
        ];
      });
    const initial = await metrics();
    console.log(width, role, initial);
    await page.screenshot({ path: ".run/room-" + width + role + ".png" });
    expect(initial[0]).toBeLessThanOrEqual(width);
    expect(Math.abs(initial[2] - height)).toBeLessThanOrEqual(2);
    expect(initial[3]).toBeLessThanOrEqual(1);
    await expect(page.locator(".chat-header-avatar")).toHaveCount(1);
    await feed.evaluate((f) => (f.scrollTop = 0));
    await expect(jump).toBeVisible();
    if (width === 1440 && role === "owner") {
      messages.push({
        ...messages.at(-1),
        id: "incoming",
        body: "Tin mới đến",
      });
      await expect(feed.getByText("Tin mới đến")).toHaveCount(1, {
        timeout: 9000,
      });
      expect((await metrics())[3]).toBeGreaterThan(100);
      await expect(jump).toBeVisible();
    }
    expect((await metrics())[2]).toBe(initial[2]);
    await page.getByText("Tin cũ hơn", { exact: true }).click();
    await expect(feed.locator("article")).toHaveCount(20);
    await jump.click();
    await expect(feed.locator("article")).toHaveCount(50);
    await expect(jump).toHaveCount(0);
    await input.click();
    expect(await input.evaluate((e) => getComputedStyle(e).boxShadow)).toBe(
      "none",
    );
    await input.fill("Tin vừa gửi");
    await page
      .locator(".chat-composer")
      .getByLabel("Gửi tin nhắn", { exact: true })
      .click();
    await expect(feed.getByText("Tin vừa gửi")).toBeVisible();
    await page.setViewportSize({ width, height: 510 });
    await expect.poll(async () => (await metrics())[2]).toBe(510);
    await page.setViewportSize({ width, height });
    const more = page.getByRole("button", { name: "Tùy chọn trò chuyện" });
    await more.click();
    await expect(page.getByText("Cài đặt nhóm", { exact: true })).toHaveCount(
      role === "owner" ? 1 : 0,
    );
    await page.getByText("Giao diện và hình nền", { exact: true }).click();
    await page.getByText("Bạc hà", { exact: true }).click();
    await expect(feed).toHaveCSS("background-color", "rgb(218, 243, 233)");
    if (role === "owner") {
      await more.click();
      await page.getByText("Đổi ảnh đại diện nhóm", { exact: true }).click();
      const file = {
        name: "avatar.png",
        mimeType: "image/png",
        buffer: await page.locator(".chat-header-avatar").screenshot(),
      };
      await page.locator('input[name="avatar"]').setInputFiles(file);
      await page.getByText("Lưu thay đổi", { exact: true }).click();
      await expect(page.locator(".chat-header-avatar img")).toHaveAttribute(
        "src",
        /^data:image\/jpeg/,
      );
      await more.click();
      await page.getByText("Giao diện và hình nền", { exact: true }).click();
      await page.locator('input[name="avatar"]').setInputFiles(file);
      await page.getByText("Dùng ảnh đã chọn", { exact: true }).click();
      await expect(feed).toHaveCSS("background-image", /data:image\/jpeg/);
      await more.click();
      await page.getByText("Cài đặt nhóm", { exact: true }).click();
      await page.locator('select[name="privacy"]').selectOption("private");
      await page.getByText("Lưu thay đổi", { exact: true }).click();
      await expect(page.locator(".chat-is-open h1")).toContainText("Riêng tư");
    }
    expect(errors).toEqual([]);
    console.log("OK", width, role);
    await page.close();
  }
} finally {
  await browser.close();
}
