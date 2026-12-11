import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { getLenis, prefersReducedMotion, scrollToTarget, setLenis } from '../leadcs/lib/motion';
import { isMusicOn, playMusic, toggleMusic } from '../leadcs/lib/audio';
import { CapstoneScene } from './scene';
import { buildTimeline } from './timeline';
import { Emblem, GoldDefs, RelicArt } from './art';
import { ABOUT, EVENT, KEEPERS, PHOTOS, PROLOGUE, RELICS, REVEAL, TRIALS } from './content';

gsap.registerPlugin(ScrollTrigger);

/** Register: scroll to the end of the finale while the form link is a placeholder. */
function goRegister(e: React.MouseEvent) {
  if (!EVENT.registerUrl.startsWith('#')) return;
  e.preventDefault();
  const claim = document.getElementById('claim');
  if (claim) scrollToTarget(claim.offsetTop + claim.offsetHeight - window.innerHeight);
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [film, setFilm] = useState(false);
  const reduced = useMemo(prefersReducedMotion, []);

  useEffect(() => {
    const root = document.documentElement;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    root.classList.add('is-locked');
    root.classList.toggle('reduced', reduced);

    let scene: CapstoneScene | null = null;
    try {
      scene = new CapstoneScene(canvasRef.current!, { reduced });
    } catch {
      root.classList.add('no-gl');
    }

    let lenis: Lenis | null = null;
    let raf: ((t: number) => void) | null = null;
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.07, smoothWheel: true });
      setLenis(lenis);
      if (import.meta.env.DEV) (window as unknown as { __lenis: Lenis }).__lenis = lenis; // for scripted checks
      lenis.stop();
      lenis.on('scroll', ScrollTrigger.update);
      raf = (t: number) => lenis!.raf(t * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => buildTimeline(scene, reduced));
    let alive = true;
    Promise.all([document.fonts.ready, scene?.ready ?? Promise.resolve()]).then(() => {
      if (!alive) return;
      ScrollTrigger.refresh();
      setTimeout(() => alive && setReady(true), 600);
    });

    return () => {
      alive = false;
      ctx.revert();
      if (raf) gsap.ticker.remove(raf);
      lenis?.destroy();
      setLenis(null);
      scene?.dispose();
    };
  }, [reduced]);

  const enter = (withSound: boolean) => {
    if (withSound) void playMusic();
    setEntered(true);
    document.documentElement.classList.remove('is-locked');
    getLenis()?.start();
  };

  return (
    <>
      <GoldDefs />
      <div className="lx-sky" aria-hidden="true" />
      <canvas ref={canvasRef} className="lx-gl" aria-hidden="true" />
      <div className="lx-fallback" aria-hidden="true" />
      <div className="lx-grain" aria-hidden="true" />

      <Gate ready={ready} entered={entered} onEnter={enter} />
      <Header entered={entered} />

      <main id="top">
        {/* ---------- prologue: the capstone in a single beam of light ---------- */}
        <section id="prophecy" className="lx-stage lx-stage--prophecy">
          <div className="lx-sticky">
            <div className="lx-copy lx-copy--low">
              <p className="lx-cue" data-win="-1,0,0.02,0.07">
                <span>Scroll</span>
                <i />
              </p>
              <p className="lx-narration" data-win="0.04,0.11,0.26,0.32">
                {PROLOGUE.intro}
              </p>
              <div className="lx-prophecy" data-win="0.34,0.42,0.86,0.94">
                <p className="lx-eyebrow">
                  <span className="lx-glyph">𓂀</span> The prophecy
                </p>
                <p className="lx-prophecy-line">{PROLOGUE.prophecy[0]}</p>
                <p className="lx-prophecy-line" data-win="0.5,0.58,2,3">
                  {PROLOGUE.prophecy[1]}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- reveal: the capstone splits; the blocks build the pyramid ---------- */}
        <section id="reveal" className="lx-stage lx-stage--reveal">
          <div className="lx-sticky">
            <div className="lx-copy lx-copy--low">
              <p className="lx-statement" data-win="0.03,0.1,0.3,0.36">
                {REVEAL.crown}
              </p>
              <p className="lx-statement lx-statement--soft" data-win="0.4,0.47,0.62,0.68">
                {REVEAL.together}
              </p>
              <div className="lx-title-block">
                <p className="lx-eyebrow" data-win="0.68,0.75,2,3">
                  {EVENT.org} presents
                </p>
                <h1 className="lx-title" data-win="0.74,0.85,2,3">
                  <span className="lx-gold-text">LEAD CS</span>
                  <span className="lx-title-num">{EVENT.edition}</span>
                </h1>
                <p className="lx-dates" data-win="0.82,0.9,2,3">
                  <i />
                  {EVENT.dates}
                  <i />
                </p>
              </div>
            </div>
          </div>
        </section>

        <About />
        <Trials />
        <Memories onPlay={() => setFilm(true)} />
        <Relics />
        <Keepers />

        {/* ---------- finale: sunrise; the capstone is set in place ---------- */}
        <section id="claim" className="lx-stage lx-stage--claim">
          <div className="lx-sticky">
            <div className="lx-copy lx-copy--low">
              <p className="lx-statement" data-win="0.04,0.12,0.4,0.48">
                The crown awaits its bearers.
              </p>
              <div className="lx-claim-foot" data-win="0.72,0.84,2,3">
                <p className="lx-eyebrow">
                  <span className="lx-glyph">𓇳</span> VI · Claim your place
                </p>
                <h2 className="lx-claim-title">
                  The throne is empty.
                  <br />
                  <span className="lx-gold-text">It’s yours. Together.</span>
                </h2>
                <Countdown />
                <a className="lx-btn" href={EVENT.registerUrl} onClick={goRegister}>
                  Register for LeadCS 13.0
                </a>
                <p className="lx-claim-meta">
                  {EVENT.dates} · {EVENT.venue}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      {film && <Lightbox onClose={() => setFilm(false)} />}
    </>
  );
}

/* ====================================================================== */

function Gate({ ready, entered, onEnter }: { ready: boolean; entered: boolean; onEnter: (sound: boolean) => void }) {
  return (
    <div className={`lx-gate${ready ? ' is-ready' : ''}${entered ? ' is-gone' : ''}`} aria-hidden={entered}>
      <div className="lx-gate-inner">
        <span className="lx-glyph lx-gate-glyph">𓋹</span>
        <p className="lx-gate-title lx-gold-text">LEAD CS</p>
        <span className="lx-gate-line">
          <i />
        </span>
        <p className="lx-gate-num">XIII</p>
        <div className="lx-gate-actions">
          <button className="lx-btn" disabled={!ready} onClick={() => onEnter(true)}>
            Enter with sound
          </button>
          <button className="lx-btn lx-btn--ghost" disabled={!ready} onClick={() => onEnter(false)}>
            Enter in silence
          </button>
        </div>
        <p className="lx-gate-hint">{ready ? 'Best with headphones' : 'Preparing the chamber'}</p>
      </div>
    </div>
  );
}

function Header({ entered }: { entered: boolean }) {
  const [on, setOn] = useState(isMusicOn());
  useEffect(() => {
    const f = (e: Event) => setOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('leadcs:audio', f);
    return () => window.removeEventListener('leadcs:audio', f);
  }, []);
  return (
    <header id="lx-header" className={`lx-header${entered ? ' is-in' : ''}`}>
      <a className="lx-mark" href="#top" onClick={(e) => (e.preventDefault(), scrollToTarget(0))}>
        <span>LEAD CS</span>
        <em>XIII</em>
      </a>
      <nav className="lx-nav">
        <button className={`lx-sound${on ? ' is-on' : ''}`} onClick={toggleMusic} aria-pressed={on}>
          <span className="lx-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Sound
        </button>
        <a className="lx-pill" href={EVENT.registerUrl} onClick={goRegister}>
          Register
        </a>
      </nav>
    </header>
  );
}

function Heading({ lines, className = 'lx-h2' }: { lines: string[]; className?: string }) {
  return (
    <h2 className={className}>
      {lines.map((l) => (
        <span key={l} className="lx-mask" data-mask>
          <span>{l}</span>
        </span>
      ))}
    </h2>
  );
}

function About() {
  return (
    <section id="about" className="lx-sec lx-sec--light" data-tone="light">
      <div className="lx-wrap">
        <p className="lx-eyebrow" data-reveal>
          <span className="lx-glyph">𓋹</span> I · The seminar
        </p>
        <Heading lines={ABOUT.heading} />
        <div className="lx-cols">
          {ABOUT.body.map((p, i) => (
            <p key={i} className={i === 0 ? 'lx-lede' : 'lx-body'} data-reveal data-delay={i * 0.15}>
              {p}
            </p>
          ))}
        </div>
        <i className="lx-rule" data-line />
        <dl className="lx-facts">
          {ABOUT.facts.map((f, i) => (
            <div key={f.label} data-reveal data-delay={i * 0.1}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Trials() {
  return (
    <section id="trials" className="lx-sec lx-sec--dark">
      <div className="lx-wrap">
        <p className="lx-eyebrow" data-reveal>
          <span className="lx-glyph">𓆣</span> II · The trials
        </p>
        <Heading lines={['Three trials.', 'One collective.']} />
        <div className="lx-trials">
          {TRIALS.map((t, i) => (
            <article key={t.name} className="lx-trial" data-reveal data-delay={i * 0.12}>
              <span className="lx-trial-num">{t.numeral}</span>
              <Emblem kind={t.emblem} />
              <h3>{t.name}</h3>
              <p>{t.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Memories({ onPlay }: { onPlay: () => void }) {
  return (
    <section id="memories" className="lx-sec lx-sec--dark lx-sec--memories">
      <div className="lx-wrap">
        <p className="lx-eyebrow" data-reveal>
          <span className="lx-glyph">𓂀</span> III · LeadCS 12.0
        </p>
        <Heading lines={['What came before.']} />
        <button className="lx-film" onClick={onPlay} data-reveal aria-label="Play the LeadCS 12.0 aftermovie">
          <img src={`https://i.ytimg.com/vi/${EVENT.aftermovieId}/maxresdefault.jpg`} alt="" loading="lazy" />
          <span className="lx-film-play">
            <span>Play the aftermovie</span>
          </span>
        </button>
      </div>
      <div className="lx-strip">
        <div className="lx-strip-track">
          {PHOTOS.map((p) => (
            <figure key={p.src} className="lx-photo">
              <img src={p.src} alt={p.caption} loading="lazy" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Relics() {
  return (
    <section id="relics" className="lx-sec lx-sec--dark">
      <div className="lx-wrap">
        <p className="lx-eyebrow" data-reveal>
          <span className="lx-glyph">𓋴</span> IV · The relics
        </p>
        <Heading lines={['Wear the prophecy.']} />
        <div className="lx-relics">
          {RELICS.map((r, i) => (
            <article key={r.name} className="lx-relic" data-reveal data-delay={(i % 2) * 0.12}>
              <div className="lx-relic-stage">
                <RelicArt kind={r.kind} />
              </div>
              <div className="lx-relic-info">
                <h3>{r.name}</h3>
                <p>{r.note}</p>
                <span>{r.price}</span>
              </div>
            </article>
          ))}
        </div>
        <p className="lx-note" data-reveal>
          Pre-orders open soon. Limited to the collective.
        </p>
      </div>
    </section>
  );
}

function Keepers() {
  return (
    <section id="keepers" className="lx-sec lx-sec--light" data-tone="light">
      <div className="lx-wrap">
        <p className="lx-eyebrow" data-reveal>
          <span className="lx-glyph">𓅃</span> V · The keepers
        </p>
        <Heading lines={['Those who keep', 'the gate.']} />
        <div className="lx-keepers">
          {KEEPERS.map((k, i) => (
            <figure key={k.role} className="lx-keeper" data-reveal data-delay={(i % 4) * 0.08}>
              <div className="lx-arch">
                <span className="lx-glyph">{k.glyph}</span>
              </div>
              <figcaption>
                <strong>{k.name}</strong>
                <span>{k.role}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <a className="lx-link" href="/team.html" data-reveal>
          Meet the full committee
        </a>
      </div>
    </section>
  );
}

function Countdown() {
  const target = useMemo(() => new Date(EVENT.start).getTime(), []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const d = Math.max(0, target - now);
  const parts = [
    ['Days', Math.floor(d / 864e5)],
    ['Hours', Math.floor(d / 36e5) % 24],
    ['Minutes', Math.floor(d / 6e4) % 60],
    ['Seconds', Math.floor(d / 1e3) % 60],
  ] as const;
  return (
    <div className="lx-count" role="timer" aria-label="Time until LeadCS 13.0">
      {parts.map(([label, v]) => (
        <div key={label}>
          <strong>{String(v).padStart(2, '0')}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="lx-footer">
      <div className="lx-wrap">
        <p className="lx-footer-line lx-gold-text">Not one shall wear the crown alone.</p>
        <i className="lx-rule" data-line />
        <div className="lx-footer-cols">
          <div>
            <span className="lx-label">Write to us</span>
            <a href={`mailto:${EVENT.email}`}>{EVENT.email}</a>
          </div>
          <div>
            <span className="lx-label">Follow</span>
            <ul>
              {EVENT.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href}>{s.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <span className="lx-label">Presented by</span>
            <span>{EVENT.org}</span>
          </div>
        </div>
        <p className="lx-colophon">
          LeadCS 13.0 · {EVENT.dates} · Luxury direction prototype
        </p>
      </div>
    </footer>
  );
}

function Lightbox({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    getLenis()?.stop();
    return () => {
      window.removeEventListener('keydown', k);
      getLenis()?.start();
    };
  }, [onClose]);
  return (
    <div className="lx-lightbox" role="dialog" aria-modal="true" aria-label="LeadCS 12.0 aftermovie" onClick={onClose}>
      <button className="lx-lightbox-close" onClick={onClose}>
        Close
      </button>
      <div className="lx-lightbox-frame" onClick={(e) => e.stopPropagation()}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${EVENT.aftermovieId}?autoplay=1&rel=0`}
          title="LeadCS 12.0 aftermovie"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}
