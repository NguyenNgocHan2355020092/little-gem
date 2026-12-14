const categories = { necklace: 'Dây chuyền', bracelet: 'Vòng tay', earrings: 'Bông tai Hoa tai', ring: 'Nhẫn', accessory: 'Phụ kiện' };
const elements = { kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ' };
const normalize = value => (value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim().replace(/\s+/g, ' ');

export function matchesProductSearch(product, query) {
  const keyword = normalize(query);
  if (!keyword) return false;
  const fields = [product.name, product.material, categories[product.category], elements[product.elementCode], product.menh?.label];
  return fields.some(value => {
    const text = normalize(value);
    // Accent folding alone would match "gỗ" in "ngọc" and "đá" in "dây chuyền".
    if (keyword === 'go' || keyword === 'da') return text.split(/[^a-z0-9]+/).includes(keyword);
    return text.includes(keyword);
  });
}

const connectors = new Set(['va', 'voi', 'hoac', 'cung', 'kem', 'and']);

function materialKeywords(material) {
  const words = normalize(material).replace(/\bket hop\b/g, ' ').match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.filter(word => !connectors.has(word)));
}

function elementOf(product) {
  const code = product.elementCode || normalize(product.menh?.label).replace(/^menh /, '');
  return Object.hasOwn(elements, code) ? code : undefined;
}

export function relatedProducts(products, source, elementFilter) {
  if (!source) return [];
  const element = elementOf(source);
  const keywords = materialKeywords(source.material);
  return products.filter(item => {
    if (item.id === source.id) return false;
    if (elementFilter && elementOf(item) !== elementFilter) return false;
    if (source.category && item.category === source.category) return true;
    if (element && elementOf(item) === element) return true;
    if (keywords.size < 2) return false;
    let shared = 0;
    for (const word of materialKeywords(item.material)) {
      if (keywords.has(word)) shared++;
      if (shared === 2) return true;
    }
    return false;
  });
}
