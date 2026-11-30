import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/contracts-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true });
    let templates = [], templateVersions = [], contracts = [], role = 'owner', employeeId = 'employee', failPublish = true;
    const revisions = [], events = [], errors = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    const listRow = row => { const selected = revisions.find(v => v.contract_id === row.id && v.revision === (role === 'owner' ? row.latest_revision : row.active_revision)); return { ...row, title: selected.title, start_at: selected.start_at, end_at: selected.end_at, latest_revision: role === 'owner' ? row.latest_revision : row.active_revision }; };
    await page.route('**/api/**', async route => {
      const request = route.request(), u = new URL(request.url()), p = u.pathname.replace('/api/v1', ''), method = request.method();
      const data = ['POST','PUT'].includes(method) && request.postData() ? request.postDataJSON() : null;
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true };
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'actor', name: 'Người kiểm thử', role, employee_id: role === 'employee' ? employeeId : null, can_manage_branch: role === 'owner', branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/employees') body = { items: [{ id: 'employee', code: 'QA', name: 'Nhân viên kiểm thử', active: true }], total: 1 };
      else if (p === '/contract-templates' && method === 'GET') body = templates;
      else if (p === '/contract-templates' && method === 'POST') { body = { id: 'template', revision_id: 'tv1', version: 1, active: true, ...data }; templates = [body]; templateVersions.push({ ...body, revision: 1, id: 'tv1' }); }
      else if (p === '/contract-templates/template' && method === 'PUT') { body = { ...templates[0], ...data, version: 2, revision_id: 'tv2' }; templates = [body]; templateVersions.push({ ...body, revision: 2, id: 'tv2' }); }
      else if (p === '/contract-templates/template/versions') body = [...templateVersions].reverse();
      else if (p === '/contracts' && method === 'GET') { const visible = contracts.filter(c => role === 'owner' || (c.active_revision && c.employee_id === employeeId)); body = { items: visible.map(listRow), total: visible.length }; }
      else if (p === '/contracts' && method === 'POST') {
        const row = { id: data.parent_id ? 'addon' : 'contract', version: 1, employee_name: 'Nhân viên kiểm thử', latest_revision: 1, active_revision: null, ended: false, ...data };
        contracts.push(row); revisions.push({ id: `${row.id}-v1`, contract_id: row.id, revision: 1, created_at: '2026-11-18T01:00:00Z', published: false, ...data }); events.push({ action: 'draft', revision: 1, reason: 'Tạo nháp', created_at: '2026-11-18T01:00:00Z' }); body = listRow(row);
      } else if (p === '/contracts/contract/revisions') {
        contracts[0].latest_revision++; contracts[0].version++;
        revisions.push({ id: 'cv2', contract_id: 'contract', revision: 2, published: false, created_at: '2026-11-18T01:00:00Z', ...data }); body = listRow(contracts[0]);
      } else if (p === '/contracts/addon/publish') {
        const row = contracts.find(c => c.id === 'addon'); row.active_revision = 1; row.version++; revisions.find(v => v.contract_id === 'addon').published = true; body = listRow(row);
      } else if (p === '/contracts/contract/publish') {
        if (failPublish) { status = 409; body = { message: 'Hợp đồng đã thay đổi, tải lại trước khi phát hành' }; }
        else { contracts[0].active_revision = contracts[0].latest_revision; contracts[0].version++; revisions.find(v => v.revision === contracts[0].active_revision).published = true; events.push({ action: 'publish', revision: contracts[0].active_revision, reason: data.reason, created_at: '2026-11-18T01:00:00Z' }); body = listRow(contracts[0]); }
      } else if (p === '/contracts/contract' && method === 'GET') body = { ...listRow(contracts[0]), revisions: revisions.filter(v => role === 'owner' || v.published).slice().reverse(), events: events.filter(e => role === 'owner' || e.action !== 'draft') };
      else if (/\/contracts\/contract\/versions\/\d+\/export/.test(p)) { const number = Number(p.split('/').at(-2)), version = revisions.find(v => v.revision === number); body = { filename: `hop-dong-v${number}.txt`, content: version.body }; }
      if (['POST','PUT'].includes(method) && !p.startsWith('/auth/')) writes.push({ path: p, method, status });
      if (method === 'POST' && ['/contracts','/contract-templates'].includes(p)) status = 201;
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    const dialog = page.getByRole('dialog');
    await page.goto('http://localhost:5173/contract-templates');
    await page.getByRole('button', { name: 'Thêm mẫu', exact: true }).click();
    await dialog.getByLabel('Tên mẫu', { exact: true }).fill('Mẫu do chủ cơ sở nhập');
    await dialog.getByLabel('Nội dung mẫu', { exact: true }).fill('NỘI DUNG GỐC KIỂM THỬ');
    await dialog.getByRole('button', { name: 'Lưu phiên bản mẫu', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Sửa mẫu', exact: true }).click();
    await dialog.getByLabel('Nội dung mẫu', { exact: true }).fill('NỘI DUNG MẪU MỚI KIỂM THỬ');
    await dialog.getByRole('button', { name: 'Lưu phiên bản mẫu', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Lịch sử mẫu', exact: true }).click();
    await expect(dialog.locator('details')).toHaveCount(2);
    await dialog.getByText('Phiên bản 1 · Mẫu do chủ cơ sở nhập', { exact: true }).click();
    await expect(dialog.getByText('NỘI DUNG GỐC KIỂM THỬ', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    if (width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
    await page.getByRole('link', { name: 'Hợp đồng lao động', exact: true }).click();
    await page.getByRole('button', { name: 'Thêm hợp đồng', exact: true }).click();
    await dialog.getByLabel('Nhân viên nhận hợp đồng', { exact: true }).selectOption('employee');
    await dialog.getByLabel('Mẫu tham khảo', { exact: true }).selectOption('tv2');
    await dialog.getByRole('button', { name: 'Áp dụng nội dung mẫu', exact: true }).click();
    await expect(dialog.getByLabel('Nội dung hợp đồng', { exact: true })).toHaveValue('NỘI DUNG MẪU MỚI KIỂM THỬ');
    await dialog.getByLabel('Hiệu lực từ (giờ Việt Nam)', { exact: true }).fill('2030-01-01T08:00');
    await dialog.getByLabel('Hiệu lực đến (không bao gồm, tùy chọn)', { exact: true }).fill('2031-01-01T08:00');
    await dialog.getByRole('button', { name: 'Áp dụng nội dung mẫu', exact: true }).click();
    expect(writes.filter(write => write.path === '/contracts')).toHaveLength(0);
    await dialog.getByRole('button', { name: 'Lưu bản nháp hợp đồng', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Phát hành nội bộ', exact: true }).click();
    await dialog.getByLabel('Lý do xử lý hợp đồng').fill('Đã đối chiếu nội dung với nhân viên');
    await dialog.getByRole('button', { name: 'Xác nhận hợp đồng', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('Hợp đồng đã thay đổi');
    await expect(dialog.getByLabel('Lý do xử lý hợp đồng')).toHaveValue('Đã đối chiếu nội dung với nhân viên');
    failPublish = false;
    await dialog.getByRole('button', { name: 'Xác nhận hợp đồng', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Tạo phiên bản mới', exact: true }).click();
    await dialog.getByLabel('Nội dung hợp đồng', { exact: true }).fill('BẢN NHÁP MỚI CHƯA PHÁT HÀNH');
    await dialog.getByLabel('Lý do tạo phiên bản', { exact: true }).fill('Điều chỉnh theo yêu cầu');
    await dialog.getByRole('button', { name: 'Lưu bản nháp hợp đồng', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    role = 'employee';
    await page.goto('http://localhost:5173/contracts');
    await expect(page.getByRole('heading', { name: 'Hợp đồng của tôi', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Thêm hợp đồng', exact: true })).toHaveCount(0);
    await expect(page.locator('main article')).toContainText('2030');
    await expect(page.locator('main article')).toContainText('2031');
    await page.getByRole('button', { name: 'Xem nội dung và phiên bản', exact: true }).click();
    await expect(dialog.getByText('NỘI DUNG MẪU MỚI KIỂM THỬ', { exact: true })).toBeVisible();
    await expect(dialog.getByText('BẢN NHÁP MỚI CHƯA PHÁT HÀNH', { exact: true })).toHaveCount(0);
    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Tải nội dung TXT v1', exact: true }).click();
    const download = await downloadPromise;
    const filename = new URL(`private-export-${width}.txt`, dir).pathname.replace(/^\/(\w:)/, '$1');
    await download.saveAs(filename);
    expect(await fs.readFile(filename, 'utf8')).toContain('NỘI DUNG MẪU MỚI KIỂM THỬ');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`employee-contracts-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    employeeId = 'other'; await page.goto('http://localhost:5173/contracts');
    await expect(page.getByRole('heading', { name: 'Chưa có hợp đồng', exact: true })).toBeVisible();
    role = 'owner'; employeeId = 'employee'; await page.goto('http://localhost:5173/contracts');
    await page.getByRole('button', { name: 'Thêm phụ lục', exact: true }).click();
    await expect(dialog).toContainText('Phụ lục cho Nhân viên kiểm thử');
    await expect(dialog.getByLabel('Nhân viên nhận hợp đồng', { exact: true })).toHaveCount(0);
    await dialog.getByLabel('Tiêu đề hợp đồng', { exact: true }).fill('Phụ lục kiểm thử');
    await dialog.getByLabel('Nội dung hợp đồng', { exact: true }).fill('NỘI DUNG PHỤ LỤC KIỂM THỬ');
    await dialog.getByLabel('Hiệu lực từ (giờ Việt Nam)', { exact: true }).fill('2030-02-01T08:00');
    await dialog.getByLabel('Hiệu lực đến (không bao gồm, tùy chọn)', { exact: true }).fill('2030-03-01T08:00');
    await dialog.getByRole('button', { name: 'Lưu bản nháp hợp đồng', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.locator('main article').filter({ hasText: 'Phụ lục kiểm thử' }).getByRole('button', { name: 'Phát hành nội bộ', exact: true }).click();
    await dialog.getByLabel('Lý do xử lý hợp đồng').fill('Đã kiểm tra phụ lục cùng nhân viên');
    await dialog.getByRole('button', { name: 'Xác nhận hợp đồng', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(contracts.find(c => c.id === 'addon')).toMatchObject({ parent_id: 'contract', employee_id: 'employee', kind: 'addendum', active_revision: 1 });
    expect(errors).toEqual([]);
    results.push({ width, templateVersionHistory: true, createFromTemplate: true, publishErrorRetry: true, draftRevision: true, employeeOwn: true, draftHidden: true, privateDownload: true, otherEmployeeEmpty: true, addendum: true, writes: writes.length, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures and fake text download; PG ACL tested separately', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
