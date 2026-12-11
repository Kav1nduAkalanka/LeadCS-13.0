import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FILM, SITE } from '../../data';
import { getLenis, prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import { CHAMBER, ChamberWorld, KingdomWorld, kingdomDoor, RuinsWorld, ruinsDoor, Sandstorm, STORM_LEN } from './scenes';

/* ------------------------------------------------------------------
   "The Prophecy". Every beat is a window of scroll progress p ∈ [0, 1].
   Two-number windows are [start, end]; four-number windows fade in
   over [a, b] and out over [c, d]. Retime the film here.
------------------------------------------------------------------- */
const T = {
  // A · the kingdom
  drift: [0, 0.2], // slow push-in on the kingdom
  dusk: [0.09, 0.17], // day fades to dusk
  lines: [
    [0, 0, 0.085, 0.105],
    [0.115, 0.135, 0.19, 0.21],
    [0.3, 0.32, 0.41, 0.43],
    [0.545, 0.565, 0.625, 0.645],
    [0.65, 0.67, 0.73, 0.75],
    [0.755, 0.775, 0.82, 0.84],
  ],
  doorA: [0.2, 0.28], // camera flies into the temple doorway
  // B · the prophecy chamber
  chamberIn: [0.26, 0.34], // fades up from the dark of the doorway
  carve: [0.32, 0.42], // the prophecy carves itself in, line by line
  // centuries pass
  storm: [0.43, 0.58],
  swap: 0.505, // chamber -> ruins, hidden under the storm
  // C · the ruins at night
  ruinsDrift: [0.505, 0.68],
  torches: [0.64, 0.72], // lit one by one
  doorGlow: [0.68, 0.8],
  doorC: [0.77, 0.87], // camera flies into the light
  flood: [0.82, 0.87], // light fills the screen
  presents: [0.855, 0.875, 0.915, 0.935],
  // the hero
  heroIn: [0.925, 0.955], // the light fades away to reveal the hero
  heroSettle: [0.925, 0.99],
  title: [0.945, 0.975],
  details: [0.965, 0.995],
  navOn: 0.955,
} as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const win = (p: number, w: readonly number[]) => clamp01((p - w[0]) / (w[1] - w[0]));
const band = (p: number, w: readonly number[]) => win(p, [w[0], w[1]]) * (1 - win(p, [w[2], w[3]]));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeIn = (x: number) => x * x * x;

export default function Film() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const $ = <E extends Element = HTMLElement>(s: string) => el.querySelector<E>(s)!;
    const $$ = <E extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll<E>(s));
    const layersOf = (world: Element) => Array.from(world.querySelectorAll<SVGGElement>('[data-layer]')).map((g) => ({ g, k: Number(g.dataset.k) }));

    const svg = $<SVGSVGElement>('[data-worlds]');
    const kingdom = $<SVGGElement>('[data-kingdom]');
    const kingdomLayers = layersOf(kingdom);
    const dusk = $$<SVGElement>('[data-dusk]');
    const chamber = $<SVGGElement>('[data-chamber]');
    const carve = $$<SVGRectElement>('[data-carve]');
    const panelGroup = $<SVGGElement>('[data-panel-group]');
    const ruins = $<SVGGElement>('[data-ruins]');
    const ruinsLayers = layersOf(ruins);
    const torchGlows = $$<SVGElement>('[data-torch-glow]');
    const torchImgs = $$<SVGElement>('[data-torch-img]');
    const doorGlow = $<SVGEllipseElement>('[data-door-glow]');
    const rays = $<SVGGElement>('[data-rays]');
    const black = $('[data-black]');
    const storm = $<SVGSVGElement>('[data-storm]');
    const bands = $$<SVGPathElement>('[data-storm-band]').map((b, i) => ({ b, d: Number(b.dataset.stormBand), i }));
    const wisps = $<SVGGElement>('[data-storm-wisps]');
    const flood = $('[data-flood]');
    const presents = $('[data-presents]');
    const hero = $('[data-hero]');
    const heroImg = $('[data-hero-img]');
    const lines = $$('[data-line]');
    const titleChars = $$('[data-tchar]');
    const details = $$('[data-details]');
    const cue = $('[data-cue]');
    const skip = $('[data-skip]');
    const bars = $$('[data-letterbox]');
    const vignette = $('[data-vignette]');
    const grain = $('[data-grain]');
    const nav = document.querySelector<HTMLElement>('[data-site-nav]');

    const fade = (node: HTMLElement, o: number, y = 0) => {
      node.style.opacity = String(o);
      node.style.transform = `translate3d(0, ${y}px, 0)`;
      node.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
    };
    const showWorld = (g: SVGGElement, on: boolean) => (g.style.visibility = on ? 'visible' : 'hidden');

    /* ---------- narrow screens: pull side pieces in, shrink the carved panel ---------- */
    let spread = 1;
    const layout = () => {
      const r = svg.getBoundingClientRect();
      const halfW = Math.min(800, (900 * r.width) / r.height / 2); // visible half-width in viewBox units
      spread = Math.max(0.36, halfW / 800);
      el.querySelectorAll<SVGGElement>('[data-ox]').forEach((g) => {
        const ox = Number(g.dataset.ox);
        g.setAttribute('transform', `translate(${(ox * (spread - 1)).toFixed(1)} 0)`);
      });
      const { panel } = CHAMBER;
      const ps = Math.min(1, (halfW * 2 * 0.92) / panel.w);
      const pcx = panel.x + panel.w / 2;
      const pcy = panel.y + panel.h / 2;
      panelGroup.setAttribute('transform', `translate(${pcx} ${pcy}) scale(${ps.toFixed(3)}) translate(${-pcx} ${-pcy})`);
    };

    /** Fly the camera into `door`: zoom grows by zoom^k per layer while the door slides to the centre. */
    const flyInto = (layers: { g: SVGGElement; k: number }[], door: readonly number[], zoom: number, t: number) => {
      const sx = lerp(door[0], 800, t);
      const sy = lerp(door[1], 450, t);
      for (const { g, k } of layers) {
        g.setAttribute('transform', `translate(${sx.toFixed(2)} ${sy.toFixed(2)}) scale(${Math.pow(zoom, k).toFixed(4)}) translate(${-door[0]} ${-door[1]})`);
      }
    };
    const doorX = (d: readonly [number, number], ox: number) => [d[0] + ox * (spread - 1), d[1]] as const;

    let entered = reduce;
    let lastP = -1;

    const render = (p: number) => {
      lastP = p;

      /* ---------- narration ---------- */
      lines.forEach((line, i) => {
        const w = T.lines[i];
        const o = i === 0 ? (entered ? 1 - win(p, [w[2], w[3]]) : 0) : band(p, w);
        fade(line, o, i === 0 ? -14 * win(p, [w[2], w[3]]) : 14 * (1 - win(p, [w[0], w[1]])) - 14 * win(p, [w[2], w[3]]));
      });
      fade(cue, entered ? 1 - clamp01(p / 0.03) : 0);
      fade(skip, entered ? 1 - win(p, [T.flood[0] - 0.04, T.flood[0]]) : 0);

      /* ---------- A · the kingdom ---------- */
      const aT = easeIn(win(p, T.doorA));
      const kingdomOn = p < T.doorA[1];
      showWorld(kingdom, kingdomOn);
      if (kingdomOn) {
        const dk = easeInOut(win(p, T.dusk));
        dusk.forEach((d) => (d.style.opacity = String(dk)));
        const door = doorX(kingdomDoor(), -160);
        // a gentle drift, then the fly-through
        const drift = 1 + 0.06 * easeInOut(win(p, T.drift));
        flyInto(kingdomLayers, door, drift * Math.exp(Math.log(14) * aT), aT);
      }
      // the dark of the doorway, between the kingdom and the chamber
      black.style.opacity = String(win(p, [T.doorA[0] + 0.045, T.doorA[1] - 0.005]) * (1 - win(p, T.chamberIn)));

      /* ---------- B · the chamber ---------- */
      const chamberOn = p >= T.doorA[1] - 0.01 && p < T.swap;
      showWorld(chamber, chamberOn);
      if (chamberOn) {
        const ci = easeOut(win(p, T.chamberIn));
        chamber.setAttribute('transform', `translate(800 450) scale(${lerp(1.35, 1, ci).toFixed(4)}) translate(-800 -450)`);
        const cv = win(p, T.carve);
        const { panel } = CHAMBER;
        carve.forEach((r, i) => r.setAttribute('width', (panel.w * easeInOut(clamp01(cv * 2 - i))).toFixed(1)));
      }

      /* ---------- sandstorm: centuries pass ---------- */
      const q = win(p, T.storm);
      storm.style.display = q > 0 && q < 1 ? '' : 'none';
      if (q > 0 && q < 1) {
        const travel = STORM_LEN + 1900;
        for (const { b, d, i } of bands) {
          const x = 1700 + d - (travel + 2 * d) * easeInOut(q) - (i % 2 ? 40 : 0);
          b.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
        }
        wisps.setAttribute('transform', `translate(${(1600 - (STORM_LEN + 2600) * q).toFixed(1)} 0)`);
      }

      /* ---------- C · the ruins at night ---------- */
      const ruinsOn = p >= T.swap && p < T.flood[1];
      showWorld(ruins, ruinsOn);
      if (ruinsOn) {
        const cT = easeIn(win(p, T.doorC));
        const drift = 1 + 0.08 * easeInOut(win(p, T.ruinsDrift));
        flyInto(ruinsLayers, ruinsDoor(), drift * Math.exp(Math.log(12) * cT), cT);
        const tl = win(p, T.torches);
        torchGlows.forEach((g, i) => {
          // light from the outside in: 0, 3, then 1, 2
          const order = [0, 2, 3, 1][i];
          const t = clamp01(tl * 4 - order);
          g.style.opacity = String(t);
          torchImgs[i].style.filter = `brightness(${lerp(0.3, 1, t).toFixed(3)})`;
        });
        const gl = easeInOut(win(p, T.doorGlow));
        doorGlow.style.opacity = String(gl);
        doorGlow.setAttribute('rx', (90 + 60 * gl).toFixed(1));
        doorGlow.setAttribute('ry', (110 + 70 * gl).toFixed(1));
        rays.style.opacity = String(gl * 0.9);
      }

      /* ---------- the light, "presents", then the hero ---------- */
      const heroT = win(p, T.heroIn);
      flood.style.opacity = String(easeIn(win(p, T.flood)) * (1 - heroT));
      fade(presents, band(p, T.presents), 16 * (1 - win(p, [T.presents[0], T.presents[1]])) - 20 * win(p, [T.presents[2], T.presents[3]]));
      const heroOn = p >= T.heroIn[0];
      hero.style.visibility = heroOn ? 'visible' : 'hidden';
      heroImg.style.transform = `scale(${lerp(1.12, 1, easeOut(win(p, T.heroSettle))).toFixed(4)})`;
      const ti = win(p, T.title);
      titleChars.forEach((c, i) => {
        const t = clamp01(ti * 1.6 - i * 0.07);
        c.style.opacity = String(t);
        c.style.transform = `translate3d(0, ${(1 - easeOut(t)) * 40}px, 0)`;
      });
      const dt = win(p, T.details);
      details.forEach((d, i) => fade(d, clamp01(dt * 1.5 - i * 0.25), 14 * (1 - dt)));

      /* ---------- chrome ---------- */
      const co = win(p, T.flood);
      bars.forEach((bar) => (bar.style.transform = `scaleY(${1 - co})`));
      vignette.style.opacity = String(1 - co);
      grain.style.opacity = String(0.08 * (1 - co));
      if (nav) {
        const on = p >= T.navOn || p >= 0.999;
        nav.style.opacity = on ? '1' : '0';
        nav.style.pointerEvents = on ? '' : 'none';
      }
    };

    layout();
    const onResize = () => {
      layout();
      render(Math.max(0, lastP));
    };
    window.addEventListener('resize', onResize);

    if (reduce) {
      render(1);
      return () => {
        window.removeEventListener('resize', onResize);
        if (nav) {
          nav.style.opacity = '';
          nav.style.pointerEvents = '';
        }
      };
    }

    render(0);
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => render(self.progress),
      onLeave: () => render(1),
    });

    /* Skip intro: cut into the light of the doorway, then glide onto the hero so the title still plays. */
    const onSkip = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const len = el.offsetHeight - window.innerHeight;
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(top + len * T.flood[1], { immediate: true, force: true });
        lenis.scrollTo(top + len, { duration: 2.6, easing: easeOut, force: true });
      } else {
        window.scrollTo(0, top + len);
      }
    };
    skip.addEventListener('click', onSkip);

    const onEnter = () => {
      entered = true;
      [lines[0], cue, skip].forEach((n) => (n.style.visibility = 'visible'));
      gsap.fromTo([lines[0], cue, skip], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.8, ease: 'expo.out', stagger: 0.5, onComplete: () => render(lastP) });
    };
    window.addEventListener('leadcs:enter', onEnter);

    return () => {
      st.kill();
      skip.removeEventListener('click', onSkip);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('leadcs:enter', onEnter);
      if (nav) {
        nav.style.opacity = '';
        nav.style.pointerEvents = '';
      }
    };
  }, []);

  const toAbout = (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToTarget('#about');
  };
  const toHash = (href: string) => (e: React.MouseEvent) => {
    if (!href.startsWith('#')) return;
    e.preventDefault();
    scrollToTarget(href);
  };

  return (
    <section id="home" ref={root} aria-label={`${SITE.name} ${SITE.edition}`} className="film relative bg-night">
      <div className="sticky top-0 h-[100svh] w-full overflow-clip bg-[#140b07]">
        {/* the three worlds */}
        <svg data-worlds viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <g data-ruins style={{ visibility: 'hidden' }}>
            <RuinsWorld />
          </g>
          <g data-chamber style={{ visibility: 'hidden' }}>
            <ChamberWorld />
          </g>
          <g data-kingdom>
            <KingdomWorld />
          </g>
        </svg>
        <div aria-hidden="true" data-black className="pointer-events-none absolute inset-0 bg-[#0d0604] opacity-0" />

        {/* the hero we land on (main branch poster) */}
        <div data-hero className="absolute inset-0" style={{ visibility: 'hidden' }}>
          <img data-hero-img src={SITE.heroBgSrc} alt="" className="absolute inset-0 h-full w-full object-cover object-bottom will-change-transform" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: 'linear-gradient(180deg, rgba(18,12,8,0.28) 0%, rgba(18,12,8,0) 24%, rgba(18,12,8,0) 74%, #120c08 100%)' }}
          />
        </div>

        {/* sandstorm: centuries pass */}
        <svg data-storm viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" style={{ display: 'none' }} aria-hidden="true">
          <Sandstorm />
        </svg>

        {/* film look */}
        <div aria-hidden="true" data-vignette className="film-vignette pointer-events-none absolute inset-0" />
        <div aria-hidden="true" data-grain className="film-grain pointer-events-none absolute -inset-[50%]" />
        <div aria-hidden="true" data-letterbox className="absolute inset-x-0 top-0 h-[6vh] origin-top bg-[#070403]" />
        <div aria-hidden="true" data-letterbox className="absolute inset-x-0 bottom-0 h-[6vh] origin-bottom bg-[#070403]" />
        <button
          type="button"
          data-skip
          className="eyebrow absolute bottom-0 right-[4vw] z-20 flex h-[6vh] min-h-[36px] items-center gap-2 text-papyrus/60 opacity-0 transition-colors duration-500 hover:text-gold"
          style={{ visibility: 'hidden' }}
        >
          Skip intro
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* narration, as subtitles */}
        <div className="film-subs pointer-events-none absolute inset-x-0 bottom-0 grid h-[34vh] place-items-end justify-items-center px-6 pb-[calc(6vh+4.5vh)] text-center">
          {FILM.narration.map((line, i) => (
            <p key={i} data-line className="film-line col-start-1 row-start-1 max-w-[24ch] opacity-0 md:max-w-[38ch]">
              {line}
            </p>
          ))}
        </div>

        {/* the light from the doorway, and "presents" inside it */}
        <div aria-hidden="true" data-flood className="pointer-events-none absolute inset-0 bg-[#F8EFD2] opacity-0" />
        <div data-presents className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center opacity-0">
          <span className="font-monument text-[clamp(1.4rem,3.4vw,3rem)] font-semibold uppercase tracking-[0.1em] text-[#45190F]">{FILM.presenter}</span>
          <span className="mt-2 font-monument text-[clamp(1rem,1.8vw,1.5rem)] italic tracking-[0.3em] text-[#B0662B]">presents</span>
        </div>

        {/* hero title (same as the main-branch hero) */}
        <div className="pointer-events-none absolute inset-x-0 top-[clamp(92px,14vh,165px)] z-10 flex flex-col items-center px-6 text-center">
          <h1 className="font-display text-[clamp(3.2rem,8.4vw,7.2rem)] font-normal uppercase leading-[0.95] tracking-[0.06em] text-ink" aria-label={`${SITE.name} ${SITE.edition}`}>
            <span aria-hidden="true">
              {'Lead CS'.split('').map((c, i) => (
                <span key={i} data-tchar className="inline-block opacity-0">
                  {c === ' ' ? ' ' : c}
                </span>
              ))}
              <span data-tchar className="text-gold-bronze ml-[0.25em] inline-block opacity-0">
                {SITE.edition}
              </span>
            </span>
          </h1>
          <p data-details className="mt-4 font-body text-[clamp(0.9rem,1.25vw,1.1rem)] font-semibold uppercase tracking-[0.2em] text-ink/85 opacity-0">
            {SITE.tagline}
            <span className="mx-3 text-[#8c5214]">·</span>
            {SITE.dates}
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-[max(4vh,22px)] z-10 flex flex-col items-center">
          <div data-details className="mb-[clamp(1.75rem,6vh,4rem)] flex items-center gap-3 opacity-0 md:gap-4">
            <a
              href={SITE.registerUrl}
              onClick={toHash(SITE.registerUrl)}
              className="btn-gold inline-flex h-12 items-center rounded-full px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] md:h-14 md:px-11 md:text-[13px]"
            >
              Register
            </a>
            <a
              href="#merch"
              onClick={toHash('#merch')}
              className="inline-flex h-12 items-center rounded-full border border-papyrus/50 bg-night/35 px-8 font-nav text-[12px] font-semibold uppercase tracking-[0.24em] text-papyrus backdrop-blur-[3px] transition-[background-color,border-color,color] duration-700 ease-[var(--ease-expo)] hover:border-papyrus hover:bg-papyrus hover:text-ink md:h-14 md:px-11 md:text-[13px]"
            >
              Merch
            </a>
          </div>
          <a data-details href="#about" onClick={toAbout} className="group flex flex-col items-center gap-2.5 text-center opacity-0">
            <span className="grid h-14 w-14 place-items-center rounded-full border border-gold/85 bg-night/20 text-papyrus backdrop-blur-[2px] transition-[border-color,background-color,transform] duration-500 group-hover:scale-105 group-hover:border-gold group-hover:bg-gold/15">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="scroll-arrow-bob">
                <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="font-body text-[13px] font-medium tracking-[0.03em] text-papyrus/90 transition-colors duration-300 group-hover:text-gold">Scroll to continue</span>
          </a>
        </div>

        {/* first scroll cue */}
        <div data-cue className="pointer-events-none absolute right-[4vw] top-[calc(6vh+20px)] flex items-center gap-2.5 opacity-0">
          <span className="font-body text-[12px] font-medium tracking-[0.03em] text-papyrus/85">Scroll to begin</span>
          <span className="grid h-9 w-9 place-items-center rounded-full border border-gold/70 text-papyrus">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="scroll-arrow-bob">
              <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
    </section>
  );
}
