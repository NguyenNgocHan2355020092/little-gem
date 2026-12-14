import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { randomBytes } from 'node:crypto';
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
try {
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:5180/login');
  await page.getByLabel('Email',{exact:true}).fill(process.env.TEST_EMAIL);
  await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)').fill(process.env.TEST_PASSWORD);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await page.waitForURL('**/admin');
  await page.getByRole('button',{name:'Thêm sản phẩm',exact:true}).click();
  await page.getByRole('button',{name:'Thêm ảnh',exact:true}).click();
  await page.getByLabel('Vai trò').selectOption('background');
  const input=page.getByLabel('Tải ảnh (tối đa 20 MB mỗi ảnh)').first();
  await input.setInputFiles({name:'background.png',mimeType:'image/png',buffer:Buffer.from('broken image')});
  await page.getByRole('alert').filter({hasText:'Không đọc được ảnh'}).last().waitFor();
  const buffer=await sharp({create:{width:1200,height:800,channels:3,background:'#e8dcc8'}}).png().toBuffer();
  const response=page.waitForResponse(r=>r.url().endsWith('/api/admin/images') && r.status()===201);
  await input.setInputFiles({name:'background.png',mimeType:'image/png',buffer});
  const {url}=await (await response).json();
  await page.waitForFunction(url=>document.querySelector('input[value="'+url+'"]')!==null,url);
  assert.match(await page.getByLabel('Đường dẫn ảnh',{exact:true}).inputValue(),/^\/uploads\/.*\.webp$/);
  const image=await page.request.get('http://127.0.0.1:5180'+url);
  assert.equal(image.status(),200);
  const meta=await sharp(await image.body()).metadata();
  assert.equal(meta.width,1200); assert.equal(meta.height,800);
  await page.getByLabel('Vai trò').selectOption('detail');
  const large = await sharp(randomBytes(1800*1800*3), {raw:{width:1800,height:1800,channels:3}}).png().toBuffer();
  assert.ok(large.length > 8*1024*1024 && large.length < 20*1024*1024);
  await input.setInputFiles([
    {name:'large.png',mimeType:'image/png',buffer:large},
    {name:'second.png',mimeType:'image/png',buffer},
    {name:'broken.png',mimeType:'image/png',buffer:Buffer.from('bad')},
  ]);
  await page.getByRole('alert').filter({hasText:'broken.png'}).last().waitFor();
  assert.equal(await page.getByLabel('Đường dẫn ảnh',{exact:true}).count(),2);
  const urls=await page.getByLabel('Đường dẫn ảnh',{exact:true}).evaluateAll(inputs=>inputs.map(i=>i.value));
  assert.ok(urls.every(url=>url.startsWith('/uploads/')));
  assert.notEqual(urls[0],url);
  console.log('PASS: PNG above 8 MB accepted; batch adds detail rows and retains successes after a corrupt file');
  console.log('PASS: corrupt image rejected; same filename retry fills background URL; served WebP decodes',url);
  // No product is saved. The uploaded test image and its audit entry remain for traceability.
} finally {await browser.close();}
