import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Play } from 'lucide-react';
import { ABOUT, COUNTDOWN, FILM, INTRO, MERCH, PARTNERS, PHOTOS, PROPHECY, SITE, TRIALS } from '../data';
import { getLenis, prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { introTimedOut, markIntroReady } from '../lib/ready';
import { switchToTheme } from '../lib/audio';
import { STOPS, type StopId } from './world/route';
import type { World } from './world/World';
import Hero from './Hero';
import About from './About';
import Sunrise from './Sunrise';
import PhotoSlideshow from './PhotoSlideshow';
import Merch from './Merch';
import AftermovieModal from './AftermovieModal';
import InfiniteLayersShowcase from './InfiniteLayersShowcase';

/* ------------------------------------------------------------------
   The page as one journey through the temple.
   The world (world/World.ts) is a fixed canvas behind the page. The page
   itself scrolls normally: the opening, the hero, then a timeline of
   chapters down the right-hand side. Every element with `data-stop` is
   tied to a camera stop (STOPS in world/route.ts); as it reaches a line
   on screen (`data-line`, a fraction of the screen height from the top)
   the camera arrives at its stop. Between two of them the camera rests
   for a while, then moves (DWELL), and the world eases it there.
   Reduced motion, no WebGL or a failed load: the plain sections instead.
------------------------------------------------------------------- */

/** Where on screen a chapter's top "arrives", as a fraction of the screen height. */
const LINE = 0.3;
/** The share of the scroll between two stops at each end where the camera rests. */
const DWELL = 0.24;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const dwell = (t: number) => (t < DWELL ? 0 : t > 1 - DWELL ? 1 : smoothstep((t - DWELL) / (1 - 2 * DWELL)));

const canWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};

const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));

const go = (href: string) => (e: React.MouseEvent) => {
  if (!href.startsWith('#')) return;
  e.preventDefault();
  scrollToTarget(href);
};

const shade = '[text-shadow:0_2px_18px_rgba(0,0,0,0.7),0_0_2px_rgba(0,0,0,0.45)]';

/** One chapter on the timeline: its dot, the chapter line, then its content rising in. */
function Chapter({ stop, id, numeral, place, title, children, last = false }: { stop: StopId; id?: string; numeral: string; place: string; title: React.ReactNode; children?: React.ReactNode; last?: boolean }) {
  return (
    <article id={id} data-stop={stop} data-entry className={`relative pl-9 ${last ? 'pb-[42vh]' : 'pb-[62vh]'}`}>
      <span data-dot aria-hidden="true" className="tl-dot absolute left-0 top-[0.35rem] h-[11px] w-[11px] rounded-full" />
      <div className="tl-body">
        <p data-r className="eyebrow text-gold/90" style={{ ['--i' as string]: 0 }}>
          Chapter {numeral} <span className="mx-1.5 text-papyrus/40">·</span> {place}
        </p>
        <h2 data-r className={`mt-3 font-monument text-[clamp(1.55rem,2.5vw,2.25rem)] font-medium uppercase leading-[1.08] tracking-[0.04em] ${shade}`} style={{ ['--i' as string]: 1 }}>
          {title}
        </h2>
        <div data-r className="mt-4 font-body text-[clamp(0.96rem,1.08vw,1.06rem)] font-light leading-[1.7] text-papyrus/88" style={{ ['--i' as string]: 2 }}>
          {children}
        </div>
      </div>
    </article>
  );
}

export default function Journey() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'world' | 'static'>(() => (prefersReducedMotion() || !canWebGL() ? 'static' : 'world'));
  const [film, setFilm] = useState(false);
  const [gallery, setGallery] = useState(false);

  useEffect(() => {
    if (mode === 'static') {
      markIntroReady();
      ScrollTrigger.refresh();
      return;
    }
    const el = sectionRef.current!;
    const stage = el.querySelector<HTMLElement>('[data-stage]')!;
    const skip = el.querySelector<HTMLElement>('[data-skip]')!;
    const entries = Array.from(el.querySelectorAll<HTMLElement>('[data-entry]'));
    const nav = document.querySelector<HTMLElement>('[data-site-nav]');
    let navOn: boolean | null = null;
    const showNav = (on: boolean) => {
      if (!nav || on === navOn) return;
      navOn = on;
      nav.style.opacity = on ? '' : '0';
      nav.inert = !on;
      nav.setAttribute('aria-hidden', on ? 'false' : 'true');
    };
    let world: World | null = null;
    let worldReady = false;
    let inView = true;
    let cancelled = false;

    /* where each stop's element arrives, in page scroll */
    type Anchor = { at: number; p: number; node: HTMLElement };
    let anchors: Anchor[] = [];
    const measure = () => {
      const ih = window.innerHeight;
      anchors = Array.from(el.querySelectorAll<HTMLElement>('[data-stop]')).map((node) => {
        const top = node.getBoundingClientRect().top + window.scrollY;
        const line = node.dataset.line ? Number(node.dataset.line) : LINE;
        return { at: Math.max(0, top - line * ih), p: STOPS[node.dataset.stop as StopId], node };
      });
      anchors.sort((a, b) => a.at - b.at);
    };

    let active: HTMLElement | null = null;
    const update = () => {
      if (!anchors.length) return;
      const y = window.scrollY;
      let p = anchors[0].p;
      let near = anchors[0];
      if (y >= anchors[anchors.length - 1].at) {
        p = anchors[anchors.length - 1].p;
        near = anchors[anchors.length - 1];
      } else {
        for (let i = 0; i < anchors.length - 1; i++) {
          const a = anchors[i], b = anchors[i + 1];
          if (y < b.at) {
            const t = clamp01((y - a.at) / Math.max(1, b.at - a.at));
            p = a.p + (b.p - a.p) * dwell(t);
            near = t < 0.5 ? a : b;
            break;
          }
        }
      }
      world?.setTarget(p);
      // the chapter being read lights its dot
      const hit = near.node.hasAttribute('data-entry') ? near.node : null;
      if (hit !== active) {
        active?.removeAttribute('data-active');
        hit?.setAttribute('data-active', '');
        active = hit;
      }
      const hero = anchors.find((a) => a.node.dataset.stop === 'hero');
      const heroAt = hero ? hero.at : 0;
      showNav(y >= heroAt * 0.85);
      const s = y < heroAt * 0.5;
      skip.style.opacity = s ? '1' : '0';
      skip.style.visibility = s ? 'visible' : 'hidden';
      skip.inert = !s;
      if (y >= heroAt * 0.9) switchToTheme();
    };

    measure();
    update();
    const onScroll = () => update();
    const onResize = () => {
      world?.resize();
      measure();
      update();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(() => {
      measure();
      update();
    });
    ro.observe(el);

    /* chapters rise in once, as they come into view */
    const reveal = new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.setAttribute('data-in', '');
          reveal.unobserve(e.target);
        }),
      { rootMargin: '0px 0px -14% 0px' }
    );
    entries.forEach((n) => reveal.observe(n));

    /* Skip the opening: glide down to the hero. */
    const onSkip = () => {
      const hero = anchors.find((a) => a.node.dataset.stop === 'hero');
      const y = hero ? hero.at : window.innerHeight;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: 2.4, force: true });
      else window.scrollTo(0, y);
    };
    skip.addEventListener('click', onSkip);

    const sync = () => {
      stage.style.visibility = inView ? 'visible' : 'hidden';
      if (world && worldReady && inView) world.start();
      else world?.stop();
    };

    introTimedOut.then(() => {
      if (!cancelled && !worldReady) setMode('static');
    });

    import('./world/World')
      .then(({ World }) => {
        if (cancelled) return;
        world = new World({
          canvas: canvasRef.current!,
          flash: flashRef.current!,
          offset: { from: STOPS.about, amount: 0.13 },
          onReady: () => {
            worldReady = true;
            update();
            world?.setProgress(world.shown); // start where the page already is
            sync();
            markIntroReady();
          },
          onError: () => setMode('static'),
        });
        update();
        if (location.hostname === 'localhost') (window as unknown as { __world: World }).__world = world;
      })
      .catch(() => setMode('static'));

    // the world only draws while the journey is on screen (not behind the footer)
    const vis = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      sync();
    });
    vis.observe(el);
    document.fonts?.ready.then(() => {
      measure();
      update();
    });

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      reveal.disconnect();
      skip.removeEventListener('click', onSkip);
      showNav(true);
      vis.disconnect();
      world?.dispose();
    };
  }, [mode]);

  if (mode === 'static') {
    return (
      <>
        <Hero />
        <About />
        <Sunrise />
        <PhotoSlideshow />
        <Merch />
      </>
    );
  }

  const days = daysUntil(COUNTDOWN.start);
  const photos = PHOTOS.filter((ph) => ph.src).slice(0, 4);

  return (
    <section id="home" ref={sectionRef} aria-label="LeadCS 13.0: the journey through the temple" className="relative bg-night text-papyrus">
      {/* the world, fixed behind the page while the journey is on screen */}
      <div data-stage aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(18,12,8,0.42)_100%)]" />
        {/* the text column reads over a soft shade on the right */}
        <div className="absolute inset-y-0 right-0 hidden w-[52%] bg-gradient-to-l from-night/60 via-night/25 to-transparent md:block" />
        <div className="world-grain absolute inset-0" />
        <div
          ref={flashRef}
          className="invisible absolute inset-0 opacity-0"
          style={{ background: 'radial-gradient(circle at 50% 40%, #fffaf0 0%, #fbe7b0 24%, #f0c463 52%, #e3a83c 76%, #b97a22 100%)' }}
        />
      </div>

      <div className="relative z-10">
        {/* Opening */}
        <div data-stop="opening" data-line="0" className="relative h-[100svh]">
          <div className="absolute inset-x-0 top-[11svh] flex flex-col items-center gap-3 px-6 text-center">
            <p className={`font-monument text-[clamp(0.95rem,1.7vw,1.35rem)] font-medium uppercase tracking-[0.22em] text-papyrus/90 ${shade}`}>{FILM.presenter}</p>
            <p className={`font-body text-[clamp(0.7rem,0.95vw,0.82rem)] font-medium uppercase tracking-[0.45em] text-gold/85 ${shade}`}>presents</p>
          </div>
          <div className="absolute inset-x-0 bottom-[6vh] flex flex-col items-center gap-3">
            <span className={`font-body text-[clamp(0.7rem,0.95vw,0.82rem)] font-medium uppercase tracking-[0.45em] text-papyrus/80 ${shade}`}>Scroll to enter</span>
            <span className="scroll-line block h-12 w-px overflow-hidden bg-papyrus/20" />
          </div>
        </div>
        <div aria-hidden="true" className="h-[60svh]" />

        {/* Hero: before the colossi */}
        <div data-stop="hero" data-line="0" className="relative h-[100svh]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-night/50 to-transparent" />
          <div className="absolute inset-x-0 top-[clamp(92px,13vh,150px)] flex flex-col items-center px-6 text-center">
            <h1 className={`font-display text-[clamp(3.2rem,8.4vw,7.2rem)] font-normal uppercase leading-[0.95] tracking-[0.06em] ${shade}`}>
              Lead CS <span className="text-gold-sheen [text-shadow:none]">{SITE.edition}</span>
            </h1>
            <p className={`mt-4 font-body text-[clamp(0.9rem,1.25vw,1.1rem)] font-semibold uppercase tracking-[0.2em] text-papyrus/90 ${shade}`}>
              {SITE.tagline}
              <span className="mx-3 text-gold">·</span>
              {SITE.dates}
            </p>
            <p className={`mt-3 font-body text-[clamp(0.85rem,1vw,0.98rem)] font-light text-papyrus/80 ${shade}`}>A two-day leadership seminar by {SITE.org}</p>
          </div>
          <div className="absolute inset-x-0 bottom-[max(7vh,28px)] flex items-center justify-center gap-3 md:gap-4">
            <a href={SITE.registerUrl} onClick={go(SITE.registerUrl)} className="btn-gold inline-flex h-12 items-center rounded-full px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] md:h-14 md:px-11 md:text-[13px]">
              Register
            </a>
            <a href="#merch" onClick={go('#merch')} className="inline-flex h-12 items-center rounded-full border border-papyrus/50 bg-night/35 px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] text-papyrus backdrop-blur-[3px] transition-colors duration-700 hover:border-papyrus hover:bg-papyrus hover:text-ink md:h-14 md:px-11 md:text-[13px]">
              Shop merch
            </a>
          </div>
        </div>

        {/* The timeline: one chapter per room of the temple */}
        <div className="timeline relative mx-auto w-[min(30rem,88vw)] pt-[34vh] md:ml-auto md:mr-[6vw]">
          <Chapter stop="about" id="about" numeral="I" place="The Open Court" title={<>{ABOUT.title[0]} <span className="text-gold-sheen [text-shadow:none]">{ABOUT.title[1]}</span></>}>
            <p>{ABOUT.statement}</p>
            <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-gold/25 pt-4">
              {ABOUT.facts.map((f) => (
                <div key={f.label}>
                  <dt className="eyebrow text-papyrus/55">{f.label}</dt>
                  <dd className="mt-1 font-monument text-[1rem] font-medium tracking-[0.04em] text-papyrus">{f.value}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={() => setFilm(true)} className="mt-6 inline-flex h-11 items-center gap-3 rounded-full border border-gold/60 bg-night/40 pl-1.5 pr-5 transition-colors duration-500 hover:border-gold hover:bg-gold/15">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold text-night">
                <Play size={13} fill="currentColor" aria-hidden="true" />
              </span>
              <span className="eyebrow text-papyrus/90">{ABOUT.playLabel}</span>
            </button>
          </Chapter>

          <Chapter stop="prophecy" numeral="II" place="The Painted Portico" title={PROPHECY.crown}>
            <p className="font-monument text-[1.05rem] uppercase tracking-[0.3em] text-papyrus/85">
              {PROPHECY.you} <span className="text-gold-sheen">{PROPHECY.together}</span>
            </p>
          </Chapter>

          {TRIALS.map((t, i) => (
            <Chapter key={t.name} stop={(['trial1', 'trial2', 'trial3'] as const)[i]} numeral={['III', 'IV', 'V'][i]} place={`The Hypostyle · Trial ${t.numeral}`} title={t.name}>
              <p>{t.text}</p>
            </Chapter>
          ))}

          <Chapter stop="gallery" id="showcase" numeral="VI" place="The Sanctuary" title="The Hall of Memories">
            <p>Walk through the faces, the games and the quiet moments of LeadCS 12.0.</p>
            {photos.length > 0 && (
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {photos.map((ph) => (
                  <img key={ph.src} src={ph.src} alt={ph.caption} loading="lazy" className="aspect-[4/3] w-full rounded-[12px] border border-gold/25 object-cover" />
                ))}
              </div>
            )}
            <button type="button" onClick={() => setGallery(true)} className="mt-5 inline-flex h-11 items-center gap-2.5 rounded-full border border-papyrus/40 bg-night/45 px-6 font-nav text-[12px] font-semibold uppercase tracking-[0.22em] backdrop-blur-sm transition-colors duration-500 hover:border-papyrus hover:bg-papyrus hover:text-ink">
              View the full showcase <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </Chapter>

          <Chapter stop="story" numeral="VII" place="The Shrine" title="The Prophecy of the Pharaoh">
            <div className="space-y-2.5">
              {INTRO.subtitles.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </Chapter>

          <Chapter stop="merch" id="merch" numeral="VIII" place="The Treasury" title="Official Merch">
            <p>Gear for the kingdom. Pick a piece, or take the full set.</p>
            <ul className="mt-5 divide-y divide-gold/15 border-y border-gold/20">
              {MERCH.map((m) => (
                <li key={m.name} className="flex items-center gap-3 py-3">
                  <span aria-hidden="true" className="h-7 w-7 shrink-0 rounded-full" style={{ background: m.color === m.altColor ? m.color : `linear-gradient(135deg, ${m.color} 50%, ${m.altColor} 50%)`, boxShadow: '0 0 0 1px rgba(233,201,131,0.4)' }} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-monument text-[0.95rem] font-medium uppercase tracking-[0.05em] text-papyrus">{m.name}</span>
                    <span className="block text-[13px] text-papyrus/65">{m.note}</span>
                  </span>
                  <span className="font-nav text-[12px] font-semibold uppercase tracking-[0.18em] text-gold">{m.price}</span>
                </li>
              ))}
            </ul>
            <a href={SITE.registerUrl} onClick={go(SITE.registerUrl)} className="btn-gold mt-6 inline-flex h-11 items-center rounded-full px-7 font-nav text-[12px] font-semibold uppercase tracking-[0.22em]">
              Reserve yours
            </a>
          </Chapter>

          <Chapter stop="partners" numeral="IX" place="Those Who Walk With Us" title="Partners">
            <p className="eyebrow text-papyrus/55">Presenting partner</p>
            <p className="mt-1.5 font-monument text-[1.15rem] font-medium uppercase tracking-[0.06em] text-papyrus">{PARTNERS.presenting.name}</p>
            <p className="mt-2">{PARTNERS.presenting.text}</p>
            {PARTNERS.current.length > 0 ? (
              <ul className="mt-5 flex flex-wrap gap-3">
                {PARTNERS.current.map((pt) => (
                  <li key={pt.name}>
                    <a href={pt.url} target="_blank" rel="noreferrer">
                      <img src={pt.logoSrc} alt={pt.name} className="h-10 w-auto" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-papyrus/65">Partner announcements are coming soon.</p>
            )}
            <p className="mt-4">{PARTNERS.pitch}</p>
            <a href={`mailto:${SITE.email}?subject=${encodeURIComponent('Partnering with LeadCS 13.0')}`} className="mt-5 inline-flex h-11 items-center gap-2.5 rounded-full border border-papyrus/40 bg-night/45 px-6 font-nav text-[12px] font-semibold uppercase tracking-[0.22em] backdrop-blur-sm transition-colors duration-500 hover:border-papyrus hover:bg-papyrus hover:text-ink">
              {PARTNERS.cta} <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </a>
          </Chapter>

          <Chapter stop="claim" numeral="X" place="The Summit" title="Claim your place in the kingdom" last>
            <p className="font-monument text-[1.05rem] uppercase tracking-[0.2em] text-papyrus/90">
              <span className="text-gold-sheen">{days}</span> days <span className="text-papyrus/40">·</span> {SITE.dates}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={SITE.registerFormUrl} target="_blank" rel="noreferrer" className="btn-gold inline-flex h-12 items-center gap-2.5 rounded-full px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em]">
                Register now <ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true" />
              </a>
              <a href="#merch" onClick={go('#merch')} className="inline-flex h-12 items-center rounded-full border border-papyrus/45 bg-night/40 px-7 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] backdrop-blur-sm transition-colors duration-500 hover:border-papyrus hover:bg-papyrus hover:text-ink">
                Shop merch
              </a>
            </div>
          </Chapter>
        </div>
      </div>

      <button
        type="button"
        data-skip
        className="eyebrow invisible fixed bottom-[4vh] right-[4vw] z-20 flex min-h-[40px] items-center gap-2 rounded-full border border-papyrus/20 bg-night/40 px-4 text-papyrus/75 opacity-0 backdrop-blur-sm transition-[opacity,color,border-color] duration-500 hover:border-gold hover:text-gold"
      >
        Skip intro
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <AftermovieModal open={film} onClose={() => setFilm(false)} />
      {gallery && <InfiniteLayersShowcase photos={PHOTOS} onClose={() => setGallery(false)} onSelectPhoto={() => {}} />}
    </section>
  );
}
