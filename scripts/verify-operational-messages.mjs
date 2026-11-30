import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const origin=process.env.KHUB_TEST_ORIGIN||'http://127.0.0.1:5173';
const dir='docs/verification/operational-messages-2026-11-30';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});page.setDefaultNavigationTimeout(60000);page.setDefaultTimeout(15000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));let conversation=null;let messages=[];let requests=[];
 const branch={id:'b',name:'Chi nhánh kiểm thử',active:true};
 await page.route('**/api/**',async route=>{
  const r=route.request(),p=new URL(r.url()).pathname.replace('/api/v1',''),method=r.method(),data=r.postData()?r.postDataJSON():null;let body=[];
  if(p==='/auth/refresh')body={access_token:'fixture'};
  else if(p==='/me')body={id:'u',name:'Nhân viên kiểm thử',login:'fixture@example.test',role:'employee',employee_id:'e',can_manage_branch:false,permissions:[],branch};
  else if(p==='/branches')body=[branch];
  else if(p==='/mobile/operations')body=[{id:'op1',kind:'attendance',title:'Check-in ca làm việc',body:'Đã ghi nhận vào ca theo giờ server.',created_at:new Date().toISOString(),href:'/employee/history',read:true,notification_id:null}];
  else if(p==='/mobile/peers')body=[{id:'bob',name:'Đồng nghiệp kiểm thử'}];
  else if(p==='/mobile/conversations'&&method==='GET')body=conversation?[conversation]:[];
  else if(p==='/mobile/conversations'&&method==='POST'){expect(data.members).toEqual(['bob']);conversation={id:'c',title:'Trò chuyện',group:data.group,members:[{id:'u',name:'Nhân viên kiểm thử'},{id:'bob',name:'Đồng nghiệp kiểm thử'}],last_message:null,updated_at:new Date().toISOString()};body=conversation;}
  else if(p==='/mobile/conversations/c/messages'&&method==='GET')body=messages;
  else if(p==='/mobile/conversations/c/messages'&&method==='POST'){expect(data.client_key).toBeTruthy();messages.push({id:'m1',sender_id:'u',sender_name:'Nhân viên kiểm thử',body:data.body,created_at:new Date().toISOString()});body={id:'m1'};}
  else if(p==='/mobile/requests'&&method==='GET')body=requests;
  else if(p==='/mobile/requests'&&method==='POST'){expect(data.amount_vnd).toBe(100000);requests.push({id:'r1',name:'Nhân viên kiểm thử',kind:data.kind,amount_vnd:data.amount_vnd,reason:data.reason,status:'pending',decision_reason:'',version:1,created_at:new Date().toISOString()});body=requests[0];}
  else if(p==='/mobile/wage-history')body=[{id:'rate',effective_day:'2026-01-01',hourly_vnd:25000,monthly_vnd:null,reason:'Đơn giá giờ theo thỏa thuận'}];
  else if(p==='/attendance-device/sessions')body={items:[{id:'s',name:'Nhân viên kiểm thử',employee_id:'e',start_at:'2026-11-29T01:00:00Z',end_at:'2026-11-29T09:00:00Z',status:'pending',correction_id:'corr',events:[{kind:'in',server_time:'2026-11-29T01:00:00Z',proof:{}},{kind:'out',server_time:'2026-11-29T09:00:00Z',proof:{}}]}],total:1};
  await route.fulfill({json:body});
 });
 await page.goto(origin+'/employee/messages',{waitUntil:'domcontentloaded'});await expect(page.locator('.employee-app-header')).toBeHidden();await page.getByRole('button',{name:/Tin nhắn vận hành/}).click();await expect(page.locator('.hrm-operation-item')).toContainText('Check-in ca làm việc');await page.screenshot({path:`${dir}/operations-${width}.png`,fullPage:true});await page.getByRole('button',{name:'Quay lại tin nhắn'}).click();await expect(page.getByRole('heading',{name:'Chưa có cuộc trò chuyện'})).toBeVisible();
 await page.getByRole('button',{name:'Tin nhắn mới',exact:true}).click();await page.getByLabel('Đồng nghiệp kiểm thử',{exact:true}).check();await page.getByRole('button',{name:'Bắt đầu trò chuyện'}).click();await expect(page.getByRole('heading',{name:'Đồng nghiệp kiểm thử'})).toBeVisible();await page.getByLabel('Nội dung tin nhắn').fill('Trao đổi công việc cần kiểm tra');await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();await expect(page.locator('.hrm-message')).toContainText('Trao đổi công việc');await expect(page.getByLabel('Nội dung tin nhắn')).toHaveValue('');await page.screenshot({path:`dir/messages-${width}.png`.replace('dir/',dir+'/'),fullPage:true});
 await page.goto(origin+'/employee/requests',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Tạm ứng lương',exact:true}).click();await page.getByLabel('Số tiền muốn tạm ứng (VND)').fill('100000');await page.getByLabel('Lý do và nội dung đề nghị').fill('Đề nghị tạm ứng cho nhu cầu cá nhân');await page.getByRole('button',{name:'Gửi yêu cầu',exact:true}).click();await expect(page.locator('.hrm-service-request')).toContainText('Chờ xử lý');await page.screenshot({path:`${dir}/requests-${width}.png`,fullPage:true});
 await page.goto(origin+'/employee/history',{waitUntil:'domcontentloaded'});await page.locator('.hrm-conversation').click();await expect(page.getByRole('dialog')).toContainText('Chờ duyệt');await expect(page.getByRole('dialog')).toContainText('Giờ vào/ra không phải số giờ được trả lương');await page.screenshot({path:`${dir}/history-${width}.png`,fullPage:true});await page.keyboard.press('Escape');
 await page.goto(origin+'/employee/pay',{waitUntil:'domcontentloaded'});await expect(page.getByRole('heading',{name:'Lịch sử đơn giá'})).toBeVisible();await expect(page.locator('.hrm-service-request')).toContainText('25.000đ/giờ');
expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
 results.push({width,privateMessage:true,request:true,history:true,wageHistory:true,operations:true,pageErrors:errors});await page.close();
}}finally{await browser.close();}
await fs.writeFile(`${dir}/results.json`,JSON.stringify({scope:'Vite UI with API fixtures, not device proof or live user messages',results},null,2));console.log(JSON.stringify(results));
