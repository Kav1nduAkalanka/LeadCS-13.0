import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';
import { PHOTOS, type Photo } from '../data';
import { getLenis, prefersReducedMotion } from '../lib/motion';
import InfiniteLayersShowcase from './InfiniteLayersShowcase';
import SectionHeading from './SectionHeading';

/**
 * Editorial spread: each photo once, in a calm two-column rhythm (12-col grid on desktop).
 * One effect: every frame opens from a slight inset while the photo settles from a gentle zoom.
 */
const LAYOUT = [
  { col: 'md:col-span-7 md:col-start-1', aspect: 'aspect-[4/3]' },
  { col: 'md:col-span-4 md:col-start-9 md:mt-[16vh]', aspect: 'aspect-[4/5]' },
  { col: 'md:col-span-5 md:col-start-2', aspect: 'aspect-[4/5]' },
  { col: 'md:col-span-6 md:col-start-7 md:mt-[22vh]', aspect: 'aspect-[4/3]' },
  { col: 'md:col-span-6 md:col-start-1', aspect: 'aspect-[4/3]' },
  { col: 'md:col-span-4 md:col-start-8 md:mt-[14vh]', aspect: 'aspect-[4/5]' },
  { col: 'md:col-span-5 md:col-start-3', aspect: 'aspect-[4/5]' },
  { col: 'md:col-span-5 md:col-start-8 md:mt-[20vh]', aspect: 'aspect-[4/3]' },
];

const FALLBACK = '/assets/prophecy-crowd.jpg';

export default function PhotoSlideshow() {
  const sectionRef = useRef<HTMLElement>(null);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    const isOpen = showcaseOpen || selectedPhoto !== null;
    if (isOpen) getLenis()?.stop();
    else getLenis()?.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPhoto) setSelectedPhoto(null);
        else if (showcaseOpen) setShowcaseOpen(false);
      }
    };
    if (isOpen) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showcaseOpen, selectedPhoto]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || !PHOTOS.length || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      section.querySelectorAll<HTMLElement>('[data-frame]').forEach((frame) => {
        const img = frame.querySelector('img');
        const cap = frame.parentElement?.querySelector('[data-cap]');
        const tl = gsap.timeline({ scrollTrigger: { trigger: frame, start: 'top 88%' } });
        tl.fromTo(frame, { clipPath: 'inset(10% 7% 10% 7%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.out' });
        if (img) tl.fromTo(img, { scale: 1.16 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0);
        if (cap) tl.fromTo(cap, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, 0.35);
      });
    }, section);
    return () => ctx.revert();
  }, []);

  if (!PHOTOS.length) return null;

  return (
    <>
      <section
        ref={sectionRef}
        id="showcase"
        aria-label="LeadCS photo showcase"
        className="relative -mt-px bg-papyrus pb-28 pt-24 text-ink md:pb-40 md:pt-32"
      >
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <SectionHeading align="center" eyebrow="LeadCS 12.0 · Last year" title="Last Year's Showcase" />

          <ul className="mt-20 grid grid-cols-1 gap-x-8 gap-y-16 md:mt-28 md:grid-cols-12 md:gap-y-24">
            {PHOTOS.map((photo, i) => {
              const { col, aspect } = LAYOUT[i % LAYOUT.length];
              return (
              <li key={photo.caption} className={col}>
                <button
                  type="button"
                  onClick={() => setSelectedPhoto(photo)}
                  aria-label={`View ${photo.caption}`}
                  className={`group block w-full ${aspect}`}
                >
                  <span data-frame className="block h-full w-full overflow-hidden bg-papyrus-deep">
                    <img
                      src={photo.src || FALLBACK}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-[1600ms] ease-[var(--ease-expo)] group-hover:scale-[1.04]"
                    />
                  </span>
                </button>
                <p data-cap className="mt-5 flex items-baseline gap-4 border-t border-ink/15 pt-4">
                  <span className="tabular font-monument text-[13px] font-medium text-gold-deep">{String(i + 1).padStart(2, '0')}</span>
                  <span className="font-monument text-[15px] font-medium uppercase tracking-[0.12em] text-ink">{photo.caption}</span>
                  <span className="ml-auto hidden text-[13px] font-light text-ink-muted sm:inline">{photo.detail}</span>
                </p>
              </li>
              );
            })}
          </ul>

          <div className="mt-24 flex justify-center md:mt-32">
            <button
              type="button"
              onClick={() => setShowcaseOpen(true)}
              className="inline-flex h-14 items-center gap-3 rounded-full border border-ink/25 px-9 font-nav text-[12px] font-semibold uppercase tracking-[0.26em] text-ink transition-colors duration-700 ease-[var(--ease-expo)] hover:border-night hover:bg-night hover:text-papyrus"
            >
              View the full showcase
              <ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {showcaseOpen && (
        <InfiniteLayersShowcase
          photos={PHOTOS}
          onClose={() => setShowcaseOpen(false)}
          onSelectPhoto={(photo) => setSelectedPhoto(photo)}
        />
      )}

      {selectedPhoto && (
        <div
          className="showcase-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.caption}
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            type="button"
            className="showcase-lightbox__close"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPhoto(null);
            }}
            aria-label="Close photo"
          >
            Close · Esc
          </button>
          <figure className="showcase-lightbox__figure" onClick={(e) => e.stopPropagation()}>
            <img src={selectedPhoto.src || FALLBACK} alt={selectedPhoto.caption} className="showcase-lightbox__img" />
            <figcaption className="showcase-lightbox__caption">
              <strong className="font-monument text-xl font-medium uppercase tracking-[0.1em] text-papyrus md:text-2xl">{selectedPhoto.caption}</strong>
              <span className="eyebrow text-gold">{selectedPhoto.detail}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
