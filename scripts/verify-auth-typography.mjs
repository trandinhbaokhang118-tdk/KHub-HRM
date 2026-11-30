import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium}=require('@playwright/test');
const browser=await chromium.launch({channel:'msedge',headless:true});
const dir='docs/verification/auth-typography-2026-11-17';await fs.mkdir(dir,{recursive:true});
const results=[];
try{for(const width of [1440,360])for(const route of ['login','register']){
const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(`http://localhost:5173/${route}`);
await page.locator('.auth-portal .form').waitFor();
const result=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,styles:[...document.querySelectorAll('.auth-portal h1,.auth-portal h2,.auth-portal label,.auth-portal input,.auth-portal button,.auth-portal p,.auth-portal a')].map(e=>({tag:e.tagName,size:getComputedStyle(e).fontSize,family:getComputedStyle(e).fontFamily}))}));
assert.equal(result.overflow,false);assert.deepEqual(errors,[]);
for(const style of result.styles){assert.equal(style.size,'15px');assert.ok(style.family.includes('SF Pro Display'));}
await page.screenshot({path:`${dir}/${route}-${width}.png`});results.push({route,width,...result,errors});await page.close();
}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log('PASS login/register 1440/360 typography, overflow, pageerrors');}finally{await browser.close();}
