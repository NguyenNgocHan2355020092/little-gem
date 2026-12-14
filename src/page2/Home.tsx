import { useState } from 'react';
import { motion } from 'motion/react';
import { SpecialPrograms } from './SpecialPrograms';
import { Header, Footer } from './Chrome';
import { HorizontalScroller } from './HorizontalScroller';
import { ProductCard } from './ProductCard';
import { useProducts } from './useProducts';
import { navigate } from './navigation';
import { collectionOptions } from './CategorySelector';
import type { ProductCollection } from './product-data';

const categories = [
  { name: 'Dây chuyền', value: 'necklace', x: 314, y: 959, width: 177.357, hoverWidth: 272, icon: 'NecklaceClassify1', hoverIcon: 'NecklaceClassify', artClass: 'fg-ef93e183c4', inset: undefined },
  { name: 'Vòng tay', value: 'bracelet', x: 789.004, y: 943, width: 163.012, hoverWidth: 250, icon: 'Union1', hoverIcon: 'Union', artClass: 'fg-f8775d8a03', inset: '14.8% 4% 15.03% 4%' },
  { name: 'Bông tai', value: 'earrings', x: 1250, y: 959, width: 139.538, hoverWidth: 214, icon: 'Vector1', hoverIcon: 'Vector', artClass: 'fg-ea766dc8d6', inset: '0 3.23% 0.07% 3.01%' },
];

function CategoryLink({ category }: { category: typeof categories[number] }) {
  const [hovered, setHovered] = useState(false);
  // A separate centre/bottom anchor avoids overwriting the centering transform.
  return <a className="page2-home-category" href={'/collections/' + category.value}
    style={{ left: category.x + category.width / 2, top: category.y + 223 }}
    onClick={event => { event.preventDefault(); navigate('/collections/' + category.value); }}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setHovered(true)} onBlur={() => setHovered(false)} aria-label={category.name}>
    <motion.div className="page2-category-art" initial={false}
      animate={{ width: hovered ? category.hoverWidth : category.width, height: hovered ? 342 : 223 }}
      transition={{ duration: .2, ease: 'easeOut' }}>
      <div className={category.artClass}>
        <div style={{ position: 'absolute', inset: category.inset || 0 }}>
          <motion.img className="page2-category-default" src={'/assets/page2/130-94-img' + category.icon + '.svg'} alt=""
            initial={false} animate={{ scale: hovered ? category.hoverWidth / category.width : 1 }} transition={{ duration: .2, ease: 'easeOut' }} />
          <motion.img className="page2-category-hover" src={'/assets/page2/130-94-img' + category.hoverIcon + '.svg'} alt=""
            initial={false} animate={{ opacity: hovered ? 1 : 0, scale: hovered ? 1 : category.width / category.hoverWidth }} transition={{ duration: .2, ease: 'easeOut' }} />
        </div>
      </div>
      <motion.span animate={{ fontSize: hovered ? 48 : 24, color: hovered ? '#9a7f62' : '#e1dad2' }}
        transition={{ duration: .2, ease: 'easeOut' }}>{category.name}</motion.span>
    </motion.div>
  </a>;
}

export default function Home() {
  const [collection, setCollection] = useState<ProductCollection>('bestSelling');
  const { products, loading, error, retry } = useProducts({ collection });
  const cards = products;
  return <div className="page2-home" data-node-id="130:94" data-name="home">
    <Header className="fg-33511860a8" />
    <SpecialPrograms />
    {categories.map(category => <CategoryLink key={category.value} category={category} />)}
    <section className="page2-home-products" data-node-id="200:228">
      <div className="page2-home-heading">
        <div className="fg-6055b7f417" role="tablist" aria-label="Bộ sưu tập">
          {collectionOptions.map(option => <motion.button key={option.value} role="tab" id={'home-tab-' + option.value}
            aria-selected={collection === option.value} aria-controls="home-products" tabIndex={collection === option.value ? 0 : -1}
            initial={false} animate={{ color: collection === option.value ? '#cc9723' : '#e1dad2', fontSize: collection === option.value ? 48 : 24 }}
            transition={{ duration: .3, ease: 'easeOut' }} onClick={() => setCollection(option.value as ProductCollection)}
            onKeyDown={event => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
              event.preventDefault(); const next = collection === 'bestSelling' ? 'justArrived' : 'bestSelling';
              setCollection(next); document.getElementById('home-tab-' + next)?.focus();
            }}>{option.label}</motion.button>)}
        </div>
        <a className="fg-f28c149761 page2-see-more" href={'/collections/featured?collection=' + collection}
          onClick={event => { event.preventDefault(); navigate('/collections/featured?collection=' + collection); }}>
          <p className="fg-1970f31694">XEM THÊM</p>
          <img src="/assets/page2/130-94-imgArrowRight.svg" alt="" />
        </a>
      </div>
      <div id="home-products" role="tabpanel" aria-labelledby={'home-tab-' + collection} aria-busy={loading}>
        <HorizontalScroller className="page2-home-carousel" label="Sản phẩm nổi bật" resetKey={collection}>
          {loading && <p role="status">Đang tải sản phẩm…</p>}
          {!loading && !error && !cards.length && <p role="status">Chưa có sản phẩm trong bộ sưu tập này.</p>}
          {error ? <div role="alert">Không thể tải sản phẩm. Vui lòng thử lại.<button className="page2-retry" onClick={retry}>Thử lại</button></div> : cards.map(product => <ProductCard key={collection + product.id} product={product} home />)}
        </HorizontalScroller>
      </div>
    </section>
    <Footer className="fg-a835839014" />
  </div>;
}
