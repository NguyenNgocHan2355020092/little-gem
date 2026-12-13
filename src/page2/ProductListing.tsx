import { useEffect, useState, type ReactNode } from 'react';
import { Footer, Header } from './Chrome';
import { ProductCard } from './ProductCard';
import { useProducts } from './useProducts';
import { elementOptions, type ProductCategory, type ProductCollection } from './product-data';
import { matchesProductSearch, relatedProducts } from './product-search.mjs';
import { navigate } from './navigation';

export function ProductListing({ category, collection, search, relatedTo, children, allowDetail = false, nodeId }: {
  category?: ProductCategory; collection?: ProductCollection; search?: string; relatedTo?: string;
  children?: ReactNode; allowDetail?: boolean; nodeId: string;
}) {
  const params = new URLSearchParams(window.location.search);
  const element = elementOptions.find(option => option.value === params.get('element'))?.value;
  const isRelated = relatedTo !== undefined;
  // Keep the source available when the visitor filters suggestions by a different element.
  const { products: results, loading, error, retry } = useProducts(isRelated ? {} : { category, collection, element });
  const source = isRelated ? results.find(product => product.slug === relatedTo) : undefined;
  const products = isRelated
    ? relatedProducts(results, source, element)
    : results.filter(product => product.id !== params.get('exclude') && (search === undefined || matchesProductSearch(product, search)));
  const [limit, setLimit] = useState(12);
  useEffect(() => setLimit(12), [category, collection, element, search, relatedTo]);
  return <div className={`page2-listing${search !== undefined || isRelated ? " page2-search-results" : ""}`} data-node-id={nodeId}>
    <Header className="fg-24ecc3c564" />
    {children}
    {search !== undefined && <h1 className="page2-search-title">{search ? `Kết quả tìm kiếm cho “${search}”` : "Tìm kiếm sản phẩm"}</h1>}
    {isRelated && <h1 className="page2-search-title">{source ? `Sản phẩm liên quan đến “${source.name}”` : "Sản phẩm liên quan"}</h1>}
    <div className="page2-filter-bar">
      <label htmlFor="catalog-element">Mệnh</label><select id="catalog-element" value={element || ''} onChange={event => {
        if (event.target.value) params.set('element', event.target.value);
        else params.delete('element');
        navigate(window.location.pathname + (params.size ? '?' + params : ''));
      }}>
        <option value="">Tất cả</option>
        {elementOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {!loading && !error && <span role="status">{products.length} sản phẩm</span>}
    </div>
    <div className="page2-product-grid" aria-label="Sản phẩm" aria-busy={loading}>
      {loading && <p role="status">Đang tải sản phẩm…</p>}
      {error ? <div role="alert">Không thể tải sản phẩm. Vui lòng thử lại.<button className="page2-retry" onClick={retry}>Thử lại</button></div> : products.slice(0, limit).map(product =>
        <ProductCard key={product.id} product={product} allowDetail={allowDetail || Boolean(import.meta.env.VITE_PRODUCTS_API_BASE_URL)} />)}
      {!loading && !error && !products.length && <p role="status">{search !== undefined ? (search ? "Không tìm thấy sản phẩm phù hợp. Hãy thử tên sản phẩm, chất liệu, phân loại hoặc mệnh khác." : "Nhập từ khóa vào ô tìm kiếm để tìm sản phẩm.") : "Không có sản phẩm phù hợp với bộ lọc."}</p>}
    </div>
    {!loading && !error && limit < products.length && <button className="page2-grid-more" onClick={() => setLimit(value => value + 12)}>Xem thêm</button>}
    <Footer className="fg-525658a635" />
  </div>;
}
