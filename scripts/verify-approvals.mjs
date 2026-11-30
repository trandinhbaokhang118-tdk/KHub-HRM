import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/approvals-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
const base = { name: 'Nhân viên kiểm thử', label: 'Nghỉ riêng', start_at: '2030-02-01T01:00:00Z', end_at: '2030-02-01T05:00:00Z', reason: 'Có việc gia đình cần giải quyết', version: 1, created_at: '2026-11-18T01:00:00Z' };
const makeItems = () => [
  { ...base, id: 'leave', kind: 'leave', name: 'Nhân viên nghỉ phép' },
  { ...base, id: 'attendance', kind: 'attendance', name: 'Nhân viên bổ sung công', label: 'Bổ sung công', start_at: '2025-02-01T01:00:00Z', end_at: '2025-02-01T05:00:00Z' },
  { ...base, id: 'swap', kind: 'swap', name: 'Người gửi đổi ca', recipient_name: 'Người nhận đổi ca', label: 'Ca sáng', target_label: 'Ca chiều', target_start_at: '2030-02-02T06:00:00Z', target_end_at: '2030-02-02T10:00:00Z' },
];
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    let items = makeItems(), failed = false, stale = false, writes = [], actor = 'owner';
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', async route => {
      const url = new URL(route.request().url()), p = url.pathname.replace('/api/v1', '');
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true, demo: false };
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'actor', name: 'Người kiểm thử', role: actor, can_manage_branch: actor === 'owner', employee_id: actor === 'employee' ? 'e' : null, branch, mfa_verified: true, mfa_enabled: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/reports') body = { items: [], total_minutes: 0, total_assignments: 0, published_revision: null };
      else if (p === '/approvals') {
        if (failed) { status = 503; body = { message: 'Không tải được hộp duyệt kiểm thử' }; }
        else {
          const kind = url.searchParams.get('kind') || 'all', currentPage = Number(url.searchParams.get('page') || 1);
          const filtered = items.filter(item => kind === 'all' || item.kind === kind);
          body = { items: filtered.slice((currentPage - 1) * 30, currentPage * 30), total: filtered.length, counts: Object.fromEntries(['leave', 'attendance', 'swap'].map(k => [k, items.filter(i => i.kind === k).length])), page: currentPage, page_size: 30 };
        }
      } else if (route.request().method() === 'POST' && /\/(approve|reject)$/.test(p)) {
        writes.push({ path: p, body: route.request().postDataJSON() });
        await new Promise(resolve => setTimeout(resolve, 200));
        if (stale) { status = 409; body = { message: 'Yêu cầu đã được xử lý' }; }
        else { const id = p.split('/').at(-2); items = items.filter(i => i.id !== id); body = { ok: true }; }
      }
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto('http://localhost:5173/approvals');
    await expect(page.getByRole('heading', { name: 'Yêu cầu chờ duyệt', exact: true })).toBeVisible();
    const main = page.locator('main');
    await expect(main.locator('article')).toHaveCount(3);
    await page.getByLabel('Loại yêu cầu').selectOption('attendance');
    await expect(main.locator('article')).toHaveCount(1);
    await expect(main.locator('article')).toContainText('Nhân viên bổ sung công');
    await page.getByLabel('Loại yêu cầu').selectOption('all');
    await expect(main.locator('article')).toHaveCount(3);
    const leave = main.locator('article').filter({ hasText: 'Nhân viên nghỉ phép' });
    const trigger = leave.getByRole('button', { name: 'Duyệt yêu cầu', exact: true });
    await trigger.click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Lý do quyết định').fill('Đã kiểm tra thời gian và hạn mức');
    await dialog.getByRole('button', { name: 'Xác nhận quyết định' }).click();
    await expect(dialog.getByRole('button', { name: 'Đang xử lý…' })).toBeDisabled();
    await expect(dialog).toHaveCount(0);
    expect(writes).toHaveLength(1);
    expect(writes[0]).toEqual({ path: '/leave-requests/leave/approve', body: { version: 1, reason: 'Đã kiểm tra thời gian và hạn mức' } });
    const work = main.locator('article').filter({ hasText: 'Nhân viên bổ sung công' });
    await work.getByRole('button', { name: 'Từ chối', exact: true }).click();
    await dialog.getByLabel('Lý do quyết định').fill('Cần bổ sung bằng chứng chấm công');
    await dialog.getByRole('button', { name: 'Xác nhận quyết định' }).click();
    await expect(dialog).toHaveCount(0);
    expect(writes[1].path).toBe('/attendance/corrections/attendance/reject');
    await main.locator('article').getByRole('button', { name: 'Duyệt yêu cầu', exact: true }).click();
    await expect(dialog).toContainText('Người nhận đổi ca');
    await expect(dialog).toContainText('Ca chiều');
    await expect(dialog.getByLabel('Lý do quyết định')).toHaveCount(0);
    stale = true;
    await dialog.getByRole('button', { name: 'Xác nhận quyết định' }).click();
    await expect(dialog.getByRole('button', { name: 'Tải lại danh sách' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Xác nhận quyết định' })).toBeDisabled();
    expect(writes[2].body).toEqual({ version: 1 });
    items = [];
    await dialog.getByRole('button', { name: 'Tải lại danh sách' }).click();
    await expect(main.getByRole('heading', { name: 'Không có yêu cầu chờ duyệt' })).toBeVisible();
    failed = true;
    await main.getByRole('button', { name: 'Tải lại', exact: true }).click();
    await expect(main.getByRole('alert')).toBeVisible();
    failed = false;
    items = Array.from({ length: 31 }, (_, i) => ({ ...base, id: `p-${i}`, kind: 'leave' }));
    await main.getByRole('button', { name: 'Thử lại' }).click();
    await expect(main.locator('article')).toHaveCount(30);
    await main.getByRole('button', { name: 'Trang sau' }).click();
    await expect(main.locator('article')).toHaveCount(1);
    await expect(main.getByText('Trang 2 / 2', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`approvals-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    actor = 'employee';
    await page.goto('http://localhost:5173/approvals');
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.locator('nav a[href="/approvals"]')).toHaveCount(0);
    expect(errors).toEqual([]);
    results.push({ width, filter: true, approve: true, reject: true, swapDetails: true, stale: true, retry: true, pagination: true, focus: true, employeeDenied: true, writes: writes.length, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures; backend tested separately with PostgreSQL', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
