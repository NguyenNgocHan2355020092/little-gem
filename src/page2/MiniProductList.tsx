import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MotionConfig, motion, useMotionValue } from 'motion/react';
import { useProducts } from './useProducts';
import { navigate } from './navigation';

const demoPictures = ['', '1', '2', '3', '4'].map(suffix => '/assets/page2/246-485-imgProductMini' + suffix + '.png');

export function MiniProductList({ scale }: { scale: number }) {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(window.innerHeight);
  const [selected, setSelected] = useState<string | null>(null);
  const { products } = useProducts({});
  const api = Boolean(import.meta.env.VITE_PRODUCTS_API_BASE_URL);
  const items = api ? products.map(product => ({ id: product.id, slug: product.slug, name: product.name, src: product.mainPic }))
    : demoPictures.map((src, index) => ({ id: 'mini-' + index, slug: '', name: 'Product ' + (index + 1), src }));
  const viewport = useRef<HTMLDivElement>(null);
  const wasDragged = useRef(false);
  const y = useMotionValue(0);
  useEffect(() => {
    const resize = () => setHeight(window.innerHeight);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    const element = viewport.current!;
    const wheel = (event: WheelEvent) => {
      if (!open || event.ctrlKey) return;
      event.preventDefault();
      // No upper/lower clamp: only the initial position clears the header.
      y.stop(); y.set(y.get() - event.deltaY / scale);
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [open, scale, y]);
  const viewportHeight = height / scale;
  const showMain = () => {
    const item = items.find(item => item.id === selected);
    if (api && item?.slug) navigate('/products/' + item.slug);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return createPortal(<aside className="page2-mini-fixed" aria-label="Mini product list"
    style={{ left: Math.max(0, (document.documentElement.clientWidth - 1728 * scale) / 2), width: 276 * scale, height }}>
    <div className="page2-mini-design" style={{ transform: `scale(${scale})`, height: viewportHeight }}>
      <motion.div className="page2-mini-shade" initial={false} animate={{ width: open ? 276 : 0 }}
        transition={{ duration: .3, ease: 'easeOut' }} />
      <div ref={viewport} className="page2-mini-viewport" style={{ pointerEvents: open ? 'auto' : 'none' }}
        inert={!open} aria-hidden={!open}>
        <motion.div className="page2-mini-slide" initial={false} animate={{ x: open ? 0 : -151 }}
          transition={{ duration: .3, ease: 'easeOut' }}>
          <MotionConfig transformPagePoint={point => ({ x: point.x / scale, y: point.y / scale })}>
          <motion.div className="page2-mini-column" style={{ y }} drag="y" dragMomentum
            onDragStart={() => { wasDragged.current = true; }}>
            {items.map(item => <motion.button key={item.id} className="page2-mini-product"
              aria-label={item.name} aria-pressed={selected === item.id}
              onPointerDown={() => { wasDragged.current = false; }}
              onClick={() => {
                if (wasDragged.current) return;
                setSelected(item.id);
                if (api) navigate('/products/' + item.slug);
              }}
              whileHover={{ scale: 1.22 }} whileFocus={{ scale: 1.22 }}
              transition={{ type: 'spring', duration: 1.0220937728881836, bounce: .2 }}>
              <img src={item.src} alt="" draggable={false} />
            </motion.button>)}
          </motion.div>
          </MotionConfig>
        </motion.div>
      </div>
      <button className="page2-mini-toggle" aria-label={open ? 'Close mini product list' : 'Open mini product list'}
        aria-expanded={open} onClick={() => setOpen(value => !value)}
        style={{ top: Math.max(100, Math.min(463, viewportHeight / 2 - 82.5)) }}>
        <img src="/assets/page2/246-485-imgUnion1.svg" alt="" />
        <span>{open ? 'CLOSE' : 'OPEN'}</span>
      </button>
      <motion.button className="page2-mini-show" onClick={showMain} disabled={!open} tabIndex={open ? 0 : -1}
        initial={false} animate={{ opacity: open ? 1 : 0, y: open ? 0 : 22 }}
        transition={{ duration: .3, ease: 'easeOut' }} aria-hidden={!open}>
        <img src="/assets/page2/mini-show-main.svg" alt="" /><span>Show in main section</span>
      </motion.button>
    </div>
  </aside>, document.body);
}
