// Executed inside Tabbit's browser-owned Playwright runtime; config supplied by runner.
await page.goto(config.url+'/app', {waitUntil:'domcontentloaded'});
if (await page.getByLabel('Tài khoản',{exact:true}).isVisible()) {
  await page.getByLabel('Tài khoản',{exact:true}).fill(config.login);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(config.password);
  await page.locator('form .privacy-acknowledgement input[type=checkbox]').check();
await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
}
await expect(page.getByRole('link',{name:'Lịch làm việc',exact:true})).toBeVisible();
await page.getByRole('link',{name:'Lịch làm việc',exact:true}).click();
await expect(page.getByRole('heading',{name:'Lịch làm việc.',exact:true})).toBeVisible();
await page.getByRole('button',{name:'Tối ưu lịch',exact:true}).click();
await page.getByRole('button',{name:'Tìm phương án',exact:true}).click();
await expect(page.getByRole('button',{name:'Áp dụng vào bản nháp',exact:true})).toBeEnabled({timeout:30000});
await page.getByRole('button',{name:'Áp dụng vào bản nháp',exact:true}).click();
await expect(page.getByRole('dialog')).not.toBeVisible();
await page.getByRole('button',{name:'Công bố lịch',exact:true}).click();
await page.getByRole('button',{name:'Xác nhận công bố',exact:true}).click();
await expect(page.getByRole('dialog')).not.toBeVisible();
await expect(page.getByRole('button',{name:'Tạo bản điều chỉnh',exact:true})).toBeVisible();
await page.reload({waitUntil:'domcontentloaded'});
await expect(page.getByRole('button',{name:'Tạo bản điều chỉnh',exact:true})).toBeVisible();
await page.getByRole('link',{name:'Thống kê',exact:true}).click();
await expect(page.getByRole('table')).toBeVisible();
return {checks:['manager login','solver queued and polled','solver apply','publish','publication persists after reload','report table'],url:page.url()};
