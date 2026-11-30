import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/recruitment-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    let channels = [], posts = [], candidates = [], failHire = true, failed = false, permissions = null;
    const writes = [], errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', async route => {
      const request = route.request(), u = new URL(request.url()), p = u.pathname.replace('/api/v1', ''), method = request.method();
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true };
      let body = [], status = 200;
      const data = ['POST','PUT'].includes(method) && request.postData() ? request.postDataJSON() : null;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'owner', name: 'Chủ kiểm thử', role: permissions ? 'employee' : 'owner', permissions: permissions || undefined, can_manage_branch: true, branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/recruitment/channels' && method === 'GET') body = channels;
      else if (p === '/recruitment/channels' && method === 'POST') { body = { id: 'channel', version: 1, active: true, ...data }; channels.push(body); }
      else if (p.startsWith('/recruitment/channels/') && method === 'PUT') { channels = channels.map(c => ({ ...c, ...data, version: c.version + 1 })); body = channels[0]; }
      else if (p === '/recruitment/posts' && method === 'GET') {
        const filtered = posts.filter(post => (!u.searchParams.get('q') || post.title.includes(u.searchParams.get('q'))) && (!u.searchParams.get('status') || post.status === u.searchParams.get('status')));
        body = { items: filtered, total: filtered.length };
      } else if (p === '/recruitment/posts' && method === 'POST') { body = { id: 'post', version: 1, hired: 0, created_at: '2026-11-18T01:00:00Z', ...data }; posts.push(body); }
      else if (p.startsWith('/recruitment/posts/') && method === 'PUT') { posts = posts.map(post => ({ ...post, ...data, version: post.version + 1 })); body = posts[0]; }
      else if (p === '/recruitment/candidates' && method === 'GET') {
        if (failed) { status = 503; body = { message: 'Lỗi tải ứng viên kiểm thử' }; }
        else { const filtered = candidates.filter(c => (!u.searchParams.get('q') || c.name.includes(u.searchParams.get('q'))) && (!u.searchParams.get('status') || c.status === u.searchParams.get('status'))); body = { items: filtered, total: filtered.length }; }
      } else if (p === '/recruitment/candidates' && method === 'POST') { body = { id: 'candidate', version: 1, status: 'applied', employee_id: null, created_at: '2026-11-18T01:00:00Z', post_title: posts[0].title, channel_name: channels[0].name, ...data }; candidates.push(body); }
      else if (p === '/recruitment/candidates/candidate' && method === 'PUT') { candidates = candidates.map(c => ({ ...c, ...data, version: c.version + 1 })); body = candidates[0]; }
      else if (p.endsWith('/transition')) { candidates = candidates.map(c => ({ ...c, status: data.status, version: c.version + 1 })); body = candidates[0]; }
      else if (p.endsWith('/hire')) {
        if (failHire) { status = 409; body = { message: 'Mã nhân viên đã tồn tại' }; }
        else { candidates = candidates.map(c => ({ ...c, status: 'hired', employee_id: 'employee', version: c.version + 1 })); posts[0].hired = 1; body = candidates[0]; }
      } else if (p === '/recruitment/candidates/candidate' && method === 'GET') body = { ...candidates[0], history: ['applied','edit','interview','offered','hired'].map((action, i) => ({ action, version: i + 1, created_at: '2026-11-18T01:00:00Z', reason: 'Đã kiểm tra tuyển dụng' })) };
      if (p.startsWith('/recruitment/') && method !== 'GET') writes.push({ method, path: p, body: data, status });
      if (method === 'POST' && p.startsWith('/recruitment/') && status === 200 && !p.endsWith('/transition') && !p.endsWith('/hire')) status = 201;
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    const dialog = page.getByRole('dialog');
    async function navigate(label, url) {
      if (width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
      const group = page.locator('[aria-controls="recruitment-subnavigation"]');
      if (await group.getAttribute('aria-expanded') === 'false') await group.click();
      await page.getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${url}$`));
    }
    await page.goto('http://localhost:5173/recruitment/channels');
    await page.getByRole('button', { name: 'Thêm kênh', exact: true }).click();
    await dialog.getByLabel('Tên kênh', { exact: true }).fill('Giới thiệu nội bộ');
    await dialog.getByRole('button', { name: 'Lưu kênh', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await navigate('Tin tuyển dụng', '/recruitment/posts');
    await page.getByRole('button', { name: 'Thêm tin tuyển dụng', exact: true }).click();
    await dialog.getByLabel('Tiêu đề tin').fill('Tuyển phục vụ');
    await dialog.getByLabel('Vị trí tuyển').fill('Phục vụ');
    await dialog.getByLabel('Trạng thái tin').selectOption('open');
    await dialog.getByLabel('Nội dung tuyển dụng').fill('Phục vụ khách hàng theo ca.');
    await dialog.getByRole('button', { name: 'Lưu tin tuyển dụng' }).click();
    await expect(dialog).toHaveCount(0);
    await navigate('Ứng viên', '/recruitment/candidates');
    await page.getByRole('button', { name: 'Thêm ứng viên', exact: true }).click();
    await dialog.getByLabel('Tin nhận ứng viên').selectOption('post');
    await dialog.getByLabel('Tên ứng viên').fill('Ứng viên kiểm thử');
    await dialog.getByLabel('Email ứng viên (tùy chọn)').fill('qa@example.test');
    await dialog.getByLabel('Kênh ứng viên').selectOption('channel');
    await dialog.getByRole('button', { name: 'Lưu ứng viên' }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Sửa ứng viên', exact: true }).click();
    await dialog.getByLabel('Ghi chú ứng viên').fill('Lịch phỏng vấn đã thống nhất');
    await dialog.getByRole('button', { name: 'Lưu ứng viên' }).click();
    await expect(dialog).toHaveCount(0);
    for (const action of ['Mời phỏng vấn', 'Đề nghị nhận việc']) {
      await page.getByRole('button', { name: action, exact: true }).click();
      await dialog.getByLabel('Lý do tuyển dụng').fill('Đã kiểm tra năng lực và nguyện vọng');
      await dialog.getByRole('button', { name: 'Xác nhận tuyển dụng' }).click();
      await expect(dialog).toHaveCount(0);
    }
    await page.getByRole('button', { name: 'Tuyển vào đội ngũ', exact: true }).click();
    await dialog.getByLabel('Mã nhân viên mới').fill('NEW');
    await dialog.getByLabel('Lý do tuyển dụng').fill('Đồng ý thời gian nhận việc');
    await dialog.getByRole('button', { name: 'Xác nhận tuyển dụng' }).click();
    await expect(dialog.getByRole('alert')).toContainText('Mã nhân viên đã tồn tại');
    await expect(dialog.getByLabel('Mã nhân viên mới')).toHaveValue('NEW');
    failHire = false;
    await dialog.getByLabel('Mã nhân viên mới').fill('NEW2');
    await dialog.getByRole('button', { name: 'Xác nhận tuyển dụng' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Xem danh sách nhân viên' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tuyển vào đội ngũ', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Lịch sử ứng viên', exact: true }).click();
    await expect(dialog).toContainText('Đã kiểm tra tuyển dụng');
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0);
    await page.getByLabel('Trạng thái ứng viên').selectOption('hired');
    await page.getByLabel('Tìm ứng viên', { exact: true }).fill('không tồn tại');
    await expect(page.getByRole('heading', { name: 'Chưa có ứng viên phù hợp' })).toBeVisible();
    await page.getByLabel('Tìm ứng viên', { exact: true }).fill('');
    failed = true; await page.getByRole('button', { name: 'Tải lại ứng viên', exact: true }).click();
    await expect(page.locator('main').getByRole('alert')).toBeVisible();
    failed = false; await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await expect(page.locator('main article')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`candidates-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    await navigate('Kênh tuyển dụng', '/recruitment/channels');
    await page.getByRole('button', { name: 'Sửa kênh Giới thiệu nội bộ' }).click();
    await dialog.getByRole('checkbox', { name: 'Đang dùng', exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Lưu kênh', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('main article')).toContainText('Đã lưu trữ');
    permissions=['recruitment.read'];
    for(const [path,button] of [['channels','Thêm kênh'],['posts','Thêm tin tuyển dụng'],['candidates','Thêm ứng viên']]){
      await page.goto(`http://localhost:5173/recruitment/${path}`);await expect(page.locator('main h1')).toBeVisible();await expect(page.getByRole('button',{name:button,exact:true})).toHaveCount(0);
    }
    await expect(page.getByRole('button',{name:'Tuyển vào đội ngũ',exact:true})).toHaveCount(0);
    permissions=['recruitment.read','recruitment.hire'];candidates[0].status='offered';
    await page.goto('http://localhost:5173/recruitment/candidates');await expect(page.getByRole('button',{name:'Tuyển vào đội ngũ',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Sửa ứng viên',exact:true})).toHaveCount(0);
    expect(errors).toEqual([]);
    results.push({ width, channels: true, posts: true, candidates: true, edit: true, transition: true, hireErrorRetry: true, history: true, filters: true, loadErrorRetry: true, archiveChannel: true, writes: writes.length, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures, PostgreSQL separately tested', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
