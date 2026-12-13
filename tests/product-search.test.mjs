import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesProductSearch } from '../src/page2/product-search.mjs';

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
