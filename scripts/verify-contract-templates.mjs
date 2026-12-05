import { createRequire } from "node:module";
import fs from "node:fs/promises";
const require = createRequire(
  new URL("../frontend/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const dir = "docs/verification/contract-templates-2026-12-06";
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 960 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let items = Array.from({ length: 12 }, (_, i) => ({
      id: `t${i}`,
      title: `Mẫu hợp đồng ${i + 1}`,
      body: "Nội dung kiểm thử nội bộ",
      kind: i % 2 ? "addendum" : "main",
      active: true,
      version: 1,
      revision_id: `r${i}`,
    }));
    const branch = {
      id: "b1",
      name: "Cơ sở kiểm thử",
      active: true,
      wifi_configured: true,
    };
    await page.route("**/api/**", async (route) => {
      const req = route.request();
      const p = new URL(req.url()).pathname.replace("/api/v1", "");
      let body = [];
      if (p === "/auth/refresh") body = { access_token: "fixture" };
      else if (p === "/me")
        body = {
          id: "owner",
          name: "Owner",
          role: "owner",
          can_manage_branch: true,
          mfa_enabled: true,
          mfa_verified: true,
          branch,
        };
      else if (p === "/branches") body = [branch];
      else if (p === "/contract-templates" && req.method() === "POST") {
        const data = req.postDataJSON();
        const item = {
          ...data,
          id: "copy",
          active: true,
          version: 1,
          revision_id: "copyr",
        };
        items.push(item);
        body = item;
      } else if (p === "/contract-templates") body = items;
      else if (p.startsWith("/contract-templates/") && req.method() === "PUT") {
        const data = req.postDataJSON();
        expect(data.version).toBe(1);
        items = items.map((x) =>
          x.id === p.split("/")[2] ? { ...x, ...data, version: 2 } : x,
        );
        body = items.find((x) => x.id === p.split("/")[2]);
      } else if (p.endsWith("/versions"))
        body = [
          {
            id: "r",
            revision: 1,
            title: "Mẫu hợp đồng 1",
            body: "Nội dung kiểm thử nội bộ",
          },
        ];
      await route.fulfill({ json: body });
    });
    await page.goto("http://localhost:5173/contract-templates");
    await expect(page.locator(".record-table tbody tr")).toHaveCount(12);
    await expect(
      page.locator(".ct-pagination .page-navigation button"),
    ).toHaveCount(4);
    expect(
      await page
        .getByRole("button", { name: "Thêm mới", exact: true })
        .evaluate((e) => getComputedStyle(e).backgroundColor),
    ).toBe("rgb(8, 104, 171)");
    expect(
      await page
        .locator(".record-table th")
        .first()
        .evaluate((e) => getComputedStyle(e).fontSize),
    ).toBe("14px");
    expect(
      await page
        .locator(".record-table")
        .evaluate((e) => getComputedStyle(e).borderCollapse),
    ).toBe("collapse");
    await page.screenshot({
      path: `${dir}/table-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page.getByLabel("Số mẫu mỗi trang").selectOption("10");
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await page
      .getByRole("button", { name: "Trang cuối", exact: true })
      .evaluate((e) => e.click());
    await expect(page.locator("tbody tr")).toHaveCount(2);
    await expect(page.locator(".ct-pagination .page-navigation")).toContainText(
      "2 / 2",
    );
    await expect(
      page.getByRole("button", { name: "Trang sau", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Trang đầu", exact: true })
      .evaluate((e) => e.click());
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await page
      .getByLabel("Tìm mẫu hợp đồng", { exact: true })
      .fill("khong-co-mau-nay");
    await expect(page.locator(".record-table thead th")).toHaveCount(5);
    await expect(page.locator(".ct-pagination .page-navigation")).toContainText(
      "1 / 1",
    );
    await expect(
      page.getByRole("button", { name: "Trang trước", exact: true }),
    ).toBeDisabled();
    await page
      .getByLabel("Tìm mẫu hợp đồng", { exact: true })
      .fill("Mẫu hợp đồng 1");
    await expect(page.locator("tbody tr")).toHaveCount(4);
    await page
      .getByRole("button", { name: "Đặt lại và tải lại", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Xem Mẫu hợp đồng 1", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toContainText("Nội dung kiểm thử");
    await page.keyboard.press("Escape");
    await page
      .getByRole("button", { name: "Sao chép Mẫu hợp đồng 1", exact: true })
      .click();
    await expect(page.getByLabel("Tên mẫu", { exact: true })).toHaveValue(
      "Mẫu hợp đồng 1 (bản sao)",
    );
    await page
      .getByRole("button", { name: "Lưu phiên bản mẫu", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page
      .getByRole("button", {
        name: "Ngừng sử dụng Mẫu hợp đồng 1",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page
      .getByLabel("Trạng thái mẫu", { exact: true })
      .selectOption("inactive");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page
      .getByRole("button", { name: "Thư viện tham khảo", exact: true })
      .click();
    await expect(page.locator(".ct-library article")).toHaveCount(7);
    await page.screenshot({
      path: `${dir}/library-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page
      .locator(".ct-library article")
      .first()
      .getByRole("button", { name: "Dùng mẫu này" })
      .click();
    await expect(
      page.getByLabel("Nội dung mẫu", { exact: true }),
    ).toContainText("BẢN THAM KHẢO");
    await page.keyboard.press("Escape");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
    results.push({
      width,
      filter: true,
      pagination: true,
      preview: true,
      copy: true,
      archive: true,
      library: true,
      noPageOverflow: true,
      errors,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
await fs.writeFile(
  `${dir}/results.json`,
  JSON.stringify(
    {
      scope: "Browser API fixture; no real database writes or publication",
      results,
    },
    null,
    2,
  ),
);
console.log(JSON.stringify(results));
