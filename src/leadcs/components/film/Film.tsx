import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FILM, SITE } from '../../data';
import { prefersReducedMotion, scrollToTarget } from '../../lib/motion';
import { useMagnetic } from '../../hooks/useMagnetic';
import { DawnSky, DawnSun, DOOR, FarPyramids, Foreground, InteriorScene, MainPyramid, Monuments, MidDunes, NightScene, Sandstorm, STORM_LEN, VP } from './scenes';

/* ------------------------------------------------------------------
   Timeline — every beat is a [start, end] window of scroll progress.
   Tweak these to change pacing.
------------------------------------------------------------------- */
const T = {
  line1Out: [0.045, 0.075],
  line2In: [0.08, 0.105],
  line2Out: [0.145, 0.17],
  storm: [0.17, 0.37],
  swap: [0.255, 0.275], // night -> dawn, hidden under the storm
  sunRise: [0.27, 0.46],
  presentsIn: [0.33, 0.37],
  presentsOut: [0.46, 0.49],
  approach: [0.49, 0.6], // camera moves to the door
  doorOpen: [0.6, 0.69],
  dive: [0.69, 0.84], // through the doorway
  interiorIn: [0.8, 0.85],
  torches: [0.84, 0.93],
  title: [0.88, 0.94],
  details: [0.93, 0.97],
  letterbox: [0.85, 0.9],
} as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const win = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeIn = (x: number) => x * x * x;

/** Dawn layers and how strongly each reacts to the camera zoom (parallax depth). */
const DAWN_LAYERS = [
  { key: 'sky', k: 0.06, el: <DawnSky /> },
  { key: 'sun', k: 0.12, el: <DawnSun /> },
  { key: 'far', k: 0.45, el: <FarPyramids /> },
  { key: 'pyramid', k: 1, el: <MainPyramid /> },
  { key: 'mid', k: 1.18, el: <MidDunes /> },
  { key: 'monuments', k: 1.35, el: <Monuments /> },
  { key: 'fg', k: 1.75, el: <Foreground /> },
];

const TITLE = 'LEAD CS';

export default function Film() {
  const root = useRef<HTMLElement>(null);
  const cta = useRef<HTMLAnchorElement>(null);
  useMagnetic(cta, 0.3);

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    const $ = <E extends Element = HTMLElement>(s: string) => el.querySelector<E>(s)!;
    const $$ = <E extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll<E>(s));

    const night = $<SVGGElement>('[data-night]');
    const dawn = $<SVGGElement>('[data-dawn]');
    const layers = $$<SVGGElement>('[data-layer]').map((g) => ({ g, k: Number(g.dataset.k), key: g.dataset.layer! }));
    const sun = layers.find((l) => l.key === 'sun')!.g.firstElementChild as SVGGElement;
    const storm = $<SVGGElement>('[data-storm]');
    const bands = $$<SVGPathElement>('[data-storm-band]').map((b, i) => ({ b, d: Number(b.dataset.stormBand), i }));
    const wisps = $<SVGGElement>('[data-storm-wisps]');
    const slab = $<SVGGElement>('[data-door-slab]');
    const glow = $<SVGCircleElement>('[data-door-glow]');
    const spill = $<SVGPathElement>('[data-door-spill]');
    const dust = $<SVGGElement>('[data-door-dust]');
    const dustDots = $$<SVGCircleElement>('[data-dust-i]');
    const interior = $<SVGGElement>('[data-interior]');
    const interiorCam = $<SVGGElement>('[data-interior-cam]');
    const dark = $<SVGRectElement>('[data-interior-dark]');
    const backGlow = $<SVGCircleElement>('[data-back-glow]');
    const wingedSun = $<SVGGElement>('[data-winged-sun]');
    const torches = $$<SVGGElement>('[data-torch]').map((t) => ({
      i: Number(t.dataset.torch),
      glow: t.querySelector<SVGCircleElement>('[data-torch-glow]')!,
      flame: t.querySelector<SVGGElement>('[data-torch-flame]')!,
    }));
    const line1 = $('[data-line="1"]');
    const line2 = $('[data-line="2"]');
    const presents = $('[data-presents]');
    const titleChars = $$('[data-tchar]');
    const details = $$('[data-details]');
    const cue = $('[data-cue]');
    const bars = $$('[data-letterbox]');
    const nav = document.querySelector<HTMLElement>('[data-site-nav]');

    const fade = (node: HTMLElement, o: number, y = 0) => {
      node.style.opacity = String(o);
      node.style.transform = `translate3d(0, ${y}px, 0)`;
      node.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
    };

    let entered = reduce;
    let lastP = -1;

    const render = (p: number) => {
      lastP = p;
      /* --- narration --- */
      const l1 = entered ? 1 - win(p, T.line1Out) : 0;
      fade(line1, l1, -24 * win(p, T.line1Out));
      const l2 = win(p, T.line2In) * (1 - win(p, T.line2Out));
      fade(line2, l2, 18 * (1 - win(p, T.line2In)) - 24 * win(p, T.line2Out));
      fade(cue, entered ? 1 - clamp01(p / 0.03) : 0);

      /* --- night -> dawn --- */
      const swap = win(p, T.swap);
      night.style.opacity = String(1 - swap);
      night.style.display = swap >= 1 ? 'none' : '';
      const nz = 1 + 0.08 * clamp01(p / T.storm[1]);
      night.setAttribute('transform', `translate(800 600) scale(${nz}) translate(-800 -600)`);

      /* --- sandstorm --- */
      const q = win(p, T.storm);
      storm.style.display = q <= 0 || q >= 1 ? 'none' : '';
      if (q > 0 && q < 1) {
        const travel = STORM_LEN + 1900;
        for (const { b, d, i } of bands) {
          const x = 1700 + d - (travel + 2 * d) * easeInOut(q) - (i % 2 ? 40 : 0);
          b.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
        }
        wisps.setAttribute('transform', `translate(${(1600 - (STORM_LEN + 2600) * q).toFixed(1)} 0)`);
      }

      /* --- dawn camera --- */
      dawn.style.display = swap <= 0 || win(p, T.interiorIn) >= 1 ? 'none' : '';
      const a = easeInOut(win(p, T.approach));
      const o = easeOut(win(p, T.doorOpen));
      const dv = easeIn(win(p, T.dive));
      const drift = 0.06 * win(p, [T.swap[0], T.approach[0]]);
      const zoom = Math.exp(lerp(Math.log(1 + drift), Math.log(3.6), a) + Math.log(1.25) * o + Math.log(12) * dv);
      const sx = DOOR.cx;
      const sy = lerp(DOOR.cy, 470, Math.max(a, 0));
      for (const { g, k, key } of layers) {
        const s = Math.pow(zoom, k);
        if (s > 90) {
          g.style.display = 'none';
          continue;
        }
        g.style.display = '';
        g.setAttribute('transform', `translate(${sx} ${sy.toFixed(2)}) scale(${s.toFixed(4)}) translate(${-DOOR.cx} ${-DOOR.cy})`);
        if (key === 'fg' || key === 'monuments') g.style.opacity = String(1 - win(zoom, [2.2, 4]));
      }
      const rise = easeOut(win(p, T.sunRise));
      sun.setAttribute('transform', `translate(0 ${lerp(760, 330, rise).toFixed(1)})`);

      /* --- door --- */
      slab.setAttribute('transform', `translate(0 ${(-108 * o).toFixed(1)})`);
      glow.style.opacity = String(o);
      spill.style.opacity = String(o * 0.9);
      const puff = win(p, [T.doorOpen[0], T.doorOpen[1] + 0.04]);
      dust.style.opacity = String(Math.sin(Math.PI * puff) * 0.7);
      dustDots.forEach((c, i) => {
        const dir = i % 2 ? 1 : -1;
        c.setAttribute('transform', `translate(${(dir * 22 * puff * (1 + i * 0.2)).toFixed(1)} ${(-18 * puff).toFixed(1)}) `);
      });

      /* --- presents --- */
      const pr = win(p, T.presentsIn) * (1 - win(p, T.presentsOut));
      fade(presents, pr, 16 * (1 - win(p, T.presentsIn)) - 20 * win(p, T.presentsOut));

      /* --- interior --- */
      const ii = win(p, T.interiorIn);
      interior.style.opacity = String(ii);
      interior.style.display = ii <= 0 ? 'none' : '';
      const ic = 1 + 0.16 * easeOut(win(p, [T.interiorIn[0], 1]));
      interiorCam.setAttribute('transform', `translate(${VP[0]} ${VP[1]}) scale(${ic.toFixed(4)}) translate(${-VP[0]} ${-VP[1]})`);
      const tw = win(p, T.torches);
      for (const t of torches) {
        const lit = clamp01(tw * 4 - (t.i - 1)); // near pair first, rushing to the back wall
        t.glow.style.opacity = String(lit * 0.9);
        t.flame.style.opacity = String(lit);
      }
      dark.style.opacity = String(lerp(0.88, 0.12, tw));
      const ti = win(p, T.title);
      backGlow.style.opacity = String(ti);
      wingedSun.style.opacity = String(0.35 + 0.65 * ti);
      titleChars.forEach((c, i) => {
        const t = clamp01(ti * 1.6 - i * 0.09);
        c.style.opacity = String(t);
        c.style.transform = `translate3d(0, ${(1 - easeOut(t)) * 40}px, 0)`;
        c.style.filter = `blur(${((1 - t) * 8).toFixed(1)}px)`;
      });
      const dt = win(p, T.details);
      details.forEach((d, i) => fade(d, clamp01(dt * 1.5 - i * 0.2), 14 * (1 - dt)));

      /* --- chrome --- */
      const lb = 1 - win(p, T.letterbox);
      bars.forEach((b) => (b.style.transform = `scaleY(${lb})`));
      if (nav) {
        const show = p >= T.letterbox[0] || p >= 0.999;
        nav.style.opacity = show ? '1' : '0';
        nav.style.pointerEvents = show ? '' : 'none';
      }
    };

    if (reduce) {
      render(1);
      return () => {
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

    const onEnter = () => {
      entered = true;
      gsap.fromTo([line1, cue], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 2, ease: 'power3.out', stagger: 0.6, onComplete: () => render(lastP) });
    };
    window.addEventListener('leadcs:enter', onEnter);

    return () => {
      st.kill();
      window.removeEventListener('leadcs:enter', onEnter);
      if (nav) {
        nav.style.opacity = '';
        nav.style.pointerEvents = '';
      }
    };
  }, []);

  const onRegister = (e: React.MouseEvent) => {
    if (SITE.registerUrl.startsWith('#')) {
      e.preventDefault();
      scrollToTarget(SITE.registerUrl);
    }
  };

  return (
    <section id="home" ref={root} aria-label={`${SITE.name} ${SITE.edition}`} className="film relative bg-night">
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <g data-dawn>
            {DAWN_LAYERS.map((l) => (
              <g key={l.key} data-layer={l.key} data-k={l.k}>
                {l.key === 'sun' ? <g>{l.el}</g> : l.el}
              </g>
            ))}
          </g>
          <g data-night>
            <NightScene />
          </g>
          <g data-interior style={{ display: 'none' }}>
            <g data-interior-cam>
              <InteriorScene />
            </g>
          </g>
          <g data-storm style={{ display: 'none' }}>
            <Sandstorm />
          </g>
        </svg>

        {/* film look */}
        <div aria-hidden="true" className="film-vignette pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="film-grain pointer-events-none absolute -inset-[50%]" />
        <div aria-hidden="true" data-letterbox className="absolute inset-x-0 top-0 h-[7vh] origin-top bg-[#070403]" />
        <div aria-hidden="true" data-letterbox className="absolute inset-x-0 bottom-0 h-[7vh] origin-bottom bg-[#070403]" />

        {/* narration */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center">
          <p data-line="1" className="film-line col-start-1 row-start-1 max-w-[22ch] opacity-0 md:max-w-[34ch]">
            {FILM.narration[0]}
          </p>
          <p data-line="2" className="film-line col-start-1 row-start-1 max-w-[22ch] opacity-0 md:max-w-[34ch]">
            {FILM.narration[1]}
          </p>
        </div>

        {/* presents */}
        <div data-presents className="pointer-events-none absolute inset-x-0 top-[13%] flex flex-col items-center px-6 text-center opacity-0">
          <span className="font-monument text-[clamp(1.5rem,3.6vw,3.2rem)] font-semibold uppercase tracking-[0.12em] text-[#3B180C]">{FILM.presenter}</span>
          <span className="mt-1 font-monument text-[clamp(1rem,1.8vw,1.5rem)] italic tracking-[0.3em] text-[#8C4220]">presents</span>
        </div>

        {/* title, on the back wall of the hall */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span data-details className="font-monument text-[clamp(0.7rem,1vw,0.85rem)] font-semibold uppercase tracking-[0.34em] text-gold/90 opacity-0">
            {FILM.presenter} presents
          </span>
          <h1 className="film-title mt-3 font-display text-[clamp(3.4rem,9vw,8rem)] leading-[0.95] tracking-[0.06em]" aria-label={`${SITE.name} ${SITE.edition}`}>
            <span aria-hidden="true">
              {TITLE.split('').map((c, i) => (
                <span key={i} data-tchar className="inline-block opacity-0">
                  {c === ' ' ? ' ' : c}
                </span>
              ))}
              <span data-tchar className="ml-[0.25em] inline-block text-[#F59A3C] opacity-0">
                {SITE.edition}
              </span>
            </span>
          </h1>
          <p data-details className="mt-4 font-body text-[clamp(0.85rem,1.2vw,1.05rem)] font-semibold uppercase tracking-[0.2em] text-papyrus/90 opacity-0">
            {SITE.tagline}
            <span className="mx-3 text-gold">·</span>
            {SITE.dates}
          </p>
          <a
            ref={cta}
            data-details
            href={SITE.registerUrl}
            onClick={onRegister}
            className="pointer-events-auto mt-8 inline-flex items-center gap-2 rounded-full border border-gold/80 bg-gold/10 px-7 py-3 font-monument text-sm font-semibold uppercase tracking-[0.2em] text-papyrus opacity-0 backdrop-blur-[2px] transition-colors duration-300 hover:bg-gold hover:text-night"
          >
            Claim your place
          </a>
        </div>

        {/* scroll cue */}
        <div data-cue className="pointer-events-none absolute inset-x-0 bottom-[calc(7vh+22px)] flex flex-col items-center gap-2.5 opacity-0">
          <span className="grid h-14 w-14 place-items-center rounded-full border border-gold/70 text-papyrus">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="scroll-arrow-bob">
              <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="font-body text-[13px] font-medium tracking-[0.03em] text-papyrus/85">Scroll to begin the journey</span>
        </div>
      </div>
    </section>
  );
}
