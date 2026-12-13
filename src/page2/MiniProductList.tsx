import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MotionConfig, motion, useMotionValue } from 'motion/react';
import { useProducts } from './useProducts';
import type { Product } from './product-data';
import { navigate } from './navigation';

export function MiniProductList({ scale, product }: { scale: number; product: Product }) {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(window.innerHeight);
  const [selected, setSelected] = useState<string | null>(null);
  const { products, loading, error, retry } = useProducts({ category: product.category, element: product.elementCode });
  const items = products.filter(item => item.category === product.category && !!product.elementCode && item.elementCode === product.elementCode && item.id !== product.id).map(product => ({ id: product.id, slug: product.slug, name: product.name, src: product.mainPic }));
  const viewport = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const [minY, setMinY] = useState(0);
  const wasDragged = useRef(false);
  const y = useMotionValue(0);
  useEffect(() => {
    const resize = () => setHeight(window.innerHeight);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    const measure = () => {
      const minimum = Math.min(0, viewport.current!.clientHeight - 128 - column.current!.offsetHeight);
      setMinY(minimum);
      y.set(Math.max(minimum, Math.min(0, y.get())));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(viewport.current!);
    observer.observe(column.current!);
    measure();
    return () => observer.disconnect();
  }, [y]);
  useEffect(() => {
    const element = viewport.current!;
    const wheel = (event: WheelEvent) => {
      if (!open || event.ctrlKey) return;
      event.preventDefault();
      // Keep the first and last products reachable even after a large wheel gesture.
      y.stop(); y.set(Math.max(minY, Math.min(0, y.get() - event.deltaY / scale)));
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [open, scale, y, minY]);
  const viewportHeight = height / scale;
  const showMain = () => {
    navigate('/collections/' + product.category + '?element=' + encodeURIComponent(product.elementCode || '') + '&exclude=' + encodeURIComponent(product.id));
  };
  return createPortal(<aside className="page2-mini-fixed" aria-label="Danh sách sản phẩm thu gọn"
    style={{ left: Math.max(0, (document.documentElement.clientWidth - 1728 * scale) / 2), width: 276 * scale, height }}>
    <div className="page2-mini-design" style={{ transform: `scale(${scale})`, height: viewportHeight }}>
      <motion.div className="page2-mini-shade" initial={false} animate={{ width: open ? 276 : 0 }}
        transition={{ duration: .3, ease: 'easeOut' }} />
      <div ref={viewport} className="page2-mini-viewport" style={{ pointerEvents: open ? 'auto' : 'none' }}
        inert={!open} aria-hidden={!open}>
        <motion.div className="page2-mini-slide" initial={false} animate={{ x: open ? 0 : -151 }}
          transition={{ duration: .3, ease: 'easeOut' }}>
          <MotionConfig transformPagePoint={point => ({ x: point.x / scale, y: point.y / scale })}>
          <motion.div ref={column} className="page2-mini-column" style={{ y }} drag="y" dragMomentum
            dragConstraints={{ top: minY, bottom: 0 }} dragElastic={0}
            onDragStart={() => { wasDragged.current = true; }}>
            {loading && <p className="page2-mini-status" role="status">Đang tải sản phẩm…</p>}
            {error && <div className="page2-mini-status" role="alert">Không thể tải danh sách.
              <button className="page2-retry" onClick={retry}>Thử lại</button></div>}
            {!loading && !error && !items.length && <p className="page2-mini-status" role="status">Chưa có sản phẩm.</p>}
            {items.map(item => <motion.button key={item.id} className="page2-mini-product"
              aria-label={item.name} aria-pressed={selected === item.id}
              onPointerDown={() => { wasDragged.current = false; }}
              onClick={() => {
                if (wasDragged.current) return;
                setSelected(item.id);
                navigate('/products/' + item.slug);
              }}
              whileHover={{ scale: 1.22 }} whileFocus={{ scale: 1.22 }}
              transition={{ type: 'spring', duration: 1.0220937728881836, bounce: .2 }}>
              <img src={item.src} alt="" draggable={false} />
            </motion.button>)}
          </motion.div>
          </MotionConfig>
        </motion.div>
      </div>
      <button className="page2-mini-toggle" aria-label={open ? 'Đóng danh sách sản phẩm' : 'Mở danh sách sản phẩm'}
        aria-expanded={open} onClick={() => setOpen(value => !value)}
        style={{ top: Math.max(100, Math.min(463, viewportHeight / 2 - 82.5)) }}>
        <img src="/assets/page2/246-485-imgUnion1.svg" alt="" />
        <span>{open ? 'ĐÓNG' : 'MỞ'}</span>
      </button>
      <motion.button className="page2-mini-show" onClick={showMain} disabled={!open || !product.elementCode} tabIndex={open ? 0 : -1}
        initial={false} animate={{ opacity: open ? 1 : 0, y: open ? 0 : 22 }}
        transition={{ duration: .3, ease: 'easeOut' }} aria-hidden={!open}>
        <img src="/assets/page2/mini-show-main.svg" alt="" /><span>Xem ở phần chính</span>
      </motion.button>
    </div>
  </aside>, document.body);
}
