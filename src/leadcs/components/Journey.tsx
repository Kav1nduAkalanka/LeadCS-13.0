import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Play } from 'lucide-react';
import { ABOUT, COUNTDOWN, FILM, KEEPERS, MERCH, PHOTOS, PROPHECY, SITE, TRIALS } from '../data';
import { getLenis, prefersReducedMotion, scrollToTarget } from '../lib/motion';
import { introTimedOut, markIntroReady } from '../lib/ready';
import { switchToTheme } from '../lib/audio';
import { SECTIONS, type SectionId } from './world/route';
import type { World } from './world/World';
import Hero from './Hero';
import About from './About';
import Sunrise from './Sunrise';
import PhotoSlideshow from './PhotoSlideshow';
import Merch from './Merch';
import AftermovieModal from './AftermovieModal';
import InfiniteLayersShowcase from './InfiniteLayersShowcase';

/* ------------------------------------------------------------------
   The page as one journey: a sticky canvas draws the temple world
   (world/World.ts) and scroll moves the camera from station to station
   (world/route.ts). Each section is an HTML panel that fades in while
   the camera rests at its station. Anchors (#about, #showcase, #merch)
   sit at their stations' scroll positions, so the navbar still works.
   Reduced motion, no WebGL or a failed load: the plain sections instead.
------------------------------------------------------------------- */

/** Scroll length of the journey, in screens. */
const SCREENS = 26;
/** How long a panel takes to fade in or out, in progress. */
const FADE = 0.022;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const win = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const at = (id: SectionId) => SECTIONS.find((s) => s.id === id)!.at;

/** Three trials, one per column bay: the camera passes each key in the hypostyle. */
const TRIAL_AT = [0.45, 0.5, 0.56];

const canWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};

function daysUntil(iso: string) {
  const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
  return Math.max(0, d);
}

const go = (href: string) => (e: React.MouseEvent) => {
  if (!href.startsWith('#')) return;
  e.preventDefault();
  scrollToTarget(href);
};

/** A panel: hidden until its window, then readable and clickable. */
function Panel({ w, className = '', children, label }: { w: readonly [number, number]; className?: string; children: React.ReactNode; label?: string }) {
  return (
    <div data-panel={`${w[0]},${w[1]}`} aria-label={label} role={label ? 'group' : undefined} className={`invisible absolute opacity-0 ${className}`}>
      {children}
    </div>
  );
}

const shade = '[text-shadow:0_2px_18px_rgba(0,0,0,0.75),0_0_2px_rgba(0,0,0,0.5)]';
const card = 'rounded-[22px] border border-gold/20 bg-night/55 backdrop-blur-md';

export default function Journey() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
    const canvas = canvasRef.current!;
    const panels = Array.from(el.querySelectorAll<HTMLElement>('[data-panel]')).map((node) => {
      const [a, b] = node.dataset.panel!.split(',').map(Number);
      return { node, a, b };
    });
    const flash = el.querySelector<HTMLElement>('[data-flash]')!;
    const skip = el.querySelector<HTMLElement>('[data-skip]')!;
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

    const show = (node: HTMLElement, a: number, rise = 0) => {
      node.style.opacity = a.toFixed(3);
      node.style.visibility = a > 0.002 ? 'visible' : 'hidden';
      if (rise) node.style.transform = `translate3d(0, ${((1 - a) * rise).toFixed(1)}px, 0)`;
      const live = a > 0.6;
      node.style.pointerEvents = live ? 'auto' : 'none';
      node.inert = !live;
    };

    const render = (p: number) => {
      panels.forEach(({ node, a, b }) => {
        const k = a <= 0 ? 1 - win(p, b, b + FADE) : easeOut(win(p, a - FADE, a)) * (1 - win(p, b, b + FADE));
        show(node, b >= 1 ? easeOut(win(p, a - FADE, a)) : k, 18);
      });
      const f = world?.flash(p) ?? 0;
      flash.style.opacity = f.toFixed(3);
      flash.style.visibility = f > 0.002 ? 'visible' : 'hidden';
      show(skip, p < at('hero')[0] - 0.02 ? 1 : 0);
      showNav(p >= at('hero')[0] - 0.02);
      if (p >= 0.2) switchToTheme();
      world?.setProgress(p);
    };

    render(0);
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => render(self.progress),
      onLeave: () => render(1),
      onEnterBack: (self) => render(self.progress),
    });

    /* Skip the opening: glide to the hero's station. */
    const onSkip = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const len = el.offsetHeight - window.innerHeight;
      const y = top + len * ((at('hero')[0] + at('hero')[1]) / 2);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: 2.6, force: true });
      else window.scrollTo(0, y);
    };
    skip.addEventListener('click', onSkip);

    const sync = () => {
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
          canvas,
          onReady: () => {
            worldReady = true;
            render(st.progress);
            sync();
            markIntroReady();
          },
          onError: () => setMode('static'),
        });
        if (location.hostname === 'localhost') (window as unknown as { __world: World }).__world = world;
      })
      .catch(() => setMode('static'));

    const vis = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      sync();
    });
    vis.observe(el);
    const onResize = () => world?.resize();
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      st.kill();
      skip.removeEventListener('click', onSkip);
      showNav(true);
      vis.disconnect();
      window.removeEventListener('resize', onResize);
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

  /** Where a station sits in the page, for its anchor: the middle of its window. */
  const anchor = (id: string, s: SectionId) => {
    const [a, b] = at(s);
    return <div id={id} aria-hidden="true" className="pointer-events-none absolute left-0 h-px w-px" style={{ top: `calc(${(a + b) / 2} * (${SCREENS * 100}vh - 100svh))` }} />;
  };
  const days = daysUntil(COUNTDOWN.start);

  return (
    <section id="home" ref={sectionRef} aria-label="LeadCS 13.0: the journey through the temple" className="relative bg-night" style={{ height: `${SCREENS * 100}vh` }}>
      {anchor('about', 'about')}
      {anchor('showcase', 'showcase')}
      {anchor('merch', 'merch')}

      <div className="sticky top-0 h-[100svh] w-full overflow-clip bg-night text-papyrus">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        {/* a soft vignette so panels read over any frame */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(18,12,8,0.45)_100%)]" />

        {/* Opening */}
        <Panel w={at('home')} className="pointer-events-none inset-0">
          <div className="absolute inset-x-0 top-[11svh] flex flex-col items-center gap-3 px-6 text-center">
            <p className={`font-monument text-[clamp(0.95rem,1.7vw,1.35rem)] font-medium uppercase tracking-[0.22em] text-papyrus/90 ${shade}`}>{FILM.presenter}</p>
            <p className={`font-body text-[clamp(0.7rem,0.95vw,0.82rem)] font-medium uppercase tracking-[0.45em] text-gold/85 ${shade}`}>presents</p>
          </div>
          <div className="absolute inset-x-0 bottom-[6vh] flex flex-col items-center gap-3">
            <span className={`font-body text-[clamp(0.7rem,0.95vw,0.82rem)] font-medium uppercase tracking-[0.45em] text-papyrus/80 ${shade}`}>Scroll to enter</span>
            <span className="scroll-line block h-12 w-px overflow-hidden bg-papyrus/20" />
          </div>
        </Panel>

        {/* Hero: before the colossi */}
        <Panel w={at('hero')} className="inset-0" label="LeadCS 13.0">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-night/55 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[35%] bg-gradient-to-t from-night/70 to-transparent" />
          <div className="absolute inset-x-0 top-[clamp(92px,13vh,150px)] flex flex-col items-center px-6 text-center">
            <h1 className={`font-display text-[clamp(3.2rem,8.4vw,7.2rem)] font-normal uppercase leading-[0.95] tracking-[0.06em] text-papyrus ${shade}`}>
              Lead CS <span className="text-gold-sheen [text-shadow:none]">{SITE.edition}</span>
            </h1>
            <p className={`mt-4 font-body text-[clamp(0.9rem,1.25vw,1.1rem)] font-semibold uppercase tracking-[0.2em] text-papyrus/90 ${shade}`}>
              {SITE.tagline}
              <span className="mx-3 text-gold">·</span>
              {SITE.dates}
            </p>
          </div>
          <div className="absolute inset-x-0 bottom-[max(6vh,28px)] flex items-center justify-center gap-3 md:gap-4">
            <a href={SITE.registerUrl} onClick={go(SITE.registerUrl)} className="btn-gold inline-flex h-12 items-center rounded-full px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] md:h-14 md:px-11 md:text-[13px]">
              Register
            </a>
            <a href="#merch" onClick={go('#merch')} className="inline-flex h-12 items-center rounded-full border border-papyrus/50 bg-night/35 px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] text-papyrus backdrop-blur-[3px] transition-colors duration-700 hover:border-papyrus hover:bg-papyrus hover:text-ink md:h-14 md:px-11 md:text-[13px]">
              Merch
            </a>
          </div>
        </Panel>

        {/* About: the open court */}
        <Panel w={at('about')} className="inset-y-0 left-0 flex w-full items-end md:w-[min(46rem,52vw)] md:items-center" label="About">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/85 via-night/40 to-transparent md:bg-gradient-to-r md:from-night/80 md:via-night/45" />
          <div className="relative px-6 pb-[8vh] md:px-12 md:pb-0">
            <p className="eyebrow text-gold/90">{ABOUT.chapter}</p>
            <h2 className="mt-4 font-monument text-[clamp(2rem,4.4vw,4rem)] font-medium uppercase leading-[1.02] tracking-[0.04em]">
              {ABOUT.title[0]} <span className="text-gold-sheen block">{ABOUT.title[1]}</span>
            </h2>
            <p className="mt-6 max-w-[46ch] font-body text-[clamp(0.98rem,1.2vw,1.15rem)] font-light leading-[1.7] text-papyrus/90">{ABOUT.statement}</p>
            <dl className="mt-7 grid max-w-[30rem] grid-cols-3 gap-4 border-t border-gold/25 pt-5">
              {ABOUT.facts.map((f) => (
                <div key={f.label}>
                  <dt className="eyebrow text-papyrus/55">{f.label}</dt>
                  <dd className="mt-1.5 font-monument text-[clamp(0.95rem,1.3vw,1.2rem)] font-medium tracking-[0.04em]">{f.value}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={() => setFilm(true)} className="mt-7 inline-flex h-12 items-center gap-3 rounded-full border border-gold/60 bg-night/40 pl-2 pr-6 transition-colors duration-500 hover:border-gold hover:bg-gold/15">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold text-night">
                <Play size={14} fill="currentColor" aria-hidden="true" />
              </span>
              <span className="eyebrow text-papyrus/90">{ABOUT.playLabel}</span>
            </button>
          </div>
        </Panel>

        {/* Prophecy: under the painted figure */}
        <Panel w={at('prophecy')} className="inset-x-0 bottom-0 flex justify-center px-6 pb-[10vh]" label="The prophecy">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55vh] bg-gradient-to-t from-night/85 to-transparent" />
          <div className="relative text-center">
            <p className="eyebrow text-gold/90">The Prophecy</p>
            <p className={`mt-4 font-monument text-[clamp(1.6rem,3.6vw,3.2rem)] font-medium uppercase leading-[1.15] tracking-[0.05em] ${shade}`}>{PROPHECY.crown}</p>
            <p className="mt-5 font-monument text-[clamp(1rem,1.6vw,1.35rem)] uppercase tracking-[0.3em] text-papyrus/80">
              {PROPHECY.you} <span className="text-gold-sheen">{PROPHECY.together}</span>
            </p>
          </div>
        </Panel>

        {/* The three trials, one per bay of columns */}
        {TRIALS.map((t, i) => (
          <Panel key={t.name} w={[TRIAL_AT[i] - 0.012, TRIAL_AT[i] + 0.014]} className="bottom-[8vh] left-1/2 w-[min(34rem,88vw)] -translate-x-1/2" label={`Trial ${t.numeral}`}>
            <div className={`${card} px-7 py-6 text-center`}>
              <p className="eyebrow text-gold/90">The Three Trials · {t.numeral} of III</p>
              <h3 className="mt-3 font-monument text-[clamp(1.3rem,2.3vw,2rem)] font-medium uppercase tracking-[0.05em]">{t.name}</h3>
              <p className="mt-3 font-body text-[clamp(0.95rem,1.1vw,1.08rem)] font-light leading-[1.65] text-papyrus/85">{t.text}</p>
            </div>
          </Panel>
        ))}

        {/* Showcase: the sanctuary hall */}
        <Panel w={at('showcase')} className="inset-x-0 bottom-[6vh] flex flex-col items-center px-6" label="Hall of memories">
          <p className="eyebrow text-gold/90">The Hall of Memories</p>
          <h2 className={`mt-3 text-center font-monument text-[clamp(1.6rem,3.2vw,2.8rem)] font-medium uppercase tracking-[0.05em] ${shade}`}>LeadCS through the years</h2>
          <div className="mt-6 flex gap-3 md:gap-4">
            {PHOTOS.filter((ph) => ph.src).slice(0, 4).map((ph, i) => (
              <img key={ph.src} src={ph.src} alt={ph.caption} loading="lazy" className={`h-[clamp(84px,14vh,150px)] w-[clamp(64px,11vw,200px)] rounded-[14px] border border-gold/30 object-cover shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)] ${i === 3 ? 'hidden md:block' : ''}`} />
            ))}
          </div>
          <button type="button" onClick={() => setGallery(true)} className="mt-6 inline-flex h-12 items-center gap-3 rounded-full border border-papyrus/40 bg-night/45 px-7 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] backdrop-blur-sm transition-colors duration-500 hover:border-papyrus hover:bg-papyrus hover:text-ink">
            View the full showcase <ArrowUpRight size={16} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </Panel>

        {/* Treasury: around the shrine */}
        <Panel w={at('merch')} className="inset-x-0 bottom-[5vh] flex flex-col items-center px-4" label="Merch: the treasury">
          <p className="eyebrow text-gold/90">The Treasury · Merch</p>
          <div className="mt-4 grid w-full max-w-[64rem] grid-cols-2 gap-3 md:grid-cols-4">
            {MERCH.map((m) => (
              <div key={m.name} className={`${card} px-4 py-4`}>
                <span aria-hidden="true" className="block h-2 w-10 rounded-full" style={{ background: m.color === m.altColor ? m.color : `linear-gradient(90deg, ${m.color} 50%, ${m.altColor} 50%)`, boxShadow: '0 0 0 1px rgba(233,201,131,0.35)' }} />
                <h3 className="mt-3 font-monument text-[clamp(0.9rem,1.2vw,1.05rem)] font-medium uppercase tracking-[0.05em]">{m.name}</h3>
                <p className="mt-1 font-body text-[13px] font-light text-papyrus/70">{m.note}</p>
                <p className="mt-2 font-nav text-[12px] font-semibold uppercase tracking-[0.2em] text-gold">{m.price}</p>
              </div>
            ))}
          </div>
          <a href={SITE.registerUrl} onClick={go(SITE.registerUrl)} className="btn-gold mt-5 inline-flex h-12 items-center rounded-full px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em]">
            Reserve yours
          </a>
        </Panel>

        {/* Keepers: the colossi from above */}
        <Panel w={at('keepers')} className="inset-x-0 bottom-[6vh] flex flex-col items-center px-5" label="The keepers">
          <p className="eyebrow text-gold/90">The Keepers · Organising Committee</p>
          <h2 className={`mt-3 text-center font-monument text-[clamp(1.5rem,3vw,2.6rem)] font-medium uppercase tracking-[0.05em] ${shade}`}>Those who guard the gate</h2>
          <ul className="mt-5 grid w-full max-w-[60rem] grid-cols-2 gap-2.5 md:grid-cols-4">
            {KEEPERS.map((k) => (
              <li key={k.role} className={`${card} flex items-center gap-3 px-4 py-3`}>
                <span aria-hidden="true" className="font-[Noto_Sans_Egyptian_Hieroglyphs] text-2xl text-gold">{k.glyph}</span>
                <span>
                  <span className="block font-body text-[13px] font-semibold leading-tight">{k.name}</span>
                  <span className="block font-body text-[12px] font-light leading-tight text-papyrus/70">{k.role}</span>
                </span>
              </li>
            ))}
          </ul>
          <a href="/team.html" className="mt-5 inline-flex items-center gap-2 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] text-papyrus/85 underline decoration-gold/50 underline-offset-8 hover:text-gold">
            Meet the full team <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </a>
        </Panel>

        {/* Claim: over the pylon, the pyramid and the sun ahead */}
        <Panel w={at('claim')} className="inset-x-0 top-[27vh] flex flex-col items-center px-6 text-center" label="Register">
          <p className={`eyebrow text-gold ${shade}`}>The throne is empty</p>
          <h2 className={`mt-4 font-monument text-[clamp(2rem,4.6vw,4.2rem)] font-medium uppercase leading-[1.05] tracking-[0.04em] ${shade}`}>
            Claim your place <span className="block">in the kingdom</span>
          </h2>
          <p className={`mt-5 font-monument text-[clamp(1rem,1.5vw,1.3rem)] uppercase tracking-[0.2em] text-papyrus/90 ${shade}`}>
            <span className="text-gold-sheen [text-shadow:none]">{days}</span> days · {SITE.dates}
          </p>
          <a href={SITE.registerFormUrl} target="_blank" rel="noreferrer" className="btn-gold mt-7 inline-flex h-14 items-center gap-3 rounded-full px-10 font-nav text-[13px] font-semibold uppercase tracking-[0.26em]">
            Register now <ArrowUpRight size={18} strokeWidth={1.6} aria-hidden="true" />
          </a>
        </Panel>

        {/* Apex: the whole temple, then on to the footer */}
        <Panel w={at('contact')} className="inset-x-0 bottom-[7vh] flex flex-col items-center gap-3 px-6 text-center" label="The journey continues">
          <p className={`font-monument text-[clamp(1.2rem,2.2vw,1.9rem)] font-medium uppercase tracking-[0.08em] ${shade}`}>Not one shall wear the crown alone</p>
          <a href="#contact" onClick={go('#contact')} className="eyebrow mt-2 inline-flex items-center gap-2 text-papyrus/80 hover:text-gold">
            Find us <span aria-hidden="true">↓</span>
          </a>
        </Panel>

        <button
          type="button"
          data-skip
          className="eyebrow invisible absolute bottom-[4vh] right-[4vw] z-20 flex min-h-[40px] items-center gap-2 rounded-full border border-papyrus/20 bg-night/40 px-4 text-papyrus/75 opacity-0 backdrop-blur-sm transition-colors duration-500 hover:border-gold hover:text-gold"
        >
          Skip intro
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* the light that hides the cut from the shrine to the sky */}
        <div
          data-flash
          aria-hidden="true"
          className="pointer-events-none invisible absolute inset-0 opacity-0"
          style={{ background: 'radial-gradient(circle at 50% 40%, #fffaf0 0%, #fbe7b0 24%, #f0c463 52%, #e3a83c 76%, #b97a22 100%)' }}
        />
      </div>

      <AftermovieModal open={film} onClose={() => setFilm(false)} />
      {gallery && <InfiniteLayersShowcase photos={PHOTOS} onClose={() => setGallery(false)} onSelectPhoto={() => {}} />}
    </section>
  );
}
