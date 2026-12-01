import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir='docs/verification/sidebar-label-room-2026-12-01';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1600,1440,800,360,320]){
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

 if(width<=700)await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();
 const labelSizes=await page.locator('.sidebar nav > a > span, .sidebar .nav-group-toggle > span, .sidebar-bottom > a > span').evaluateAll(els=>els.filter(el=>el.getBoundingClientRect().width>0).map(el=>({text:el.textContent,actual:el.clientWidth,needed:el.scrollWidth})));expect(labelSizes.filter(x=>x.needed>x.actual+1)).toEqual([]);
 const badge=page.getByRole('button',{name:/Cập nhật hồ sơ/}).locator('.approval-dot');
 await expect(badge).toHaveText('23');
 expect(await badge.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(251, 60, 22)');
 expect(await badge.evaluate(el=>getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');
 await expect(page.getByRole('button',{name:'Duyệt chấm công',exact:true}).locator('.approval-dot')).toHaveCount(0);
 await expect(page.locator('.sidebar a[href="/approvals"] .approval-dot')).toHaveText('23');
 const link=page.locator('.sidebar a[href="/approvals"]');const bounds=await link.evaluate(el=>{const label=el.querySelector('span').getBoundingClientRect(),badge=el.querySelector('.approval-dot').getBoundingClientRect();return {labelEnd:label.right,badgeStart:badge.left};});expect(bounds.badgeStart).toBeGreaterThanOrEqual(bounds.labelEnd);
 await page.screenshot({path:`${dir}/badge-${width}.png`,fullPage:false});
 if(width>700){await page.getByRole('button',{name:'Thu gọn sidebar',exact:true}).click();await expect(page.locator('.sidebar')).toHaveCSS('width','80px');const overlap=await link.evaluate(el=>{const a=el.querySelector('svg').getBoundingClientRect(),b=el.querySelector('.approval-dot').getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;});expect(overlap).toBe(false);await page.getByRole('button',{name:'Mở rộng sidebar',exact:true}).click();await expect(page.locator('.sidebar')).toHaveCSS('width','288px');}
 expect(errors).toEqual([]);results.push({width,count:23,orange:true,zeroHidden:true,errors});await page.close();
}}finally{await browser.close();}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
