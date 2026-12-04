import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const folder='docs/verification/chat-reference-2026-12-04';await fs.mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.stack));
 let groups=[],messages=[];let sequence=0;const files=new Map();
 await page.route('**/api/**',async route=>{
 const req=route.request(),path=new URL(req.url()).pathname.replace('/api/v1','');let data={};try{data=req.postDataJSON()??{};}catch{}let body=[];
 if(path==='/auth/refresh')body={access_token:'fixture'};
 else if(path==='/me')body={id:'alice',name:'Nhân viên kiểm thử',login:'fixture@example.test',role:'employee',can_manage_branch:false,employee_id:'emp',mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'KHub kiểm thử',revision:1}};
 else if(path==='/mobile/peers')body=[{id:'bob',name:'Đồng nghiệp',code:'NV02',employee_id:'emp2',department_name:'Phục vụ'}];
 else if(path==='/mobile/conversations'){
 if(req.method()==='POST'){groups=[{id:'group',title:data.title,members:[{id:'alice',name:'Nhân viên kiểm thử'},{id:'bob',name:'Đồng nghiệp'}],group:true,privacy:'private',created_by:'alice',creator_name:'Nhân viên kiểm thử',created_at:'2026-12-04T08:00:00Z',updated_at:'2026-12-04T08:00:00Z',branch_id:'b'}];body=groups[0];}else body=groups;
 }else if(path==='/mobile/conversations/group/messages'){
 if(req.method()==='POST'){const row={id:'m'+(++sequence),body:data.body,kind:data.kind??'text',payload:['image','document'].includes(data.kind)?{filename:data.filename,mime:data.kind==='image'?'image/jpeg':'application/pdf'}:data.kind==='poll'?{options:data.options,votes:{}}:data.kind==='reminder'?{due_at:data.due_at}:{},sender_id:'alice',sender_name:'Nhân viên kiểm thử',created_at:new Date().toISOString()};messages.push(row);if(data.content_base64)files.set(row.id,data.content_base64);body={id:row.id};}else body=messages;
 }else if(path.endsWith('/file')){const mid=path.split('/').at(-2);body={...messages.find(x=>x.id===mid).payload,content_base64:files.get(mid)};}else if(path.endsWith('/vote')){const row=messages.find(x=>path.includes('/'+x.id+'/'));row.payload.votes.alice=data.option;body={id:row.id,payload:row.payload};}
 else if(path==='/account/profile')body={personal:{},version:0};
 else if(path==='/mobile/own-profile')body={name:'Nhân viên kiểm thử',code:'NV01',personal:{}};
 await route.fulfill({json:body});});
 await page.goto('http://localhost:5173/employee/messages',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Tạo nhóm mới',exact:true}).click();
 const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await dialog.getByLabel('Tên nhóm',{exact:true}).fill('Nhóm phục vụ');
 // Choose the visible employee by label; all selectors remain user-facing.
 const employee=dialog.getByText('Đồng nghiệp',{exact:false});if(await employee.count())await employee.first().click();
 await dialog.getByRole('button',{name:'Tạo nhóm',exact:true}).click();
 await expect(page.locator('.chat-room')).toBeVisible();await expect(page.getByText(/đã tạo nhóm/)).toBeVisible();
 await page.getByRole('textbox',{name:'Nội dung tin nhắn'}).fill('Xin chào nhóm');await page.getByRole('button',{name:'Gửi tin nhắn',exact:true}).click();
 await expect(page.locator('.hrm-message').getByText('Xin chào nhóm')).toBeVisible();
 await page.screenshot({path:`${folder}/room-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:'Tệp đính kèm và tác vụ'}).click();await expect(page.getByRole('dialog',{name:'Tác vụ'})).toBeVisible();
 for(const label of ['Chụp ảnh','Mở bộ sưu tập','Tài liệu','Tạo bình chọn','Tạo nhắc hẹn'])await expect(page.getByRole('dialog').getByRole('button',{name:label,exact:true})).toBeVisible();
 await page.screenshot({path:`${folder}/actions-${width}.png`,fullPage:true});
 await page.getByRole('dialog').getByRole('button',{name:'Tạo bình chọn',exact:true}).click();
 await page.getByRole('dialog').getByLabel('Câu hỏi',{exact:true}).fill('Chọn giờ họp');await page.getByRole('dialog').getByLabel(/Lựa chọn/).fill('Sáng\nChiều');await page.getByRole('dialog').getByRole('button',{name:'Tạo bình chọn',exact:true}).click();
 await page.locator('.chat-poll').getByRole('button',{name:/Sáng/}).click();await expect(page.locator('.chat-poll strong').first()).toHaveText('1');
 await page.getByRole('button',{name:'Tệp đính kèm và tác vụ'}).click();await page.getByRole('dialog').getByRole('button',{name:'Tạo nhắc hẹn',exact:true}).click();
 await page.getByRole('dialog').getByLabel('Nội dung nhắc').fill('Họp đầu ca');await page.getByRole('dialog').getByLabel('Ngày và giờ nhắc').fill('2026-12-05T09:00');await page.getByRole('dialog').getByRole('button',{name:'Tạo nhắc hẹn',exact:true}).click();await expect(page.locator('.chat-reminder')).toBeVisible();
 await expect(page.locator('input[capture="environment"]')).toHaveAttribute('accept','image/jpeg,image/png');
 await page.locator('input[type=file][accept="image/jpeg,image/png"]:not([capture])').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1ioAAAAASUVORK5CYII=','base64')});
 await expect(page.getByRole('button',{name:/test.png.*Xem ảnh/})).toBeVisible();await page.getByRole('button',{name:/test.png.*Xem ảnh/}).click();await expect(page.locator('.chat-photo-preview')).toBeVisible();
 await page.locator('input[type=file][accept="application/pdf"]').setInputFiles({name:'guide.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 synthetic fixture')});await expect(page.getByRole('button',{name:/guide.pdf.*Tải xuống/})).toBeVisible();
 expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);results.push({width,create:true,text:true,poll:true,reminder:true,actions:5,attachments:true,errors});await page.close();
}}finally{await browser.close();await fs.writeFile(`${folder}/results.json`,JSON.stringify(results,null,2));}console.log(results);
