import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useAnimate } from 'motion/react';
import { findScreen } from '../design/catalog';
import { visualState } from '../prototype/visual-state.mjs';
import './account-scene.css';

const open = visualState(findScreen('1:4')!);
const closed = visualState(findScreen('41:368')!);
const registerClosed = visualState(findScreen('41:1480')!);
const recoveryClosed = visualState(findScreen('48:2624')!);
const easeOut = [0, 0, 0.58, 1] as const;
const easeInOut = [0.42, 0, 0.58, 1] as const;

/** Keep the paper mounted while the outgoing form fades and the next page loads. */
export function AccountScene({ sceneKey, children }: { sceneKey: string; children: ReactNode }) {
  const [shownKey, setShownKey] = useState(sceneKey);
  const [phase, setPhase] = useState('loading');
  const [scope, animate] = useAnimate();
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const previous = useRef(sceneKey);
  const snapshot = useRef(children);
  const rendered = shownKey === sceneKey ? children : snapshot.current;
  useLayoutEffect(() => { snapshot.current = rendered; });
  useLayoutEffect(() => {
    if (phase !== 'settled') return;
    const heading = scope.current?.querySelector('h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }, [phase, scope]);

  useLayoutEffect(() => {
    const root = scope.current as HTMLElement;
    const controller = new AbortController();
    const { signal } = controller;
    const running: { stop: () => void }[] = [];
    const from = previous.current;
    const changed = from !== sceneKey;
    const recovery = from.includes('/recovery') || sceneKey.includes('/recovery');
    const fadeOnly = from.startsWith('/account/recovery:') && sceneKey.startsWith('/account/recovery:');
    const moveDuration = recovery ? 1 : 0.8;

    async function tween(selector: string, values: Record<string, number>, duration: number, ease: readonly [number, number, number, number] = easeOut) {
      signal.throwIfAborted();
      const animation = animate(selector, values, { duration: reduced ? 0 : duration, ease });
      running.push(animation);
      await animation;
      signal.throwIfAborted();
    }
    function pause(seconds: number) {
      return new Promise<void>((resolve, reject) => {
        const abort = () => { clearTimeout(timer); reject(signal.reason); };
        const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, reduced ? 0 : seconds * 1000);
        signal.addEventListener('abort', abort, { once: true });
      });
    }
    function ready() {
      return new Promise<void>((resolve, reject) => {
        const observer = new MutationObserver(check);
        const abort = () => { observer.disconnect(); reject(signal.reason); };
        function check() {
          if (root.querySelector('.account-scene-content')?.getAttribute('data-scene-key') === sceneKey && root.querySelector('[data-account-ready]')) {
            observer.disconnect(); signal.removeEventListener('abort', abort); resolve();
          }
        }
        signal.addEventListener('abort', abort, { once: true });
        observer.observe(root, { childList: true, subtree: true, attributes: true });
        check();
      });
    }
    async function paper(state: typeof open, duration: number, ease: readonly [number, number, number, number] = easeOut) {
      await Promise.all([
        tween('.account-scene-paper', state.paper, duration, ease),
        tween('.account-scene-background', state.background, duration, ease),
        // The exported roller SVG includes 27px/18px of shadow outside its Figma bounds.
        tween('.account-scene-left', { left: state.rollerLeft.left - 27, top: state.rollerLeft.top - 18 }, duration, ease),
        tween('.account-scene-right', { left: state.rollerRight.left - 27, top: state.rollerRight.top - 18 }, duration, ease),
      ]);
    }
    async function transition() {
      setPhase(changed ? 'fading-out' : 'loading');
      await tween('.account-scene-content', { opacity: 0 }, changed ? 0.3 : 0);
      if (changed) {
        await pause(fadeOnly || from.includes('/recovery') ? 0.8 : 0.3);
        if (!fadeOnly) {
          setPhase('closing');
          await paper(recovery ? recoveryClosed : from === '/register' ? registerClosed : closed, moveDuration, easeInOut);
          setPhase('closed');
          await pause(0.8);
        }
      }
      previous.current = sceneKey;
      setShownKey(sceneKey);
      setPhase('loading');
      await ready();
      if (changed && !fadeOnly) {
        setPhase('opening');
        await paper(open, moveDuration);
        await pause(0.8);
      } else await paper(open, 0);
      setPhase('fading-in');
      await tween('.account-scene-content', { opacity: 1 }, 0.3);
      setPhase('settled');
    }
    void transition().catch(error => { if (!signal.aborted) console.error(error); });
    return () => { controller.abort(); running.forEach(animation => animation.stop()); };
  }, [sceneKey, reduced, animate, scope]);

  const busy = phase !== 'settled' || shownKey !== sceneKey;
  return <div ref={scope} className="account-scene" data-phase={phase} aria-busy={busy}>
    <div className="account-scene-paper" aria-hidden="true"><img className="account-scene-background" src="/assets/figma/paper.svg" alt="" /></div>
    <div className="account-scene-content" data-scene-key={shownKey} inert={busy} aria-hidden={busy}>{rendered}</div>
    <img className="account-scene-roller account-scene-left" src="/assets/figma/roller-left.svg" alt="" aria-hidden="true" />
    <img className="account-scene-roller account-scene-right" src="/assets/figma/roller-right.svg" alt="" aria-hidden="true" />
  </div>;
}
