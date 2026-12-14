import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { api, ApiError } from '../commerce/api';
import { HorizontalScroller } from './HorizontalScroller';
import type { Product } from './product-data';
import './product-reviews.css';

interface Review {
  id: string;
  author?: string;
  sample?: boolean;
  rating: number;
  comment: string | null;
  createdAt: string;
}
interface ReviewPage {
  total: number;
  average: number | null;
  items: Review[];
  samples?: Review[];
  nextBefore: string | null;
  viewer: 'guest' | 'ineligible' | 'eligible' | 'reviewed';
  reviewerId?: string;
}

const scores = [1, 2, 3, 4, 5];
const date = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

function ReviewItem({ review, preview = false }: { review: Review; preview?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const comment = review.comment || '';
  const shortened = preview && (comment.length > 150 || comment.split('\n').length > 4);
  return <article className="review-item">
    <div className="review-meta">
      <span className="review-stars" role="img" aria-label={`${review.rating} trên 5 sao`}>
        {scores.map(score => <span key={score} aria-hidden="true">{score <= review.rating ? '★' : '☆'}</span>)}
      </span>
      <time dateTime={review.createdAt}>{date.format(new Date(review.createdAt))}</time>
    </div>
    {comment && <p>{shortened && !expanded ? comment.replace(/\s+/g, ' ').slice(0, 150) + '…' : comment}
      {shortened && <button className="review-link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Thu gọn' : 'Đọc tiếp'}
      </button>}
    </p>}
    <div className="review-author">{review.sample
      ? 'Đánh giá mẫu' : <>{review.author}<span>Đã mua hàng</span></>}</div>
  </article>;
}

function ReviewStrip({ page, showAll }: { page: Pick<ReviewPage, 'items' | 'nextBefore' | 'total'>; showAll?: () => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const [previous, setPrevious] = useState(false);
  const [next, setNext] = useState(false);
  useEffect(() => {
    const el = strip.current!;
    const update = () => {
      setPrevious(el.scrollLeft > 1);
      setNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, []);
  function slide(direction: number) {
    const el = strip.current!;
    if (el.children.length < 2) return;
    const step = el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
    el.scrollBy({ left: direction * step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  return <>
    <HorizontalScroller scrollerRef={strip} className="review-strip" label={page.items[0].sample ? 'Đánh giá mẫu' : 'Đánh giá mới nhất'} resetKey={page.items[0].id}>
      {page.items.map(review => <ReviewItem key={review.id} review={review} preview />)}
    </HorizontalScroller>
    <div className="review-navigation">
      {page.nextBefore && showAll && <button className="review-link" onClick={showAll} aria-haspopup="dialog">
        Xem thêm ({page.total} đánh giá)
      </button>}
      {(previous || next) && <div className="review-arrows">
        <button aria-label="Đánh giá trước" disabled={!previous} onClick={() => slide(-1)}>
          <img src="/assets/page2/130-94-imgArrowRight.svg" alt="" />
        </button>
        <button aria-label="Đánh giá tiếp theo" disabled={!next} onClick={() => slide(1)}>
          <img src="/assets/page2/130-94-imgArrowRight.svg" alt="" />
        </button>
      </div>}
    </div>
  </>;
}

function ReviewDialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    return () => { el.close(); document.body.style.overflow = overflow; };
  }, []);
  return createPortal(<dialog ref={dialog} className="review-dialog" aria-labelledby="review-title"
    onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="review-dialog-head">
      <h2 id="review-title">{title}</h2>
      <button aria-label="Đóng" onClick={close}>×</button>
    </div>
    {children}
  </dialog>, document.body);
}

function AllReviews({ initial, path }: { initial: ReviewPage; path: string }) {
  const [page, setPage] = useState(initial);
  const [failed, setFailed] = useState(false);
  const more = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = page.nextBefore;
    if (!before || failed) return;
    let active = true;
    let observer: IntersectionObserver | undefined;
    function loadMore() {
      observer?.disconnect();
      api<ReviewPage>(path + '?before=' + before).then(result => {
        if (active) setPage({ ...result, items: [...page.items, ...result.items] });
      }).catch(() => { if (active) setFailed(true); });
    }
    // Opening the dialog should fetch older reviews even on a short viewport.
    if (page === initial) loadMore();
    else {
      const target = more.current!;
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) loadMore();
      }, { root: target.closest('dialog'), rootMargin: '0px 0px 300px' });
      observer.observe(target);
    }
    return () => { active = false; observer?.disconnect(); };
  }, [initial, page, failed, path]);
  return <div className="review-list" tabIndex={0}>
    {page.items.map(review => <ReviewItem key={review.id} review={review} />)}
    {page.nextBefore && <div ref={more} role="status">{failed
      ? <>Không tải được các đánh giá tiếp theo. <button className="review-link" onClick={() => setFailed(false)}>Thử lại</button></>
      : 'Đang tải thêm đánh giá…'}</div>}
  </div>;
}

export function ReviewForm({ product, customerId, onSaved, close }: {
  product: Pick<Product, 'id' | 'name' | 'mainPic' | 'cardPic'>;
  customerId: string; onSaved: (message: string) => void; close: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !rating) return;
    setBusy(true);
    setError('');
    try {
      await api('/products/' + product.id + '/reviews', 'POST', { rating, comment: comment.trim() || undefined, customerId });
      // Refresh open product and order tabs without storing the review or customer data.
      try { localStorage.setItem('lg-review-change', product.id + ':' + Date.now()); } catch { /* Storage may be disabled. */ }
      onSaved('Cảm ơn bạn đã đánh giá sản phẩm!');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'ALREADY_REVIEWED') onSaved(e.message);
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <ReviewDialog title="Viết đánh giá" close={() => { if (!busy) close(); }}>
    <form className="review-form" onSubmit={submit}>
      <div className="review-product"><img src={product.cardPic || product.mainPic} alt="" />{product.name}</div>
      <fieldset disabled={busy}>
        <legend>Chọn số sao</legend>
        <div className="review-rating">
          {scores.map(score => <label key={score}>
            <input type="radio" name="rating" value={score} aria-label={score + ' sao'} required
              checked={rating === score} onChange={() => setRating(score)} />
            <span aria-hidden="true">{score <= rating ? '★' : '☆'}</span>
          </label>)}
        </div>
      </fieldset>
      <label>Bình luận <span>(không bắt buộc)</span>
        <textarea rows={4} maxLength={1000} value={comment} disabled={busy} onChange={e => setComment(e.target.value)} />
      </label>
      <div className="review-counter">{comment.length}/1000</div>
      {error && <p role="alert">{error}</p>}
      <button className="review-action" type="submit" disabled={busy || !rating}>
        {busy ? 'Đang gửi…' : 'Gửi đánh giá'}
      </button>
    </form>
  </ReviewDialog>;
}

export function ProductReviews({ product }: { product: Product }) {
  const path = '/products/' + product.id + '/reviews';
  const section = useRef<HTMLElement>(null);
  const [page, setPage] = useState<ReviewPage>();
  const [dialog, setDialog] = useState<'all' | 'write'>();
  const [notice, setNotice] = useState('');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    setPage(undefined);
    api<ReviewPage>(path).then(result => {
      if (active) setPage(result);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [path, attempt]);
  useEffect(() => {
    if (location.hash === '#reviews' && (page || failed)) section.current?.scrollIntoView({ block: 'center' });
  }, [page, failed]);
  function refresh(message = '') {
    setDialog(undefined);
    setNotice(message);
    setAttempt(value => value + 1);
  }
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === 'lg-session-change' || (event.key === 'lg-order-change' && page?.viewer === 'ineligible') ||
        (event.key === 'lg-review-change' && event.newValue?.startsWith(product.id + ':'))) refresh();
    };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', restored);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', restored);
    };
  }, [product.id, page?.viewer]);
  const close = () => setDialog(undefined);
  const samples = page?.samples;
  return <div className="page2-review-slot">
    <section id="reviews" className="product-reviews" aria-labelledby="reviews-heading" ref={section}>
      <div className="review-heading">
        <div>
          <h2 id="reviews-heading">Đánh giá sản phẩm</h2>
          {page && (page.average === null ? !samples?.length && <p>Chưa có đánh giá cho sản phẩm này.</p> :
            <p className="review-summary">
              <span aria-hidden="true">★</span>
              <strong>{page.average.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5</strong>
              <span>{page.total} đánh giá</span>
            </p>)}
        </div>
        {page?.viewer === 'guest' && <a className="review-link" href={'/login?returnTo=' + encodeURIComponent('/products/' + product.slug)}>
          Đăng nhập để đánh giá
        </a>}
        {page?.viewer === 'eligible' && <button className="review-action" aria-haspopup="dialog" onClick={() => setDialog('write')}>
          Viết đánh giá
        </button>}
        {page?.viewer === 'ineligible' && <p>Bạn có thể đánh giá sau khi nhận hàng.</p>}
        {page?.viewer === 'reviewed' && <p role="status">{notice || 'Bạn đã đánh giá sản phẩm này.'}</p>}
      </div>
      {failed ? <p role="alert">{notice} Không tải được đánh giá. <button className="review-link" onClick={() => refresh(notice)}>Thử lại</button></p>
        : !page && <p role="status">Đang tải đánh giá…</p>}
      {page && page.items.length > 0 && <ReviewStrip page={page} showAll={() => setDialog('all')} />}
      {!!samples?.length && <>
        <p className="review-summary sample-summary">
          <span aria-hidden="true">★</span>
          <strong>{(samples.reduce((sum, review) => sum + review.rating, 0) / samples.length)
            .toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}/5</strong>
          <span>{samples.length} đánh giá mẫu · Chỉ dùng thử</span>
        </p>
        <ReviewStrip page={{ items: samples, total: samples.length, nextBefore: null }} />
      </>}
      {dialog === 'all' && page && <ReviewDialog title={`Tất cả đánh giá (${page.total})`} close={close}>
        <AllReviews initial={page} path={path} />
      </ReviewDialog>}
      {dialog === 'write' && page?.reviewerId &&
        <ReviewForm product={product} customerId={page.reviewerId} close={close} onSaved={refresh} />}
    </section>
  </div>;
}
