const categories = { necklace: 'Dây chuyền', bracelet: 'Vòng tay', earrings: 'Bông tai Hoa tai', ring: 'Nhẫn', accessory: 'Phụ kiện' };
const elements = { kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ' };
const normalize = value => (value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim().replace(/\s+/g, ' ');

export function matchesProductSearch(product, query) {
  const keyword = normalize(query);
  return Boolean(keyword) && [product.name, categories[product.category], elements[product.elementCode], product.menh?.label]
    .some(value => normalize(value).includes(keyword));
}
