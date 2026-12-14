import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { api } from '../commerce/api';
import { navigate } from './navigation';
import './special-programs.css';

type Banner = { id: string; slug: string; name: string; bannerUrl: string };
const interval = 5000;

export function SpecialPrograms() {
  const [banners, setBanners] = useState<Banner[] | null>(null);
  useEffect(() => {
    let current = true;
    api<Banner[]>('/special-programs')
      .then(rows => { if (current) setBanners(rows); })
      .catch(() => { if (current) setBanners([]); });
    return () => { current = false; };
  }, []);

  if (!banners) return <div className="special-programs" aria-busy="true" />;
  if (!banners.length) return null;
  return <Carousel key={banners.length} banners={banners}
    onFailure={url => setBanners(rows => rows?.filter(row => row.bannerUrl !== url) ?? [])} />;
}

function Carousel({ banners, onFailure }: { banners: Banner[]; onFailure: (url: string) => void }) {
  const [slide, setSlide] = useState({ index: 0, direction: 0 });
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(!!reduced);
  const [focused, setFocused] = useState(false);
  const count = banners.length;
  const current = banners[slide.index];
  const href = '/products/' + current.slug;

  function move(direction: number) {
    setSlide(({ index }) => ({ index: (index + direction + count) % count, direction }));
  }

  useEffect(() => {
    if (count < 2 || paused || focused) return;
    const timer = window.setTimeout(() => move(1), interval);
    return () => window.clearTimeout(timer);
  }, [count, slide, paused, focused]);

  return <section className="special-programs" aria-label="Chương trình đặc biệt"
    onKeyDown={event => {
      if (count < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }}>
    <a href={href} aria-label={'Xem sản phẩm ' + current.name}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(href);
      }}>
      {/* Adjacent images keep the seam continuous even when wrapping in either direction. */}
      <span key={current.id} className="program-strip" data-direction={slide.direction}>
        {(count > 1 ? [-1, 0, 1] : [0]).map(offset => {
          const banner = banners[(slide.index + count + offset) % count];
          return <img key={offset} src={banner.bannerUrl} alt={offset ? '' : banner.name}
            fetchPriority={offset ? 'low' : 'high'} draggable={false} onError={() => onFailure(banner.bannerUrl)} />;
        })}
      </span>
    </a>
    {count > 1 && <>
      <button className="program-prev" aria-label="Banner trước" onClick={() => move(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" /></svg>
      </button>
      <button className="program-next" aria-label="Banner tiếp theo" onClick={() => move(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8" /></svg>
      </button>
      <button className="program-play" aria-label={paused ? 'Tự động chuyển banner' : 'Tạm dừng chuyển banner'}
        onClick={() => setPaused(value => !value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M7 4v16l13-8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} /></svg>
      </button>
    </>}
  </section>;
}
