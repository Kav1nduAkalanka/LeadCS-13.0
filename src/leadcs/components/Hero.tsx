import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SITE } from '../data';
import { prefersReducedMotion, scrollToTarget } from '../lib/motion';

/**
 * The hero: the poster, the title, Register / Merch and the cue down to About.
 * - `layer`: drawn inside the intro's sticky stage as its final frame; the intro's
 *   scroll timeline fades it in under the gold flash and plays the title in
 *   (via `data-hero-*` attributes). No animation of its own.
 * - otherwise a plain first section (reduced motion / no WebGL): the title plays
 *   in once the visitor clicks Enter on the loader (`leadcs:enter`).
 */
export default function Hero({ layer = false }: { layer?: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (layer) return;
    const el = root.current!;
    const chars = el.querySelectorAll('[data-tchar]');
    const details = el.querySelectorAll('[data-details]');
    const img = el.querySelector('[data-hero-img]');
    if (prefersReducedMotion()) {
      gsap.set([chars, details], { opacity: 1 });
      return;
    }
    gsap.set(chars, { opacity: 0, y: 40 });
    gsap.set(details, { opacity: 0, y: 14 });
    gsap.set(img, { scale: 1.12 });
    const play = () => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to(img, { scale: 1, duration: 2.6 }, 0)
        .to(chars, { opacity: 1, y: 0, duration: 1.6, stagger: 0.07 }, 0.3)
        .to(details, { opacity: 1, y: 0, duration: 1.4, stagger: 0.18 }, 1.1);
    };
    // the loader locks the page until Enter; without it, play straight away
    if (document.documentElement.classList.contains('is-locked')) {
      window.addEventListener('leadcs:enter', play, { once: true });
      return () => window.removeEventListener('leadcs:enter', play);
    }
    play();
  }, [layer]);

  const go = (href: string) => (e: React.MouseEvent) => {
    if (!href.startsWith('#')) return;
    e.preventDefault();
    scrollToTarget(href);
  };

  const content = (
    <>
      <img data-hero-img src={SITE.heroBgSrc} alt="" className="absolute inset-0 h-full w-full object-cover object-bottom will-change-transform" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(18,12,8,0.28) 0%, rgba(18,12,8,0) 24%, rgba(18,12,8,0) 74%, #120c08 100%)' }}
      />

      <div className="pointer-events-none absolute inset-x-0 top-[clamp(92px,14vh,165px)] z-10 flex flex-col items-center px-6 text-center">
        <h1 className="font-display text-[clamp(3.2rem,8.4vw,7.2rem)] font-normal uppercase leading-[0.95] tracking-[0.06em] text-ink" aria-label={`${SITE.name} ${SITE.edition}`}>
          <span aria-hidden="true">
            {'Lead CS'.split('').map((c, i) => (
              <span key={i} data-tchar className="inline-block">
                {c === ' ' ? ' ' : c}
              </span>
            ))}
            <span data-tchar className="text-gold-bronze ml-[0.25em] inline-block">
              {SITE.edition}
            </span>
          </span>
        </h1>
        <p data-details className="mt-4 font-body text-[clamp(0.9rem,1.25vw,1.1rem)] font-semibold uppercase tracking-[0.2em] text-ink/85">
          {SITE.tagline}
          <span className="mx-3 text-[#8c5214]">·</span>
          {SITE.dates}
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-[max(4vh,22px)] z-10 flex flex-col items-center">
        <div data-details className="mb-[clamp(1.75rem,6vh,4rem)] flex items-center gap-3 md:gap-4">
          <a
            href={SITE.registerUrl}
            onClick={go(SITE.registerUrl)}
            className="btn-gold inline-flex h-12 items-center rounded-full px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] md:h-14 md:px-11 md:text-[13px]"
          >
            Register
          </a>
          <a
            href="#merch"
            onClick={go('#merch')}
            className="inline-flex h-12 items-center rounded-full border border-papyrus/50 bg-night/35 px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] text-papyrus backdrop-blur-[3px] transition-[background-color,border-color,color] duration-700 ease-[var(--ease-expo)] hover:border-papyrus hover:bg-papyrus hover:text-ink md:h-14 md:px-11 md:text-[13px]"
          >
            Merch
          </a>
        </div>
        <a data-details href="#about" onClick={go('#about')} aria-label="Scroll to About" className="group grid h-14 w-14 place-items-center rounded-full border border-gold/85 bg-night/20 text-papyrus backdrop-blur-[2px] transition-[border-color,background-color,transform] duration-500 hover:scale-105 hover:border-gold hover:bg-gold/15">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="scroll-arrow-bob">
            <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </>
  );

  if (layer) {
    return (
      <div ref={root} data-hero-layer className="invisible absolute inset-0 overflow-clip bg-night opacity-0">
        {content}
      </div>
    );
  }
  return (
    <section id="home" ref={root} aria-label={`${SITE.name} ${SITE.edition}`} className="relative h-[100svh] min-h-[560px] w-full overflow-clip bg-night">
      {content}
    </section>
  );
}
