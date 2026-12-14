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
  const state = { failList: false, failDetail: false, delay: 0, queries: [], longDetail: false, empty: false,
    viewer: 'guest', reviews: [], submitted: [], failReviews: false, failSubmit: false };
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
    } else if (url.pathname.endsWith('/reviews')) {
      if (route.request().method() === 'POST') {
        const input = route.request().postDataJSON();
        state.submitted.push(input);
        if (state.failSubmit) return route.fulfill({ status: 503, json: { message: 'Gửi chưa thành công.' } });
        state.reviews.unshift({ ...input, id: '50', author: 'T***', createdAt: '2026-12-14T12:00:00Z' });
        state.viewer = 'reviewed';
        return route.fulfill({ status: 201, json: { saved: true } });
      }
      if (state.failReviews) return route.fulfill({ status: 503, json: { message: 'Không thể tải' } });
      const before = url.searchParams.get('before');
      const items = state.reviews.filter(r => !before || Number(r.id) < Number(before));
      const total = state.reviews.length;
      data = { viewer: state.viewer, samples: state.samples, reviewerId: state.viewer === 'eligible' ? '42' : undefined,
        total, average: total ? state.reviews.reduce((sum, r) => sum + r.rating, 0) / total : null,
        items: items.slice(0, 5), nextBefore: items.length > 5 ? items[4].id : null };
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
test('verified reviews follow the gallery, drag horizontally and open all older reviews', async t => {
  const { page, state } = await setup(t);
  state.reviews = Array.from({ length: 11 }, (_, index) => ({
    id: String(11 - index), rating: index === 1 ? 4 : 5, author: 'N*** H***',
    comment: index === 1 ? null : index === 0 ? 'Vòng vừa tay, sắc đá đẹp dưới ánh sáng tự nhiên.' : 'Nhận xét ' + (11 - index),
    createdAt: '2026-12-12T12:00:00Z',
  }));
  await page.goto(base + '/products/vong-1#reviews');
  const section = page.locator('#reviews');
  const strip = section.getByRole('region', { name: 'Đánh giá mới nhất' });
  await strip.getByRole('article').nth(4).waitFor();
  assert.equal(await strip.getByRole('article').count(), 5);
  assert.equal(await strip.getByRole('img', { name: '4 trên 5 sao' }).count(), 1);
  assert.equal(await section.getByRole('button', { name: 'Viết đánh giá' }).count(), 0);
  assert.equal(await section.getByText('Nhận xét 6', { exact: true }).count(), 0);
  await section.scrollIntoViewIfNeeded();
  const gallery = await page.locator('.page2-gallery').boundingBox();
  const box = await section.boundingBox();
  const footer = await page.locator('.store-footer').boundingBox();
  assert.ok(box.y >= gallery.y + gallery.height - 1 && box.y + box.height <= footer.y + 1);
  if (process.env.REVIEW_SHOTS) await section.screenshot({ path: '/tmp/lg-review-strip.png' });
  const area = await strip.boundingBox();
  await page.mouse.move(area.x + 420, area.y + 40);
  await page.mouse.down();
  await page.mouse.move(area.x + 100, area.y + 40, { steps: 12 });
  await page.mouse.up();
  assert.ok(await strip.evaluate(el => el.scrollLeft > 240));
  await strip.press('Home');
  assert.equal(await strip.evaluate(el => el.scrollLeft), 0);
  await section.getByRole('button', { name: 'Đánh giá tiếp theo' }).click();
  await page.waitForFunction(() => document.querySelector('.review-strip').scrollLeft > 100);
  await section.getByRole('button', { name: /Xem thêm/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText('Nhận xét 6', { exact: true }).waitFor({state:'attached'});
  await dialog.getByRole('article').last().scrollIntoViewIfNeeded();
  await dialog.getByText('Nhận xét 1', { exact: true }).waitFor({state:'attached'});
  assert.equal(await dialog.getByRole('article').count(), 11);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  await page.setViewportSize({ width: 390, height: 844 });
  await strip.press('End');
  assert.ok(await strip.evaluate(el => el.scrollWidth > el.clientWidth && el.scrollLeft > 0));
  assert.ok(await section.evaluate(el => el.getBoundingClientRect().right <= window.innerWidth));
  if (process.env.REVIEW_SHOTS) await section.screenshot({ path: '/tmp/lg-review-mobile.png' });
});
test('sample cards are labeled separately and do not replace verified ratings or the buyer form', async t => {
  const { page, state } = await setup(t);
  const createdAt = '2026-12-14T12:00:00Z';
  state.viewer = 'eligible';
  state.samples = [{ id: 'sample-0', rating: 1, sample: true, comment: 'Hơi rộng.', createdAt }];
  state.reviews = [{ id: '3', author: 'N***', rating: 5, comment: 'Rất vừa.', createdAt }];
  await page.goto(base + '/products/vong-1#reviews');
  const section = page.locator('#reviews');
  const sample = section.getByRole('region', { name: 'Đánh giá mẫu' });
  await sample.getByText('Hơi rộng.').waitFor();
  assert.equal(await sample.getByText('Đã mua hàng').count(), 0);
  await section.getByText('5,0/5', { exact: true }).waitFor();
  await section.getByText('1,0/5', { exact: true }).waitFor();
  await section.getByRole('button', { name: 'Viết đánh giá' }).waitFor();
});
test('only eligible viewers can write, selecting stars is required and comments are optional', async t => {
  const { page, state } = await setup(t);
  state.failReviews = true;
  await page.goto(base + '/products/vong-1');
  const section = page.locator('#reviews');
  await section.getByRole('alert').waitFor();
  state.failReviews = false;
  state.viewer = 'ineligible';
  await section.getByRole('button', { name: 'Thử lại' }).click();
  await section.getByText('Bạn có thể đánh giá sau khi nhận hàng.').waitFor();
  assert.equal(await section.getByRole('button', { name: 'Viết đánh giá' }).count(), 0);
  state.viewer = 'eligible';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await section.getByRole('button', { name: 'Viết đánh giá' }).click();
  const dialog = page.getByRole('dialog');
  const submit = dialog.getByRole('button', { name: 'Gửi đánh giá' });
  assert.equal(await submit.isDisabled(), true);
  await dialog.getByRole('radio', { name: '4 sao' }).check();
  if (process.env.REVIEW_SHOTS) await dialog.screenshot({ path: '/tmp/lg-review-form.png' });
  await submit.click();
  await section.getByText('Cảm ơn bạn đã đánh giá sản phẩm!').waitFor();
  assert.deepEqual(state.submitted, [{ rating: 4, customerId: '42' }]);
  assert.equal(await section.getByRole('button', { name: /Xem thêm|Viết đánh giá/ }).count(), 0);
  assert.equal(await section.getByRole('img', { name: '4 trên 5 sao' }).count(), 1);
});
test('review form preserves text after failed submission and renders plain text on success', async t => {
  const { page, state } = await setup(t);
  state.viewer = 'eligible';
  state.failSubmit = true;
  await page.goto(base + '/products/vong-1');
  await page.getByRole('button', { name: 'Viết đánh giá' }).click();
  await page.getByRole('radio', { name: '5 sao' }).check();
  const comment = page.getByLabel('Bình luận', { exact: false });
  await comment.fill('  Rất ưng ý <b>đẹp</b>  ');
  const submit = page.getByRole('button', { name: 'Gửi đánh giá' });
  await submit.click();
  await page.getByText('Gửi chưa thành công.').waitFor();
  assert.equal(await comment.inputValue(), '  Rất ưng ý <b>đẹp</b>  ');
  state.failSubmit = false;
  await submit.click();
  await page.locator('#reviews').getByText('Rất ưng ý <b>đẹp</b>', { exact: true }).waitFor();
  assert.equal(state.submitted[1].comment, 'Rất ưng ý <b>đẹp</b>');
});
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
