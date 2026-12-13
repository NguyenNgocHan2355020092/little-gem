import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesProductSearch, relatedProducts } from '../src/page2/product-search.mjs';

test('search matches Vietnamese names, categories and elements independently', () => {
  const products = [
    { name: 'Trường Thanh', category: 'bracelet', elementCode: 'moc' },
    { name: 'Thanh Minh', category: 'necklace', elementCode: 'thuy' },
    { name: 'Liễu Thanh Ca', category: 'earrings', elementCode: 'kim' },
    { name: 'Thuỷ Mặc', category: 'bracelet', elementCode: 'tho' },
    { name: 'Thanh Thuỷ', category: 'necklace', menh: { label: 'Mệnh Thủy' } },
  ];
  const find = query => products.filter(p => matchesProductSearch(p, query)).map(p => p.name);
  assert.deepEqual(find('Thanh'), ['Trường Thanh', 'Thanh Minh', 'Liễu Thanh Ca', 'Thanh Thuỷ']);
  assert.deepEqual(find('thuỷ'), ['Thanh Minh', 'Thuỷ Mặc', 'Thanh Thuỷ']);
  assert.deepEqual(find(' THUY '), find('thuỷ'));
  assert.deepEqual(find('vòng   tay'), ['Trường Thanh', 'Thuỷ Mặc']);
  assert.deepEqual(find('day chuyen'), ['Thanh Minh', 'Thanh Thuỷ']);
  assert.deepEqual(find('không tồn tại'), []);
  assert.deepEqual(find('  '), []);
});

test('search includes partial material names and mixed materials, with or without accents', () => {
  const materials = [
    'Gỗ đàn hương', 'Ngọc Hoà điền và gỗ trầm hương', 'Gỗ kim tơ nam mộc',
    'Lam ngọc', 'Ngọc trai', 'Đá mã não', 'Đá thạch anh', 'Vàng',
  ];
  const find = query => materials.filter(material => matchesProductSearch({ name: 'Vòng', material }, query));
  assert.deepEqual(find('gỗ'), materials.slice(0, 3));
  assert.deepEqual(find('GO'), find('gỗ'));
  assert.deepEqual(find('ngọc'), [materials[1], materials[3], materials[4]]);
  assert.deepEqual(find('  NGOC   HOA DIEN '), [materials[1]]);
  assert.deepEqual(find('đá'), materials.slice(5, 7));
  assert.deepEqual(find('da thach anh'), [materials[6]]);
  assert.equal(matchesProductSearch({ name: 'Lam Ngọc', category: 'necklace' }, 'đá'), false);
  assert.equal(matchesProductSearch({ name: 'Lam Ngọc', category: 'necklace' }, 'gỗ'), false);
  assert.equal(matchesProductSearch({ material: 'Bạc,đá/gỗ' }, 'go'), true);
});

test('recommendations accept each criterion independently and omit the current product', () => {
  const source = { id: 'current', category: 'bracelet', elementCode: 'moc', material: 'Ngọc trai và gỗ hương' };
  const products = [
    { ...source },
    { id: 'category', category: 'bracelet', elementCode: 'hoa', material: 'Ruby' },
    { id: 'element', category: 'necklace', elementCode: 'moc', material: 'Bạc' },
    { id: 'material', category: 'earrings', elementCode: 'kim', material: 'Ngọc hoà điền và gỗ mộc' },
    { id: 'unrelated', category: 'necklace', elementCode: 'tho', material: 'Ngọc và vàng' },
    { ...source, id: 'all' },
  ];
  assert.deepEqual(relatedProducts(products, source).map(p => p.id), ['category', 'element', 'material', 'all']);
});

test('material matches require two distinct whole keywords, ignoring connectors, case and accents', () => {
  const source = { id: '1', category: 'bracelet', elementCode: 'thuy', material: 'Đá aquamarine và vàng' };
  const materials = [
    'Đá aquamarine và ngọc trai', 'AQUAMARINE / DA', 'Đá và bạc', 'Đá đá', 'Đá aquamarines', 'Vàng với ngọc', '',
  ];
  const products = materials.map((material, i) => ({ id: String(i + 2), category: 'earrings', elementCode: 'kim', material }));
  assert.deepEqual(relatedProducts(products, source).map(p => p.material), materials.slice(0, 2));
});

test('missing elements do not match each other or prevent material and category suggestions', () => {
  const source = { id: '1', category: 'necklace', material: 'Ngọc trai' };
  const products = [
    { id: '2', category: 'bracelet', material: 'Gỗ' },
    { id: '3', category: 'earrings', material: 'Ngọc trai' },
    { id: '4', category: 'necklace' },
  ];
  assert.deepEqual(relatedProducts(products, source).map(p => p.id), ['3', '4']);
  const water = { id: '5', elementCode: 'thuy' };
  assert.deepEqual(relatedProducts([water], { id: '6', menh: { label: 'Mệnh Thuỷ' } }), [water]);
  const unknown = { label: 'Chưa xác định' };
  assert.deepEqual(relatedProducts([{ id: '7', menh: unknown }], { id: '8', menh: unknown }), []);
  assert.deepEqual(relatedProducts(products, undefined), []);
});
