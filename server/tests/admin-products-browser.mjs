import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
try {
  const page = await browser.newPage();
  const errors=[]; page.on('pageerror', e=>errors.push(e.message));
  let finishUpload;
  let saved;
  await page.route('**/api/**', async route=>{
    const path=new URL(route.request().url()).pathname;
    let data=[];
    if(path==='/api/auth/me') data={id:'1',name:'Chủ thử',role:'owner'};
    if(path.startsWith('/api/admin/products')) {
      if (route.request().method() !== 'GET') saved = { ...route.request().postDataJSON(), id: '1', currency: 'VND' };
      data = path.endsWith('/1') ? saved : saved ? [saved] : [];
    }
    if(path==='/api/admin/shipping-regions') data=[{id:1,name:'Nội thành',fee:20000,active:true,version:'0000000000000001'}];
    if(path==='/api/admin/images') { await new Promise(resolve=>{finishUpload=resolve;}); data={url:'/uploads/test.webp'}; }
    await route.fulfill({json:data});
  });
  await page.goto((process.env.UI_BASE_URL || 'http://127.0.0.1:5180') + '/admin');
  await page.getByRole('button',{name:'Thêm sản phẩm',exact:true}).click();
  await page.getByRole('button',{name:'Thêm ảnh',exact:true}).click();
  await page.getByLabel('Tải ảnh (tối đa 20 MB mỗi ảnh)').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from('fixture')});
  await page.waitForFunction(()=>document.querySelector('input[type=file]')?.disabled);
  assert.equal(await page.getByRole('button',{name:'Bỏ ảnh khỏi sản phẩm'}).isEnabled(),false);
  assert.equal(await page.getByRole('button',{name:'Hủy chỉnh sửa'}).isEnabled(),false);
  finishUpload();
  await page.getByRole('button',{name:'Hủy chỉnh sửa'}).click();
  await page.getByRole('button',{name:'Thêm sản phẩm',exact:true}).click();
  await page.getByLabel('Mã quản lý (SKU)').fill('TEST-01');
  await page.getByLabel('Đường dẫn').fill('hoa-mac');
  await page.getByLabel('Tên sản phẩm').fill('Hoa mặc');
  await page.getByLabel('Chất liệu').fill('Gỗ trầm hương');
  const list = page.getByLabel('Giá niêm yết VND');
  const sale = page.getByLabel('Giá giảm VND');
  assert.equal(await list.inputValue(), '');
  await list.pressSequentially('4000000');
  assert.equal(await list.inputValue(), '4.000.000');
  await list.press('Home');
  await list.press('ArrowRight');
  await list.press('Delete');
  await list.press('Delete');
  assert.equal(await list.inputValue(), '400.000');
  await list.press('0');
  assert.equal(await list.inputValue(), '4.000.000');
  await sale.pressSequentially('3.600.000');
  assert.equal(await sale.inputValue(), '3.600.000');
  for (const invalid of ['', '0', '-500', '4e6', '10.000.000.000']) {
    await list.fill(invalid);
    assert.equal(await list.evaluate(input => input.validity.valid), false);
  }
  await list.fill('9.999.999.999');
  assert.equal(await list.evaluate(input => input.validity.valid), true);
  await list.fill('4.000.000');
  await sale.fill('4.000.000');
  await page.getByRole('button',{name:'Lưu sản phẩm'}).click();
  await page.getByText('Giá giảm phải nhỏ hơn giá niêm yết.').waitFor();
  assert.equal(saved, undefined);
  await sale.fill('3.600.000');
  await page.getByRole('combobox', { name: 'Mệnh' }).selectOption('moc');
  await page.getByRole('button',{name:'Thêm đoạn'}).click();
  const story = page.getByLabel('Nội dung');
  assert.ok((await story.boundingBox()).height >= 220);
  await story.fill('Một câu chuyện về gỗ trầm hương.');
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({width, height:1000});
    for (const field of [list, sale, story]) {
      const box = await field.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width);
    }
  }
  await page.locator('form > fieldset').screenshot({path:'/tmp/lg-product-editor.png'});
  await page.getByRole('button',{name:'Lưu sản phẩm'}).click();
  await page.getByRole('button',{name:'Sửa / ảnh'}).click();
  assert.equal(saved.listPrice, 4000000);
  assert.equal(saved.salePrice, 3600000);
  assert.equal(saved.element, 'moc');
  assert.equal(await list.inputValue(), '4.000.000');
  assert.equal(await sale.inputValue(), '3.600.000');
  await sale.clear();
  await page.getByRole('button',{name:'Lưu sản phẩm'}).click();
  await page.getByRole('button',{name:'Điều chỉnh kho'}).click();
  assert.equal(saved.salePrice, null);
  const reason = page.getByLabel('Lý do điều chỉnh');
  await reason.focus();
  assert.notEqual(await reason.evaluate(input => getComputedStyle(input).borderColor), 'rgb(166, 152, 125)');
  await page.getByRole('button',{name:'Phí giao hàng',exact:true}).click();
  await page.getByRole('button',{name:'Sửa',exact:true}).click();
  assert.equal(await page.getByLabel('Tên khu vực').inputValue(),'Nội thành');
  await page.getByRole('button',{name:'Thêm khu vực mới',exact:true}).click();
  assert.equal(await page.getByLabel('Tên khu vực').inputValue(),'');
  assert.equal(await page.getByLabel('Phí giao hàng VND').inputValue(),'0');
  assert.deepEqual(errors,[]);
  console.log('PASS: upload, VND price editing, story size, stock field and shipping edit');
} finally { await browser.close(); }
