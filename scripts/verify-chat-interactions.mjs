import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../frontend/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({
  channel: "msedge",
});
try {
  for (const [width, role] of [
    [390, "employee"],
    [1440, "owner"],
  ]) {
    const height = 850;
    const page = await browser.newPage({
      serviceWorkers: "block",
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    // Synthetic video only. Exercise permission denial, retry and the default-camera fallback.
    await page.addInitScript(() => {
      let denied = true;
      navigator.mediaDevices.getUserMedia = async ({ video, audio }) => {
        if (audio || !video) throw new Error("Only video may be requested");
        if (denied) {
          denied = false;
          throw new DOMException("Test", "NotAllowedError");
        }
        if (video !== true) throw new DOMException("Test", "NotFoundError");
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const stream = canvas.captureStream(10);
        const timer = setInterval(() => {
          ctx.fillStyle = "#0869af";
          ctx.fillRect(0, 0, 300, 150);
          if (!stream.active) clearInterval(timer);
        }, 100);
        return stream;
      };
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
    const messages = Array.from({ length: 2 }, (_, i) => ({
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
            ...req.postDataJSON(),
            payload: {
              options: req.postDataJSON().options,
              votes: {},
              filename: req.postDataJSON().filename,
              due_at: req.postDataJSON().due_at,
            },
            id: "new" + messages.length,
            body: req.postDataJSON().body,
          });
          body = { id: "new" };
        } else
          body =
            url.searchParams.get("page") === "2"
              ? messages.slice(0, 20)
              : messages.slice(-50);
      }
      if (path.endsWith("/vote"))
        messages.find((m) => m.kind === "poll").payload.votes.a =
          req.postDataJSON().option;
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
    await expect(page.locator(".hrm-message-actions .button")).toHaveCount(3, {
      timeout: 45000,
    });
    await expect(page.locator(".main-content")).toHaveCSS(
      "background-color",
      "rgb(248, 249, 251)",
    );
    console.log(
      role,
      width,
      await page
        .locator(".hrm-message-actions .button")
        .evaluateAll((els) =>
          els.map((e) => [
            getComputedStyle(e).backgroundColor,
            getComputedStyle(e).color,
          ]),
        ),
    );
    await page
      .locator(".hrm-conversation")
      .filter({ hasText: "Tám" })
      .first()
      .click({ timeout: 60000 });
    const feed = page.locator(".hrm-message-feed"),
      input = page.getByLabel("Nội dung tin nhắn");
    await expect(feed.locator("article")).toHaveCount(2);

    const button = (name, root = page) =>
      root.getByRole("button", { name, exact: true });
    const action = async (name) => {
      await button("Tệp đính kèm và tác vụ").click();
      await button(name, page.getByRole("dialog")).click();
    };
    await expect(feed.locator("time")).toHaveCount(0);
    await button("Tin thử 1").click();
    await expect(feed.locator("time")).toBeVisible();
    await button("Tin thử 1").click();
    await expect(feed.locator("time")).toHaveCount(0);
    await input.click();
    expect(
      await input.evaluate((e) => [
        getComputedStyle(e).direction,
        e.selectionStart,
      ]),
    ).toEqual(["ltr", 0]);
    await input.fill("An Bình");
    await input.evaluate((e) => e.setSelectionRange(2, 2));
    await button("Thêm biểu tượng cảm xúc").click();
    await expect(page.locator(".chat-emoji button")).toHaveCount(36);
    await button("😊").click();
    await expect(input).toHaveValue("An😊 Bình");
    await expect(input).toBeFocused();
    expect(await input.evaluate((e) => e.selectionStart)).toBe(4);
    await button("Gửi tin nhắn", page.locator(".chat-composer")).click();
    await expect(button("An😊 Bình")).toBeVisible();
    await action("Tạo bình chọn");
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Câu hỏi").fill("Chọn ca làm");
    await dialog.getByLabel(/Lựa chọn/).fill("Ca sáng\nCa chiều");
    await button("Tạo bình chọn", dialog).click();
    const poll = feed.locator(".is-poll");
    await poll.getByRole("button", { name: /Ca sáng/ }).click();
    await expect(poll.locator(".chat-poll strong").first()).toHaveText("1");
    await expect(feed.locator("time")).toHaveCount(0);
    const rect = await poll.boundingBox(),
      viewport = await feed.boundingBox();
    expect(
      Math.abs(rect.x + rect.width / 2 - viewport.x - viewport.width / 2),
    ).toBeLessThan(10);
    await input.click();
    if (process.env.PREVIEW)
      await page.screenshot({ path: ".run/chat-final-" + width + ".png" });
    await action("Chụp ảnh");
    await expect(dialog.getByRole("alert")).toContainText("cấp quyền");
    await button("Thử lại", dialog).click();
    await button("Chụp", dialog).click({ timeout: 12000 });
    await expect(dialog.locator("img")).toBeVisible();
    await button("Gửi ảnh", dialog).click();
    await expect(page.locator(".chat-file")).toHaveCount(1);
    for (const [name, mimeType, filename] of [
      ["Mở bộ sưu tập", "image/png", "test.png"],
      ["Tài liệu", "application/pdf", "test.pdf"],
    ]) {
      const picker = page.waitForEvent("filechooser");
      await action(name);
      await (
        await picker
      ).setFiles({ name: filename, mimeType, buffer: Buffer.from("fixture") });
      await expect(
        feed.locator(".chat-file").filter({ hasText: filename }),
      ).toBeVisible();
    }
    await action("Tạo nhắc hẹn");
    await expect(dialog.getByLabel("Nội dung nhắc")).toBeVisible();
    await page.keyboard.press("Escape");
    expect(errors).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    console.log(role, width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
