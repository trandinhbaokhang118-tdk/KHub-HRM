// Package the approved KHub app artwork at browser/PWA icon sizes.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const icon = readFileSync(new URL('../frontend/public/icons/khub-app.png', import.meta.url)).toString('base64');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const size of [180, 192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<html><head><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:${size === 180 ? 'transparent' : '#fb5b36'}}img{display:block;width:100%;height:100%;object-fit:contain}</style></head><body><img src="data:image/png;base64,${icon}" alt=""></body></html>`);
    const name = size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`;
    await page.screenshot({ path: fileURLToPath(new URL(`../frontend/public/icons/${name}`, import.meta.url)), omitBackground: size === 180 });
    await page.close();
    console.log(`Rendered KHub ${size}x${size}`);
  }
} finally { await browser.close(); }
