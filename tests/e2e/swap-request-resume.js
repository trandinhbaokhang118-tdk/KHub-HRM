await expect(page.getByRole('dialog',{name:'Đề xuất đổi ca',exact:true})).toBeVisible();
await page.getByRole('combobox',{name:'Ca muốn đổi',exact:true}).selectOption(config.swap.target);
await page.getByLabel('Lý do',{exact:true}).fill('Kiểm thử E2E đổi ca với đồng nghiệp.');
await page.getByRole('button',{name:'Gửi yêu cầu đổi ca',exact:true}).click();
await expect(page.getByRole('dialog')).not.toBeVisible();
await page.getByRole('link',{name:'Đổi ca',exact:true}).click();
await expect(page.getByText('Chờ người nhận',{exact:true})).toBeVisible();
return {checks:['employee swap submitted','awaiting recipient state'],url:page.url()};
