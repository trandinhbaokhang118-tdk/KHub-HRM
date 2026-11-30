import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir=new URL('../docs/verification/catalog-sidebar-2026-11-18/',import.meta.url);await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
let debugPage;
try{for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
 debugPage=page;
 let entries=[],departments=[],leaves=[],grants=[],failed=false;const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const employee={id:'e',code:'NV01',name:'Nhân viên kiểm chứng',position:'Nhân viên',position_id:null,level_id:null,area_id:null,version:1,active:true,skills:[]};
 await page.route('**/api/**',async route=>{
  const r=route.request(),u=new URL(r.url()),p=u.pathname.replace('/api/v1',''),method=r.method(),d=r.postData()?r.postDataJSON():null;let body=[],status=200;
  const branch={id:'b',name:'Cơ sở kiểm chứng',active:true,address:'Địa chỉ kiểm thử',demo:false,version:1,owner_name:'Chủ cơ sở',employee_count:1};
  if(p==='/auth/refresh')body={access_token:'fixture'};else if(p==='/me')body={id:'actor',name:'Người kiểm chứng',role:'owner',can_manage_branch:true,branch,mfa_enabled:true,mfa_verified:true};else if(p==='/branches')body=[branch];
  else if(p==='/employees')body={items:(!u.searchParams.get('catalog_id')||Object.values(employee).includes(u.searchParams.get('catalog_id')))?[{...employee}]:[],total:1};
  else if(p==='/catalog'&&method==='GET'){if(failed){status=503;body={message:'Lỗi tải danh mục kiểm chứng'};}else{const items=entries.filter(e=>e.kind===u.searchParams.get('kind')&&e.name.includes(u.searchParams.get('q')||''));body={items,total:items.length};}}
  else if(p==='/catalog'&&method==='POST'){body={...d,id:`entry-${d.kind}`,version:1,active:true,employee_count:0};entries.push(body);status=201;}
  else if(p.startsWith('/catalog/employees/')&&method==='PUT'){expect(d.version).toBe(employee.version);Object.assign(employee,d,{version:employee.version+1});body={...employee};entries.forEach(e=>e.employee_count=employee[e.kind+'_id']===e.id?1:0);}
  else if(p.startsWith('/catalog/')&&method==='PUT'){const row=entries.find(e=>e.id===p.split('/')[2]);Object.assign(row,d,{version:row.version+1});body=row;}
  else if(['/departments','/leave-types'].includes(p)&&method==='GET')body=p==='/departments'?departments:leaves;
  else if(['/departments','/leave-types'].includes(p)&&method==='POST'){body={...d,id:'simple',active:true,version:1};(p==='/departments'?departments:leaves).push(body);status=201;}
  else if(p.endsWith('/managements')&&method==='GET')body={candidates:[{user_id:'u',name:'Nhân viên kiểm chứng',code:'NV01',home_branch:branch.name}],grants,total:1,page:1};
  else if(p.includes('/managements/')&&method==='PUT'){grants=[{user_id:'u',name:'Nhân viên kiểm chứng',active:d.active,version:d.version+1}];body={ok:true,version:d.version+1};}
  await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
 });
 const dialog=page.getByRole('dialog');
 for(const [kind,path,title] of [['position','positions','Chức vụ'],['level','levels','Level'],['area','areas','Khu vực'],['department','departments','Bộ phận'],['leave','leave-types','Loại ngày nghỉ']]){
  await page.goto(`http://localhost:5173/catalog/${path}`);await expect(page.locator('main h1')).toHaveText(title);await page.locator('main').getByRole('button',{name:`Thêm ${title.toLowerCase()}`,exact:true}).click();await dialog.getByLabel('Tên danh mục').fill(`Mục ${kind}`);await dialog.getByRole('button',{name:'Lưu danh mục',exact:true}).click();await expect(dialog).toHaveCount(0);
  if(['position','level','area'].includes(kind)){
   await page.getByRole('button',{name:'Phân loại nhân viên',exact:true}).click();await dialog.getByRole('button',{name:'Chọn NV01',exact:true}).click();await expect(dialog.getByRole('checkbox',{name:'Gỡ phân loại này khỏi hồ sơ',exact:true})).toBeDisabled();await dialog.getByLabel('Lý do phân loại').fill('Gán hồ sơ theo danh mục');await dialog.getByRole('button',{name:'Lưu phân loại nhân viên',exact:true}).click();await expect(dialog.getByRole('button',{name:'Lưu phân loại nhân viên',exact:true})).toHaveCount(0);await expect(dialog.getByRole('button',{name:'Hoàn tất phân loại',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'Hoàn tất phân loại',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.locator('main')).toContainText('1 hồ sơ liên kết');
   await page.getByRole('button',{name:'Sửa danh mục',exact:true}).click();await dialog.getByRole('checkbox',{name:'Đang sử dụng',exact:true}).uncheck();await dialog.getByLabel('Lý do cập nhật danh mục').fill('Lưu trữ giữ liên kết cũ');await dialog.getByRole('button',{name:'Lưu danh mục',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.locator('main')).toContainText('Ngừng sử dụng');
   await page.getByRole('button',{name:'Phân loại nhân viên',exact:true}).click();await dialog.getByRole('checkbox',{name:'Chỉ người đang được gán',exact:true}).check();await dialog.getByRole('button',{name:'Chọn NV01',exact:true}).click();await dialog.getByLabel('Lý do phân loại').fill('Gỡ tham chiếu hồ sơ có xác nhận');await dialog.getByRole('button',{name:'Lưu phân loại nhân viên',exact:true}).click();await expect(dialog.getByRole('button',{name:'Lưu phân loại nhân viên',exact:true})).toHaveCount(0);await expect(dialog.getByRole('button',{name:'Hoàn tất phân loại',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'Hoàn tất phân loại',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.locator('main')).toContainText('0 hồ sơ liên kết');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.goto('http://localhost:5173/catalog/approval-workflow');await page.getByRole('button',{name:'Quản lý người được ủy quyền',exact:true}).click();await dialog.getByLabel('Nhân viên có tài khoản').selectOption('u');await dialog.getByRole('button',{name:'Giao quyền quản lý',exact:true}).click();await expect(dialog.getByRole('button',{name:'Thu hồi',exact:true})).toBeVisible();await dialog.getByRole('button',{name:'Thu hồi',exact:true}).click();await dialog.getByRole('button',{name:'Xác nhận thu hồi',exact:true}).click();await expect(dialog.getByRole('button',{name:'Thu hồi',exact:true})).toHaveCount(0);await page.keyboard.press('Escape');
 await page.screenshot({path:new URL(`catalog-workflow-${width}.png`,dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});
 for(const path of ['branches','shifts']){await page.goto(`http://localhost:5173/catalog/${path}`);await expect(page.locator('main h1')).toBeVisible();}
 failed=true;await page.goto('http://localhost:5173/catalog/positions');await expect(page.locator('main').getByRole('alert')).toBeVisible();failed=false;await page.getByRole('button',{name:'Thử lại',exact:true}).click();await expect(page.locator('main')).toContainText('Mục position');
 if(width===360)await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();await expect(page.locator('#catalog-subnavigation a')).toHaveCount(9);
 expect(errors).toEqual([]);results.push({width,eightRoutes:true,fiveCatalogForms:true,classificationArchiveRemove:true,grantRevoke:true,errorRetry:true,eightLinks:true,errors});await page.close();
}await fs.writeFile(new URL('results.json',dir),JSON.stringify({scope:'Browser API fixtures; PostgreSQL relation guards verified separately',results},null,2));console.log(JSON.stringify(results));}catch(error){if(debugPage&&!debugPage.isClosed()){await debugPage.screenshot({path:new URL('failure.png',dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});console.log((await debugPage.locator('body').innerText()).slice(-6000));}throw error;}finally{await browser.close();}
