import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const base = process.env.KHUB_ACCEPT_URL || 'http://localhost:5189';
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw new Error('Only isolated local acceptance URL is allowed');
const folder = new URL('../docs/verification/project-knowledge-2026-12-04/', import.meta.url);
await fs.mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 950 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base + '/login');
    await page.locator('input[name="login"]').fill('alice');
    await page.locator('input[name="password"]').fill('KHub-Test-Password-2026!');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60000 });
    await page.goto(base + '/project-knowledge');
    await expect(page.getByRole('heading', { name: 'Hỏi đáp dự án KHub' })).toBeVisible({ timeout: 30000 });
    await page.getByLabel('Nhập tin nhắn cho trợ lý KHub').fill('Cách đăng ký ca?');
    const response = page.waitForResponse((r) => r.url().endsWith('/project-knowledge/stream') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Gửi tin nhắn' }).click();
    const data = JSON.parse((await (await response).text()).trim().split('\n').at(-1)).result;
    expect(data.sources.some((source) => source.section === 'Đăng ký ca và thời gian rảnh')).toBe(true);
    await expect(page.locator('.knowledge-sources')).toHaveCount(0);
    await expect(page.locator('.knowledge-bubble ol li')).toHaveCount(3);
    await expect(page.locator('.guide-action')).toHaveAttribute('href', '/availability');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: new URL(`browser-${width}.png`, folder).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    expect(errors).toEqual([]);
    results.push({ width, realBackend: true, login: true, query: true, mode: data.mode, sourceVerified: true, noOverflow: true, pageErrors: errors });
    await page.close();
  }
} finally {
  await browser.close();
  await fs.writeFile(new URL('browser-results.json', folder), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results));
