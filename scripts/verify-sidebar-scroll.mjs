import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/sidebar-scroll-2026-11-30';
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
try {
 for(const width of [1440,360]) {
  const page=await browser.newPage({viewport:{width,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const branch={id:'fixture-branch',name:'Chi nhánh kiểm thử',active:true,demo:true};
  await page.route('**/api/**',route=>{
   const path=new URL(route.request().url()).pathname.replace('/api/v1','');let body=[];
   if(path==='/auth/refresh')body={access_token:'fixture'};
   else if(path==='/me')body={id:'fixture-owner',name:'Chủ cơ sở kiểm thử',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch};
   else if(path==='/branches')body=[branch];
   else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{},page:1,page_size:20};
   return route.fulfill({json:body});
  });
  await page.goto('http://localhost:5173/approvals');
  await expect(page.locator('.approval-inbox')).toBeVisible();
  if(width===360)await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();
  const sidebar=page.locator('.sidebar');await expect(sidebar).toBeVisible();
  await expect(sidebar.locator('.sidebar-user')).toHaveCount(0);
  await expect(sidebar.getByRole('link',{name:'Cài đặt',exact:true})).toHaveCount(1);
  const styles=await sidebar.evaluate(el=>({width:getComputedStyle(el,'::-webkit-scrollbar').width,button:getComputedStyle(el,'::-webkit-scrollbar-button').display,scrollbarWidth:getComputedStyle(el).scrollbarWidth}));
  expect(styles.width).toBe('4px');expect(styles.button).toBe('none');expect(styles.scrollbarWidth).toBe('auto');
  await sidebar.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const scroll=await sidebar.evaluate(el=>({top:el.scrollTop,height:el.scrollHeight,client:el.clientHeight}));
  if(scroll.height>scroll.client)expect(scroll.top).toBeGreaterThan(0);
  await page.screenshot({path:`${dir}/sidebar-${width}.png`,fullPage:true});
  expect(errors).toEqual([]);results.push({width,styles,scroll,errors});await page.close();
 }
}finally{await browser.close();}
await fs.writeFile(`${dir}/results.json`,JSON.stringify({scope:'Vite UI with API fixture',results},null,2));console.log(JSON.stringify(results));
