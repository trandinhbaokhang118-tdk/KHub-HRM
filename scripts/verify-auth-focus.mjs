import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium}=require('@playwright/test');
const dir='docs/verification/auth-focus-2026-11-17';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
try {for(const width of [1440,360]){
const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
await page.goto('http://localhost:5173/login');
await page.getByRole('heading',{name:'Đăng nhập',exact:true}).waitFor();
await page.locator('.portal-locale summary').click();
await page.getByRole('button',{name:'English',exact:true}).click();
await page.getByRole('heading',{name:'Sign in',exact:true}).waitFor();
await page.getByRole('textbox',{name:'Account',exact:true}).fill('visual-check');
await page.locator('.portal-locale summary').click();
await page.screenshot({path:`${dir}/login-${width}-menu.png`});
await page.keyboard.press('Escape');
if(await page.locator('.portal-locale').getAttribute('open')!==null)throw Error('Escape did not close menu');
await page.locator('.portal-locale summary').click();await page.getByRole('button',{name:'Tiếng Việt',exact:true}).click();
await page.screenshot({path:`${dir}/login-${width}.png`});
results.push({width,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),button:await page.locator('.form > .button').evaluate(e=>getComputedStyle(e).backgroundColor),google:await page.locator('.portal-google-section').count()});await page.close();
}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(results);} finally {await browser.close();}
