import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const dir = 'docs/verification/auth-language-2026-11-17';
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [], pageErrors = [];
async function language(page, name) {
  await page.locator('.portal-locale summary').click();
  await page.getByRole('button', { name, exact: true }).click();
}
try {
  for (const width of [1440, 360]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', e => pageErrors.push(e.message));
    let response = 'invalid';
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/login')) {
        await new Promise(resolve => setTimeout(resolve, 400));
        console.log('login fixture',response); const body = response === 'mfa' ? { code: 'MFA_REQUIRED', message: 'Nhập mã xác thực hai bước để tiếp tục.' }
          : response === 'otp' ? { code: 'MFA_INVALID', message: 'Mã xác thực không đúng, đã dùng hoặc hết hạn.' }
          : { message: 'Tài khoản hoặc mật khẩu không đúng.' };
        return route.fulfill({ status: 401, json: body });
      }
      if (path.endsWith('/auth/reset-password')) return route.fulfill({ status: 200, json: {} });
      return route.fulfill({ status: 401, json: {} });
    });
    await page.goto('http://localhost:5173/login');
    await page.getByRole('heading', { name: 'Đăng nhập', exact: true }).waitFor();
    await page.locator('[name=login]').fill('language-fixture');
    await page.locator('[name=password]').fill('fixture-password');
    await language(page, 'English');
    await expect(page.locator('[name=login]')).toHaveValue('language-fixture');
    await expect(page.locator('.auth-portal')).toHaveAttribute('lang', 'en');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('button', { name: 'Processing…', exact: true }).waitFor();
    await expect(page.getByRole('alert')).toContainText('The account or password is incorrect.');
    await language(page, 'Tiếng Việt');
    await expect(page.getByRole('alert')).toContainText('Tài khoản hoặc mật khẩu không đúng.');
    await language(page, 'English');
    await page.reload();
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor();
    await expect(page).toHaveTitle('Sign in | KHub');
    await page.getByRole('link', { name: 'Create an account', exact: true }).click();
    await page.getByRole('heading', { name: 'Create an account', exact: true }).waitFor();
    await page.goto('http://localhost:5173/register-employee');
    await page.locator('[name=invitation]').fill('i'.repeat(32));
    await page.locator('[name=login]').fill('language-fixture@example.test');
    await page.locator('[name=password]').fill('fixture-password-one');
    await page.locator('[name=confirm]').fill('fixture-password-two');
    await page.getByRole('button', { name: 'Create an account', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('The passwords do not match.');
    await language(page, 'Tiếng Việt');
    await expect(page.getByRole('alert')).toContainText('Mật khẩu xác nhận chưa khớp.');
    await language(page, 'English');
    await page.screenshot({ path: `${dir}/register-${width}.png` });
    await page.goto('http://localhost:5173/activate-owner');
    await page.getByRole('heading', { name: 'Activate your account', exact: true }).waitFor();
    await expect(page.locator('[name=password]')).toHaveAttribute('placeholder', 'At least 12 characters');
    await page.screenshot({ path: `${dir}/activate-${width}.png` });
    await page.goto('http://localhost:5173/forgot-password');
    await page.getByRole('heading', { name: 'Reset your password', exact: true }).waitFor();
    await page.locator('[name=token]').fill('r'.repeat(32));
    await page.locator('[name=password]').fill('fixture-password');
    await page.locator('[name=confirm]').fill('fixture-password');
    await page.getByRole('button', { name: 'Reset password', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Your password has been changed.');
    await language(page, 'Tiếng Việt');
    await expect(page.getByRole('status')).toContainText('Mật khẩu đã được đổi.');
    await language(page, 'English');
    await page.getByRole('link', { name: 'Back to sign in', exact: true }).click();
    await page.locator('[name=login]').fill('language-fixture');
    await page.locator('[name=password]').fill('fixture-password');
    response = 'mfa';
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('heading', { name: 'Two-step verification', exact: true }).waitFor({timeout:5000}).catch(async error=>{ console.log(await page.locator('body').innerText()); await page.screenshot({path: `${dir}/failure.png`}); throw error; });
    await page.locator('[name=otp]').fill('123456');
    response = 'otp';
    await page.getByRole('button', { name: 'Verify', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('The verification code is incorrect, expired, or already used.');
    await language(page, 'Tiếng Việt');
    await expect(page.locator('[name=otp]')).toHaveValue('123456');
    await language(page, 'English');
    await page.screenshot({ path: `${dir}/mfa-${width}.png` });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow).toBe(false);
    results.push({ width, persistence: true, routes: 4, mfa: true, liveErrors: true, pending: true, overflow });
    await context.close();
  }
  const blocked = await browser.newContext();
  await blocked.addInitScript(() => {
    const originalGet=Storage.prototype.getItem; Storage.prototype.getItem = function(key) { if(key==='khub-locale')throw new Error('Storage blocked by test'); return originalGet.call(this,key); };
    const originalSet=Storage.prototype.setItem; Storage.prototype.setItem = function(key,value) { if(key==='khub-locale')throw new Error('Storage blocked by test'); return originalSet.call(this,key,value); };
  });
  const page = await blocked.newPage();
  await page.goto('http://localhost:5173/login');
  await language(page, 'English');
  await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Create an account', exact: true }).click();
  await page.getByRole('heading', { name: 'Create an account', exact: true }).waitFor();
  await blocked.close();
  expect(pageErrors).toEqual([]);
  await fs.writeFile(`${dir}/results.json`, JSON.stringify({ results, blockedStorage: true, pageErrors }, null, 2));
  console.log(JSON.stringify({ results, blockedStorage: true, pageErrors }));
} finally { await browser.close(); }
