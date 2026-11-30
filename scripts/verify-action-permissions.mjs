import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const dir=new URL('../docs/verification/action-permissions-2026-11-18/',import.meta.url);
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const results=[];
let current;
try { for(const width of [1440,360]) {
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'}); current=page;
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 let roles=[], grants=[], legacy=true, stale=false, failed=false, restricted=false, revoked=false, branchReads=0;
 const writes=[];
 const catalog=[
  {code:'employees.read',group:'Nhân viên',label:'Xem nhân viên',department_supported:true,dependencies:[]},
  {code:'tasks.read',group:'Công việc',label:'Xem công việc',department_supported:true,dependencies:[]},
  {code:'tasks.write',group:'Công việc',label:'Giao công việc',department_supported:true,dependencies:['tasks.read','employees.read']},
  {code:'schedule.read',group:'Lịch',label:'Xem lịch cơ sở',department_supported:false,dependencies:[]},
 ];
 const branch={id:'b',name:'Cơ sở kiểm chứng',active:true,revision:1,demo:false,rest_minutes:660,daily_minutes:480};
 await page.route('**/api/**',async route=>{
  const req=route.request(),u=new URL(req.url()),p=u.pathname.replace('/api/v1',''),method=req.method(),d=req.postData()?req.postDataJSON():null;
  let body=[],status=200;
  if(p==='/auth/refresh')body={access_token:'fixture'};
  else if(p==='/me')body={id:'actor',name:'Kiểm chứng',role:restricted?'employee':'owner',employee_id:restricted?'self':null,can_manage_branch:!restricted||!revoked,mfa_enabled:true,mfa_verified:true,branch,
    permissions:restricted?(revoked?[]:['employees.read']):catalog.map(c=>c.code),permission_scopes:restricted?(revoked?{}:{'employees.read':['dep']}):{},legacy_management:false};
  else if(p==='/branches'){branchReads++;body=[branch];}
  else if(p==='/access/permissions')body=catalog;
  else if(p==='/access/roles'&&method==='GET')body={items:roles,total:roles.length};
  else if(p==='/access/roles'&&method==='POST'){body={...d,id:'r',version:1,active:true};roles.push(body);writes.push(d);status=201;}
  else if(p==='/access/roles/r'&&method==='PUT'){if(stale){status=409;body={message:'Phiên bản đã thay đổi. Tải lại trước khi lưu.'};stale=false;}else{roles[0]={...roles[0],...d,version:roles[0].version+1};body=roles[0];writes.push(d);}}
  else if(p==='/access/grants'&&method==='GET')body={items:grants,total:grants.length,legacy:legacy?[{user_id:'u',name:'Người nhận',version:1}]:[]};
  else if(p==='/access/grants'&&method==='POST'){expect(d.replace_legacy).toBe(true);expect(d.department_id).toBe('dep');legacy=false;body={...d,id:'g',name:'Người nhận',role_name:'Trưởng bộ phận',department_name:'Pha chế',version:1,active:true,effective:true,legacy_management:false};grants.push(body);writes.push(d);status=201;}
  else if(p==='/access/grants/g'&&method==='PUT'){grants[0]={...grants[0],...d,version:2,effective:false};body=grants[0];writes.push(d);}
  else if(p.endsWith('/history'))body=[{version:2,reason:'Lý do kiểm chứng',actor_name:'Chủ cơ sở',created_at:'2026-11-18T08:00:00Z',snapshot:{permissions:['employees.read']}}];
  else if(p.endsWith('/managements'))body={candidates:[{user_id:'u',name:'Người nhận',code:'NV01',home_branch:branch.name}],grants:[],total:1};
  else if(p==='/departments')body=[{id:'dep',name:'Pha chế',active:true}];
  else if(p==='/employees'){if(failed){status=503;body={message:'Lỗi kiểm chứng tải danh sách'};}else if(revoked){status=403;body={message:'Quyền đã thu hồi'};}else body={items:[],total:0};}
  else if(p==='/settings-snapshot')body={revision:1,registration:{},policy:{}};
  await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
 });
 const dialog=page.getByRole('dialog');
 await page.goto('http://localhost:5173/catalog/permissions');
 await expect(page.locator('main h1')).toHaveText('Vai trò & phân quyền');
 await page.getByRole('button',{name:'Tạo vai trò',exact:true}).click();
 await dialog.getByLabel('Tên vai trò nghiệp vụ').fill('Trưởng bộ phận');
 await dialog.getByRole('checkbox',{name:/Giao công việc/}).check();
 await expect(dialog.getByRole('checkbox',{name:/Xem nhân viên/})).toBeChecked();
 await expect(dialog.getByRole('checkbox',{name:/Xem công việc/})).toBeChecked();
 await dialog.getByRole('checkbox',{name:/Xem nhân viên/}).uncheck();
 await expect(dialog.getByRole('checkbox',{name:/Giao công việc/})).not.toBeChecked();
 await dialog.getByRole('checkbox',{name:/Giao công việc/}).check();
 await dialog.getByLabel('Lý do thay đổi quyền').fill('Giao đúng phạm vi bộ phận');
 await dialog.getByRole('button',{name:'Lưu vai trò phân quyền',exact:true}).click();await expect(dialog).toHaveCount(0);
 expect(writes[0].permissions.sort()).toEqual(['employees.read','tasks.read','tasks.write']);
 await page.getByRole('button',{name:'Giao vai trò',exact:true}).click();
 await dialog.getByLabel('Nhân viên nhận vai trò').selectOption('u');
 await dialog.getByLabel('Vai trò được giao').selectOption('r');
 await dialog.getByLabel('Phạm vi được giao').selectOption('dep');
 await dialog.getByRole('checkbox',{name:/Thay quyền quản lý/}).check();
 await dialog.getByLabel('Lý do giao quyền').fill('Thay toàn quyền bằng phạm vi bộ phận');
 await dialog.getByRole('button',{name:'Xác nhận giao quyền',exact:true}).click();await expect(dialog).toHaveCount(0);
 await page.getByRole('button',{name:'Sửa vai trò Trưởng bộ phận',exact:true}).click();
 stale=true;await dialog.getByLabel('Lý do thay đổi quyền').fill('Kiểm tra phiên bản thay đổi');
 await dialog.getByRole('button',{name:'Lưu vai trò phân quyền',exact:true}).click();await expect(dialog.getByRole('alert')).toContainText('Tải lại');
 await dialog.getByRole('button',{name:'Đóng và tải lại vai trò',exact:true}).click();await expect(dialog).toHaveCount(0);
 await page.getByRole('button',{name:'Lịch sử vai trò Trưởng bộ phận',exact:true}).click();await expect(dialog).toContainText('Chủ cơ sở');await expect(dialog.getByRole('button',{name:'Lịch sử sau',exact:true})).toBeDisabled();await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Thu hồi vai trò của Người nhận',exact:true}).click();await dialog.getByLabel('Lý do thay đổi phân công').fill('Thu hồi theo yêu cầu quản lý');await dialog.getByRole('button',{name:'Lưu thay đổi phân công',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.locator('main')).toContainText('Đã thu hồi');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('main h1').click();await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:new URL(`roles-${width}.png`,dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});
 restricted=true;await page.goto('http://localhost:5173/employees');await expect(page.locator('main h1')).toBeVisible();await expect(page.getByRole('button',{name:'Thêm nhân viên',exact:true})).toHaveCount(0);
 await page.goto('http://localhost:5173/catalog/permissions');await expect(page.locator('main h1')).not.toHaveText('Vai trò & phân quyền');
 failed=true;await page.goto('http://localhost:5173/employees');await expect(page.locator('main').getByRole('alert')).toBeVisible();const previousBranchReads=branchReads;failed=false;revoked=true;await page.locator('main').getByRole('button',{name:'Thử lại',exact:true}).click();
 await expect(page).toHaveURL(/\/app$/);await expect(page.locator('main')).not.toContainText('Vai trò & phân quyền');await expect.poll(()=>branchReads).toBeGreaterThan(previousBranchReads);
 expect(errors).toEqual([]);results.push({width,dependencyClosure:true,departmentGrant:true,replaceLegacy:true,staleReload:true,historyActor:true,revoke:true,readOnlyUI:true,directRouteDenied:true,liveRevocation:true,errors});await page.close();
} await fs.writeFile(new URL('browser.json',dir),JSON.stringify({scope:'API fixtures, real source UI; PostgreSQL tested separately',results},null,2));console.log(JSON.stringify(results));
} catch(error){if(current&&!current.isClosed()){console.log((await current.locator('body').innerText()).slice(-5000));await current.screenshot({path:new URL('failure.png',dir).pathname.replace(/^\/(\w:)/,'$1'),fullPage:true});}throw error;} finally {await browser.close();}

