import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FILM, INTRO } from '../data';
import { getLenis, prefersReducedMotion } from '../lib/motion';
import { introTimedOut, markIntroReady } from '../lib/ready';
import { switchToTheme } from '../lib/audio';
import Hero from './Hero';
import { H, band, easeInOut, easeOut, subWindow, win } from './hall/timeline';
import type { HallScene } from './hall/HallScene';

const canWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};

/**
 * The opening: "Into the pyramid". No text outside: the camera glides across the
 * sand (wind, birds, palms) into the pyramid's gate, walks the chamber while the
 * story plays as subtitles, and at the painted door the light flashes gold —
 * "<presenter> presents" — and the gold fades into the hero, the intro's last
 * frame. Reduced motion, no WebGL or a failed load show the plain hero instead.
 */
export default function Intro() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'walk' | 'static'>(() => (prefersReducedMotion() || !canWebGL() ? 'static' : 'walk'));

  useEffect(() => {
    if (mode === 'static') {
      markIntroReady();
      ScrollTrigger.refresh();
      return;
    }
    const el = sectionRef.current!;
    const canvas = canvasRef.current!;
    const $ = (s: string) => el.querySelector<HTMLElement>(s)!;
    const $$ = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
    const opening = $('[data-opening]');
    const subs = $$('[data-sub]');
    const flash = $('[data-flash]');
    const hero = $('[data-hero-layer]');
    const heroImg = hero.querySelector<HTMLElement>('[data-hero-img]')!;
    const chars = Array.from(hero.querySelectorAll<HTMLElement>('[data-tchar]'));
    const details = Array.from(hero.querySelectorAll<HTMLElement>('[data-details]'));
    const skip = $('[data-skip]');
    // the navbar stays out of the film: it appears with the hero
    const nav = document.querySelector<HTMLElement>('[data-site-nav]');
    let navOn: boolean | null = null;
    const showNav = (on: boolean) => {
      if (!nav || on === navOn) return;
      navOn = on;
      nav.style.opacity = on ? '' : '0'; // the header's own transition fades it
      nav.inert = !on; // hidden: no clicks, no tab stops
      nav.setAttribute('aria-hidden', on ? 'false' : 'true');
    };
    let scene: HallScene | null = null;
    let sceneReady = false;
    let inView = true;
    let lastP = 0;
    let cancelled = false;

    const show = (node: HTMLElement, a: number, rise = 0) => {
      node.style.opacity = a.toFixed(3);
      node.style.visibility = a > 0.002 ? 'visible' : 'hidden';
      if (rise) node.style.transform = `translate3d(0, ${((1 - a) * rise).toFixed(1)}px, 0)`;
    };
    // the 3D only runs while it can be seen (not behind the gold or the hero)
    const sync = () => {
      const covered = lastP >= H.flash[1];
      canvas.style.visibility = covered ? 'hidden' : 'visible';
      if (scene && inView && !covered) scene.start();
      else scene?.stop();
    };

    const render = (p: number) => {
      lastP = p;
      show(opening, band(p, H.opening), -8);
      show(skip, p < H.reveal[0] ? 1 : 0);
      showNav(p >= H.reveal[0]);
      skip.inert = p >= H.reveal[0];
      subs.forEach((s, i) => show(s, band(p, subWindow(i, subs.length)), 12));
      // gold twice: the door of light blinds (and fades as the chamber appears), then the painted door
      const blind = win(p, H.blind) ** 2 * (1 - easeOut(win(p, H.eyes)));
      show(flash, Math.max(blind, easeOut(win(p, H.flash)) * (1 - win(p, H.reveal))));
      if (p >= H.cut) switchToTheme();

      // the hero waits under the gold, then plays in as the gold fades
      const heroOn = p >= H.flash[1];
      hero.style.opacity = heroOn ? '1' : '0';
      hero.style.visibility = heroOn ? 'visible' : 'hidden';
      // the hero is revealed like a drone climbing from the sand: the scene sinks as we rise
      const climb = easeInOut(win(p, [H.reveal[0] + 0.02, 1]));
      heroImg.style.transformOrigin = '50% 0%';
      heroImg.style.transform = `translate3d(0, ${(-30 * (1 - climb)).toFixed(2)}%, 0) scale(${(1.5 - 0.5 * climb).toFixed(4)})`;
      const [t0, t1] = H.title;
      const step = (t1 - t0) / (chars.length + 4);
      chars.forEach((c, i) => {
        const a = easeOut(win(p, [t0 + i * step, t0 + (i + 5) * step]));
        c.style.opacity = a.toFixed(3);
        c.style.transform = `translate3d(0, ${((1 - a) * 40).toFixed(1)}px, 0)`;
      });
      const [d0, d1] = H.details;
      const dstep = (d1 - d0) / (details.length + 1);
      details.forEach((d, i) => show(d, easeOut(win(p, [d0 + i * dstep, d0 + (i + 2) * dstep])), 14));
      const live = win(p, H.details) > 0.6;
      hero.style.pointerEvents = live ? 'auto' : 'none';
      hero.inert = !live;

      scene?.setProgress(p);
      sync();
    };

    render(0);
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => render(self.progress),
      // a fast scroll can skip the last updates: make sure the hero ends fully shown (and clickable)
      onLeave: () => render(1),
      onEnterBack: (self) => render(self.progress),
    });

    /* Skip intro: cut to the gold of the painted door, then glide onto the hero so the title still plays. */
    const onSkip = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const len = el.offsetHeight - window.innerHeight;
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(top + len * H.flash[1], { immediate: true, force: true });
        lenis.scrollTo(top + len * 0.97, { duration: 2.4, easing: easeOut, force: true });
      } else {
        window.scrollTo(0, top + len * 0.97);
      }
    };
    skip.addEventListener('click', onSkip);

    // the loader gave up waiting for the 3D: show the plain hero rather than an empty canvas
    introTimedOut.then(() => {
      if (!cancelled && !sceneReady) setMode('static');
    });

    import('./hall/HallScene')
      .then(({ HallScene }) => {
        if (cancelled) return;
        scene = new HallScene({
          canvas,
          onReady: () => {
            sceneReady = true;
            scene?.setProgress(lastP);
            sync();
            markIntroReady();
          },
          onError: () => setMode('static'),
        });
        if (location.hostname === 'localhost') (window as unknown as { __hall: HallScene }).__hall = scene;
      })
      .catch(() => setMode('static'));

    const vis = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      sync();
    });
    vis.observe(el);

    const onResize = () => scene?.resize();
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      st.kill();
      skip.removeEventListener('click', onSkip);
      showNav(true);
      vis.disconnect();
      window.removeEventListener('resize', onResize);
      scene?.dispose();
    };
  }, [mode]);

  if (mode === 'static') return <Hero />;

  return (
    <section id="home" ref={sectionRef} aria-label={INTRO.label} className="relative h-[900vh] bg-night">
      <div className="sticky top-0 h-[100svh] w-full overflow-clip bg-night">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgba(18,12,8,0.35)_100%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[32%] bg-gradient-to-t from-night/60 to-transparent" />

        {/* the first screen: who presents, and the way in */}
        <div data-opening className="pointer-events-none absolute inset-0">
          <div className="absolute inset-x-0 top-[17svh] flex flex-col items-center gap-3 px-6 text-center md:top-[16svh]">
            <p className="font-monument text-[clamp(0.95rem,1.7vw,1.35rem)] font-medium uppercase tracking-[0.22em] text-papyrus/90">{FILM.presenter}</p>
            <p className="font-body text-[clamp(0.7rem,0.95vw,0.82rem)] font-medium uppercase tracking-[0.45em] text-gold/80">presents</p>
          </div>
          <div className="absolute inset-x-0 bottom-[6vh] flex flex-col items-center gap-3">
            <span className="font-body text-[clamp(0.7rem,0.95vw,0.82rem)] font-medium uppercase tracking-[0.45em] text-papyrus/75">Scroll to enter</span>
            <span className="scroll-line block h-12 w-px overflow-hidden bg-papyrus/20" />
          </div>
        </div>

        {/* the story, as subtitles */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[11vh] flex justify-center px-6">
          <div className="relative w-full max-w-[44rem]">
            {INTRO.subtitles.map((line) => (
              <p
                key={line}
                data-sub
                className="invisible absolute inset-x-0 bottom-0 text-center font-monument text-[clamp(1.05rem,2vw,1.6rem)] font-medium leading-[1.45] tracking-[0.02em] text-papyrus opacity-0 [text-shadow:0_2px_18px_rgba(0,0,0,0.85),0_0_2px_rgba(0,0,0,0.6)]"
              >
                {line}
              </p>
            ))}
          </div>
        </div>

        <Hero layer />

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

        {/* the gold flash at the door */}
        <div
          data-flash
          aria-hidden="true"
          className="pointer-events-none invisible absolute inset-0 opacity-0"
          style={{ background: 'radial-gradient(circle at 50% 46%, #fffaf0 0%, #fbe7b0 22%, #f0c463 48%, #e3a83c 72%, #b97a22 100%)' }}
        />
      </div>
    </section>
  );
}
