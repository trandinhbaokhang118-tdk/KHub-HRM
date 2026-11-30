import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/dashboard-reference-2026-11-29/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1366, 1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: width === 1366 ? 768 : 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    let mode = 'empty';
    let reportRequests = 0;
    await page.route('**/api/**', route => {
      const p = new URL(route.request().url()).pathname.replace('/api/v1', '');
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true, demo: false };
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'dashboard-fixture' };
      else if (p === '/me') body = { id: 'owner', name: 'Chủ cơ sở', role: 'owner', can_manage_branch: true, branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/periods') body = mode.startsWith('no-week') ? [] : [{ id: 'week', start_at: '2026-11-16T00:00:00Z', end_at: '2026-11-23T00:00:00Z', deadline: '2026-11-15T00:00:00Z', registration_open: true }];
      else if (p === '/approvals') {
        if (mode === 'no-week-error') { status = 503; body = { message: 'Lỗi kiểm thử chưa có tuần' }; }
        else body = { items: [], total: 0, counts: { leave: 0, attendance: 0, swap: 0 }, page: 1, page_size: 30 };
      }
      else if (p === '/reports') {
        reportRequests++;
        if (mode === 'error') { status = 503; body = { message: 'Lỗi tải kiểm thử' }; }
        else body = { items: mode === 'zero-target' || mode === 'published' ? [{ id: 'e', name: 'Nhân viên kiểm thử', minutes: 240, target_minutes: mode === 'zero-target' ? 0 : 480 }] : [], total_minutes: mode === 'published' ? 240 : 0, total_assignments: mode === 'published' ? 1 : 0, published_revision: mode === 'published' ? 1 : null };
      }
      else if (p === '/periods/week/shifts' && ['draft-short', 'draft-full', 'published'].includes(mode)) body = [{ id: 'shift', period_id: 'week', label: 'Ca sáng', start_at: '2026-11-16T01:00:00Z', end_at: '2026-11-16T05:00:00Z', requirements: [{ id: 'req', label: 'Phục vụ', headcount: 1 }] }];
      else if (p === '/periods/week/schedules' && ['draft-short', 'draft-full', 'published'].includes(mode)) body = [{ id: 'schedule', state: mode === 'published' ? 'published' : 'draft', revision: 1, assignments: mode === 'draft-short' ? [] : [{ id: 'a', employee_id: 'e', shift_id: 'shift', requirement_id: 'req' }] }];
      return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    for (const state of ['empty', 'no-week', 'zero-target', 'draft-short', 'draft-full', 'published', 'error', 'no-week-error']) {
      mode = state;
      await page.goto('http://localhost:5173/app');
      if (state === 'error' || state === 'no-week-error') {
        await expect(page.locator('main .error-box')).toBeVisible();
        mode = state === 'error' ? 'empty' : 'no-week';
        const beforeRetry = reportRequests;
        await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
        await expect(page.getByRole('heading', { name: state === 'error' ? 'Chưa có ca trong tuần' : 'Chưa có tuần làm việc', exact: true })).toBeVisible();
        if (state === 'error') expect(reportRequests).toBeGreaterThan(beforeRetry);
        else expect(reportRequests).toBe(beforeRetry);
      } else if (['draft-short', 'draft-full', 'published'].includes(state)) {
        await expect(page.getByText(state === 'published' ? 'Theo lịch công bố v1' : 'Theo bản nháp v1', { exact: true })).toBeVisible();
        if (state === 'draft-short') await expect(page.getByRole('button', { name: /Ca sáng/ })).toBeVisible();
        else await expect(page.getByRole('heading', { name: 'Các ca đã đủ nhân sự', exact: true })).toBeVisible();
        if (state === 'published') {
          await expect(page.getByRole('heading', { name: 'Chưa có giờ phân công', exact: true })).toHaveCount(0);
          await expect(page.locator('.stat').filter({ hasText: 'Giờ đã phân công' }).locator('strong')).toHaveText('4');
        }
      } else {
        await expect(page.getByRole('heading', { name: state === 'no-week' ? 'Chưa có tuần làm việc' : 'Chưa có ca trong tuần', exact: true })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Các ca đã đủ nhân sự', exact: true })).toHaveCount(0);
        if (state === 'zero-target') expect(await page.locator('.mini-track i').evaluate(el => el.style.width)).toBe('0%');
        await page.getByRole('button', { name: 'Tạo ca làm', exact: true }).click();
        await expect(page).toHaveURL(/\/shifts$/);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(errors).toEqual([]); if (width >= 1000 && state === 'published') { expect(await page.locator('.store-overview').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true); }
      results.push({ width, state, pass: true });
      if (state === 'published') await page.screenshot({ path: new URL(`dashboard-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    }
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures, no backend or DB writes', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }

