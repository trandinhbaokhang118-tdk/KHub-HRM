import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/landing-photo-2026-12-02';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
try {for(const width of [360,768,1440]){
const page=await browser.newPage({viewport:{width,height:950},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',r=>r.fulfill({status:200,json:new URL(r.request().url()).pathname.endsWith('/site-settings')?{homepage:{title:'',subtitle:'',accent:'teal'}}:{}}));
await page.goto('http://localhost:5173/quan-ly-nhan-su-khub');
await expect(page.locator('.wf-story-rail > li')).toHaveCount(6);await expect(page.locator('h1')).toHaveCount(1);
await expect(page.locator('.hrm-feature .hrm-example')).toHaveCount(6);
const photos=await page.locator('img.wf-art').evaluateAll(images=>images.map(image=>image.src));
expect(photos).toHaveLength(8);
expect(new Set(photos).size).toBe(photos.length);
await page.getByRole('button',{name:'Bước tiếp theo',exact:true}).click();
await expect(page.getByRole('button',{name:'Bước 2: Đăng ký thời gian rảnh',exact:true})).toHaveAttribute('aria-current','step');
const rail=page.locator('.wf-story-rail');await rail.focus();await page.keyboard.press('End');
await expect(page.getByRole('button',{name:'Bước tiếp theo',exact:true})).toBeDisabled();await page.keyboard.press('Home');
await expect(page.getByRole('button',{name:'Bước trước',exact:true})).toBeDisabled();
await rail.scrollIntoViewIfNeeded();const box=await rail.boundingBox();await page.mouse.move(box.x+box.width*.8,box.y+150);await page.mouse.down();await page.mouse.move(box.x+40,box.y+150,{steps:12});await page.mouse.up();expect(await rail.evaluate(e=>e.scrollLeft)).toBeGreaterThan(50);
await page.getByRole('button',{name:'Bước 6: Khép kỳ, mở kế hoạch mới',exact:true}).click();await expect(page.getByRole('button',{name:'Bước tiếp theo',exact:true})).toBeDisabled();
expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
await page.screenshot({path:`${dir}/story-${width}.png`});await page.getByRole('button',{name:'Bước 1: Xây nền cho đội ngũ',exact:true}).click();await page.evaluate(()=>scrollTo(0,0));await page.locator('.hrm-start').scrollIntoViewIfNeeded(); await page.locator('img.wf-art').evaluateAll(imgs=>imgs.forEach(img=>img.loading='eager')); await page.waitForFunction(()=>Array.from(document.querySelectorAll('img.wf-art')).every(img=>img.complete && img.naturalWidth>0)); await page.locator('img.wf-art').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode()))); await page.evaluate(()=>scrollTo(0,0)); await page.screenshot({path:`${dir}/page-${width}.png`,fullPage:true});
results.push({width,chapters:6,featureIllustrations:6,keyboard:true,arrows:true,mouseDrag:true,noOverflow:true,pageErrors:errors});await page.close();
}}finally{await browser.close();}
await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
