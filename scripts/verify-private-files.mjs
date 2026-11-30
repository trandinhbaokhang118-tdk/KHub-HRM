import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir=new URL('../docs/verification/remaining-hrm-2026-11-18/files-browser/',import.meta.url);await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});let files=[],failed=false;const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',async route=>{
  const r=route.request(),u=new URL(r.url()),p=u.pathname.replace('/api/v1',''),method=r.method(),d=r.postData()?r.postDataJSON():null;let body=[],status=200;
  const branch={id:'b',name:'Cơ sở kiểm chứng',active:true,revision:1};
  if(p==='/auth/refresh')body={access_token:'fixture'};
  else if(p==='/me')body={id:'actor',name:'Nhân viên kiểm chứng',role:'employee',employee_id:'e',permissions:[],permission_scopes:{},can_manage_branch:false,mfa_enabled:true,mfa_verified:true,branch};
  else if(p==='/branches')body=[branch];
  else if(p==='/staff-tasks')body={items:[{id:'task',employee_id:'e',name:'Nhân viên kiểm chứng',title:'Ảnh bàn giao',description:'',due_at:'2030-01-01T00:00:00Z',status:'assigned',version:1,checklist:[{label:'Kiểm tra quầy',done:false}],history:[],overdue:false}],total:1};
  else if(p==='/staff-tasks/task/files'&&method==='GET'){if(failed){status=503;body={message:'Lỗi tải tệp kiểm chứng'};}else body=files;}
  else if(p==='/staff-tasks/task/files'&&method==='POST'){expect(d.object_version).toBe(1);expect(d.name).toBe('evidence.png');expect(d.content_base64.length).toBeGreaterThan(10);writes.push(d);body={id:'f',name:'evidence.jpg',mime:'image/jpeg',size:100,sha256:'0'.repeat(64),version:1,created_at:'2026-11-18T00:00:00Z',expires_at:'2030-01-01T00:00:00Z',deleted_at:null};files.push(body);status=201;}
  else if(p==='/private-files/f/content')body={...files[0],content_base64:Buffer.from('fixture-download').toString('base64')};
  else if(p==='/private-files/f'&&method==='DELETE'){expect(d.version).toBe(1);files[0]={...files[0],version:2,deleted_at:'2026-11-18T01:00:00Z'};writes.push(d);body=files[0];}
  await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
 });
 await page.goto('http://localhost:5173/tasks/mine');await page.getByRole('button',{name:'Ảnh minh chứng công việc',exact:true}).click();const dialog=page.getByRole('dialog');
 await expect(dialog).toContainText('Chưa có tệp đính kèm.');
 await dialog.getByLabel('Chọn tệp riêng tư').setInputFiles({name:'evidence.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')});
 await dialog.getByRole('button',{name:'Tải tệp riêng tư lên',exact:true}).click();await expect(dialog.getByRole('button',{name:'Tải tệp evidence.jpg',exact:true})).toBeVisible();
 const pending=page.waitForEvent('download');await dialog.getByRole('button',{name:'Tải tệp evidence.jpg',exact:true}).click();const download=await pending;expect(download.suggestedFilename()).toBe('evidence.jpg');
 await dialog.getByRole('button',{name:'Xóa tệp evidence.jpg',exact:true}).click();await dialog.getByLabel('Lý do xóa tệp').fill('Gỡ ảnh bàn giao bị nhầm');await dialog.getByRole('button',{name:'Xác nhận xóa nội dung',exact:true}).click();await expect(dialog).toContainText('Đã xóa nội dung');
 await dialog.getByRole('button',{name:'Đóng',exact:true}).click();failed=true;await page.reload();await page.getByRole('button',{name:'Ảnh minh chứng công việc',exact:true}).click();await expect(dialog.getByRole('alert')).toBeVisible();failed=false;await dialog.getByRole('button',{name:'Thử lại',exact:true}).click();await expect(dialog).toContainText('Đã xóa nội dung');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:new URL(`files-${width}.png`,dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});expect(errors).toEqual([]);results.push({width,upload:true,download:true,delete:true,retry:true,writes:writes.length,errors});await page.close();
}await fs.writeFile(new URL('results.json',dir),JSON.stringify({scope:'Actual source UI with API fixtures; PostgreSQL separately tested',results},null,2));console.log(JSON.stringify(results));}finally{await browser.close();}
