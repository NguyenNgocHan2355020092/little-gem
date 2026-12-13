// Catalog UI contract tests; no writes to the shop database.
import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
const base = process.env.UI_BASE_URL || 'http://127.0.0.1:5180';
const image = '/assets/page2/244-115-imgProductPhotograph.png';
const products = Array.from({ length: 15 }, (_, index) => ({
  id: String(index + 1), slug: `vong-${index + 1}`, name: `Vòng thử ${index + 1}`,
  mainPic: image, cardPic: image, background: image, material: 'Đá tự nhiên',
  category: 'bracelet', elementCode: index === 14 ? 'kim' : 'thuy',
  collections: index === 14 ? ['justArrived'] : ['bestSelling'],
  salePrice: 150000, originalPrice: 200000, currency: 'VND', stockQuantity: index === 14 ? 0 : 3,
  menh: { label: index === 14 ? 'jīn' : 'shuǐ', color: '#4360ab' },
  story: [{ heading: 'Chất liệu và chế tác', body: 'Vòng đá được chế tác thủ công.' }], detailPictures: [image],
}));
let browser;
before(async () => {
  browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
});
after(async () => { await browser?.close(); });
async function setup(t) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  const state = { failList: false, failDetail: false, delay: 0, queries: [], longDetail: false, empty: false };
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    let status = 200, data;
    if (url.pathname === '/api/products') {
      state.queries.push(url.searchParams);
      if (state.delay) await new Promise(resolve => setTimeout(resolve, state.delay));
      status = state.failList ? 503 : 200;
      data = state.failList ? { message: 'Service unavailable' } : (state.empty ? [] : state.products ?? products).filter(product =>
        (!url.searchParams.get('category') || product.category === url.searchParams.get('category')) &&
        (!url.searchParams.get('collection') || product.collections.includes(url.searchParams.get('collection'))) &&
        (!url.searchParams.get('element') || product.elementCode === url.searchParams.get('element')));
    } else if (url.pathname.startsWith('/api/products/')) {
      data = (state.products ?? products).find(product => url.pathname === '/api/products/' + product.slug);
      if (data && state.longDetail) data = { ...data, name: 'Vòng tay đá tự nhiên chế tác thủ công '.repeat(5), material: 'Đá tự nhiên '.repeat(20) };
      status = state.failDetail ? 503 : data ? 200 : 404;
      if (status !== 200) data = { message: 'Unavailable' };
    } else { status = 401; data = { message: 'Vui lòng đăng nhập.' }; }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
  });
  return { page, state };
}
test('all five element dots use the palette even when legacy colors are transparent', async t => {
  const { page, state } = await setup(t);
  const palette = [
    ['kim', 'Kim', 'rgb(254, 246, 228)'], ['moc', 'Mộc', 'rgb(96, 143, 89)'],
    ['thuy', 'Thủy', 'rgb(67, 96, 171)'], ['hoa', 'Hỏa', 'rgb(160, 48, 48)'],
    ['tho', 'Thổ', 'rgb(137, 97, 51)'],
  ];
  state.products = palette.map(([elementCode, label], i) => ({
    ...products[i], elementCode, menh: { label, color: 'transparent' },
    material: i === 1 ? 'Ngọc Hoà điền và gỗ trầm hương' : 'Đá thạch anh',
  }));
  await page.goto(base + '/collections/bracelet');
  const cards = page.locator('.page2-product-card');
  await cards.nth(4).waitFor();
  const colors = await cards.locator('.fg-cd40c7ac98').evaluateAll(dots => dots.map(dot => getComputedStyle(dot).backgroundColor));
  assert.deepEqual(colors, palette.map(row => row[2]));
  await page.getByRole('button', { name: 'Mở tìm kiếm' }).click();
  const search = page.getByLabel('Từ khóa tìm kiếm');
  await search.fill('gỗ');
  await search.press('Enter');
  await page.locator('.page2-search-results .page2-product-card').waitFor();
  assert.equal(await cards.count(), 1);
  await cards.getByText('Vòng thử 2').click();
  const dot = page.locator('.page2-product-summary .fg-4f1a5a236f');
  assert.equal(await dot.evaluate(el => getComputedStyle(el).backgroundColor), palette[1][2]);
});
test('list pagination, element filtering, URL restore and category switching', async t => {
  const { page, state } = await setup(t);
  await page.goto(base + '/collections/bracelet');
  await page.locator('.page2-product-card').first().waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 12);
  await page.getByRole('button', { name: 'Xem thêm', exact: true }).click();
  assert.equal(await page.locator('.page2-product-card').count(), 15);
  await page.getByLabel('Mệnh', { exact: true }).selectOption('kim');
  await page.waitForURL('**/collections/bracelet?element=kim');
  await page.getByRole('link', { name: 'Vòng thử 15', exact: true }).first().waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 1);
  assert.equal(state.queries.at(-1).get('element'), 'kim');
  await page.reload();
  await page.locator('.page2-product-card').first().waitFor();
  assert.equal(await page.getByLabel('Mệnh', { exact: true }).inputValue(), 'kim');
  await page.getByLabel('Mệnh', { exact: true }).selectOption('');
  await page.locator('.page2-product-card').nth(11).waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 12);
  await page.getByRole('button', { name: 'Vòng tay', exact: true }).click();
  await page.getByRole('option', { name: 'Dây chuyền', exact: true }).click();
  await page.getByText('Không có sản phẩm phù hợp với bộ lọc.').waitFor();
  assert.equal(state.queries.at(-1).get('category'), 'necklace');
});
test('collection filter can combine with element and browser back restores it', async t => {
  const { page } = await setup(t);
  await page.goto(base + '/collections/featured?collection=justArrived&element=kim');
  await page.getByRole('link', { name: 'Vòng thử 15', exact: true }).first().waitFor();
  assert.equal(await page.locator('.page2-product-card').count(), 1);
  await page.getByLabel('Mệnh', { exact: true }).selectOption('thuy');
  await page.getByText('Không có sản phẩm phù hợp với bộ lọc.').waitFor();
  await page.goBack();
  await page.getByRole('link', { name: 'Vòng thử 15', exact: true }).first().waitFor();
  assert.equal(await page.getByLabel('Mệnh', { exact: true }).inputValue(), 'kim');
});
test('list shows loading and recoverable failure', async t => {
  const { page, state } = await setup(t);
  state.delay = 700; state.failList = true;
  await page.goto(base + '/collections/bracelet');
  await page.getByText('Đang tải sản phẩm…', { exact: true }).waitFor();
  await page.getByText('Không thể tải sản phẩm. Vui lòng thử lại.').waitFor();
  state.failList = false; state.delay = 0;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page.locator('.page2-product-card').first().waitFor();
});
test('detail includes stock, content, gallery and real mini list without env override', async t => {
  const { page } = await setup(t);
  await page.goto(base + '/collections/bracelet');
  await page.getByRole('link', { name: 'Vòng thử 1', exact: true }).first().click();
  await page.getByText('Còn 3 sản phẩm', { exact: true }).waitFor();
  assert.match(await page.locator('.page2-product-summary').innerText(), /Đá tự nhiên/);
  assert.match(await page.locator('.page2-product-summary').innerText(), /150\.000/);
  await page.getByText('Vòng đá được chế tác thủ công.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Xem ảnh sản phẩm 1 toàn màn hình' }).click();
  assert.equal(await page.getByRole('dialog').isVisible(), true);
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Mở danh sách sản phẩm' }).click();
  await page.getByRole('button', { name: 'Vòng thử 2', exact: true }).hover();
  await page.mouse.wheel(0, 1400);
  // Different element, same category. The last suggestion is still reachable.
  await page.getByRole('button', { name: 'Vòng thử 15', exact: true }).click();
  await page.waitForURL('**/products/vong-15');
  await page.getByText('Hết hàng', { exact: true }).first().waitFor();
  assert.equal(await page.getByRole('button', { name: 'Hết hàng', exact: true }).isDisabled(), true);
  await page.screenshot({ path: '/tmp/little-gem-catalog-detail.png', fullPage: true });
});
test('mini suggestions load once on demand, retry and match two material words without an element', async t => {
  const { page, state } = await setup(t);
  state.products = [
    { ...products[0], elementCode: undefined, menh: { label: '', color: 'transparent' }, material: 'Đá aquamarine và vàng' },
    { ...products[1], category: 'earrings', material: 'Đá aquamarine và ngọc trai' },
    { ...products[2], category: 'necklace', material: 'Đá và bạc' },
  ];
  state.failList = true;
  await page.goto(base + '/products/vong-1');
  const open = page.getByRole('button', { name: 'Mở danh sách sản phẩm' });
  await open.waitFor();
  assert.equal(state.queries.length, 0);
  await open.click();
  const panel = page.getByRole('complementary', { name: 'Danh sách sản phẩm thu gọn' });
  await panel.getByRole('alert').waitFor();
  state.failList = false;
  await panel.getByRole('button', { name: 'Thử lại' }).click();
  const suggestion = panel.getByRole('button', { name: 'Vòng thử 2', exact: true });
  await suggestion.waitFor();
  assert.equal(await panel.locator('.page2-mini-product').count(), 1);
  await panel.getByRole('button', { name: 'Đóng danh sách sản phẩm' }).click();
  await open.click();
  await suggestion.waitFor();
  assert.equal(state.queries.length, 2);
  await panel.getByRole('button', { name: 'Xem ở phần chính' }).click();
  await page.getByRole('heading', { name: 'Sản phẩm liên quan đến “Vòng thử 1”' }).waitFor();
  assert.equal(await page.locator('.page2-product-card').getAttribute('data-product-id'), '2');
});
test('detail distinguishes server failure from 404 and can retry', async t => {
  const { page, state } = await setup(t);
  state.failDetail = true;
  await page.goto(base + '/products/vong-1');
  await page.getByText('Không thể tải sản phẩm. Vui lòng thử lại.').waitFor();
  state.failDetail = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page.getByText('Còn 3 sản phẩm', { exact: true }).waitFor();
  await page.goto(base + '/products/khong-ton-tai');
  await page.getByText('Không tìm thấy sản phẩm.', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Về trang chủ', exact: true }).click();
  await page.waitForURL(base + '/');
});
test('malformed product address does not crash the app', async t => {
  const { page } = await setup(t);
  await page.goto(base + '/');
  await page.evaluate(() => { history.pushState({}, '', '/products/%E0%A4%A'); window.dispatchEvent(new PopStateEvent('popstate')); });
  await page.getByText('Không tìm thấy sản phẩm.', { exact: true }).waitFor();
});
test('home empty and failure states are visible and retryable', async t => {
  const { page, state } = await setup(t);
  state.failList = true;
  await page.goto(base + '/');
  await page.getByText('Không thể tải sản phẩm. Vui lòng thử lại.').waitFor();
  state.failList = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page.locator('.page2-product-card').first().waitFor();
});

test('long product text and VND prices remain visible without overlapping', async t => {
  const { page, state } = await setup(t);
  state.longDetail = true;
  await page.goto(base + '/products/vong-1');
  await page.getByRole('heading', { level: 1 }).waitFor();
  const name = await page.getByRole('heading', { level: 1 }).boundingBox();
  const material = await page.locator('.page2-product-summary > .fg-a72c22e597').boundingBox();
  const price = await page.locator('.fg-b7125f716d').boundingBox();
  const original = await page.locator('.fg-72a25f5bed').boundingBox();
  const cartIcon = await page.locator('.page2-purchase .fg-28673a89db').boundingBox();
  const cartLabel = await page.locator('.page2-purchase .fg-010f54d473').boundingBox();
  assert(cartIcon.x + cartIcon.width <= cartLabel.x, 'cart label must not overlap its icon');
  assert(name.x + name.width <= 1440, 'name must fit viewport');
  assert(name.y + name.height <= material.y, 'name must not overlap material');
  assert(price.x + price.width <= original.x || price.y + price.height <= original.y, 'VND prices must not overlap');
  await page.screenshot({ path: '/tmp/little-gem-catalog-long-detail.png', fullPage: true });
});

test('home explains empty collections', async t => {
  const { page, state } = await setup(t);
  state.empty = true;
  await page.goto(base + '/');
  await page.getByText('Chưa có sản phẩm trong bộ sưu tập này.').waitFor();
});
