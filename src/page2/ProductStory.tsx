import { useState } from 'react';
import type { Product } from './product-data';

export function ProductStory({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  if (!product.story.length) return <section className="page2-story" aria-label="Câu chuyện sản phẩm"><p>Chưa có mô tả sản phẩm.</p></section>;
  return <section className="page2-story" data-node-id="272:941" aria-label="Câu chuyện sản phẩm">
    <div id="product-story-text" className={`page2-story-text ${open ? 'is-full' : 'is-short'}`}>
      {product.story.map((paragraph, index) => <div key={index}>
        {paragraph.heading && <p><strong>{paragraph.heading}</strong></p>}
        {paragraph.body && <p>{paragraph.runs ? paragraph.runs.map((run, i) => run.emphasis === 'bold'
          ? <strong key={i}>{run.text}</strong> : run.emphasis === 'italic' ? <em key={i}>{run.text}</em> : run.text) : paragraph.body}</p>}
      </div>)}
    </div>
    <button className="page2-story-toggle" aria-expanded={open} aria-controls="product-story-text" onClick={() => setOpen(value => !value)}>
      {open ? 'Thu gọn' : 'Xem thêm'}
      <span className={open ? 'is-full' : ''}><img src="/assets/page2/246-485-imgV.svg" alt="" /><img src="/assets/page2/246-485-imgV.svg" alt="" /></span>
    </button>
  </section>;
}
