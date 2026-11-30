import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const root = path.resolve(import.meta.dirname, '..');
const accounts = JSON.parse(await fs.readFile(path.join(os.tmpdir(), 'khub-demo-accounts-local.json'), 'utf8'));
const output = path.join(root, 'docs/verification/local-demo-2026-11-23');
await fs.mkdir(output, { recursive: true });
const source = await fs.readFile(path.join(root, 'frontend/src/App.tsx'), 'utf8');
const routeSource = source.slice(source.indexOf('path="/branches"'), source.indexOf('<Route path="*"'));
const ownerRoutes = [...routeSource.matchAll(/path="([^"]+)"/g)].map(m => m[1]).filter(p => !['/availability', '/my-schedule'].includes(p));
for (const name of ['payroll-policy-links.ts', 'report-links.ts']) {
  const contents = await fs.readFile(path.join(root, 'frontend/src', name), 'utf8');
  ownerRoutes.push(...[...contents.matchAll(/path: "([^"]+)"/g)].map(m => m[1]));
}
const routes = { owner: [...new Set(ownerRoutes)], employee: ['/app', '/my-schedule', '/availability', '/swaps', '/tasks/mine', '/leave', '/attendance', '/contracts', '/payroll', '/profiles', '/internal/bulletins', '/internal/policies', '/settings'], admin: ['/app'] };
const results = [];
const focused = process.argv.includes('--focused');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const width of [1440, 360]) {
    for (const role of ['owner', 'employee', 'admin']) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const account = accounts.find(a => a.role === role);
      const login = await context.request.post('http://localhost:5173/api/v1/auth/login', { data: { login: account.login, password: account.password }, headers: { Origin: 'http://localhost:5173' } });
      if (login.status() !== 200) throw new Error(`Login ${role}: ${login.status()}`);
      const page = await context.newPage();
      for (const route of focused ? (role === 'employee' ? ['/availability'] : ['/app', ...(role === 'owner' ? ['/branches'] : [])]) : routes[role]) {
        const errors = [], failedApi = [];
        const onError = e => errors.push(e.message);
        const onResponse = r => { if (r.url().includes('/api/v1/') && r.status() >= 400 && !r.url().includes('/auth/refresh')) failedApi.push({ path: new URL(r.url()).pathname, status: r.status() }); };
        page.on('pageerror', onError);
        page.on('response', onResponse);
        await page.goto('http://localhost:5173' + route, { waitUntil: 'domcontentloaded', timeout: 90000 });
        await page.locator('main, .admin-workspace, .ac-gate, .ac-shell').first().waitFor({ state: 'visible', timeout: 60000 });
        await page.locator('.coffee-loading, .content-skeleton').first().waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
        // Wait for real API-driven content, with a bounded rendering window.
        await page.waitForTimeout(650);
        const details = await page.evaluate(() => ({
          title: document.querySelector('main h1, .admin-workspace h1, .ac-gate h1')?.textContent || '',
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          banner: !!document.querySelector('.demo-banner'),
          errorBoxes: [...document.querySelectorAll('main .error-box')].map(e => e.textContent),
        }));
        const result = { role, width, route, url: new URL(page.url()).pathname, ...details, errors, failedApi };
        results.push(result);
        if (['/app', '/employees', '/schedule', '/attendance', '/payroll/company', '/recruitment/candidates', '/tasks', '/settings'].includes(route)) {
          await page.screenshot({ path: path.join(output, `${role}-${width}-${route.replaceAll('/', '_')}.png`), fullPage: true });
        }
        await fs.writeFile(path.join(output, focused ? 'browser-focused.json' : 'browser.json'), JSON.stringify(results, null, 2));
        console.log(role, width, route, errors.length || failedApi.length || details.overflow || details.errorBoxes.length ? 'REVIEW' : 'OK');
        page.off('pageerror', onError);
        page.off('response', onResponse);
      }
      await context.close();
    }
  }
} finally { await browser.close(); }
const failed = results.filter(r => r.errors.length || r.failedApi.length || r.overflow || r.errorBoxes.length || r.banner);
console.log(JSON.stringify({ pages: results.length, needsReview: failed.length }));
if (failed.length) process.exitCode = 1;
