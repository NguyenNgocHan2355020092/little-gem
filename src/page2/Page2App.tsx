import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { MotionConfig } from 'motion/react';
import Home from './Home';
import { ProductListing } from './ProductListing';
import ProductList1 from './ProductList1';
import ProductList2 from './ProductList2';
import ProductDetail from './ProductDetail';
import { navigate } from './navigation';
import { productRepository, type Product, type ProductCategory } from './product-data';
import './figma.css';
import './page2.css';

function currentLocation() { return window.location.pathname + window.location.search; }

export function Page2App() {
  const [location, setLocation] = useState(currentLocation);
  const [width, setWidth] = useState(document.documentElement.clientWidth);
  const [detail, setDetail] = useState<{ path: string; product: Product | null; loading: boolean; error: boolean }>({ path: '', product: null, loading: true, error: false });
  const [attempt, setAttempt] = useState(0);
  const { product, loading, error } = detail;
  const artboard = useRef<HTMLDivElement>(null);
  const [artHeight, setArtHeight] = useState(2363);
  const path = location.split('?')[0];
  const params = new URLSearchParams(location.split('?')[1]);
  const collection = params.get('collection') === 'justArrived' ? 'justArrived' : 'bestSelling';
  const category = path.split('/')[2] as ProductCategory;
  const isCategory = path.startsWith('/collections/') && path !== '/collections/featured';
  const isFeatured = path === '/collections/featured';
  const isDetail = path.startsWith('/products/');
  const scale = Math.min(1, width / 1728);

  useEffect(() => {
    const onPop = () => setLocation(currentLocation());
    const onResize = () => setWidth(document.documentElement.clientWidth);
    window.addEventListener('popstate', onPop);
    window.addEventListener('resize', onResize);
    document.body.classList.add('page2-body');
    onResize();
    const viewportObserver = new ResizeObserver(onResize);
    viewportObserver.observe(document.documentElement);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('resize', onResize);
      document.body.classList.remove('page2-body');
      viewportObserver.disconnect();
    };
  }, []);

  // The fixed header is portalled outside the artboard. Share its exact scale
  // even in browsers without CSS division of two lengths.
  useLayoutEffect(() => {
    document.body.style.setProperty('--page2-scale', String(scale));
    return () => { document.body.style.removeProperty('--page2-scale'); };
  }, [scale]);

  useLayoutEffect(() => {
    const element = artboard.current!;
    // Measure natural layout, including an expanded story and any API-driven rows.
    // The outer spacer follows at every scale; no hard-coded detail page height.
    const observer = new ResizeObserver(() => setArtHeight(element.offsetHeight));
    observer.observe(element);
    setArtHeight(element.offsetHeight);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isDetail) return;
    let active = true;
    setDetail({ path, product: null, loading: true, error: false });
    // Public slugs use ASCII letters, digits and hyphens. Invalid URLs are not API failures.
    let slug = '';
    try { slug = decodeURIComponent(path.slice('/products/'.length)); } catch {}
    if (!/^[a-z0-9-]{1,160}$/.test(slug)) {
      setDetail({ path, product: null, loading: false, error: false });
      return;
    }
    productRepository.getBySlug(slug)
      .then(product => { if (active) setDetail({ path, product, loading: false, error: false }); })
      .catch(() => { if (active) setDetail({ path, product: null, loading: false, error: true }); });
    return () => { active = false; };
  }, [path, isDetail, attempt]);

  function chromeClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (target.closest('[data-name="loginbutton"]')) window.location.assign('/account');
    if (target.closest('[data-name="little gems"]')) navigate('/');
  }

  return <MotionConfig reducedMotion="user">
    <main className="page2-viewport" onClick={chromeClick}>
      <div className="page2-scaled" style={{ width: 1728 * scale, height: artHeight * scale }}>
        <div ref={artboard} className="page2-artboard" style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          {isDetail ? (loading || detail.path !== path ? <div className="page2-message" role="status">Đang tải sản phẩm…</div>
            : error ? <div className="page2-message" role="alert">Không thể tải sản phẩm. Vui lòng thử lại.
                <button className="page2-retry" onClick={() => setAttempt(value => value + 1)}>Thử lại</button>
                <a href="/">Về trang chủ</a></div>
              : product ? <ProductDetail key={product.id} product={product} scale={scale} />
                : <div className="page2-message" role="status"><p>Không tìm thấy sản phẩm.</p><a href="/">Về trang chủ</a></div>)
            : path === "/search" ? <ProductListing search={params.get("q")?.trim() || ""} allowDetail nodeId="search-results" />
            : path === "/recommendations" ? <ProductListing relatedTo={params.get("from") || ""} allowDetail nodeId="recommendations" />
            : isFeatured ? <ProductList1 collection={collection} />
              : isCategory ? <ProductList2 category={category} /> : <Home />}
        </div>
      </div>
    </main>
  </MotionConfig>;
}
