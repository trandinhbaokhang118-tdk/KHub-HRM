import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium}=require('@playwright/test');
const dir='docs/verification/google-entry-2026-11-17';
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
try {
 for(const width of [1440,360]) {
  const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  let writes=0;
  await page.route('**/api/**',route=>{if(!route.request().url().includes('/refresh'))writes++;return route.fulfill({status:401,contentType:'application/json',body:'{}'});});
  await page.goto('http://localhost:5173/login');
  const google=page.getByRole('button',{name:'Tiếp tục với Google',exact:true});
  await google.waitFor();
  const login=await page.locator('.form > .button').boundingBox();
  const divider=await page.locator('.portal-divider').boundingBox();
  const box=await google.boundingBox();
  const upperGap=divider.y+divider.height/2-login.y-login.height;
  const lowerGap=box.y-divider.y-divider.height/2;
  assert.equal(upperGap,39);assert.equal(lowerGap,39);
  assert.equal(box.height,46);assert.equal(box.width,login.width-10);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`${dir}/login-${width}.png`});
  // Informational click is available, but must not submit the password form or start OAuth.
  await google.evaluate(el=>el.click());
  assert.equal(await page.locator('#google-status').isVisible(),true);
  assert.equal(writes,0);
  await page.locator('.portal-locale summary').click();
  await page.getByRole('button',{name:'English',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Continue with Google',exact:true}).count(),1);
  assert.equal(await page.locator('.portal-divider').innerText(),'Or');
  assert.deepEqual(errors,[]);
  results.push({width,upperGap,lowerGap,googleHeight:box.height,inset:5,writes,errors});
  await page.goto('http://localhost:5173/register');
  assert.equal(await page.locator('.portal-google-section').count(),0);
  await page.close();
 }
 await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
} finally {await browser.close();}
