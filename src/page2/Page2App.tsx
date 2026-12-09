import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { MotionConfig } from 'motion/react';
import Home from './Home';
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
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const artboard = useRef<HTMLDivElement>(null);
  const [artHeight, setArtHeight] = useState(2363);
  const path = location.split('?')[0];
  const collection = new URLSearchParams(location.split('?')[1]).get('collection') === 'justArrived' ? 'justArrived' : 'bestSelling';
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
    setLoading(true); setProduct(null); setError("");
    productRepository.getBySlug(decodeURIComponent(path.slice('/products/'.length)))
      .then(result => { if (active) setProduct(result); })
      .catch((error) => { if (active) setError(error.message || "Không tải được sản phẩm."); })
      .finally(() => { if (active) setLoading(false); });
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
          {isDetail ? (loading ? <div className="page2-message" role="status">Đang tải sản phẩm…</div>
            : error ? <div className="page2-message" role="alert"><p>{error}</p><button onClick={() => setAttempt(value => value + 1)}>Thử lại</button></div>
            : product ? <ProductDetail key={product.id} product={product} scale={scale} />
              : <div className="page2-message" role="status">Sản phẩm không tồn tại hoặc đã ngừng bán. <a href="/">Về cửa hàng</a></div>)
            : isFeatured ? <ProductList1 collection={collection} />
              : isCategory ? <ProductList2 category={category} /> : <Home />}
        </div>
      </div>
    </main>
  </MotionConfig>;
}
