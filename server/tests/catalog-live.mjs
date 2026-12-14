// Explicit, read-only verification of the running shop API. No writes or credentials.
import assert from 'node:assert/strict';
const base = process.env.API_BASE_URL || 'http://127.0.0.1:3000/api';
async function get(path, status = 200) {
  const response = await fetch(base + path);
  assert.equal(response.status, status, path);
  return response.json();
}
const products = await get('/products');
assert(Array.isArray(products));
assert(products.length > 0, 'Need at least one public product to verify detail and matching filters');
const ids = rows => rows.map(row => row.id).sort();
let checked = 0;
for (const category of ['', 'necklace', 'bracelet', 'earrings']) {
  for (const collection of ['', 'bestSelling', 'justArrived']) {
    for (const element of ['', 'kim', 'moc', 'thuy', 'hoa', 'tho']) {
      const query = new URLSearchParams();
      if (category) query.set('category', category);
      if (collection) query.set('collection', collection);
      if (element) query.set('element', element);
      const rows = await get('/products?' + query);
      const expected = products.filter(p => (!category || p.category === category) &&
        (!collection || p.collections.includes(collection)) && (!element || p.elementCode === element));
      assert.deepEqual(ids(rows), ids(expected), query.toString());
      checked++;
    }
  }
}
for (const product of products) {
  const detail = await get('/products/' + encodeURIComponent(product.slug));
  for (const key of ['id', 'name', 'material', 'salePrice', 'stockQuantity', 'mainPic', 'background', 'story', 'detailPictures']) {
    assert.notEqual(detail[key], undefined, key);
    assert.deepEqual(detail[key], product[key], key);
  }
  assert.equal(detail.currency, 'VND');
  assert(Number.isInteger(detail.stockQuantity) && detail.stockQuantity >= 0);
}
for (const query of ['element=invalid', 'element=kim&element=thuy', 'category=invalid', 'collection=invalid']) {
  await get('/products?' + query, 400);
}
await get('/products/missing-catalog-test-' + crypto.randomUUID(), 404);
console.log(`PASS: ${checked} filter combinations, ${products.length} product details, invalid filters and 404 (read-only live API).`);
