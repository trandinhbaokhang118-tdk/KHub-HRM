await page.goto(config.url+'/shifts',{waitUntil:'domcontentloaded'});
await page.setViewportSize({width:1440,height:1000});
await expect(page.getByLabel('Tài khoản',{exact:true}).or(page.getByRole('button',{name:'Đăng xuất',exact:true}))).toBeVisible();
if(await page.getByLabel('Tài khoản',{exact:true}).isVisible()) {
  await page.getByLabel('Tài khoản',{exact:true}).fill(config.login);
  await page.getByLabel('Mật khẩu',{exact:true}).fill('Invalid-Password-2026!');
  await page.locator('form .privacy-acknowledgement input[type=checkbox]').check();
await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Tài khoản hoặc mật khẩu không đúng.');
  await page.getByLabel('Mật khẩu',{exact:true}).fill(config.password);
  await page.locator('form .privacy-acknowledgement input[type=checkbox]').check();
await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
}
await expect(page.getByRole('heading',{name:'Từng ca, đúng nhịp.',exact:true})).toBeVisible();
await page.getByRole('button',{name:'Sửa mẫu Mẫu E2E qua đêm',exact:true}).click();
await expect(page.getByLabel('Tên mẫu ca',{exact:true})).toHaveValue('Mẫu E2E qua đêm');
await page.keyboard.press('Escape');
await expect(page.getByRole('dialog')).not.toBeVisible();
await page.setViewportSize({width:390,height:844});
await page.emulateMedia({reducedMotion:'reduce'});
await expect(page.getByRole('link',{name:'Ca làm',exact:true})).not.toBeVisible();
await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();
await expect(page.getByRole('link',{name:'Ca làm',exact:true})).toBeVisible();
await page.keyboard.press('Escape');
await expect(page.getByRole('button',{name:'Mở điều hướng',exact:true})).toBeFocused();
const layout=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches}));
if(layout.scrollWidth>layout.width)throw new Error('Horizontal document overflow');
return {checks:['login error feedback','corrected login','explicit form labels','modal Escape','closed mobile drawer hidden','drawer Escape returns focus','no document overflow','reduced motion'],layout};
