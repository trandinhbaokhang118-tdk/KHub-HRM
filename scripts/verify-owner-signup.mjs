import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const id='22222222-2222-2222-2222-222222222222';
const qrUrl=`http://localhost:5173/attendance#branch=${id}`;
const qr=execFileSync('.venv/Scripts/python.exe',['-c','import qrcode,base64,sys;from qrcode.image.svg import SvgPathFillImage;print(base64.b64encode(qrcode.make(sys.argv[1],image_factory=SvgPathFillImage).to_string()).decode())',qrUrl],{encoding:'utf8'}).trim();
const dir='docs/verification/owner-signup-2026-11-18';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,360]){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});const page=await context.newPage();let authenticated=false,signup=0,updates=0,creates=0;const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let branch={id,name:'Chi nhánh mới',address:'',province:'',ward:'',address_detail:'',active:true,demo:false,version:1,revision:1,owner_name:'owner-fixture@example.test',employee_count:0,onboarding_pending:true};
 await page.route('**/api/v1/**',async route=>{
  const p=new URL(route.request().url()).pathname.replace('/api/v1',''),method=route.request().method();let status=200,body=[];
  if(p==='/auth/refresh'){status=authenticated?200:401;body={access_token:'fixture-owner'};}
  else if(p==='/auth/register-owner'){const data=route.request().postDataJSON();expect(Object.keys(data).sort()).toEqual(['login','password']);signup++;authenticated=true;status=201;body={access_token:'fixture-owner'};}
  else if(p==='/me')body={id:'owner-fixture',name:'Chủ cơ sở',role:'owner',can_manage_branch:true,mfa_enabled:false,mfa_verified:false,employee_id:null,branch};
  else if(p==='/branches'&&method==='POST'){creates++;body={id:'unexpected'};}
  else if(p==='/branches')body=[branch];
  else if(p===`/branches/${id}`&&method==='PUT'){updates++;branch={...branch,...route.request().postDataJSON(),version:2,revision:2,onboarding_pending:false};body={ok:true};}
  else if(p.endsWith('/attendance-setup'))body={branch_id:id,version:2,wifi_ssid:'',login:'owner-fixture@example.test',url:qrUrl,image:`data:image/svg+xml;base64,${qr}`,automatic_checkin_enabled:false};
  else if(['/employees','/organizations','/tasks','/incidents'].includes(p))body={items:[],total:0};
  else if(p==='/reports')body={items:[],total_minutes:0,total_assignments:0};
  return route.fulfill({status,json:body});
 });
 await page.goto('http://localhost:5173/register');await expect(page.locator('input')).toHaveCount(3);
 await page.locator('[name=login]').fill('owner-fixture@example.test');await page.locator('[name=password]').fill('Owner-Fixture-2026!');await page.locator('[name=confirm]').fill('Owner-Fixture-2026!');
 await page.screenshot({path:`${dir}/register-${width}.png`});await page.locator('.form > button[type=submit]').click();
 await page.getByRole('heading',{name:'Tạo chi nhánh',exact:true}).waitFor({timeout:10000}).catch(async e=>{console.log('DIAGNOSTIC',page.url(),await page.locator('body').innerText(),errors);await page.screenshot({path:`${dir}/failure.png`});throw e;});await expect(page).toHaveURL(/\/branches$/);expect(signup).toBe(1);
 // Reload before declaring the branch must reopen the same persisted setup.
 await page.reload();await page.getByRole('heading',{name:'Tạo chi nhánh',exact:true}).waitFor();
 await page.locator('[name=name]').fill('KHub · Cơ sở mới');await page.locator('[name=province]').selectOption({label:'Thành phố Hồ Chí Minh'});await page.locator('[name=ward]').selectOption({label:'Phường An Phú Đông'});await page.locator('[name=address_detail]').fill('Địa chỉ kiểm thử');
 await page.getByRole('button',{name:'Tạo chi nhánh và tiếp tục →',exact:true}).click();
 await page.getByRole('heading',{name:'Thiết lập Wi-Fi và chấm công',exact:true}).waitFor();
 await expect(page.locator('.onboarding-setup-grid img')).toBeVisible();expect(updates).toBe(1);expect(creates).toBe(0);
 await page.screenshot({path:`${dir}/setup-${width}.png`,fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);expect(errors).toEqual([]);
 results.push({width,inputs:3,signup,updates,creates,pendingReload:true,setupVisible:true,pageErrors:errors});await context.close();
}await fs.writeFile(`${dir}/results.json`,JSON.stringify(results,null,2));console.log(results);}finally{await browser.close();}
