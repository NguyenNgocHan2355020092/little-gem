import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HorizontalScroller } from './HorizontalScroller';
import type { Product } from './product-data';

// Keep the six original Figma crop geometries for the demonstration images.
const crops = ['fg-f461c0c14f', 'fg-6296272086', 'fg-6680771f23', 'fg-46da7a860f', 'fg-36cf53011b', 'fg-3a01849281'];
function Lightbox({ src, name, close }: { src: string; name: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; previous?.focus({ preventScroll: true }); };
  }, []);
  return createPortal(<dialog ref={dialog} className="page2-lightbox" aria-label="Product picture" onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <button autoFocus className="page2-lightbox-close" aria-label="Close picture" onClick={close}>×</button>
    <img src={src} alt={name} />
  </dialog>, document.body);
}
export function ProductGallery({ product }: { product: Product }) {
  const [activePhoto, setActivePhoto] = useState<{ url: string; alt: string } | null>(null);
  const pictures = product.detailImages || product.detailPictures.map((url, i) => ({ url, alt: `${product.name} — ${i + 1}` }));
  return <>
    <HorizontalScroller className="page2-gallery" label="Product detail pictures" resetKey={product.id}>
      {pictures.map(({ url: src, alt }, index) => <button key={src + index} className="page2-gallery-picture" onClick={() => setActivePhoto({ url: src, alt })}
        aria-label={`View product picture ${index + 1} full screen`}>
        <img className={src.startsWith('/assets/page2/') ? crops[index] || 'fg-6296272086' : 'fg-6296272086'} src={src} alt={alt} draggable={false} />
      </button>)}
    </HorizontalScroller>
    {activePhoto && <Lightbox src={activePhoto.url} name={activePhoto.alt} close={() => setActivePhoto(null)} />}
  </>;
}
