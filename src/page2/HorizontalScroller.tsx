import { useEffect, useRef, type ReactNode, type RefObject } from 'react';

/** Native scrolling for touch/trackpads, with mouse dragging and keyboard support.
 * Pointer distances are converted back to design pixels when the artboard is scaled.
 * A drag consumes its following click so it cannot open a product/lightbox by accident.
 */
export function HorizontalScroller({ children, className = '', label, resetKey, scrollerRef }: {
  children: ReactNode; className?: string; label: string; resetKey?: string;
  scrollerRef?: RefObject<HTMLDivElement | null>;
}) {
  const internalRef = useRef<HTMLDivElement>(null);
  const ref = scrollerRef ?? internalRef;
  const drag = useRef<{ id: number; x: number; scroll: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  useEffect(() => { if (ref.current) ref.current.scrollLeft = 0; }, [resetKey]);
  useEffect(() => {
    const element = ref.current!;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1);
      const next = Math.max(0, Math.min(element.scrollWidth - element.clientWidth, element.scrollLeft + delta));
      if (next !== element.scrollLeft) { event.preventDefault(); element.scrollLeft = next; }
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, []);
  return <div ref={ref} className={`page2-horizontal ${className}`} role="region" aria-label={label} tabIndex={0}
    onDragStart={event => event.preventDefault()}
    onPointerDown={event => {
      suppressClick.current = false;
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag.current = { id: event.pointerId, x: event.clientX, scroll: event.currentTarget.scrollLeft, moved: false };
    }}
    onPointerMove={event => {
      const state = drag.current;
      if (!state || state.id !== event.pointerId) return;
      const dx = event.clientX - state.x;
      if (!state.moved && Math.abs(dx) < 5) return;
      state.moved = true;
      suppressClick.current = true;
      const element = event.currentTarget;
      element.setPointerCapture(event.pointerId);
      element.dataset.dragging = 'true';
      element.scrollLeft = state.scroll - dx / (element.getBoundingClientRect().width / element.offsetWidth);
    }}
    onPointerUp={event => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = 'false';
      drag.current = null;
    }}
    onPointerCancel={event => { drag.current = null; event.currentTarget.dataset.dragging = 'false'; }}
    onPointerLeave={() => { if (!drag.current?.moved) drag.current = null; }}
    onClickCapture={event => {
      if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; }
    }}
    onKeyDown={event => {
      if (event.target !== event.currentTarget) return;
      const element = event.currentTarget;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault(); element.scrollLeft += event.key === 'ArrowRight' ? 340 : -340;
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); element.scrollLeft = event.key === 'Home' ? 0 : element.scrollWidth;
      }
    }}>{children}</div>;
}
