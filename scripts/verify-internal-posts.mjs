import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = new URL('../docs/verification/internal-posts-2026-11-18/', import.meta.url);
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    let role = 'owner', posts = [], versions = [], events = [], reads = [], failed = false;
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const summary = post => { const content = versions.find(v => v.revision === (role === 'owner' ? post.latest_revision : post.active_revision)); return { ...post, title: content.title, excerpt: content.body.slice(0,180), latest_revision: role === 'owner' ? post.latest_revision : post.active_revision, acknowledged: reads.includes(post.active_revision) }; };
    await page.route('**/api/**', async route => {
      const request = route.request(), u = new URL(request.url()), p = u.pathname.replace('/api/v1', ''), method = request.method(), data = request.postData() ? request.postDataJSON() : null;
      const branch = { id: 'branch', name: 'Cơ sở kiểm thử', active: true };
      let body = [], status = 200;
      if (p === '/auth/refresh') body = { access_token: 'fixture' };
      else if (p === '/me') body = { id: 'actor', name: 'Người kiểm thử', role, employee_id: role === 'employee' ? 'e' : null, can_manage_branch: role === 'owner', branch, mfa_enabled: true, mfa_verified: true };
      else if (p === '/branches') body = [branch];
      else if (p === '/internal-posts' && method === 'GET') {
        if (failed) { status = 503; body = { message: 'Lỗi tải nội dung kiểm thử' }; }
        else { const list = posts.filter(post => post.kind === u.searchParams.get('kind') && (role === 'owner' ? !post.archived || u.searchParams.get('include_archived') === 'true' : !post.archived && post.active_revision)).map(summary).filter(post => !u.searchParams.get('q') || post.title.includes(u.searchParams.get('q'))); body = { items: list, total: list.length }; }
      } else if (p === '/internal-posts' && method === 'POST') {
        const post = { id: 'post', kind: data.kind, latest_revision: 1, active_revision: null, version: 1, archived: false, created_at: new Date().toISOString() }; posts.push(post); versions.push({ id: 'r1', revision: 1, title: data.title, body: data.body, published: false, created_at: new Date().toISOString() }); body = summary(post); status = 201;
      } else if (p === '/internal-posts/post' && method === 'PUT') { const post = posts[0]; post.latest_revision++; post.version++; versions.push({ id: 'r2', revision: post.latest_revision, title: data.title, body: data.body, published: false, created_at: new Date().toISOString() }); body = summary(post); }
      else if (p === '/internal-posts/post/publish') { const post = posts[0]; post.active_revision = post.latest_revision; post.version++; versions.find(v => v.revision === post.active_revision).published = true; events.push({ action: 'publish', revision: post.active_revision, reason: data.reason, created_at: new Date().toISOString() }); body = summary(post); }
      else if (p === '/internal-posts/post/archive') { posts[0].archived = !posts[0].archived; posts[0].version++; body = summary(posts[0]); }
      else if (p === '/internal-posts/post/read') {
        if (data.revision !== posts[0].active_revision) { status = 409; body = { message: 'Nội dung đã có phiên bản mới' }; }
        else { if (!reads.includes(data.revision)) reads.push(data.revision); body = { ok: true, revision: data.revision, read_at: new Date().toISOString() }; }
      } else if (p === '/internal-posts/post/receipts') body = { items: [{ employee_id: 'e', name: 'Nhân viên kiểm thử', read_at: reads.includes(posts[0].active_revision) ? new Date().toISOString() : null }, { employee_id: 'other', name: 'Nhân viên chưa xác nhận', read_at: null }], total: 2, read: reads.includes(posts[0].active_revision) ? 1 : 0, revision: posts[0].active_revision };
      else if (p === '/internal-posts/post' && method === 'GET') body = { ...summary(posts[0]), revisions: versions.filter(v => role === 'owner' || v.revision === posts[0].active_revision).slice().reverse(), events: role === 'owner' ? events : [] };
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    const dialog = page.getByRole('dialog');
    async function openAs(actor) { role = actor; await page.goto('http://localhost:5173/internal/policies'); await expect(page.getByRole('heading', { name: 'Nội quy & xác nhận đọc', exact: true })).toBeVisible(); }
    async function publish() { await page.getByRole('button', { name: 'Phát hành nội dung', exact: true }).click(); await dialog.getByLabel('Lý do xử lý nội dung').fill('Đã kiểm tra và thông báo trong cơ sở'); await dialog.getByRole('button', { name: 'Xác nhận nội dung', exact: true }).click(); await expect(dialog).toHaveCount(0); }
    await openAs('owner');
    await page.getByRole('button', { name: 'Tạo nội dung', exact: true }).click();
    await dialog.getByLabel('Tiêu đề nội dung', { exact: true }).fill('Nội quy kiểm thử');
    await dialog.getByLabel('Nội dung nội bộ', { exact: true }).fill('NỘI DUNG ĐÃ KIỂM TRA v1');
    await dialog.getByRole('button', { name: 'Lưu bản nháp nội dung', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await openAs('employee');
    await expect(page.getByRole('heading', { name: 'Chưa có nội dung phù hợp', exact: true })).toBeVisible();
    await openAs('owner'); await publish();
    await openAs('employee');
    await page.getByRole('button', { name: 'Đọc nội dung', exact: true }).click();
    await dialog.getByRole('button', { name: 'Xác nhận đã đọc v1', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Đã xác nhận đã đọc', exact: true })).toBeDisabled();
    await page.keyboard.press('Escape');
    await openAs('owner');
    await page.getByRole('button', { name: 'Sửa nội dung', exact: true }).click();
    await dialog.getByLabel('Nội dung nội bộ', { exact: true }).fill('NỘI DUNG BẢN NHÁP v2');
    await dialog.getByRole('button', { name: 'Lưu bản nháp nội dung', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await openAs('employee');
    await page.getByRole('button', { name: 'Đọc nội dung', exact: true }).click();
    await expect(dialog).toContainText('NỘI DUNG ĐÃ KIỂM TRA v1');
    await expect(dialog.getByText('NỘI DUNG BẢN NHÁP v2', { exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await openAs('owner'); await publish();
    await openAs('employee');
    await page.getByRole('button', { name: 'Đọc nội dung', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Xác nhận đã đọc v2', exact: true })).toBeVisible();
    posts[0].active_revision = posts[0].latest_revision = 3; posts[0].version += 2;
    versions.push({ id: 'r3', revision: 3, title: 'Nội quy kiểm thử', body: 'Nội dung mới <script>window.__injected = true</script> v3', published: true, created_at: new Date().toISOString() });
    await dialog.getByRole('button', { name: 'Xác nhận đã đọc v2', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('phiên bản mới');
    await expect(dialog.getByRole('button', { name: 'Xác nhận đã đọc v2', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await dialog.getByRole('button', { name: 'Xác nhận đã đọc v3', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Đã xác nhận đã đọc', exact: true })).toBeDisabled();
    expect(await page.evaluate(() => window.__injected)).toBeUndefined();
    expect(reads).toEqual([1,3]);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: new URL(`internal-policies-${width}.png`, dir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
    await openAs('owner');
    await page.getByRole('button', { name: 'Tiến độ xác nhận đọc', exact: true }).click();
    await expect(dialog).toContainText('1/2 nhân viên hiện tại');
    await expect(dialog).toContainText('Nhân viên chưa xác nhận');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Lưu trữ nội dung', exact: true }).click();
    await dialog.getByLabel('Lý do xử lý nội dung').fill('Nội dung được lưu trữ theo yêu cầu');
    await dialog.getByRole('button', { name: 'Xác nhận nội dung', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Hiển thị đã lưu trữ', exact: true }).check();
    await page.getByRole('button', { name: 'Khôi phục nội dung', exact: true }).click();
    await dialog.getByLabel('Lý do xử lý nội dung').fill('Khôi phục nội dung cho đội ngũ');
    await dialog.getByRole('button', { name: 'Xác nhận nội dung', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    failed = true; await page.getByRole('button', { name: 'Tải lại nội dung', exact: true }).click();
    await expect(page.locator('main').getByRole('alert')).toBeVisible();
    failed = false; await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await expect(page.locator('main article')).toHaveCount(1);
    if (width === 360) await page.getByRole('button', { name: 'Mở điều hướng', exact: true }).click();
    await page.getByRole('link', { name: 'Bản tin nội bộ', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Bản tin nội bộ', exact: true })).toBeVisible();
    expect(errors).toEqual([]);
    results.push({ width, draftHidden: true, publish: true, read: true, versionReset: true, staleReadRecovery: true, plainTextSafe: true, receiptProgress: true, archiveRestore: true, loadRetry: true, twoRoutes: true, errors });
    await page.close();
  }
  await fs.writeFile(new URL('results.json', dir), JSON.stringify({ scope: 'Browser API fixtures; immutable versions/ACL/races validated on PG separately', results }, null, 2));
  console.log(JSON.stringify(results));
} finally { await browser.close(); }
