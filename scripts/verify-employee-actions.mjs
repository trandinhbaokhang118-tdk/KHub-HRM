import {createRequire} from 'node:module';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const actorRole=process.env.ACTIONS_ACTOR_ROLE || 'owner';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',async route=>{
 const url=new URL(route.request().url()),path=url.pathname.replace('/api/v1','');let body=[];
 if(path==='/auth/refresh') body={access_token:'fixture'};
 else if(path==='/me')body={id:'owner',name:'Owner',login:'owner@example.test',role:actorRole,can_manage_branch:true,mfa_enabled:true,mfa_verified:true,branch:{id:'b',name:'Test branch',revision:1}};
 else if(path==='/branches')body=[{id:'b',name:'Test branch',active:true}];
 else if(path==='/employees')body={items:[{id:'emp',code:'NV01',name:'Test Employee',position:'Staff',active:true,version:1,has_account:true,employment_status:'permanent',skills:[]},{id:'boss',code:'OWNER01',name:'Branch Owner',account_role:'owner',position:'Owner',active:true,version:1,has_account:true,skills:[]}],total:2};
 else if(path==='/attendance-device/managed-devices'){expect(url.searchParams.get('employee_id')).toBe('emp');body={items:[{id:'d',label:'Test phone',backed_up:false}],total:1};}
 await route.fulfill({json:body});
 });
 await page.goto('http://127.0.0.1:5173/employees');
 await expect(page.locator('tr').filter({hasText:'OWNER01'}).locator('svg.lucide-ellipsis')).toHaveCount(0);
 const row=page.locator('tr').filter({hasText:'NV01'});
 await expect(row).toBeVisible({timeout:30000});
 if(actorRole==='owner'){
 expect(await row.locator('.row-actions > button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('title')))).toEqual(['Thông tin chi tiết nhân viên','Thiết bị chấm công','Thao tác khác']);
 await row.getByRole('button',{name:'Thiết bị chấm công Test Employee'}).click();
 await expect(page.getByRole('dialog')).toContainText('Test phone');
 await page.keyboard.press('Escape');
 } else {
 await expect(row.locator('svg.lucide-contact-round')).toHaveCount(1);
 await expect(row.locator('button').filter({has:page.locator('svg.lucide-smartphone')})).toBeDisabled();
 }
 await row.getByRole('button',{name:'Thao tác khác với Test Employee'}).click();
 await expect(page.getByRole('button',{name:'Thay đổi chức vụ',exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('.employee-actions-popup')).toHaveCount(0);
 await expect(row.getByRole('button',{name:'Thao tác khác với Test Employee'})).toBeFocused();
 expect(errors).toEqual([]);
 console.log('PASS: icon order, scoped device dialog, menu and Escape focus; mocked API, 1440px');
}finally{await browser.close();}
