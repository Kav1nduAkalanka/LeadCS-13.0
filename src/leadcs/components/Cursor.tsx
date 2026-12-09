import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';

type Mode = '' | 'link' | 'play' | 'pause' | 'view' | 'drag';

/**
 * High-contrast Egyptian sun-ring + diamond pointer.
 * Morphs into a filled gold disc with a label on data-cursor="play|pause|view|drag".
 */
export default function Cursor() {
  const wrap = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const [enabled] = useState(() => isFinePointer());
  const [mode, setMode] = useState<Mode>('');
  const [visible, setVisible] = useState(false);
  const modeRef = useRef<Mode>('');

  useEffect(() => {
    if (!enabled || !wrap.current || !dot.current) return;
    const reduce = prefersReducedMotion();
    const w = wrap.current;
    const d = dot.current;
    const dur = reduce ? 0.01 : 0.42;
    const xTo = gsap.quickTo(w, 'x', { duration: dur, ease: 'power3' });
    const yTo = gsap.quickTo(w, 'y', { duration: dur, ease: 'power3' });
    const dxTo = gsap.quickTo(d, 'x', { duration: 0.06, ease: 'power2' });
    const dyTo = gsap.quickTo(d, 'y', { duration: 0.06, ease: 'power2' });
    let moved = false;

    const onMove = (e: PointerEvent) => {
      if (!moved) {
        moved = true;
        document.documentElement.classList.add('has-custom-cursor');
        gsap.set([w, d], { x: e.clientX, y: e.clientY });
        setVisible(true);
      } else {
        xTo(e.clientX);
        yTo(e.clientY);
        dxTo(e.clientX);
        dyTo(e.clientY);
      }
      const t = e.target as Element | null;
      const tagged = t?.closest?.('[data-cursor]');
      let next: Mode = '';
      if (tagged) next = (tagged.getAttribute('data-cursor') as Mode) || '';
      else if (t?.closest?.('a, button, [role="button"], [role="slider"], label')) next = 'link';
      if (next !== modeRef.current) {
        modeRef.current = next;
        setMode(next);
      }
    };
    const onLeave = () => setVisible(false);
    const onEnter = () => {
      if (moved) setVisible(true);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.documentElement.addEventListener('pointerenter', onEnter);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.documentElement.removeEventListener('pointerenter', onEnter);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [enabled]);

  if (!enabled) return null;
  const labelled = mode === 'play' || mode === 'pause' || mode === 'view' || mode === 'drag';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[200]" style={{ opacity: visible ? 1 : 0, transition: 'opacity .25s' }}>
      <div ref={wrap} className="absolute left-0 top-0 will-change-transform">
        <div className="-translate-x-1/2 -translate-y-1/2">
          <div
            className="relative grid h-10 w-10 place-items-center rounded-full border-2 border-gold transition-[transform,background-color,border-color,box-shadow] duration-500 ease-[var(--ease-expo)]"
            style={{
              transform: labelled ? 'scale(2.2)' : mode === 'link' ? 'scale(1.42)' : 'scale(1)',
              backgroundColor: labelled ? 'var(--color-gold)' : mode === 'link' ? 'rgba(232,178,67,0.2)' : 'rgba(18,12,8,0.12)',
              borderColor: labelled ? 'transparent' : 'var(--color-gold)',
              boxShadow: labelled
                ? '0 6px 22px rgba(18,12,8,0.45)'
                : '0 0 0 1px rgba(18,12,8,0.6), 0 0 14px rgba(232,178,67,0.35)',
            }}
          />
          <span
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-nav text-[11px] font-bold uppercase tracking-[0.18em] text-night transition-opacity duration-300"
            style={{ opacity: labelled ? 1 : 0 }}
          >
            {mode}
          </span>
        </div>
      </div>
      <div ref={dot} className="absolute left-0 top-0 will-change-transform">
        <div
          className="h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border-[1.5px] border-night bg-gold shadow-[0_0_6px_rgba(18,12,8,0.5)] transition-opacity duration-200"
          style={{ opacity: labelled ? 0 : 1 }}
        />
      </div>
    </div>
  );
}
