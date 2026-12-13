import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
try {
  const page = await browser.newPage();
  const errors=[]; page.on('pageerror', e=>errors.push(e.message));
  let finishUpload;
  await page.route('**/api/**', async route=>{
    const path=new URL(route.request().url()).pathname;
    let data=[];
    if(path==='/api/auth/me') data={id:'1',name:'Chủ thử',role:'owner'};
    if(path==='/api/admin/shipping-regions') data=[{id:1,name:'Nội thành',fee:20000,active:true,version:'0000000000000001'}];
    if(path==='/api/admin/images') { await new Promise(resolve=>{finishUpload=resolve;}); data={url:'/uploads/test.webp'}; }
    await route.fulfill({json:data});
  });
  await page.goto('http://127.0.0.1:5180/admin');
  await page.getByRole('button',{name:'Thêm sản phẩm',exact:true}).click();
  await page.getByRole('button',{name:'Thêm ảnh',exact:true}).click();
  await page.getByLabel('Tải ảnh (tối đa 20 MB mỗi ảnh)').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from('fixture')});
  await page.waitForFunction(()=>document.querySelector('input[type=file]')?.disabled);
  assert.equal(await page.getByRole('button',{name:'Bỏ ảnh khỏi sản phẩm'}).isEnabled(),false);
  assert.equal(await page.getByRole('button',{name:'Hủy chỉnh sửa'}).isEnabled(),false);
  finishUpload();
  await page.getByRole('button',{name:'Hủy chỉnh sửa'}).click();
  await page.getByRole('button',{name:'Phí giao hàng',exact:true}).click();
  await page.getByRole('button',{name:'Sửa',exact:true}).click();
  assert.equal(await page.getByLabel('Tên khu vực').inputValue(),'Nội thành');
  await page.getByRole('button',{name:'Thêm khu vực mới',exact:true}).click();
  assert.equal(await page.getByLabel('Tên khu vực').inputValue(),'');
  assert.equal(await page.getByLabel('Phí giao hàng VND').inputValue(),'0');
  assert.deepEqual(errors,[]);
  console.log('PASS: upload locks image editing; shipping edit resets to creation');
} finally { await browser.close(); }
