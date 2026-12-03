import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 950 } });
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', async route => {
      const url = new URL(route.request().url());
      const path = url.pathname.replace('/api/v1', '');
      const branch = { id: 'one', name: 'Khub', active: true, wifi_configured: true };
      let body = [];
      if (path === '/auth/refresh') body = { access_token: 'fixture' };
      else if (path === '/me') body = { id: 'owner', name: 'Owner fixture', role: 'owner', can_manage_branch: true, mfa_enabled: true, mfa_verified: true, branch };
      else if (path === '/branches') body = [branch];
      else if (path.startsWith('/hr-reports/')) body = { totals: {}, rows: [], columns: [] };
      else if (path === '/attendance-calendar') {
        const count = url.searchParams.get('q') ? 1 : 125;
        const size = Number(url.searchParams.get('page_size') || 20);
        const current = Number(url.searchParams.get('page') || 1);
        requests.push({ page: current, size, q: url.searchParams.get('q') });
        body = { week: url.searchParams.get('week'), total: count, items: Array.from({ length: count }, (_, i) => ({ id: `emp-${i}`, name: `Employee ${i + 1}`, code: `E${i + 1}`, seconds: 0, days: Array.from({ length: 7 }, (_, d) => ({ day: `2026-11-${23 + d}`, seconds: 0, records: [] })) })).slice((current - 1) * size, current * size) };
      }
      await route.fulfill({ json: body });
    });
    await page.goto('http://127.0.0.1:5188/attendance');
    const rows = page.locator('.weekly-attendance .weekly-table tbody tr');
    await expect(rows).toHaveCount(125);
    await expect(rows.last().locator('td').first()).toHaveText('125');
    await expect(page.locator('.weekly-attendance .list-pagination')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Duyệt công và lịch sử', exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Tìm nhân viên chấm công' }).fill('Employee 1');
    await page.locator('.weekly-filter').getByRole('button', { name: 'Lọc', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await page.getByRole('textbox', { name: 'Tìm nhân viên chấm công' }).fill('');
    await page.locator('.weekly-filter').getByRole('button', { name: 'Lọc', exact: true }).click();
    await expect(rows).toHaveCount(125);
    expect(requests.some(x => x.page === 2 && x.size === 100)).toBe(true);
    expect(errors).toEqual([]);
    results.push({ width, employees: 125, continuousNumbering: true, noPagination: true, filterAndReset: true, errors });
    await page.close();
  }
} finally { await browser.close(); }
await fs.mkdir('docs/verification/attendance-no-pagination-2026-12-04', { recursive: true });
await fs.writeFile('docs/verification/attendance-no-pagination-2026-12-04/results.json', JSON.stringify({ scope: 'Browser API fixture; backend unchanged', results }, null, 2));
console.log(JSON.stringify(results));
