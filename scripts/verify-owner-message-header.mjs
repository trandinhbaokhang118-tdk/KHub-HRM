import { createRequire } from 'node:module';import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));const {chromium,expect}=require('@playwright/test');
const dir=process.env.EVIDENCE_DIR || 'docs/verification/owner-message-header-2026-12-02';await fs.mkdir(dir,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const kind of ['owner','employee'])for(const width of [360,390]){const page=await browser.newPage({viewport:{width,height:844}});const errors=[];const calls=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',async route=>{const path=new URL(route.request().url()).pathname.replace('/api/v1','');calls.push(path);let body=[];
if(path==='/auth/refresh')body={access_token:'fixture'};
else if(path==='/me')body={id:kind,name:'Test Account',login:'account@example.test',role:kind==='owner'?'owner':'employee',can_manage_branch:kind!=='employee',employee_id:kind==='owner'?null:'emp',mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test Branch',revision:1}};
else if(path==='/approvals')body={items:[],total:0,counts:{},category_counts:{}};
else if(path==='/account/profile')body={personal:{},version:0};
else if(path==='/account/profile-history')body={items:[],total:0};
else if(path==='/mobile/own-profile')body={name:'Test Account',code:'TEST',position:'Test',personal:{}};
await route.fulfill({json:body});});
const origin=process.env.BASE_URL || 'http://localhost:5173';
const top=width===390?59:0;
const cdp=await page.context().newCDPSession(page);
await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top}});
await page.goto(origin+'/employee/messages');const header=page.locator('.hrm-messages-header');await expect(header.getByRole('heading',{name:'Tin nhắn',exact:true})).toBeVisible();await expect(page.locator('.topbar:visible')).toHaveCount(0);await expect(page.locator('.page-heading:visible')).toHaveCount(0);
const checkInset=async (bar)=>{
  const firstControl=await bar.evaluate(el=>Math.min(...Array.from(el.querySelectorAll('h1,button,a'))
    .map(item=>item.getBoundingClientRect()).filter(rect=>rect.height>0).map(rect=>rect.top)));
  expect(Number.isFinite(firstControl)).toBe(true);
  expect(firstControl).toBeGreaterThanOrEqual(top);
};
await checkInset(header);
await expect(header.getByRole('link',{name:'Về trang chủ'})).toHaveAttribute('href',kind==='owner'?'/app':'/employee');
await header.getByRole('button',{name:'Tìm cuộc trò chuyện'}).click();await expect(page.getByRole('textbox',{name:'Tìm tên cuộc trò chuyện'})).toBeVisible();await page.getByRole('textbox',{name:'Tìm tên cuộc trò chuyện'}).fill('test');
await header.getByRole('button',{name:'Góp ý, báo lỗi'}).click();await expect(header.getByRole('heading',{name:'Góp ý, báo lỗi'})).toBeVisible();await expect(header.getByRole('link',{name:'Lịch sử yêu cầu'})).toHaveAttribute('href','/employee/requests');await header.getByRole('button',{name:'Quay lại',exact:true}).click();
await page.getByRole('button',{name:/Tin nhắn vận hành/}).click();await expect(header.getByRole('button',{name:'Đánh dấu tất cả đã đọc'})).toBeVisible();await header.getByRole('button',{name:'Quay lại',exact:true}).click();
await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));expect(await header.evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await checkInset(header);await page.screenshot({path:`${dir}/${kind}-${width}.png`});
if(kind==='owner')await expect(page.locator('.owner-bottom-nav')).toBeVisible();if(kind==='owner'){
  await page.goto(origin+'/tasks');
  const bar=page.locator('.topbar');
  await expect(bar).toBeVisible();
  await expect(bar).toHaveCSS('height',(56+top)+'px');
  await checkInset(bar);
  await page.evaluate(()=>window.scrollTo(0,160));
  await checkInset(bar);
}
expect(errors).toEqual([]);results.push({kind,width,top,sharedActions:true,homeCorrect:true,sticky:true,noDuplicateHeader:true,errors});await page.close();}
}finally{await browser.close();await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));}
