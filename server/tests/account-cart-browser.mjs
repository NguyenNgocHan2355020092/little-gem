import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const image = '/assets/page2/244-115-imgProductPhotograph.png';
const product = { id: '1', slug: 'vong-thu', name: 'Vòng thử', material: 'Đá tự nhiên', currency: 'VND', salePrice: 150000,
  stockQuantity: 3, mainPic: image, cardPic: image, background: image, category: 'bracelet', collections: ['bestSelling'],
  menh: { label: 'shuǐ', color: '#4360ab' }, story: [], detailPictures: [] };
const customer = { id: '42', name: 'Khách kiểm thử', email: 'customer@example.test', role: 'customer' };
let browser;
before(async () => { browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) }); });
after(async () => { await browser?.close(); });
async function setup(t, cart = []) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const state = { signedIn: false, locked: false, failMe: false, failProducts: false, failRegions: false, duplicate: false, products: [product], requests: [] };
  const errors = [];
  context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
  t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
  await context.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    state.requests.push(path);
    let status = 200, data = {};
    if (path === '/api/auth/me') { status = state.failMe ? 503 : state.signedIn && !state.locked ? 200 : 401; data = status === 200 ? customer : { message: status === 503 ? 'Không thể tải tài khoản.' : 'Phiên đăng nhập đã hết hạn hoặc bị thu hồi.' }; }
    else if (path === '/api/auth/register') { status = state.duplicate ? 409 : 201; data = state.duplicate ? { message: 'Email đã tồn tại.' } : customer; }
    else if (path === '/api/auth/login') {
      const body = route.request().postDataJSON();
      status = state.locked || body.password !== 'Customer!12345' ? 401 : 200;
      data = status === 200 ? customer : { message: 'Email hoặc mật khẩu không đúng.' };
      state.signedIn = status === 200;
    }
    else if (path === '/api/auth/logout') { state.signedIn = false; status = 204; }
    else if (path === '/api/account/profile') data = { ...customer, phone: '', gender: '', dateOfBirth: '', avatarUrl: null, addresses: [] };
    else if (path === '/api/special-programs') data = state.banners ?? [];
    else if (path === '/api/products') { status = state.failProducts ? 503 : 200; data = status === 200 ? state.products : { message: 'Không thể tải sản phẩm.' }; }
    else if (path === '/api/products/vong-thu') data = product;
    else if (path === '/api/shipping-regions') { status = state.failRegions ? 503 : 200; data = status === 200 ? [] : { message: 'Không thể tải phí giao hàng.' }; }
    else { status = 404; data = { message: 'Missing fixture: ' + path }; }
    await route.fulfill({ status, contentType: 'application/json', body: status === 204 ? '' : JSON.stringify(data) });
  });
  const page = await context.newPage(); page.setDefaultTimeout(5000);
  await page.goto(base + '/');
  await page.evaluate(items => localStorage.setItem('little-gem-cart', JSON.stringify(items)), cart);
  return { page, context, state };
}
async function login(page, password = 'Customer!12345') {
  await page.getByLabel('Email', { exact: true }).fill(customer.email);
  await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
}
test('registration, wrong password, successful login and logout', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/register');
  await page.getByLabel('Họ tên', { exact: true }).fill(customer.name);
  await page.getByLabel('Email', { exact: true }).fill(customer.email);
  await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true }).fill('Customer!12345');
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('Customer!12345');
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await page.waitForURL('**/login');
  await page.getByText('Tạo tài khoản thành công. Bạn có thể đăng nhập.').waitFor();
  await login(page, 'Incorrect!12345');
  await page.getByText('Email hoặc mật khẩu không đúng.', { exact: true }).waitFor();
  await login(page);
  await page.waitForURL(base + '/');
  await page.goto(base + '/account');
  await page.getByText(customer.name, { exact: true }).first().waitFor();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/login');
  assert.equal(state.signedIn, false);
  assert.equal(await page.getByRole('button', { name: 'Đăng xuất', exact: true }).count(), 0);
  const form = page.locator('.live-auth.login form');
  await page.locator('.account-scene[data-phase="settled"] .login').waitFor();
  assert.equal(await form.getAttribute('autocomplete'), 'off');
  const email = form.getByLabel('Email', { exact: true });
  const password = form.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true });
  assert.equal(await email.inputValue(), '');
  assert.equal(await password.inputValue(), '');
  assert.equal(await email.getAttribute('autocomplete'), 'off');
  assert.notEqual(await password.getAttribute('autocomplete'), 'current-password');
  // Simulate a password manager filling both inputs before the user enters the form.
  await form.evaluate(form => {
    for (const input of form.querySelectorAll('input[name]')) {
      input.value = input.type === 'email' ? 'owner@example.test' : crypto.randomUUID();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  assert.equal(await email.inputValue(), '');
  assert.equal(await password.inputValue(), '');
  await login(page);
  await page.waitForURL(base + '/');
});
test('profile and address fields have no inner focus ring', async t => {
  const { page, state } = await setup(t);
  state.signedIn = true;
  for (const path of ['/account/edit', '/account/address']) {
    await page.goto(base + path);
    await page.locator('.account-scene[data-phase="settled"] .live-account').waitFor();
    const fields = page.locator('.live-account input:not([type="hidden"]), .live-account select');
    assert.ok(await fields.count() >= 5);
    for (const field of await fields.all()) {
      await field.focus();
      assert.equal(await field.evaluate(el => getComputedStyle(el).outlineStyle), 'none');
    }
  }
});
test('duplicate registration error clears when switching to login; locked user stays signed out', async t => {
  const { page, state } = await setup(t); state.duplicate = true;
  await page.goto(base + '/register');
  await page.getByLabel('Họ tên', { exact: true }).fill(customer.name);
  await page.getByLabel('Email', { exact: true }).fill(customer.email);
  await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true }).fill('Customer!12345');
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('Customer!12345');
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await page.getByText('Email đã tồn tại.', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Đăng nhập', exact: true }).click();
  await page.getByText('Email đã tồn tại.', { exact: true }).waitFor({ state: 'detached' });
  state.locked = true; await login(page);
  await page.getByText('Email hoặc mật khẩu không đúng.', { exact: true }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/login');
});
test('account service failure is retryable instead of showing a logged-out form', async t => {
  const { page, state } = await setup(t); state.failMe = true;
  await page.goto(base + '/account');
  await page.getByText('Không thể tải tài khoản.', { exact: true }).waitFor();
  assert.equal(await page.getByRole('heading', { name: 'Đăng nhập', exact: true }).count(), 0);
  state.failMe = false; state.signedIn = true;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page.getByRole('heading', { name: 'Tài khoản của tôi', exact: true }).waitFor();
});
test('cart remains usable when shipping API fails, quantity errors are explained, remove works', async t => {
  const { page, state } = await setup(t, [{ productId: '1', quantity: 1 }]); state.failRegions = true;
  await page.goto(base + '/cart');
  await page.getByRole('heading', { name: product.name, exact: true }).waitFor();
  assert.equal(state.requests.includes('/api/shipping-regions'), false);
  const quantity = page.getByRole('spinbutton');
  await quantity.fill('4'); await quantity.blur();
  await page.getByText('Chỉ còn 3 sản phẩm.', { exact: true }).waitFor();
  assert.equal(await quantity.inputValue(), '1');
  await quantity.fill('2'); await quantity.blur();
  await page.reload();
  await page.getByRole('heading', { name: product.name, exact: true }).waitFor();
  assert.equal(await page.getByRole('spinbutton').inputValue(), '2');
  await page.getByRole('button', { name: 'Bỏ khỏi giỏ', exact: true }).click();
  await page.getByText('Giỏ hàng trống.', { exact: false }).waitFor();
});
test('cart load error can retry; unavailable products can be removed', async t => {
  const { page, state } = await setup(t, [{ productId: '1', quantity: 1 }]); state.failProducts = true;
  await page.goto(base + '/cart');
  await page.getByText('Không thể tải sản phẩm.', { exact: true }).waitFor();
  state.failProducts = false; state.products = [];
  await page.getByRole('button', { name: 'Tải lại giỏ hàng', exact: true }).click();
  await page.getByRole('heading', { name: 'Sản phẩm không còn bán', exact: true }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Tiến hành đặt hàng' }).count(), 0);
  await page.getByRole('button', { name: 'Bỏ khỏi giỏ', exact: true }).click();
  await page.getByText('Giỏ hàng trống.', { exact: false }).waitFor();
});
test('cart synchronizes quantities across tabs', async t => {
  const { page, context } = await setup(t, [{ productId: '1', quantity: 1 }]);
  await page.goto(base + '/cart'); await page.getByRole('spinbutton').waitFor();
  const second = await context.newPage();
  await second.goto(base + '/cart');
  await second.getByRole('spinbutton').fill('2'); await second.getByRole('spinbutton').blur();
  await page.waitForFunction(() => document.querySelector('input[type=number]')?.value === '2');
  await second.getByRole('button', { name: 'Bỏ khỏi giỏ', exact: true }).click();
  await page.getByText('Giỏ hàng trống.', { exact: false }).waitFor();
});
test('repeated add on detail and listing respects displayed stock', async t => {
  const { page, state } = await setup(t, [{ productId: '1', quantity: 3 }]);
  state.signedIn = true;
  await page.goto(base + '/products/vong-thu');
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Chỉ còn 3' }).waitFor();
  await page.goto(base + '/collections/bracelet');
  await page.getByRole('button', { name: 'Thêm Vòng thử vào giỏ', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Chỉ còn 3' }).waitFor();
  await page.goto(base + '/cart'); await page.getByRole('spinbutton').waitFor();
  assert.equal(await page.getByRole('spinbutton').inputValue(), '3');
});
test('storage failure while adding shows a message instead of a false success', async t => {
  const { page, state } = await setup(t);
  state.signedIn = true;
  await page.goto(base + '/products/vong-thu');
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).waitFor();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Quota exceeded', 'QuotaExceededError'); }; });
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Không thể lưu giỏ hàng' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Đã thêm vào giỏ', exact: true }).count(), 0);
});

test('a revoked session is cleared when navigating to another account page', async t => {
  const { page, state } = await setup(t);
  state.signedIn = true;
  await page.goto(base + '/account');
  await page.getByRole('heading', { name: 'Tài khoản của tôi', exact: true }).waitFor();
  state.locked = true;
  await page.getByRole('link', { name: 'Xem giỏ hàng', exact: true }).click();
  await page.getByText('Giỏ hàng trống.', { exact: false }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Đăng xuất', exact: true }).count(), 0);
  await page.getByRole('link', { name: 'Tài khoản', exact: true }).click();
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).waitFor();
});

const first = { id: '7', name: product.name, slug: product.slug, bannerUrl: '/assets/banners/sac-tram.webp' };
const second = { id: '8', name: 'Mẫu khác', slug: 'mau-khac', bannerUrl: '/assets/banners/sac-bien.webp' };

test('banner opens public product, add requires login and returns to the right detail', async t => {
  const { page, state } = await setup(t);
  state.banners = [first];
  await page.reload();
  const banner = page.getByRole('region', { name: 'Chương trình đặc biệt' });
  await banner.getByRole('link').click();
  const add = page.getByRole('button', { name: 'Thêm vào giỏ', exact: true });
  await add.waitFor();
  assert.equal(state.requests.includes('/api/auth/me'), false);
  await add.click();
  await page.getByText('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('little-gem-cart')), '[]');
  await login(page);
  await page.waitForURL('**/products/vong-thu');
  await add.click();
  await page.getByText('Đã thêm vào giỏ', { exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('little-gem-cart'))), [{ productId: '1', quantity: 1 }]);
  await page.goto(base);
  await banner.getByRole('link').click();
  await add.waitFor();
  state.locked = true;
  await add.click();
  await page.waitForURL('**/login?returnTo=*');
});
test('guest quick add checks login and failed session checks do not write cart', async t => {
  const { page, state } = await setup(t);
  const quick = page.getByRole('button', { name: 'Thêm Vòng thử vào giỏ' });
  state.failMe = true;
  await quick.click();
  await page.getByText('Không thể tải tài khoản.').waitFor();
  state.failMe = false;
  await quick.click();
  await page.getByText('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('little-gem-cart')), '[]');
});
test('carousel autoplays, wraps in both directions and is usable on small screens', async t => {
  const { page, state } = await setup(t);
  state.banners = [first, second];
  await page.reload();
  const region = page.getByRole('region', { name: 'Chương trình đặc biệt' });
  const link = region.getByRole('link');
  await link.waitFor();
  assert.equal(await link.getAttribute('href'), '/products/vong-thu');
  await region.getByRole('link', { name: 'Xem sản phẩm Mẫu khác' }).waitFor({ timeout: 8000 });
  await region.getByRole('button', { name: 'Tạm dừng chuyển banner' }).click();
  await region.getByRole('button', { name: 'Banner tiếp theo' }).click();
  assert.equal(await link.getAttribute('href'), '/products/vong-thu');
  await region.getByRole('button', { name: 'Banner trước' }).click();
  assert.equal(await link.getAttribute('href'), '/products/mau-khac');
  await link.press('ArrowRight');
  assert.equal(await link.getAttribute('href'), '/products/vong-thu');
  for (const width of [320, 390, 768, 1024, 1440, 1728]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(() => Math.abs(document.querySelector('.special-programs').getBoundingClientRect().width - document.documentElement.clientWidth) < 1);
    const header = await page.locator('.fixed-store-header').boundingBox();
    const box = await region.boundingBox();
    assert.ok(Math.abs(box.y - header.height) <= 1, JSON.stringify({ width, box, header }));
    assert.ok((await page.locator('.page2-category-art').first().boundingBox()).y > box.y + box.height);
    assert.ok((await region.getByRole('button', { name: 'Banner trước' }).boundingBox()).width >= 22);
  }
});
test('no active programs collapses the gap, broken image leaves one static link', async t => {
  const { page, state } = await setup(t);
  await page.locator('.page2-product-card').first().waitFor();
  await page.locator('.special-programs').waitFor({state: 'detached'});
  assert.ok((await page.locator('.page2-category-art').first().boundingBox()).y < 200);
  state.banners = [{ ...second, bannerUrl: '/assets/missing.webp' }, first];
  await page.reload();
  const region = page.getByRole('region', { name: 'Chương trình đặc biệt' });
  await region.getByRole('link', { name: 'Xem sản phẩm Vòng thử' }).waitFor();
  assert.equal(await region.getByRole('button').count(), 0);
});

test('staff can select a product by code, upload, reorder and hide a banner', async t => {
  const { page } = await setup(t);
  let saved;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path === '/api/auth/me') return route.fulfill({ json: { ...customer, role: 'seller' } });
    if (path === '/api/admin/products') return route.fulfill({ json: [{ ...product, code: 'VONG-01', status: 'active' }] });
    if (path === '/api/admin/images') return route.fulfill({ json: { url: first.bannerUrl } });
    if (path === '/api/admin/special-programs' && method === 'GET') return route.fulfill({ json: saved ? [saved] : [] });
    if (path.startsWith('/api/admin/special-programs')) {
      saved = { ...route.request().postDataJSON(), id: '7', version: '0000000000000001' };
      return route.fulfill({ json: { id: saved.id } });
    }
    return route.fallback();
  });
  await page.goto(base + '/admin');
  await page.getByRole('button', { name: 'Chương trình đặc biệt' }).click();
  await page.getByRole('button', { name: 'Thêm banner' }).click();
  await page.getByLabel('Sản phẩm quảng bá').selectOption({ label: 'VONG-01 — Vòng thử' });
  assert.equal(await page.getByText('Xem trang sản phẩm').getAttribute('href'), '/products/vong-thu');
  await page.getByLabel('Ảnh banner').setInputFiles('../public/assets/banners/sac-tram.webp');
  await page.getByLabel('Thứ tự hiển thị').fill('5');
  await page.getByRole('button', { name: 'Lưu banner' }).click();
  await page.getByText('Vị trí 5 · Đang hiện').waitFor();
  assert.equal(saved.productId, '1');
  assert.equal(saved.bannerUrl, first.bannerUrl);
  await page.getByRole('button', { name: 'Sửa banner' }).click();
  await page.getByLabel('Hiện trên trang chủ').uncheck();
  await page.getByRole('button', { name: 'Lưu banner' }).click();
  await page.getByText('Vị trí 5 · Đã ẩn').waitFor();
  assert.equal(saved.active, false);
});
