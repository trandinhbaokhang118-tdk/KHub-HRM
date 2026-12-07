// Isolated browser UI tests with mocked API; never a PostgreSQL/E2E certification.
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(root, 'frontend/package.json'));
const { build } = require('esbuild');
const { chromium } = require('@playwright/test');
const output = path.join(root, '.run/onboarding-ui');
const live = process.argv.includes('--live');
const origin = live ? 'http://localhost:5173' : 'http://khub.test';
const evidence = path.join(root, '.run/onboarding-address-2026-12-07');
const production = process.argv.includes('--production');
await fs.mkdir(evidence, { recursive: true });
if (!production && !live && !process.argv.includes('--reuse-bundle')) await build({
  absWorkingDir: root, entryPoints: ['frontend/src/main.tsx'], outdir: output,
  bundle: true, format: 'iife', jsx: 'automatic', define: { 'import.meta.env.PROD': 'false', 'import.meta.env.VITE_KHUB_MAINTENANCE': 'undefined' },
  external: ['/fonts/*', '/images/*', '/home-covers/*'],
  loader: { '.woff2': 'file', '.woff': 'file', '.svg': 'file', '.png': 'file' },
  plugins: [{ name: 'test-css-without-tailwind-build', setup(build) {
    build.onLoad({ filter: /styles\.css$/ }, async ({ path: filename }) => {
      let contents = await fs.readFile(filename, 'utf8');
      contents = contents.replace(/@import "tailwindcss" source\("\.\/"\);/, '').replace(/@theme/, ':root');
      return { contents, loader: 'css', resolveDir: path.dirname(filename) };
    });
  } }],
});
const [js, css] = production || live ? ['', ''] : await Promise.all(['main.js', 'main.css'].map(name => fs.readFile(path.join(output, name), 'utf8')));
const productionHtml = production ? await fs.readFile(path.join(root, 'frontend/dist/index.html'), 'utf8') : '';
const browser = await chromium.launch({ ...(process.env.QA_CHROME_PATH ? {executablePath:process.env.QA_CHROME_PATH} : {channel:'msedge'}), headless: true });
const id = '11111111-1111-1111-1111-111111111111';
const createdId = '22222222-2222-2222-2222-222222222222';
const qrUrl = `http://localhost:5173/attendance#branch=${createdId}`;
const qrData = execFileSync(path.join(root, '.venv/Scripts/python.exe'), ['-c', 'import qrcode,base64,sys; from qrcode.image.svg import SvgPathFillImage; print(base64.b64encode(qrcode.make(sys.argv[1], image_factory=SvgPathFillImage,border=4).to_string()).decode())', qrUrl], { encoding: 'utf8' }).trim();
const qr = `data:image/svg+xml;base64,${qrData}`;
const report = [];
try {
  for (const width of [1440, 360]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await context.newPage();
    if(live) await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('Clipboard denied in QA');}},configurable:true});});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let rows = [{ id, name: 'KHub · Chi nhánh mẫu', address: 'Địa chỉ kiểm thử', active: true, version: 1, demo: true, owner_name: 'Chủ cơ sở mẫu', employee_count: 0 }];
    let ssid = '', version = 1, creates = 0, guest = false, failSave = false;
    const meBranches = [];
    await page.route(`${origin}/**`, async route => {
      const req = route.request(), url = new URL(req.url()), pathname = url.pathname;
      if (pathname.startsWith('/api/v1/')) {
        const p = pathname.slice('/api/v1'.length), method = req.method();
        let body = [], status = 200;
        if (p === '/auth/refresh') { status = guest ? 401 : 200; body = guest ? { message: 'Guest' } : { access_token: 'fixture-only' }; }
        else if (p === '/auth/login') { guest = false; body = { access_token: 'fixture-only' }; }
        else if (p === '/me') {
          const selected = req.headers()['x-branch-id'] || id; meBranches.push(selected);
          body = { id: 'owner', name: 'Chủ cơ sở mẫu', role: 'owner', employee_id: null, can_manage_branch: true, mfa_enabled: false, mfa_verified: false, branch: { id: selected, name: 'Chi nhánh kiểm thử', revision: 1, demo: true, rest_minutes: 480, daily_minutes: 480 } };
        } else if (p === '/branches' && method === 'POST') {
          creates++; const input = req.postDataJSON();
          assert.equal(input.province, 'Thành phố Hồ Chí Minh');
          assert.equal(input.ward, 'Phường An Phú Đông');
          rows.push({ ...rows[0], ...input, id: createdId, address: [input.address_detail, input.ward, input.province].join(', ') });
          body = { id: createdId };
        } else if (p === '/branches') body = rows;
        else if (p.endsWith('/attendance-setup/check')) body = { message: `Kết nối máy chủ thành công. ${ssid ? 'Đã lưu tên Wi-Fi.' : 'Chưa lưu tên Wi-Fi.'} Chưa bật xác thực Wi-Fi/check-in tự động. Không có giờ công nào được tạo.` };
        else if (p.endsWith('/attendance-setup')) {
          if (method === 'PUT') {
            if (failSave) { status = 409; body = { message: 'Dữ liệu đã thay đổi. Hãy tải lại.' }; }
            else { const input = req.postDataJSON(); ssid = input.wifi_ssid; version++; body = { version, wifi_ssid: ssid }; }
          } else body = { branch_id: createdId, version, wifi_ssid: ssid, login: 'owner-fixture', url: `http://localhost:5173/attendance#branch=${createdId}`, image: qr, automatic_checkin_enabled: false };
        } else if (p.startsWith('/attendance/corrections')) body = { items: [], total: 0 };
        else if (p.startsWith('/attendance/work')) body = { month: '2026-11', seconds: 0, days: [] };
        return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
      }
      if (live) return route.continue();
      if (pathname === '/qa.js') return route.fulfill({ contentType: 'text/javascript', body: js });
      if (pathname === '/qa.css') return route.fulfill({ contentType: 'text/css', body: css });
      if (production && pathname.startsWith('/assets/')) {
        return route.fulfill({ contentType: pathname.endsWith('.css') ? 'text/css' : 'text/javascript', body: await fs.readFile(path.join(root, 'frontend/dist', pathname)) });
      }
      if (/\.(png|svg|woff2|woff)$/.test(pathname)) {
        const publicFile = path.join(root, 'frontend/public', pathname);
        const filename = await fs.stat(publicFile).then(() => publicFile).catch(() => path.join(output, pathname.slice(1)));
        try { return route.fulfill({ body: await fs.readFile(filename), contentType: pathname.endsWith('.svg') ? 'image/svg+xml' : pathname.endsWith('.png') ? 'image/png' : 'font/woff2' }); }
        catch { return route.fulfill({ status: 404, body: '' }); }
      }
      return route.fulfill({ contentType: 'text/html', body: productionHtml || '<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/qa.css"></head><body><div id="root"></div><script src="/qa.js"></script></body></html>' });
    });
    await page.goto(`${origin}/branches`);
    const mobile = width < 768;
    assert.equal(await page.locator('.sidebar .workspace-selector').count(), 0);
    assert.equal(await page.getByRole('link', {name: '+ Tạo cơ sở mới', exact: true}).count(), 0);
    await page.getByRole('button', { name: 'Thêm mới', exact: true }).click();
    await page.getByRole('heading', { name: 'Tạo chi nhánh', exact: true }).waitFor();
    assert.equal(await page.getByLabel('Xã/phường *', { exact: true }).isDisabled(), true);
    await page.getByRole('button', { name: 'Xem hướng dẫn', exact: true }).click();
    await page.getByText('Chuẩn bị thông tin', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Thu gọn', exact: true }).click();
    await page.evaluate(async () => { document.activeElement?.blur(); scrollTo(0, 0); await document.fonts.ready; });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: path.join(evidence, `create-${width}.png`), fullPage: true });
    await page.getByLabel('Tên chi nhánh *', { exact: true }).fill('KHub · Cơ sở mới');
    const province = page.getByLabel('Tỉnh/thành phố *', { exact: true });
    const ward = page.getByLabel('Xã/phường *', { exact: true });
    assert.equal(await province.locator('option').count(), 35);
    await province.selectOption({ label: 'Thành phố Hồ Chí Minh' });
    await ward.selectOption({ label: 'Phường An Phú Đông' });
    await province.selectOption({ label: 'Thành phố Hà Nội' });
    assert.equal(await ward.inputValue(), '');
    assert.equal(await ward.getByRole('option', { name: 'Phường An Phú Đông', exact: true }).count(), 0);
    await ward.selectOption({ label: 'Phường Hoàn Kiếm' });
    await province.selectOption({ label: 'Thành phố Hồ Chí Minh' });
    assert.equal(await ward.inputValue(), '');
    await ward.selectOption({ label: 'Phường An Phú Đông' });
    await page.getByLabel('Địa chỉ chi tiết *', { exact: true }).fill('12 Đường kiểm thử');
    await page.getByRole('button', { name: 'Tạo chi nhánh và tiếp tục', exact: false }).click();
    await page.getByRole('heading', { name: 'Thiết lập Wi-Fi và chấm công' }).waitFor();
    await page.getByRole('button', { name: 'Sao chép tài khoản', exact: true }).click();
    await page.getByText('Không thể sao chép tự động. Hãy chọn và sao chép nội dung hiển thị bên dưới.', { exact: true }).waitFor();
    await page.getByLabel('Tên mạng Wi-Fi (SSID)', { exact: true }).fill('KHub-Staff');
    assert.equal(await page.getByRole('button', { name: 'Kiểm tra kết nối và cấu hình' }).isDisabled(), true);
    await page.getByRole('button', { name: 'Lưu thông tin Wi-Fi' }).click();
    await page.getByText('Đã lưu thông tin Wi-Fi cho chi nhánh.', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Kiểm tra kết nối và cấu hình' }).click();
    await page.getByText(/Kết nối máy chủ thành công/).waitFor();
    assert.equal(ssid, 'KHub-Staff'); assert.equal(creates, 1);
    const downloadWait = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Tải QR' }).click();
    assert.match((await downloadWait).suggestedFilename(), /qr\.svg$/);
    await page.getByLabel('Tên mạng Wi-Fi (SSID)', { exact: true }).fill('Stale'); failSave = true;
    await page.getByRole('button', { name: 'Lưu thông tin Wi-Fi' }).click();
    await page.getByRole('alert').getByText('Dữ liệu đã thay đổi. Hãy tải lại.').waitFor();
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Tải lại thiết lập' }).click();
    await page.getByText('Đã tải lại thiết lập mới nhất.', { exact: true }).waitFor();
    assert.equal(await page.getByLabel('Tên mạng Wi-Fi (SSID)', { exact: true }).inputValue(), 'KHub-Staff');
    await page.evaluate(async () => { document.activeElement?.blur(); scrollTo(0, 0); await document.fonts.ready; });
    await page.screenshot({ path: path.join(evidence, `setup-${width}.png`), fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.getByRole('button', { name: 'Danh sách cơ sở', exact: true }).click();
    assert.equal(creates, 1);
    await page.getByRole('button', { name: 'Thiết lập chấm công KHub · Cơ sở mới', exact: true }).click();
    await page.getByLabel('Tên mạng Wi-Fi (SSID)', { exact: true }).waitFor();
    assert.equal(await page.getByLabel('Tên mạng Wi-Fi (SSID)', { exact: true }).inputValue(), 'KHub-Staff');
    await page.getByRole('button', { name: 'Danh sách cơ sở', exact: true }).click();
    await page.getByRole('button', { name: 'Vào KHub · Cơ sở mới', exact: true }).click();
    await page.waitForURL(`${origin}/app`);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('khub-branch')), createdId);
    assert.deepEqual(errors, []);
    report.push({ width, creates, wifiPersistedInFixture: true, staleRecovery: true, qrDownload: true, branchEntry: true,  noHorizontalOverflow: true, pageErrors: errors, api: 'mocked', stylesheet: live ? 'actual Vite source CSS' : production ? 'Vite production CSS' : 'esbuild; Tailwind directives omitted' });
    await context.close();
  }
  await fs.writeFile(path.join(evidence, 'ui-results.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally { await browser.close(); }

