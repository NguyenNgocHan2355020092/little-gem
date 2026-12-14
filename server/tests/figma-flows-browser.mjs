import { cartFixture } from './cart-fixture.mjs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const user = { id: '42', name: 'Khách kiểm thử', email: 'customer@example.test', role: 'customer' };
const image = '/assets/page2/244-115-imgProductPhotograph.png';
const products = [1, 2].map(id => ({ id: String(id), slug: 'vong-' + id, name: 'Vòng thử ' + id, material: 'Đá tự nhiên', category: 'bracelet', cardPic: image, mainPic: image, background: image, menh: { label: 'Thủy', color: '#4360ab' }, salePrice: 150000, originalPrice: 180000, stockQuantity: 5 }));
let browser;
before(async () => { browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' }); });
after(async () => { await browser?.close(); });
async function setup(t) {
  const context = await browser.newContext({ viewport: { width: 1728, height: 1117 } });
  const state = { cart: cartFixture(user.id), signedIn: true, profile: { ...user, phone: '0901234567', gender: 'female', dateOfBirth: '2000-01-01', avatarUrl: null, addresses: [{ id: '10', recipient: user.name, phone: '0901234567', address: '123 Đường A', ward: 'Phường A', region: 'Hồ Chí Minh', regionId: 1, isDefault: true }] }, orders: [], failSave: false };
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
  await context.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname, method = route.request().method();
    if (path.startsWith('/api/cart')) return state.cart.handle(route, state.signedIn && user.id);
    let status = 200, data = {};
    if (path === '/api/auth/me') { status = state.signedIn ? 200 : 401; data = state.signedIn ? { ...user, name: state.profile.name } : { message: 'Đăng nhập' }; }
    else if (path === '/api/auth/login') { state.signedIn = true; data = user; }
    else if (path === '/api/auth/register') { data = user; status = 201; }
    else if (path === '/api/auth/demo-recovery') { status = 404; data = { message: 'Khôi phục thử nghiệm chưa được bật.' }; }
    else if (/^\/api\/auth\/oauth\/(google|facebook)\/start$/.test(path)) {
      status = 503; data = { code: 'OAUTH_DISABLED', message: 'Dịch vụ chưa khả dụng.' };
    }
    else if (path === '/api/auth/logout') { state.signedIn = false; status = 204; }
    else if (path === '/api/account/profile' && method === 'GET') { status = state.signedIn ? 200 : 401; data = state.signedIn ? state.profile : { message: 'Đăng nhập' }; }
    else if (path === '/api/account/profile' && method === 'PATCH') { if (state.failSave) { status = 503; data = { message: 'Không lưu được hồ sơ.' }; } else { Object.assign(state.profile, route.request().postDataJSON()); status = 204; } }
    else if (path === '/api/account/addresses') { const body = route.request().postDataJSON(); if (body.isDefault) state.profile.addresses.forEach(address => address.isDefault = false); state.profile.addresses.push({ ...body, id: '11', region: 'Hồ Chí Minh' }); status = 201; data = { id: '11' }; }
    else if (path === '/api/account/addresses/10/default') { state.profile.addresses.forEach(address => address.isDefault = address.id === '10'); status = 204; }
    else if (path === '/api/account/avatar') { state.profile.avatarUrl = image; data = { url: image }; status = 201; }
    else if (path === '/api/products') data = products;
    else if (path === '/api/shipping-regions') data = [{ id: 1, name: 'Hồ Chí Minh', fee: 30000 }];
    else if (path === '/api/orders' && method === 'POST') { state.orders.push(route.request().postDataJSON()); state.cart.checkout(state.orders.at(-1)); status = 201; data = { id: '100' }; }
    else if (path === '/api/orders/100') data = { id: '100', number: 'LG-TEST', recipient: user.name, phone: '0901234567', address: '123 Đường A', ward: 'Phường A', region: 'Hồ Chí Minh', currency: 'VND', total: 180000, items: [{ name: products[0].name, material: 'Đá tự nhiên', quantity: 1, image, price: 150000, total: 150000 }], payments: [{ method: 'cod', status: 'pending' }] };
    else { status = 404; data = { message: 'Missing fixture: ' + path }; }
    await route.fulfill({ status, contentType: 'application/json', body: status === 204 ? '' : JSON.stringify(data) });
  });
  const page = await context.newPage(); page.setDefaultTimeout(7000);
  return { page, state };
}
test('account opens profile, saves edits and default address, cancel keeps data, reload persists', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/account');
  await page.getByText('Tài khoản của tôi', { exact: true }).waitFor();
  assert.equal(await page.getByRole('textbox', { name: 'Mật khẩu hiện tại' }).count(), 0);
  await page.screenshot({ path: '/tmp/lg-profile-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Chỉnh sửa thông tin', exact: true }).click();
  await page.getByLabel('Họ và tên', { exact: true }).fill('Tên đã sửa');
  await page.getByLabel('Giới tính', { exact: true }).selectOption('other');
  state.failSave = true;
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await page.getByText('Không lưu được hồ sơ.', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Họ và tên', { exact: true }).inputValue(), 'Tên đã sửa');
  state.failSave = false;
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await page.waitForURL('**/account/profile');
  await page.reload(); await page.getByText('Tài khoản của tôi', { exact: true }).waitFor();
  assert.equal(state.profile.name, 'Tên đã sửa');
  await page.getByRole('link', { name: 'Thêm địa chỉ mới', exact: true }).click();
  await page.getByLabel('Số nhà, tên đường', { exact: true }).fill('456 Đường B');
  await page.getByLabel('Tỉnh/thành phố', { exact: true }).selectOption('1');
  await page.getByLabel('Phường/xã', { exact: true }).fill('Phường B');
  await page.screenshot({ path: '/tmp/lg-address-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Thêm địa chỉ mới', exact: true }).click();
  await page.waitForURL('**/account/profile');
  await page.getByText('456 Đường B, Phường B', { exact: true }).waitFor();
  assert.equal(state.profile.addresses.filter(address => address.isDefault).length, 1);
  await page.getByRole('link', { name: 'Chỉnh sửa thông tin', exact: true }).click();
  await page.getByLabel('Họ và tên', { exact: true }).fill('Không lưu');
  await page.getByRole('link', { name: 'Hủy', exact: true }).click();
  await page.waitForURL('**/account/profile'); assert.equal(state.profile.name, 'Tên đã sửa');
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth), true);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: '/tmp/lg-profile-mobile.png', fullPage: true });
});
test('cart selection and saved address carry to checkout; only selected products ordered, real confirmation', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/cart');
  await page.evaluate(() => localStorage.setItem('little-gem-cart:42', JSON.stringify([{ productId: '1', quantity: 1 }, { productId: '2', quantity: 1 }])));
  await page.reload();
  assert.equal(await page.getByLabel('Chọn Vòng thử 1', { exact: true }).isChecked(), false);
  assert.equal(await page.getByLabel('Chọn Vòng thử 2', { exact: true }).isChecked(), false);
  assert.equal(await page.getByRole('link', { name: 'Tiến hành đặt hàng' }).count(), 0);
  await page.getByLabel('Chọn Vòng thử 1', { exact: true }).check();
  await page.screenshot({ path: '/tmp/lg-cart-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Tiến hành đặt hàng', exact: true }).click();
  await page.getByLabel('Địa chỉ đã lưu', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Người nhận', { exact: true }).inputValue(), user.name);
  assert.equal(await page.getByLabel('Số nhà, đường và địa chỉ chi tiết', { exact: true }).inputValue(), '123 Đường A');
  assert.equal(await page.getByRole('radio', { name: /Giao hàng nhanh/ }).isDisabled(), true);
  assert.equal(await page.getByRole('radio', { name: /Thẻ\/PayPal/ }).isDisabled(), true);
  await page.screenshot({ path: '/tmp/lg-checkout-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '/tmp/lg-checkout-mobile.png', fullPage: true });
  assert.equal(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth), true);
  await page.getByRole('button', { name: 'Xác nhận đặt hàng COD', exact: true }).click();
  await page.waitForURL('**/order-confirmation?order=100');
  await page.getByText('Đã tiếp nhận đơn hàng LG-TEST.').waitFor();
  assert.deepEqual(state.orders[0].items, [{ productId: '1', quantity: 1 }]);
  assert.equal(state.orders[0].expectedTotal, 180000);
  assert.equal(state.orders[0].paymentMethod, 'cod');
  assert.equal(state.orders[0].deliveryMethod, 'standard');
  assert.equal(await page.evaluate(() => localStorage.getItem('little-gem-cart:42')), null);
  assert.deepEqual(state.cart.items(user.id), [{ productId: '2', quantity: 1 }]);
  assert.equal(await page.locator('.confirmation-products img').getAttribute('src'), image);
  await page.setViewportSize({ width: 1728, height: 1117 }); await page.screenshot({ path: '/tmp/lg-confirmation-desktop.png', fullPage: true });
});
test('online payment visibly unavailable and cannot collect card data or place an order', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/payment');
  assert.equal(await page.getByLabel('Số thẻ', { exact: true }).isDisabled(), true);
  assert.equal(await page.getByRole('button', { name: /Thanh toán — chưa khả dụng/ }).isDisabled(), true);
  await page.getByRole('radio', { name: 'PayPal', exact: true }).check();
  await page.getByRole('heading', { name: 'Thanh toán qua PayPal', exact: true }).waitFor();
  assert.equal(state.orders.length, 0);
  await page.getByRole('link', { name: 'Quay lại đặt hàng', exact: true }).click();
  await page.waitForURL('**/checkout');
});
test('Google and Facebook start authorization from both forms and preserve the destination', async t => {
  const { page, state } = await setup(t);
  state.signedIn = false;
  const calls = [];
  await page.route('**/api/auth/oauth/*/start', async route => {
    const req = route.request();
    calls.push([new URL(req.url()).pathname, req.postDataJSON()]);
    await route.fulfill({ json: { url: base + '/login?oauthError=cancelled' } });
  });
  for (const register of [false, true]) {
    const action = register ? 'Đăng ký' : 'Đăng nhập';
    const returnTo = register ? '/products/vong-thu' : '/checkout';
    for (const provider of ['Google','Facebook']) {
      await page.goto(base + (register ? '/register' : '/login') + '?returnTo=' + returnTo);
      await page.getByRole('button', { name: action + ' bằng ' + provider }).click();
      await page.getByText('Bạn đã hủy xác thực.', { exact: false }).waitFor();
      assert.deepEqual(calls.pop(), ['/api/auth/oauth/' + provider.toLowerCase() + '/start',
        { register, remember: !register, returnTo }]);
    }
  }
  assert.deepEqual(calls, []);
});
test('Facebook offers the correct localhost form without copying unrelated query parameters', async t => {
  const { page, state } = await setup(t);
  state.signedIn = false;
  await page.route('**/api/auth/oauth/facebook/start', route =>
    route.fulfill({ status: 400, json: { code: 'FACEBOOK_LOCALHOST' } }));
  const numeric = new URL(base);
  numeric.hostname = '127.0.0.1';
  for (const path of ['/login', '/register']) {
    await page.goto(numeric.origin + path + '?returnTo=/checkout&other=ignore');
    await page.getByRole('button', { name: /bằng Facebook/ }).click();
    const link = page.getByRole('link', { name: 'Mở Little Gem trên localhost' });
    assert.equal(await link.getAttribute('href'), 'http://localhost:' + numeric.port + path + '?returnTo=%2Fcheckout');
  }
});
test('social buttons explain availability without submitting or clearing the form', async t => {
  const { page, state } = await setup(t);
  state.signedIn = false;
  const submissions = [];
  page.on('request', request => {
    if (/\/api\/auth\/(login|register)$/.test(request.url())) submissions.push(request.url());
  });
  for (const [route, action, width] of [
    ['/login', 'Đăng nhập', 1440], ['/register', 'Đăng ký', 375],
    ['/account', 'Đăng nhập', 375], ['/register', 'Đăng ký', 1440],
    ['/?frame=1:4', 'Đăng nhập', 1440], ['/?frame=41:924', 'Đăng ký', 1440],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + route);
    const email = page.getByRole('textbox', { name: /Email/ });
    await email.fill('draft');
    for (const provider of ['Google', 'Facebook', 'Apple']) {
      const label = action + ' bằng ' + provider;
      const button = page.getByRole('button', { name: label, exact: true });
      if (provider === 'Apple') await button.press('Enter');
      else await button.click();
      const dialog = page.getByRole('dialog', { name: label + ' chưa khả dụng.' });
      await dialog.waitFor();
      assert.match(await dialog.innerText(), /email và mật khẩu/);
      if (provider === 'Apple') await page.keyboard.press('Escape');
      else await dialog.getByRole('button', { name: 'Đóng' }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await button.evaluate(el => document.activeElement === el), true);
      assert.equal(await email.inputValue(), 'draft');
      assert.equal(page.url(), base + route);
    }
  }
  assert.deepEqual(submissions, []);
});
test('Figma login and registration validate confirmation and return to checkout', async t => {
  const { page, state } = await setup(t); state.signedIn = false;
  await page.goto(base + '/register');
  await page.getByLabel('Họ tên', { exact: true }).fill(user.name);
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true }).fill('Customer!12345');
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('Different!12345');
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await page.getByText('Mật khẩu xác nhận không khớp.', { exact: true }).waitFor();
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('Customer!12345');
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await page.waitForURL('**/login');
  await page.screenshot({ path: '/tmp/lg-login-desktop.png', fullPage: true });
  await page.goto(base + '/login?returnTo=/checkout');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true }).fill('Customer!12345');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.waitForURL('**/checkout');
});

test('checkout retains manual address when viewing payment methods and reloading', async t => {
  const { page } = await setup(t);
  await page.goto(base + '/cart');
  await page.evaluate(() => localStorage.setItem('little-gem-cart:42', JSON.stringify([{ productId: '1', quantity: 1 }])));
  await page.reload();
  await page.getByLabel('Chọn Vòng thử 1', { exact: true }).check();
  await page.getByRole('link', { name: 'Tiến hành đặt hàng' }).click();
  await page.getByLabel('Địa chỉ đã lưu', { exact: true }).waitFor();
  await page.getByLabel('Địa chỉ đã lưu', { exact: true }).selectOption('');
  assert.equal(await page.getByLabel('Số nhà, đường và địa chỉ chi tiết', { exact: true }).inputValue(), '');
  await page.getByLabel('Số nhà, đường và địa chỉ chi tiết', { exact: true }).fill('789 Địa chỉ khác');
  await page.getByLabel('Phường/xã', { exact: true }).fill('Phường khác');
  await page.getByLabel('Khu vực giao hàng', { exact: true }).selectOption('1');
  await page.getByRole('link', { name: 'Xem phương thức thanh toán trực tuyến', exact: true }).click();
  await page.getByRole('link', { name: 'Quay lại đặt hàng', exact: true }).click();
  await page.getByLabel('Địa chỉ đã lưu', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Số nhà, đường và địa chỉ chi tiết', { exact: true }).inputValue(), '789 Địa chỉ khác');
  await page.reload();
  await page.getByLabel('Địa chỉ đã lưu', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Phường/xã', { exact: true }).inputValue(), 'Phường khác');
  assert.equal(await page.getByLabel('Địa chỉ đã lưu', { exact: true }).inputValue(), '');
});
test('unavailable recovery explains the error and returns to an empty login form', async t => {
  const { page, state } = await setup(t); state.signedIn = false;
  await page.goto(base + '/login');
  await page.getByRole('button', { name: 'Quên mật khẩu?', exact: true }).click();
  await page.getByRole('heading', { name: 'Khôi phục mật khẩu', exact: true }).waitFor();
  await page.getByLabel('Email/số điện thoại', { exact: true }).fill(user.email);
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.getByText('Khôi phục thử nghiệm chưa được bật.', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Chữ số 1', { exact: true }).count(), 0);
  await page.screenshot({ path: '/tmp/lg-recovery-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Quay lại đăng nhập', exact: true }).click();
  await page.getByRole('heading', { name: 'Đăng nhập', exact: true }).waitFor();
  assert.equal(await page.getByLabel('Email', { exact: true }).inputValue(), '');
  assert.equal(await page.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true }).inputValue(), '');
});

test('shared header scale, circular uploaded avatar, and profile actions remain consistent', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/account/edit');
  await page.getByLabel('Đổi ảnh đại diện', { exact: true }).setInputFiles(fileURLToPath(new URL('../../public' + image, import.meta.url)));
  await page.waitForFunction(() => document.querySelector('.header-avatar')?.getAttribute('src')?.includes('ProductPhotograph'));
  assert.equal(state.profile.avatarUrl, image);
  await page.getByRole('link', { name: 'Hủy', exact: true }).click();
  await page.getByRole('heading', { name: 'Tài khoản của tôi' }).waitFor();
  assert.equal(await page.locator('.customer-session').count(), 0);
  const edit = await page.getByRole('link', { name: 'Chỉnh sửa thông tin', exact: true }).boundingBox();
  const password = await page.getByRole('link', { name: 'Đổi mật khẩu', exact: true }).boundingBox();
  assert.ok(Math.abs(edit.y - password.y) < 1 && password.x > edit.x);
  const logout = await page.getByRole('button', { name: 'Đăng xuất', exact: true }).boundingBox();
  const address = await page.locator('[data-name="Saved address"]').boundingBox();
  assert.ok(logout.y >= address.y + address.height);
  for (const width of [966, 1280, 1728]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(base + '/collections/featured');
    await page.locator('.account-header').waitFor();
    const storefrontHeader = await page.locator('.account-header').boundingBox();
    for (const route of ['/login', '/register', '/account/profile', '/account/password', '/cart', '/checkout', '/payment', '/order-confirmation?order=100']) {
      await page.goto(base + route);
      await page.locator('.account-header').waitFor();
      const header = await page.locator('.account-header').boundingBox();
      assert.ok(Math.abs(header.height - storefrontHeader.height) < 1, route + ' header height');
      assert.equal(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth), true, route + ' overflow');
    }
  }
  await page.goto(base + '/account/profile');
  await page.getByRole('heading', { name: 'Tài khoản của tôi' }).waitFor();
  for (const selector of ['[data-name="profile picture"]', '.header-avatar']) {
    const circle = page.locator(selector);
    const box = await circle.boundingBox();
    assert.ok(Math.abs(box.width - box.height) < 1);
    assert.equal(await circle.evaluate(element => getComputedStyle(element).borderRadius), '50%');
  }
  await page.screenshot({ path: '/tmp/lg-profile-avatar-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 966, height: 800 });
  await page.screenshot({ path: '/tmp/lg-profile-avatar-966.png', fullPage: true });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/login');
  assert.equal(state.signedIn, false);
  await page.locator('.header-avatar').waitFor({ state: 'detached' });
});
