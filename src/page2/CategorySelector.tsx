import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export const collectionOptions = [
  { value: 'bestSelling', label: 'Best-selling' }, { value: 'justArrived', label: 'Just arrived' },
];
export const categoryOptions = [
  { value: 'necklace', label: 'Necklace' }, { value: 'bracelet', label: 'Bracelet' }, { value: 'earrings', label: 'Earrings' },
];

/** Figma Component 5/9: one gold heading; other choices expand vertically. */
export function CategorySelector({ value, options, onChange, kind }: {
  value: string; options: { value: string; label: string }[];
  onChange: (value: string) => void; kind: 'collection' | 'category';
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const duration = kind === 'collection' ? .3 : .2;
  const remaining = options.filter(option => option.value !== value);
  // Necklace's expanded variant puts Earrings before Bracelet.
  if (kind === 'category' && value === 'necklace') remaining.reverse();
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <div ref={root} className={`page2-selector page2-selector-${kind}`}
    onKeyDown={event => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!open) { setOpen(true); requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>('[role="option"]')?.focus()); }
        else {
          const buttons = [...root.current!.querySelectorAll<HTMLButtonElement>('[role="option"]')];
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          buttons[(index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
        }
      }
    }}>
    <button ref={trigger} className="page2-selector-trigger" aria-haspopup="listbox" aria-expanded={open}
      aria-controls={id} onClick={() => setOpen(value => !value)}>
      <motion.span key={value} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration, ease: 'easeOut' }}>
        {options.find(option => option.value === value)?.label}
      </motion.span>
      <img src="/assets/page2/244-115-imgUnion.svg" alt="" />
    </button>
    <AnimatePresence initial={false}>
      {open && <motion.div id={id} role="listbox" aria-label={kind === 'category' ? 'Product category' : 'Product collection'}
        className="page2-selector-options" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }} transition={{ duration, ease: 'easeOut' }}>
        {remaining.map(option => <button key={option.value} role="option" aria-selected={false}
          onClick={() => { onChange(option.value); setOpen(false); trigger.current?.focus(); }}>{option.label}</button>)}
      </motion.div>}
    </AnimatePresence>
  </div>;
}
