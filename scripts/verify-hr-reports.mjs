import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/reports-sidebar-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
const kinds = { personnel: 'Tổng quan nhân sự', hourly: 'Số lượng nhân sự theo giờ', attendance: 'Báo cáo chấm công', devices: 'Chấm công trùng thiết bị', punctuality: 'Đi muộn, về sớm', salary: 'Cơ cấu lương', fund: 'Quỹ lương', raises: 'Tự động tăng lương', tasks: 'Giao việc', staffing: 'Định biên nhân sự' };
try {
 for (const width of [1440, 360]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true });
  let failed = false, empty = false, role = 'owner'; const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/**', async route => {
   const u = new URL(route.request().url()), p = u.pathname.replace('/api/v1', ''); let body = [], status = 200;
   const branch = { id: 'b', name: 'Cơ sở kiểm chứng', active: true };
   if(p === '/auth/refresh') body = { access_token: 'fixture' };
   else if(p === '/me') body = { id: 'actor', name: 'Người kiểm chứng', role, can_manage_branch: true, employee_id: role === 'employee' ? 'e' : null, branch, mfa_enabled: true, mfa_verified: true };
   else if(p === '/branches') body = [branch];
   else if(p === '/periods') body=[{id:'week',start_at:'2030-01-06T17:00:00Z',end_at:'2030-01-13T17:00:00Z',registration_open:false,deadline:'2030-01-05T17:00:00Z'}];
   else if(p === '/reports') body={items:[{id:'e',code:'NV01',name:'  =FORMULA()',minutes:0,target_minutes:0,shifts:0}],total_minutes:0,total_assignments:0,published_revision:null};
   else if(p.startsWith('/hr-reports/')) {
    const kind = p.split('/')[2];
    if(failed) { status = 503; body = { message: 'Lỗi tải báo cáo kiểm chứng' }; }
    else body = { kind, month: u.searchParams.get('month'), timezone: 'Asia/Ho_Chi_Minh', availability: kind === 'devices' ? 'unavailable' : 'available', source: kind === 'devices' ? 'Chưa có dữ liệu xác thực thiết bị T20/T21' : `Nguồn thật được gắn nhãn ${kind}`, notes: ['Giới hạn nguồn được ghi rõ; không tự tính vi phạm hoặc khoản tiền.'], columns: [{ key: 'name', label: 'Nhân viên' }, { key: 'seconds', label: 'Giây chính xác' }], items: kind === 'devices' || empty ? [] : [{ name: '  =FORMULA()', seconds: 3600 }], totals: kind === 'devices' ? {} : { 'Giây': 3600 } };
   }
   await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  for (const [kind, title] of Object.entries(kinds)) {
   await page.goto(`http://localhost:5173/reports/${kind}`);
   await expect(page.locator('main h1')).toHaveText(title);
   await expect(page.getByRole('heading', { name: 'Nguồn dữ liệu', exact: true })).toBeVisible();
   if(kind === 'devices') { await expect(page.getByRole('button', { name: 'Xuất CSV', exact: true })).toBeDisabled(); await expect(page.locator('main')).toContainText('Chưa có nguồn dữ liệu để đối chiếu'); }
   else await expect(page.locator('main table tbody tr')).toHaveCount(1);
   expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  const promise = page.waitForEvent('download'); await page.getByRole('button', { name: 'Xuất CSV', exact: true }).click(); const download = await promise;
  const csv = await fs.readFile(await download.path(), 'utf8'); expect(csv).toContain('"\'  =FORMULA()"'); expect(csv).toContain('3600'); expect(csv).toContain('Nguồn thật');
  failed = true; await page.getByLabel('Tháng báo cáo').fill('2025-01'); await expect(page.locator('main').getByRole('alert')).toBeVisible(); failed = false; await page.getByRole('button', { name: 'Thử lại', exact: true }).click(); await expect(page.locator('main table tbody tr')).toHaveCount(1);
  empty = true; await page.getByLabel('Tháng báo cáo').fill('2025-02'); await expect(page.getByRole('heading', { name: 'Chưa có dữ liệu trong phạm vi này', exact: true })).toBeVisible(); empty = false; await page.getByLabel('Tháng báo cáo').fill('2025-03'); await expect(page.locator('main table tbody tr')).toHaveCount(1);
  await page.screenshot({ path: new URL(`report-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
  if(width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
  await expect(page.locator('#reports-subnavigation a')).toHaveCount(10);
  await page.getByRole('link', { name: 'Báo cáo chấm công', exact: true }).click(); await expect(page.locator('main h1')).toHaveText('Báo cáo chấm công');
  role = 'employee'; await page.goto('http://localhost:5173/reports/personnel'); await expect(page.locator('main h1')).toHaveText('Tổng quan nhân sự');
  if(width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
  await expect(page.locator('#reports-subnavigation a')).toHaveCount(7);
  await page.goto('http://localhost:5173/reports');await expect(page.locator('main h1')).toHaveText('Thống kê phân công.');await expect(page.locator('.chart-track i')).toHaveCSS('width','0px');
  const reportDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Xuất CSV',exact:true}).click();const reportCsv=await fs.readFile(await (await reportDownload).path(),'utf8');expect(reportCsv).toContain('"\'  =FORMULA()"');
  expect(errors).toEqual([]); results.push({ width, tenReports: true, missingSourceHonest: true, safeCsv: true, emptyRetryMonth: true, financialLinksOwnerOnly: true, assignmentZeroTarget:true, assignmentSafeCsv:true, errors }); await page.close();
 }
 await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures; PostgreSQL permissions and arithmetic checked separately', results }, null, 2)); console.log(JSON.stringify(results));
} finally { await browser.close(); }
