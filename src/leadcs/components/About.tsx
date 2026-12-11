import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Play } from 'lucide-react';
import { ABOUT, SITE } from '../data';
import { prefersReducedMotion } from '../lib/motion';
import AftermovieModal from './AftermovieModal';

/**
 * About, right after the hero: the headline, what LeadCS is, the key facts and
 * last year's aftermovie. The headline lines rise in as it comes into view.
 */
export default function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-line]', {
        yPercent: 110,
        duration: 1.4,
        ease: 'expo.out',
        stagger: 0.12,
        scrollTrigger: { trigger: sectionRef.current, start: 'top 75%' },
      });
      gsap.from('[data-about-rise]', {
        opacity: 0,
        y: 24,
        duration: 1.4,
        ease: 'expo.out',
        stagger: 0.15,
        scrollTrigger: { trigger: sectionRef.current, start: 'top 55%' },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const posterUrl = SITE.aftermovieYoutubeId ? `https://i.ytimg.com/vi/${SITE.aftermovieYoutubeId}/hqdefault.jpg` : '/assets/hero-explorer.jpg';

  return (
    <section id="about" ref={sectionRef} className="relative -mt-px bg-night px-5 pb-24 pt-24 md:px-10 md:pb-32 md:pt-36 lg:px-12">
      <h2 className="font-monument text-[clamp(2.3rem,6.2vw,6rem)] font-medium uppercase leading-[1.02] tracking-[0.04em] text-papyrus">
        <span className="block overflow-hidden pb-[0.08em]">
          <span data-hero-line className="block">
            {ABOUT.title[0]}
          </span>
        </span>
        <span className="block overflow-hidden pb-[0.08em]">
          <span data-hero-line className="text-gold-sheen block">
            {ABOUT.title[1]}
          </span>
        </span>
      </h2>
      <div className="mt-14 grid gap-12 md:mt-20 md:grid-cols-12">
        <div className="md:col-span-5">
          <p data-about-rise className="max-w-[46ch] font-body text-[clamp(1.05rem,1.4vw,1.3rem)] font-light leading-[1.75] text-papyrus/85">
            {ABOUT.statement}
          </p>
          <dl data-about-rise className="mt-12 grid grid-cols-3 gap-5 border-t border-gold/20 pt-8 md:gap-10">
            {ABOUT.facts.map((f) => (
              <div key={f.label}>
                <dt className="eyebrow text-papyrus/60">{f.label}</dt>
                <dd className="tabular mt-3 whitespace-nowrap font-monument text-[clamp(1.05rem,1.8vw,1.7rem)] font-medium uppercase leading-none tracking-[0.06em] text-gold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <button
          data-about-rise
          type="button"
          onClick={() => setModalOpen(true)}
          aria-label={ABOUT.playLabel}
          className="group relative aspect-video w-full overflow-hidden rounded-md bg-black text-left md:col-span-6 md:col-start-7"
        >
          <img src={posterUrl} alt="" className="h-full w-full object-cover transition-transform duration-[1.6s] ease-[var(--ease-expo)] group-hover:scale-105" />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-night/50">
            <span className="grid h-16 w-16 place-items-center rounded-full border border-gold/80 text-papyrus transition-colors duration-700 ease-[var(--ease-expo)] group-hover:bg-gold group-hover:text-night">
              <Play size={20} strokeWidth={1.4} fill="currentColor" className="ml-0.5" />
            </span>
            <span className="eyebrow text-papyrus/90">{ABOUT.playLabel}</span>
          </span>
        </button>
      </div>
      <AftermovieModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </section>
  );
}
