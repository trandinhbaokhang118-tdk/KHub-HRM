import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/approval-pagination-2026-12-01';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const branch={id:'fixture',name:'Chi nhánh kiểm thử',active:true,demo:true};
 let items=Array.from({length:23},(_,i)=>({id:`r${i}`,kind:'profile',name:`Nhân viên ${i+1}`,label:'Đổi tên hiển thị',start_at:'2026-11-23T01:00:00Z',end_at:'2026-11-23T02:00:00Z',created_at:'2026-11-23T01:00:00Z',reason:'Đề nghị kiểm thử',version:1,workflow:null}));let posts=[];let failId='r1';
 await page.route('**/api/**',route=>{const url=new URL(route.request().url()),p=url.pathname.replace('/api/v1','');let body=[];
 if(p==='/auth/refresh')body={access_token:'fixture'};
 else if(p==='/me')body={id:'owner',name:'Chủ cơ sở kiểm thử',role:'owner',can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch};
 else if(p==='/branches')body=[branch];
 else if(p==='/approvals'){const size=Number(url.searchParams.get('page_size')||20),n=Number(url.searchParams.get('page')||1);body={items:items.slice((n-1)*size,n*size),total:items.length,counts:{profile:items.length},category_counts:{profile:items.length},page:n,page_size:size};}
 else if(p.startsWith('/profile-requests/')&&route.request().method()==='POST'){const id=p.split('/')[2];posts.push({id,action:p.split('/')[3],data:route.request().postDataJSON()});if(id===failId)return route.fulfill({status:409,json:{message:'Hồ sơ đã thay đổi, kiểm tra lại.'}});items=items.filter(x=>x.id!==id);body={status:'approved',version:2};}
 return route.fulfill({json:body});});
 await page.goto('http://127.0.0.1:5173/approvals?category=profile');await page.waitForTimeout(1000);console.log((await page.locator('body').innerText()).slice(0,700));console.log(errors);await expect(page.locator('tbody tr')).toHaveCount(20);


 const summary=page.locator('.page-size-summary');await expect(summary.locator('select')).toHaveValue('20');await expect(summary).toContainText('Tổng 23');
 const nav=page.locator('.approval-pagination .page-navigation');const box=await nav.boundingBox();expect(box.width).toBeLessThan(200);expect(box.height).toBe(36);
 const first=nav.getByRole('button',{name:'Trang đầu',exact:true});expect(await first.evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
 await page.screenshot({path:`${dir}/pagination-${width}.png`,fullPage:true});results.push({width,joinedSummary:true,compact:true});await page.close();
}}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
