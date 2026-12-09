import { useEffect, useState, type ReactNode } from 'react';
import { Footer, Header } from './Chrome';
import { ProductCard } from './ProductCard';
import { useProducts } from './useProducts';
import type { ProductCategory, ProductCollection } from './product-data';

export function ProductListing({ category, collection, children, allowDetail = false, nodeId }: {
  category?: ProductCategory; collection?: ProductCollection; children: ReactNode; allowDetail?: boolean; nodeId: string;
}) {
  const { products, loading, error, retry } = useProducts({ category, collection });
  const [limit, setLimit] = useState(12);
  useEffect(() => setLimit(12), [category, collection]);
  return <div className="page2-listing" data-node-id={nodeId}>
    <Header className="fg-24ecc3c564" />
    {children}
    <div className="page2-product-grid" aria-label="Products" aria-busy={loading}>
      {loading && <p role="status">Đang tải sản phẩm…</p>}
      {error ? <div role="alert"><p>{error}</p><button onClick={retry}>Thử lại</button></div> : products.slice(0, limit).map(product =>
        <ProductCard key={product.id} product={product} allowDetail={allowDetail || Boolean(import.meta.env.VITE_PRODUCTS_API_BASE_URL)} />)}
      {!loading && !error && !products.length && <p role="status">Chưa có sản phẩm đang bán trong nhóm này.</p>}
    </div>
    <button className="page2-grid-more" disabled={limit >= products.length} onClick={() => setLimit(value => value + 12)}>Show more</button>
    <Footer className="fg-525658a635" />
  </div>;
}
