import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
try {
 for(const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:950},reducedMotion:'reduce'});let configured=false,writes=0;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/**',async route=>{
   const req=route.request(),p=new URL(req.url()).pathname.replace('/api/v1','');let body=[];
   if(p==='/auth/refresh')body={access_token:'fixture'};
   else if(p==='/me')body={id:'owner',name:'Personal fixture',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch:{id:'branch',name:'Branch fixture',revision:1}};
   else if(p==='/branches')body=[{id:'branch',name:'Branch fixture',active:true,wifi_configured:configured}];
   else if(p==='/branches/branch/attendance-setup') {body={branch_id:'branch',version:1,wifi_ssid:'',wifi_bssid:''};if(req.method()==='PUT'){writes++;configured=true;body={...body,...req.postDataJSON(),version:2}}}
   else if(p.startsWith('/hr-reports/'))body={totals:{},rows:[],columns:[]};
   else if(p==='/payroll')body={items:[],total:0};
   else if(p==='/payroll-policies/fund/configuration')body={data:null};
   else if(p==='/staff-tasks')body={items:[],total:0};
   else if(p.startsWith('/attendance/work'))body={days:[]};
   else if(p.startsWith('/approvals'))body={items:[],total:0,counts:{},category_counts:{}};
   await route.fulfill({json:body});
  });
  await page.goto('http://127.0.0.1:5176/app');

  const dialog=page.locator('.owner-wifi-setup-gate');
  await expect(dialog).toBeVisible({timeout:60000});
  await expect(page.locator('.modal-overlay')).toHaveCSS('z-index','1000');
  await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
  await page.mouse.click(2,200);await expect(dialog).toBeVisible();
  await dialog.getByRole('button').focus();
  for(let i=0;i<8;i++){await page.keyboard.press('Tab');await expect.poll(()=>dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true)}
  await fs.mkdir('docs/verification/owner-wifi-gate-2026-12-03',{recursive:true});
  await page.screenshot({path:`docs/verification/owner-wifi-gate-2026-12-03/notice-${width}.png`});
  await dialog.getByRole('button').click();
  const form=page.locator('.owner-wifi-setup-gate');
  await expect(form.locator('#wifi-name')).toBeVisible({timeout:10000});
  await form.locator('#wifi-name').fill('Staff WiFi');
  try { await form.locator('#wifi-mac').fill('02:00:00:00:00:01',{timeout:8000}); } catch(e){console.log('FAILBODY',await page.locator('body').innerText());throw e;}
  await page.screenshot({path:`docs/verification/owner-wifi-gate-2026-12-03/form-${width}.png`});
  await form.locator('button[type=submit]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);expect(writes).toBe(1);
  await page.goto('http://127.0.0.1:5176/payroll');
  await expect(page.locator('.payroll-filters select').first()).toHaveText('Branch fixture',{timeout:60000});
  expect(errors).toEqual([]);
  results.push({width,mandatorySetup:true,escapeBlocked:true,outsideBlocked:true,focusTrapped:true,oneSave:writes,branchLabel:true});
  await page.close();
 }
}finally{await browser.close();await fs.mkdir('docs/verification/owner-wifi-gate-2026-12-03',{recursive:true});await fs.writeFile('docs/verification/owner-wifi-gate-2026-12-03/results.json',JSON.stringify(results,null,2))}
console.log(JSON.stringify(results));