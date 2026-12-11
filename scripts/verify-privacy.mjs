import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const {chromium,expect}=require('@playwright/test');
const origin=process.env.KHUB_VERIFY_ORIGIN||'http://127.0.0.1:5195';
const out=process.env.KHUB_VERIFY_OUTPUT||'docs/verification/privacy-2026-12-05';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
try{for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));let login=0,signup=0,resend=0,email=0,google=0;
 await page.route('**/api/**',async route=>{
 const req=route.request(),p=new URL(req.url()).pathname.replace('/api/v1','');let body={},status=200;
 if(p==='/auth/refresh'){status=401;body={message:'No session'};}
 else if(p==='/auth/google/status')body={configured:true};
 else if(p==='/auth/login'){login++;expect(req.headers()['x-privacy-acknowledgement']).toBeUndefined();status=401;body={message:'Fixture rejected credentials'};}
 else if(p==='/auth/register-owner'){signup++;expect(req.headers()['x-privacy-acknowledgement']).toBe('2026-12-05.1');body={challenge:'a'.repeat(40),email:'fixture@example.test',expires_in:300,resend_after:0,delivery:'fixture'};}
 else if(p==='/auth/register-owner/resend'){resend++;expect(req.headers()['x-privacy-acknowledgement']).toBe('2026-12-05.1');body={resend_after:0};}
 else if(p==='/employees/fixture/account-invitation'){email++;expect(req.headers()['x-privacy-acknowledgement']).toBe('2026-12-05.1');body={queued:true};}
 else if(p==='/auth/google/start'){google++;expect(req.headers()['x-privacy-acknowledgement']).toBe('2026-12-05.1');status=503;body={message:'Fixture does not contact Google'};}
 await route.fulfill({status,json:body});
 });
 await page.goto(origin+'/login',{waitUntil:'domcontentloaded'});const form=page.locator('form').first();
 await page.locator('input[name=login]').fill('fixture@example.test');await page.locator('input[name=password]').fill('Fixture1!');
 await expect(form.locator('.privacy-acknowledgement input')).toHaveCount(0);
 await form.getByRole('button',{name:'Đăng nhập',exact:true}).click();await expect.poll(()=>login).toBe(1);
 const googleButton=page.getByRole('button',{name:'Tiếp tục với Google',exact:true});
 page.once('dialog',confirmation=>confirmation.dismiss());
 await googleButton.click();expect(google).toBe(0);
 page.once('dialog',confirmation=>confirmation.accept());
 await googleButton.click();await expect.poll(()=>google).toBe(1);
 await page.screenshot({path:`${out}/login-${width}.png`,fullPage:true});
 await page.getByRole('link',{name:'Đăng ký ngay',exact:true}).click();
 await expect(page).toHaveURL(origin+'/register');
 await expect(page.getByRole('link',{name:'Đăng ký bằng mã mời nhân viên'})).toBeVisible();
 await page.locator('input[name=login]').fill('fixture@example.test');await page.locator('input[name=password]').fill('Fixture1!');await page.locator('input[name=confirm]').fill('Fixture1!');const signupForm=page.locator('form').first();
 const policyLink=signupForm.getByRole('link',{name:'Chính sách bảo mật',exact:true});await expect(policyLink).toHaveAttribute('href','/privacy');await expect(policyLink).toHaveAttribute('target','_blank');
 await expect(signupForm.locator('.privacy-acknowledgement input')).not.toBeChecked();
 await expect(signupForm.getByRole('button',{name:'Đăng ký',exact:true})).toBeDisabled();await signupForm.locator('.privacy-acknowledgement input').check();await page.screenshot({path:`${out}/register-${width}.png`,fullPage:true});await signupForm.getByRole('button',{name:'Đăng ký',exact:true}).click();await expect.poll(()=>signup).toBe(1);await expect(page.getByRole('button',{name:'Gửi lại mã xác thực',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Gửi lại mã xác thực',exact:true}).click();let dialog=page.getByRole('dialog',{name:'Xác nhận trước khi gửi email'});await expect(dialog).toBeVisible();expect(resend).toBe(0);await expect(dialog.getByRole('button',{name:'Đồng ý và tiếp tục'})).toBeDisabled();await dialog.locator('input[type=checkbox]').check();await dialog.getByRole('button',{name:'Đồng ý và tiếp tục'}).click();await expect.poll(()=>resend).toBe(1);
 // A service-email action uses the same API module as invitation forms, imports and directory resend.
 await page.evaluate(async()=>{const {api}=await import('/src/api.ts');window.__mailResult='pending';api('/employees/fixture/account-invitation','POST').then(()=>window.__mailResult='sent').catch(()=>window.__mailResult='cancelled');});await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'Quay lại',exact:true}).click();expect(email).toBe(0);await expect.poll(()=>page.evaluate(()=>window.__mailResult)).toBe('cancelled');
 await page.evaluate(async()=>{const {api}=await import('/src/api.ts');api('/employees/fixture/account-invitation','POST').then(()=>window.__mailResult='sent');});await expect(dialog).toBeVisible();await expect(dialog.locator('input[type=checkbox]')).not.toBeChecked();await dialog.locator('input[type=checkbox]').check();await page.screenshot({path:`${out}/email-${width}.png`});await dialog.getByRole('button',{name:'Đồng ý và tiếp tục'}).click();await expect.poll(()=>email).toBe(1);
 await page.goto(origin+'/privacy',{waitUntil:'domcontentloaded'});await expect(page.getByRole('heading',{name:'Chính sách bảo mật',exact:true})).toBeVisible();await expect(page.locator('.privacy-policy')).toContainText('chưa xác minh đăng ký pháp nhân');await expect(page.getByRole('link',{name:'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15'})).toBeVisible();await page.screenshot({path:`${out}/policy-${width}.png`,fullPage:true});
 await page.goto(origin+'/contact',{waitUntil:'domcontentloaded'});await page.locator('input[name=name]').fill('Fixture');await page.locator('input[name=email]').fill('fixture@example.test');await page.locator('textarea[name=content]').fill('Yêu cầu fixture');const contact=page.getByRole('button',{name:'Sao chép yêu cầu'});await expect(contact).toBeDisabled();await page.locator('.public-contact-form .privacy-acknowledgement input').check();await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__copied=value;}}}));await contact.click();await expect(page.getByText('Đã sao chép nội dung yêu cầu. Nội dung chưa được gửi đến KHub.',{exact:true})).toBeVisible();expect(signup).toBe(1);expect(email).toBe(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);results.push({width,uncheckedDefault:true,passwordLoginWithoutConsent:true,googleGate:true,registrationGate:true,otpResendGate:true,emailCancelNoRequest:true,emailGate:true,policyPublic:true,contactGate:true,externalLegalSources:true,overflow:false,errors});await page.close();
}}finally{await browser.close();}
await fs.writeFile(`${out}/results.json`,JSON.stringify({scope:'Local Vite + synthetic API fixtures, no external email or Google request',results},null,2));console.log(JSON.stringify(results));
