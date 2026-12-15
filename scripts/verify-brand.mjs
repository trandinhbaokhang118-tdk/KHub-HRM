import { createRequire } from 'node:module';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const [path, width, height, name] of [
    ['/welcome', 1440, 900, 'khub-approved-welcome-desktop.png'],
    ['/welcome', 360, 780, 'khub-approved-welcome-mobile.png'],
    ['/login', 1440, 900, 'khub-approved-login-desktop.png'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const response = await page.goto(`http://localhost:5173${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('.khub-wordmark').first().waitFor({ timeout: 20000 });
    await page.locator('.khub-wordmark').first().evaluate(async (img) => { await img.decode(); });
    const state = await page.locator('.khub-wordmark').first().evaluate((img) => ({ complete: img.complete, naturalWidth: img.naturalWidth, displayWidth: Math.round(img.getBoundingClientRect().width), displayHeight: Math.round(img.getBoundingClientRect().height) }));
    const output = new URL(`../docs/verification/branding/${name}`, import.meta.url);
    await page.screenshot({ path: output.pathname.slice(1), fullPage: false });
    console.log(JSON.stringify({ path, width, status: response?.status(), state, title: await page.title() }));
    await page.close();
  }
} finally { await browser.close(); }
