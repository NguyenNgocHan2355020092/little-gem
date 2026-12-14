import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
let browser;
before(async () => { browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' }); });
after(async () => { await browser?.close(); });
async function setup(t) {
  const context = await browser.newContext({ viewport: { width: 1728, height: 1117 } });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.requests = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  const user = { id: '42', name: 'Khách kiểm thử', email: 'motion@example.test', role: 'customer' };
  await context.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      page.requests.push({ path, body });
      if (path === '/api/auth/demo-recovery' && body.code && body.code !== '123456') return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'Mã xác nhận không đúng.' }) });
    }
    const data = path === '/api/auth/me' ? user : path === '/api/account/profile' ? { ...user, phone: '0901234567', gender: 'other', addresses: [] } : path === '/api/shipping-regions' ? [{ id: 1, name: 'Hồ Chí Minh', fee: 0 }] : {};
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
  });
  return page;
}
const phase = (page, value) => page.waitForFunction(value => document.querySelector('.account-scene')?.dataset.phase === value, value);
const geometry = page => page.locator('.account-scene').evaluate(root => ({
  width: parseFloat(getComputedStyle(root.querySelector('.account-scene-paper')).width),
  left: parseFloat(getComputedStyle(root.querySelector('.account-scene-paper')).left),
  opacity: Number(getComputedStyle(root.querySelector('.account-scene-content')).opacity),
  inert: root.querySelector('.account-scene-content').inert,
}));

test('live auth rolls, recovery fades, and browser history cancels stale transitions', async t => {
  const page = await setup(t);
  await page.goto(base + '/login'); await phase(page, 'settled');
  for (let cycle = 0; cycle < 2; cycle++) {
    await page.getByRole('link', { name: 'Đăng ký', exact: true }).click();
    await phase(page, 'closed');
    assert.deepEqual(await geometry(page), { width: 222, left: 753, opacity: 0, inert: true });
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('.account-scene-content').evaluate(root => root.contains(document.activeElement)), false);
    if (!cycle) await page.screenshot({ path: '/tmp/lg-motion-closed.png' });
    await phase(page, 'settled');
    assert.equal((await geometry(page)).width, 1231);
    assert.equal(await page.locator('h1').evaluate(e => e === document.activeElement), true);
    await page.getByRole('link', { name: 'Đăng nhập', exact: true }).click();
    await phase(page, 'settled');
  }
  await page.getByRole('button', { name: 'Quên mật khẩu?', exact: true }).click();
  await phase(page, 'closed');
  assert.equal((await geometry(page)).left, 1338);
  await phase(page, 'settled');
  await page.getByLabel('Email/số điện thoại', { exact: true }).fill('motion@example.test');
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await phase(page, 'fading-out');
  assert.equal((await geometry(page)).width, 1231);
  await phase(page, 'settled');
  assert.equal(await page.locator('.live-auth').getAttribute('data-node-id'), '48:3203');
  assert.equal(await page.getByLabel('Mật khẩu mới', { exact: true }).count(), 0);
  assert.equal(await page.getByText(/Passcode thử nghiệm|mặc định 123456/).count(), 0);
  await page.getByLabel('Chữ số 1', { exact: true }).fill('000000');
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.getByText('Mã xác nhận không đúng.', { exact: true }).waitFor();
  await page.getByLabel('Chữ số 1', { exact: true }).fill('123456');
  assert.deepEqual(await page.locator('.passcode-entry input').evaluateAll(inputs => inputs.map(input => input.value)), ['1','2','3','4','5','6']);
  const alignment = await page.locator('.passcode-entry').evaluate(root => {
    const line = root.querySelector('img').getBoundingClientRect();
    const positions = [0,49.0273,99.0273,148.027,195.027,242.027];
    return [...root.querySelectorAll('input')].map((input, i) => {
      const box = input.getBoundingClientRect();
      return Math.abs(box.x + box.width / 2 - (line.x + (positions[i] + 18) * line.width / 279));
    });
  });
  assert.ok(alignment.every(error => error < 0.5), 'Digits are centered on the original strokes');
  await page.screenshot({ path: '/tmp/lg-recovery-six-digits.png' });
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth), true);
    const digits = await page.locator('.passcode-entry').boundingBox();
    assert.ok(digits.x >= 0 && digits.x + digits.width <= width);
  }
  await page.setViewportSize({ width: 320, height: 844 });
  await page.screenshot({ path: '/tmp/lg-recovery-code-mobile.png' });
  await page.setViewportSize({ width: 1728, height: 1117 });
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.live-auth')?.dataset.nodeId === '48:3318');
  await phase(page, 'settled');
  assert.equal(await page.getByRole('group', { name: 'Mã xác nhận' }).count(), 0);
  assert.deepEqual(page.requests.at(-1).body, { identifier: 'motion@example.test', code: '123456' });
  await page.screenshot({ path: '/tmp/lg-recovery-new-password.png' });
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill('Motion!1234567');
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('Different!1234567');
  const beforeMismatch = page.requests.length;
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await page.getByText('Mật khẩu xác nhận không khớp.', { exact: true }).waitFor();
  assert.equal(page.requests.length, beforeMismatch);
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('Motion!1234567');
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await phase(page, 'settled');
  await page.getByRole('heading', { name: 'Đổi mật khẩu thành công!', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await phase(page, 'settled');
  await page.getByRole('link', { name: 'Đăng ký', exact: true }).click();
  await phase(page, 'closing');
  await page.goBack(); await phase(page, 'settled');
  assert.equal(await page.getByRole('heading', { name: 'Đăng nhập', exact: true }).count(), 1);
  assert.deepEqual(await geometry(page), { width: 1231, left: 253, opacity: 1, inert: false });
  await page.goForward(); await phase(page, 'settled');
  assert.equal(await page.getByRole('heading', { name: 'Đăng ký', exact: true }).count(), 1);
});

test('profile paper closes and opens; password confirmation and responsive layouts work', async t => {
  const page = await setup(t);
  await page.goto(base + '/account/profile'); await phase(page, 'settled');
  await page.getByRole('link', { name: 'Chỉnh sửa thông tin', exact: true }).click();
  await phase(page, 'closed');
  assert.deepEqual(await geometry(page), { width: 222, left: 753, opacity: 0, inert: true });
  await phase(page, 'settled');
  await page.getByLabel('Họ và tên', { exact: true }).fill('Tên chưa lưu');
  await page.getByRole('link', { name: 'Hủy', exact: true }).click();
  await phase(page, 'closed');
  await phase(page, 'settled');
  await page.getByRole('link', { name: 'Thêm địa chỉ mới', exact: true }).click();
  await phase(page, 'closed'); await phase(page, 'settled');
  await page.getByRole('link', { name: 'Hủy', exact: true }).click();
  await phase(page, 'closed'); await phase(page, 'settled');
  await page.getByRole('link', { name: 'Đổi mật khẩu', exact: true }).click();
  await phase(page, 'settled');
  await page.screenshot({ path: '/tmp/lg-motion-password.png' });
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill('Current!12345');
  await page.getByLabel('Mật khẩu mới (ít nhất 12 ký tự)', { exact: true }).fill('NewPassword!12345');
  await page.getByLabel('Xác nhận mật khẩu mới', { exact: true }).fill('Mismatch!12345');
  const beforeMismatch = page.requests.length;
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await page.getByText('Mật khẩu xác nhận không khớp.', { exact: true }).waitFor();
  assert.equal(page.requests.length, beforeMismatch);
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= innerWidth), true);
    assert.equal(await page.getByLabel('Mật khẩu hiện tại', { exact: true }).inputValue(), 'Current!12345');
    const button = await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).boundingBox();
    assert.ok(button.x >= 0 && button.x + button.width <= width, 'Submit stays inside the viewport');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '/tmp/lg-motion-password-mobile.png' });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await phase(page, 'settled');
  const start = Date.now();
  await page.getByRole('link', { name: 'Quay lại hồ sơ', exact: true }).click();
  await phase(page, 'settled');
  assert.ok(Date.now() - start < 1500, 'Reduced motion skips animation delays');
  await page.getByRole('link', { name: 'Thêm địa chỉ mới', exact: true }).click();
  await phase(page, 'settled');
  await page.getByLabel('Số nhà, tên đường', { exact: true }).fill('123 Kiểm thử');
  await page.goto(base + '/account/password'); await phase(page, 'settled');
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill('Current!12345');
  await page.getByLabel('Mật khẩu mới (ít nhất 12 ký tự)', { exact: true }).fill('NewPassword!12345');
  await page.getByLabel('Xác nhận mật khẩu mới', { exact: true }).fill('NewPassword!12345');
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await page.waitForURL('**/login');
  assert.deepEqual(page.requests.at(-1), { path: '/api/auth/password', body: { currentPassword: 'Current!12345', newPassword: 'NewPassword!12345' } });
});

test('passcode supports typing, deletion, arrows and pasting all six digits', async t => {
  const page = await setup(t);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base + '/account/recovery'); await phase(page, 'settled');
  await page.getByLabel('Email/số điện thoại', { exact: true }).fill('motion@example.test');
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  const first = page.getByLabel('Chữ số 1', { exact: true });
  await first.click(); await page.keyboard.type('123456');
  assert.deepEqual(await page.locator('.passcode-entry input').evaluateAll(inputs => inputs.map(input => input.value)), ['1','2','3','4','5','6']);
  await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace');
  assert.equal(await page.getByLabel('Chữ số 5', { exact: true }).inputValue(), '');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.getByLabel('Chữ số 4', { exact: true }).evaluate(e => e === document.activeElement), true);
  await first.evaluate(input => {
    const clipboard = new DataTransfer(); clipboard.setData('text/plain', '123456');
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: clipboard, bubbles: true, cancelable: true }));
  });
  assert.deepEqual(await page.locator('.passcode-entry input').evaluateAll(inputs => inputs.map(input => input.value)), ['1','2','3','4','5','6']);
});
