import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { RefreshCw, X, ArrowUpRight } from 'lucide-react';
import { MERCH, SITE, type MerchItem, type MerchKind } from '../data';
import { getLenis, prefersReducedMotion, scrollToTarget } from '../lib/motion';
import SectionHeading from './SectionHeading';

function Emblem({ x, y, s = 1, ink = '#1e140d' }: { x: number; y: number; s?: number; ink?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="-6" r="16" fill="#e8b243" />
      <path d="M-22 14 L0 -14 L22 14 Z" fill={ink} />
      <path d="M0 -14 L22 14 L4 14 Z" fill="#b63b24" />
    </g>
  );
}

function BackPrint({ y, ink }: { y: number; ink: string }) {
  return (
    <g transform={`translate(200 ${y})`}>
      <circle cx="0" cy="-10" r="46" fill="#e8b243" />
      <path d="M-78 40 L-20 -36 L38 40 Z" fill="#b63b24" />
      <path d="M-10 40 L36 -22 L82 40 Z" fill="#f3b75e" />
      <rect x="-86" y="40" width="172" height="4" fill="#e8b243" />
      <text x="0" y="74" textAnchor="middle" fontFamily="Caesar Dressing, serif" fontWeight="400" fontSize="24" fill={ink === '#d4b483' ? '#1e140d' : '#f2e6cc'} letterSpacing="2">
        LEADCS 13.0
      </text>
    </g>
  );
}

function MerchArt({ kind, side, color }: { kind: MerchKind; side: 'front' | 'back'; color: string }) {
  const dark = ['#1e140d', '#1c4e63', '#b63b24'].includes(color);
  const ink = '#1e140d';
  const shade = 'rgba(0,0,0,0.14)';
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
      <ellipse cx="200" cy="368" rx="130" ry="10" fill="rgba(30,20,13,0.14)" />
      {kind === 'tee' && (
        <>
          <path d="M130 62 L170 48 Q200 74 230 48 L270 62 L342 112 L310 164 L282 148 L282 352 L118 352 L118 148 L90 164 L58 112 Z" fill={color} />
          <path d="M170 48 Q200 80 230 48" fill="none" stroke={shade} strokeWidth="6" />
          {side === 'front' ? <Emblem x={238} y={128} s={0.8} ink={dark ? '#f2e6cc' : ink} /> : <BackPrint y={200} ink={color} />}
        </>
      )}
      {kind === 'hoodie' && (
        <>
          <path d="M138 74 Q200 22 262 74 L332 112 L348 332 L304 338 L296 172 L292 354 L108 354 L104 172 L96 338 L52 332 L68 112 Z" fill={color} />
          {side === 'front' ? (
            <>
              <path d="M162 78 Q200 116 238 78 Q200 48 162 78 Z" fill={shade} />
              <path d="M140 270 L260 270 L250 320 L150 320 Z" fill={shade} />
              <line x1="188" y1="96" x2="186" y2="150" stroke="#f2e6cc" strokeWidth="3" strokeLinecap="round" />
              <line x1="212" y1="96" x2="214" y2="150" stroke="#f2e6cc" strokeWidth="3" strokeLinecap="round" />
              <Emblem x={200} y={210} s={1} ink="#f2e6cc" />
            </>
          ) : (
            <>
              <path d="M150 76 Q200 40 250 76 Q240 120 200 126 Q160 120 150 76 Z" fill={shade} />
              <BackPrint y={230} ink={color} />
            </>
          )}
        </>
      )}
      {kind === 'tote' && (
        <>
          <path d="M150 140 Q150 70 200 70 Q250 70 250 140" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" />
          <path d="M150 140 Q150 70 200 70 Q250 70 250 140" fill="none" stroke={shade} strokeWidth="12" strokeLinecap="round" />
          <path d="M104 138 L296 138 L312 354 L88 354 Z" fill={color} />
          <g transform="translate(0 30)">
            <rect x="148" y="170" width="104" height="120" rx="52" fill="none" stroke={side === 'front' ? '#1e140d' : '#f2e6cc'} strokeWidth="5" />
            <Emblem x={200} y={226} s={1.1} ink={side === 'front' ? '#1e140d' : '#f2e6cc'} />
          </g>
        </>
      )}
      {kind === 'cap' && (
        <>
          <path d="M98 238 Q104 128 200 122 Q296 128 302 238 Z" fill={color} />
          <path d="M200 122 L200 238" stroke={shade} strokeWidth="4" />
          <path d="M78 240 Q200 214 336 248 Q306 268 200 260 Q118 258 78 248 Z" fill={color} />
          <path d="M78 240 Q200 214 336 248 Q306 268 200 260 Q118 258 78 248 Z" fill={shade} />
          <circle cx="200" cy="124" r="7" fill={shade} />
          {side === 'front' && <Emblem x={200} y={190} s={1} ink={color === '#1e140d' ? '#f2e6cc' : '#1e140d'} />}
          {side === 'back' && (
            <text x="200" y="196" textAnchor="middle" fontFamily="Caesar Dressing, serif" fontWeight="400" fontSize="34" fill={color === '#1e140d' ? '#e8b243' : '#1e140d'}>
              13.0
            </text>
          )}
        </>
      )}
    </svg>
  );
}

function MerchCard({ item, onInspect }: { item: MerchItem; onInspect: (item: MerchItem) => void }) {
  const [flipped, setFlipped] = useState(false);
  const backColor = item.altColor;
  return (
    <li data-merch className="group flex flex-col">
      <div
        onClick={() => onInspect(item)}
        className="relative aspect-square cursor-pointer overflow-hidden rounded-[28px] bg-papyrus-deep"
      >
        <div className="absolute inset-0 rounded-[28px] bg-[radial-gradient(circle_at_50%_40%,rgba(243,183,94,0.45),transparent_62%)]" />
        <div className={`absolute inset-[8%] transition-[opacity,transform] duration-700 ease-[var(--ease-expo)] ${flipped ? 'scale-95 opacity-0' : 'opacity-100 md:group-hover:scale-95 md:group-hover:opacity-0'}`}>
          {item.images ? <img src={item.images[0]} alt={item.name} className="h-full w-full object-contain" /> : <MerchArt kind={item.kind} side="front" color={item.color} />}
        </div>
        <div className={`absolute inset-[8%] transition-[opacity,transform] duration-700 ease-[var(--ease-expo)] ${flipped ? 'scale-100 opacity-100' : 'scale-105 opacity-0 md:group-hover:scale-100 md:group-hover:opacity-100'}`}>
          {item.images ? <img src={item.images[1]} alt={`${item.name} back`} className="h-full w-full object-contain" /> : <MerchArt kind={item.kind} side="back" color={backColor} />}
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-night px-3 py-1.5 font-nav text-[11px] uppercase tracking-[0.18em] text-gold">Pre-order</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFlipped((f) => !f);
          }}
          aria-pressed={flipped}
          aria-label={`Show ${flipped ? 'front' : 'back'} of ${item.name}`}
          className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-papyrus/85 text-ink backdrop-blur transition-colors hover:bg-gold"
        >
          <RefreshCw size={16} />
        </button>
      </div>
      <div className="mt-5 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-monument text-xl font-bold text-ink">{item.name}</h3>
          <p className="mt-1 text-[14px] text-ink-muted">{item.note}</p>
        </div>
        <p className="tabular shrink-0 font-nav text-[15px] tracking-[0.06em] text-ink">{item.price}</p>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => onInspect(item)}
          className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-ink/15 font-nav text-[12px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:border-night hover:bg-night hover:text-gold"
        >
          Details
        </button>
        <a
          href={SITE.registerUrl}
          onClick={(e) => {
            if (SITE.registerUrl.startsWith('#')) {
              e.preventDefault();
              scrollToTarget(SITE.registerUrl);
            }
          }}
          className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-night font-nav text-[12px] font-semibold uppercase tracking-[0.16em] text-gold transition-colors duration-300 hover:bg-dusk-1"
        >
          Reserve
        </a>
      </div>
    </li>
  );
}

type MerchFilter = 'all' | 'apparel' | 'accessories';

export default function Merch() {
  const ref = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<MerchFilter>('all');
  const [selected, setSelected] = useState<MerchItem | null>(null);
  const [modalSide, setModalSide] = useState<'front' | 'back'>('front');

  useEffect(() => {
    if (selected) getLenis()?.stop();
    else getLenis()?.start();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    if (selected) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-merch]', {
        y: 80,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: '[data-merch-grid]', start: 'top 85%' },
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  const filtered = MERCH.filter((m) => {
    if (filter === 'apparel') return m.kind === 'tee' || m.kind === 'hoodie';
    if (filter === 'accessories') return m.kind === 'tote' || m.kind === 'cap';
    return true;
  });

  return (
    <>
      <section id="merch" ref={ref} className="grain relative -mt-px bg-papyrus py-24 text-ink md:py-36">
        <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow="Official Merch"
              title="LeadCS 13.0 Collection"
              intro="Limited conference pieces crafted for LeadCS 13.0. Reserve yours ahead of check-in."
            />
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter merch">
              {(
                [
                  ['all', 'All'],
                  ['apparel', 'Apparel'],
                  ['accessories', 'Accessories'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  onClick={() => setFilter(key)}
                  className={`h-10 rounded-full px-5 font-nav text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${
                    filter === key
                      ? 'bg-night text-gold'
                      : 'border border-ink/15 text-ink hover:border-night'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ul data-merch-grid className="mt-14 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
            {filtered.map((m) => (
              <MerchCard
                key={m.name}
                item={m}
                onInspect={(item) => {
                  setModalSide('front');
                  setSelected(item);
                }}
              />
            ))}
          </ul>
        </div>
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-[210] flex items-center justify-center bg-night/80 p-5 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={selected.name}
          onClick={() => setSelected(null)}
        >
          <div
            className="relative grid w-full max-w-3xl overflow-hidden rounded-[28px] bg-papyrus text-ink shadow-2xl md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close merch details"
              className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-night/90 text-papyrus transition-colors hover:text-gold"
            >
              <X size={18} />
            </button>
            <div className="relative flex aspect-square flex-col items-center justify-center bg-papyrus-deep p-8">
              {selected.images ? (
                <img
                  src={selected.images[modalSide === 'front' ? 0 : 1]}
                  alt={`${selected.name} ${modalSide}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <MerchArt
                  kind={selected.kind}
                  side={modalSide}
                  color={modalSide === 'front' ? selected.color : selected.altColor}
                />
              )}
              <div className="mt-2 flex gap-2">
                {(['front', 'back'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setModalSide(side)}
                    className={`rounded-full px-4 py-1 font-nav text-[11px] uppercase tracking-[0.16em] ${
                      modalSide === side ? 'bg-night text-gold' : 'border border-ink/20 text-ink'
                    }`}
                  >
                    {side}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col justify-between p-7 md:p-9">
              <div>
                <p className="font-nav text-[11px] uppercase tracking-[0.22em] text-terracotta">Pre-order</p>
                <h3 className="mt-2 font-monument text-2xl font-bold text-ink">{selected.name}</h3>
                <p className="mt-1 font-nav text-base font-semibold text-ink-muted">{selected.price}</p>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">{selected.spec}</p>
                {selected.sizes && (
                  <div className="mt-5">
                    <p className="font-nav text-[11px] uppercase tracking-[0.18em] text-ink-muted">Available Sizes</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selected.sizes.map((s) => (
                        <span
                          key={s}
                          className="inline-flex h-9 min-w-[2.5rem] items-center justify-center rounded-full border border-ink/20 px-3 font-nav text-xs font-semibold text-ink"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <a
                href={SITE.registerUrl}
                onClick={(e) => {
                  setSelected(null);
                  if (SITE.registerUrl.startsWith('#')) {
                    e.preventDefault();
                    scrollToTarget(SITE.registerUrl);
                  }
                }}
                className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-night font-nav text-[12px] font-semibold uppercase tracking-[0.18em] text-gold transition-colors hover:bg-dusk-1"
              >
                <span>Reserve This Piece</span>
                <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
