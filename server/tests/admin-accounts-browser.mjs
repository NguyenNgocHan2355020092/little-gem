import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const message = 'Xin lỗi, tài khoản của quý khách hiện đã bị vô hiệu hoá.';
let browser;
before(async () => { browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' }); });
after(async () => { await browser?.close(); });
async function setup(t) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  return page;
}

test('admin filters account types and disables/reactivates customers without granting staff access', async t => {
  const page = await setup(t);
  const rows = [
    { id: '1', name: 'Chủ shop Little Gems', email: 'owner@example.test', role: 'owner', active: true },
    { id: '2', name: 'Khách kiểm thử', email: 'customer@example.test', role: 'customer', active: true },
    { id: '3', name: 'Nhân viên kiểm thử', email: 'staff@example.test', role: 'seller', active: true },
    { id: '4', name: 'Khách cũ', email: 'deleted@example.test', role: 'customer', active: false, deletedAt: '2026-01-01' },
  ];
  const changes = [];
  let fail = false;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/api/admin/accounts/') && route.request().method() === 'PATCH') {
      if (fail) return route.fulfill({ status: 500, json: { message: 'Không thể cập nhật tài khoản.' } });
      const action = route.request().postDataJSON().action;
      changes.push(action);
      rows.find(row => path.endsWith('/' + row.id)).active = action === 'unlock';
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: path === '/api/auth/me' ? rows[0] : path === '/api/admin/accounts' ? rows : [] });
  });
  await page.goto(base + '/admin');
  assert.equal(await page.locator('header').getByText('Chủ shop Little Gems').count(), 0);
  await page.locator('header').getByRole('link', { name: 'Quản trị cửa hàng', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Tài khoản', exact: true }).click();
  const table = page.getByRole('table', { name: 'Danh sách tài khoản' });
  await table.getByText('customer@example.test').waitFor();
  const filter = page.getByLabel('Loại tài khoản', { exact: true });
  await filter.selectOption('customer');
  assert.equal(await table.locator('tbody tr').count(), 2);
  assert.equal(await page.getByRole('button', { name: 'Cấp quyền bán hàng' }).count(), 0);
  assert.equal(await table.getByRole('row').filter({ hasText: 'deleted@example.test' }).getByRole('button').count(), 0);
  const customer = table.getByRole('row').filter({ hasText: 'customer@example.test' });
  fail = true;
  await customer.getByRole('button', { name: 'Vô hiệu hoá tài khoản' }).click();
  await page.getByRole('alert').filter({ hasText: 'Không thể cập nhật tài khoản.' }).waitFor();
  assert.equal(rows[1].active, true);
  fail = false;
  await customer.getByRole('button', { name: 'Vô hiệu hoá tài khoản' }).click();
  await customer.getByText('Đã vô hiệu hoá', { exact: true }).waitFor();
  await customer.getByRole('button', { name: 'Kích hoạt lại tài khoản' }).click();
  await customer.getByText('Hoạt động', { exact: true }).waitFor();
  assert.deepEqual(changes, ['lock', 'unlock']);
  assert.equal(rows[1].role, 'customer');
  await filter.selectOption('seller');
  assert.equal(await table.locator('tbody tr').count(), 1);
  await table.getByText('staff@example.test').waitFor();
  await filter.selectOption('owner');
  assert.equal(await table.locator('tbody tr').count(), 1);
  assert.equal(await table.getByRole('button').count(), 0);
  await filter.selectOption('all');
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await filter.isVisible(), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.screenshot({ path: '/tmp/lg-admin-accounts.png', fullPage: true });
});

test('disabled email warns before password and on login; stale hints cannot replace current email', async t => {
  const page = await setup(t);
  let delayed;
  let failHint = false;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/auth/account-status') {
      if (failHint) return route.fulfill({ status: 503, json: { message: 'Unavailable' } });
      const email = route.request().postDataJSON().email;
      if (email === 'slow@example.test') { delayed = route; return; }
      return route.fulfill({ json: { message: email === 'disabled@example.test' ? message : null } });
    }
    if (path === '/api/auth/login') return route.fulfill({ status: 403, json: { message } });
    return route.fulfill({ status: 401, json: { message: 'Vui lòng đăng nhập.' } });
  });
  await page.goto(base + '/login');
  await page.waitForFunction(() => document.querySelector('.account-scene')?.dataset.phase === 'settled');
  const email = page.getByRole('textbox', { name: 'Email', exact: true });
  const password = page.getByLabel('Mật khẩu (ít nhất 12 ký tự)', { exact: true });
  await email.fill('disabled@example.test');
  await email.press('Tab');
  await page.getByRole('alert').filter({ hasText: message }).waitFor();
  assert.equal(await password.inputValue(), '');
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.getByText(message, { exact: true }).isVisible(), true);
  }
  await page.screenshot({ path: '/tmp/lg-disabled-account-login.png', fullPage: true });
  await email.fill('slow@example.test');
  const request = page.waitForRequest('**/auth/account-status');
  await email.press('Tab');
  await request;
  await email.fill('active@example.test');
  const currentResponse = page.waitForResponse(response => response.url().endsWith('/auth/account-status') && response.status() === 200);
  await email.press('Tab');
  await currentResponse;
  await delayed.fulfill({ json: { message } });
  await page.waitForTimeout(150);
  assert.equal(await page.getByText(message, { exact: true }).count(), 0);
  failHint = true;
  await email.fill('disabled@example.test');
  await password.fill('WrongPassword123!');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: message }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/login');
});
