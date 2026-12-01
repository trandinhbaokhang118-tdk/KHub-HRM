import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/approval-compact-2026-12-01';await fs.mkdir(dir,{recursive:true});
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
 await page.goto('http://127.0.0.1:5173/approvals?category=profile');await expect(page.locator('tbody tr')).toHaveCount(20);
 await expect(page.getByText('Xem chi tiết',{exact:true})).toHaveCount(0);expect(await page.locator('tbody tr').first().evaluate(el=>el.getBoundingClientRect().height)).toBeLessThanOrEqual(64);expect(await page.locator('.approval-reason').first().evaluate(el=>getComputedStyle(el).whiteSpace)).toBe('nowrap');
 const all=page.getByRole('checkbox',{name:'Chọn tất cả yêu cầu trên trang'});await expect(all).not.toBeChecked();
 await page.getByRole('checkbox',{name:'Chọn yêu cầu của Nhân viên 1',exact:true}).check();expect(await all.evaluate(el=>el.indeterminate)).toBe(true);
 await all.check();await expect(page.locator('tbody tr.approval-selected')).toHaveCount(20);
 await page.getByRole('button',{name:'Bỏ chọn tất cả',exact:true}).click();await expect(page.getByRole('region',{name:'Thao tác với yêu cầu đã chọn'})).toHaveCount(0);
 await all.check();await page.getByRole('button',{name:'Trang cuối',exact:true}).click();await expect(page.locator('tbody tr')).toHaveCount(3);await expect(all).not.toBeChecked();
 await page.getByRole('button',{name:'Trang đầu',exact:true}).click();await expect(page.locator('tbody tr')).toHaveCount(20);
 const approve=page.locator('.approval-row-actions .approval-approve').first();expect(await approve.evaluate(el=>getComputedStyle(el).color)).toBe('rgb(22, 101, 52)');
 expect(await page.locator('.approval-row-actions .approval-reject').first().evaluate(el=>getComputedStyle(el).color)).toBe('rgb(185, 28, 28)');
 await page.getByRole('checkbox',{name:'Chọn yêu cầu của Nhân viên 1',exact:true}).check();await page.getByRole('checkbox',{name:'Chọn yêu cầu của Nhân viên 2',exact:true}).check();
 await page.screenshot({path:`${dir}/selected-${width}.png`,fullPage:true});
 await page.getByRole('region',{name:'Thao tác với yêu cầu đã chọn'}).getByRole('button',{name:'Duyệt',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('2 yêu cầu');await page.getByLabel('Lý do quyết định',{exact:true}).fill('ok');await page.getByRole('button',{name:'Xác nhận quyết định',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.locator('.approval-batch-result')).toContainText('Đã xử lý 1 yêu cầu');await expect(page.locator('.approval-batch-result')).toContainText('Hồ sơ đã thay đổi');expect(posts.length).toBe(2);expect(posts[0].data).toEqual({version:1,reason:'ok'});await expect(page.locator('tr.approval-selected')).toHaveCount(1);
 failId='';await page.getByRole('region',{name:'Thao tác với yêu cầu đã chọn'}).getByRole('button',{name:'Từ chối',exact:true}).click();await page.getByLabel('Lý do quyết định',{exact:true}).fill('x');await page.getByRole('button',{name:'Xác nhận quyết định',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);expect(posts.length).toBe(3);expect(posts[2].id).toBe('r1');expect(posts[2].action).toBe('reject');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);results.push({width,selectAll:true,indeterminate:true,pageReset:true,partialFailure:true,retryFailedOnly:true,iconColors:true,errors});await page.close();
}}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify({scope:'Vite and API fixture, not PostgreSQL bulk transaction',results},null,2));console.log(JSON.stringify(results));
