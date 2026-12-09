import { useCallback, useEffect, useRef, useState } from 'react';
import { Play as PlayIcon, RotateCcw } from 'lucide-react';

/* ------------------------------------------------------------------
   Dune Glider — an Alto-inspired micro game.
   Hold to dive down the dunes, release to launch off the crests.
   World units: the canvas is always 500 units tall.
------------------------------------------------------------------- */

const ROUND_SECONDS = 60;
const G = 0.2;

const terrain = (x: number) => 330 + 58 * Math.sin(x * 0.0058) + 30 * Math.sin(x * 0.0131 + 1.3) + 9 * Math.sin(x * 0.029 + 0.7);
const slope = (x: number) => 58 * 0.0058 * Math.cos(x * 0.0058) + 30 * 0.0131 * Math.cos(x * 0.0131 + 1.3) + 9 * 0.029 * Math.cos(x * 0.029 + 0.7);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
};

type Ankh = { x: number; y: number; taken: boolean };
type Float = { x: number; y: number; text: string; life: number };
type Phase = 'idle' | 'playing' | 'over';

export default function DuneGlider() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState({ score: 0, best: 0 });
  const phaseRef = useRef<Phase>('idle');
  const hold = useRef(false);
  const visible = useRef(true);

  const state = useRef({
    x: 0, y: 0, vx: 6, vy: 0, air: false, camY: 0,
    time: 0, ankhs: [] as Ankh[], nextAnkh: 600, collected: 0,
    trail: [] as [number, number][], floats: [] as Float[], best: 0,
  });

  const reset = useCallback(() => {
    const s = state.current;
    s.x = 0; s.y = terrain(0); s.vx = 6; s.vy = 0; s.air = false; s.camY = 0;
    s.time = 0; s.ankhs = []; s.nextAnkh = 600; s.collected = 0; s.trail = []; s.floats = [];
  }, []);

  const start = useCallback(() => {
    reset();
    phaseRef.current = 'playing';
    setPhase('playing');
  }, [reset]);

  useEffect(() => {
    if (phase === 'playing') {
      wrap.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    state.current.best = Number(localStorage.getItem('leadcs-dune-best') || 0);
    reset();
    const cv = canvas.current!;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let W = 0, H = 0, k = 1, dpr = 1;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height; k = H / 500;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.05 });
    io.observe(cv);

    const step = (dt: number) => {
      const s = state.current;
      const holding = hold.current;
      s.time += dt / 60;
      s.vy += G * (holding ? 3.4 : 1) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const g = terrain(s.x);
      const d = slope(s.x);
      if (s.y >= g) {
        const n = Math.sqrt(1 + d * d);
        const along = (s.vx + s.vy * d) / n;
        const impact = (s.vy - s.vx * d) / n;
        if (s.air) {
          if (impact > 5.5) {
            s.floats.push({ x: s.x, y: g - 30, text: 'Rough landing', life: 1 });
            s.vx *= 0.7;
          } else if (impact < 2.2 && d > 0.08) {
            s.floats.push({ x: s.x, y: g - 30, text: 'Smooth!', life: 1 });
          }
        }
        const speed = Math.max(3, s.air && impact > 5.5 ? along * 0.7 : along);
        s.vx = speed / n;
        s.vx += d * 0.17 * (holding ? 1.7 : 0.55) * dt;
        s.vx = Math.min(22, Math.max(3, s.vx * (1 - 0.0012 * dt)));
        s.vy = s.vx * d;
        s.y = g;
        s.air = false;
      } else if (g - s.y > 2) {
        s.air = true;
      }

      // Ankhs ahead of the player.
      while (s.nextAnkh < s.x + 1400) {
        const ax = s.nextAnkh;
        s.ankhs.push({ x: ax, y: terrain(ax) - 40 - Math.random() * 150, taken: false });
        s.nextAnkh += 260 + Math.random() * 280;
      }
      for (const a of s.ankhs) {
        if (!a.taken && Math.hypot(a.x - s.x, a.y - (s.y - 14)) < 26) {
          a.taken = true;
          s.collected++;
          s.floats.push({ x: a.x, y: a.y - 18, text: '+50', life: 1 });
        }
      }
      s.ankhs = s.ankhs.filter((a) => a.x > s.x - 600);
      s.floats.forEach((f) => { f.life -= 0.018 * dt; f.y -= 0.6 * dt; });
      s.floats = s.floats.filter((f) => f.life > 0);

      const targetCam = Math.min(0, s.y - 130);
      s.camY += (targetCam - s.camY) * 0.08 * dt;

      if (s.time >= ROUND_SECONDS) {
        const score = Math.round(s.x / 10) + s.collected * 50;
        const best = Math.max(score, s.best);
        s.best = best;
        localStorage.setItem('leadcs-dune-best', String(best));
        phaseRef.current = 'over';
        hold.current = false;
        setResult({ score, best });
        setPhase('over');
      }
    };

    const drawAnkh = (x: number, y: number, size: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = '#e8b243';
      ctx.lineWidth = size * 0.22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.55, size * 0.3, size * 0.42, 0, 0, Math.PI * 2);
      ctx.moveTo(0, -size * 0.12); ctx.lineTo(0, size);
      ctx.moveTo(-size * 0.55, size * 0.15); ctx.lineTo(size * 0.55, size * 0.15);
      ctx.stroke();
      ctx.restore();
    };

    const draw = () => {
      const s = state.current;
      const t = Math.min(1, s.time / ROUND_SECONDS);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const Wu = W / k;
      const camX = s.x - Wu * 0.28;

      // Sky darkens as the sun sets.
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, mix('#c85a24', '#1d110a', t));
      sky.addColorStop(0.55, mix('#e5873b', '#5c2412', t));
      sky.addColorStop(1, mix('#f7ca78', '#a8421b', t));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Sun
      const sunY = (170 + t * 260) * k;
      const glow = ctx.createRadialGradient(W * 0.68, sunY, 0, W * 0.68, sunY, 220 * k);
      glow.addColorStop(0, 'rgba(255,247,223,0.92)');
      glow.addColorStop(1, 'rgba(255,247,223,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff7df';
      ctx.beginPath(); ctx.arc(W * 0.68, sunY, 46 * k, 0, Math.PI * 2); ctx.fill();

      // Far pyramids (parallax 0.15)
      ctx.fillStyle = mix('#a65229', '#3d1a0e', t);
      const off = (camX * 0.15) % 620;
      for (let i = -1; i < Wu / 620 + 2; i++) {
        const px = (i * 620 - off) * k;
        const base = (330 - s.camY * 0.15) * k;
        ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(px + 110 * k, base - 120 * k); ctx.lineTo(px + 220 * k, base); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px + 240 * k, base); ctx.lineTo(px + 300 * k, base - 62 * k); ctx.lineTo(px + 360 * k, base); ctx.fill();
      }
      ctx.fillRect(0, (330 - s.camY * 0.15) * k, W, H);

      // Mid dunes (parallax 0.45)
      ctx.fillStyle = mix('#6e2c15', '#241109', t);
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let sx = 0; sx <= W + 8; sx += 8) {
        const wx = camX * 0.45 + sx / k;
        ctx.lineTo(sx, (300 + 30 * Math.sin(wx * 0.004) + 14 * Math.sin(wx * 0.011) - s.camY * 0.45) * k);
      }
      ctx.lineTo(W, H); ctx.fill();

      // Terrain
      ctx.fillStyle = '#120c08';
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let sx = 0; sx <= W + 6; sx += 6) ctx.lineTo(sx, (terrain(camX + sx / k) - s.camY) * k);
      ctx.lineTo(W, H); ctx.fill();
      ctx.strokeStyle = 'rgba(232,178,67,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let sx = 0; sx <= W + 6; sx += 6) {
        const y = (terrain(camX + sx / k) - s.camY) * k;
        if (sx === 0) ctx.moveTo(sx, y); else ctx.lineTo(sx, y);
      }
      ctx.stroke();

      // Ankhs
      for (const a of s.ankhs) if (!a.taken) drawAnkh((a.x - camX) * k, (a.y - s.camY) * k, 12 * k);

      // Player + scarf trail
      const px = (s.x - camX) * k;
      const py = (s.y - s.camY) * k;
      s.trail.unshift([s.x, s.y]);
      if (s.trail.length > 16) s.trail.pop();
      ctx.strokeStyle = '#b63b24';
      ctx.lineCap = 'round';
      for (let i = 1; i < s.trail.length; i++) {
        const [ax, ay] = s.trail[i - 1];
        const [bx, by] = s.trail[i];
        ctx.lineWidth = (5 - i * 0.28) * k;
        ctx.beginPath();
        ctx.moveTo((ax - camX) * k, (ay - s.camY - 22 - i * 0.6) * k);
        ctx.lineTo((bx - camX) * k, (by - s.camY - 22 - i * 0.6) * k);
        ctx.stroke();
      }
      const ang = s.air ? Math.atan2(s.vy, s.vx) * 0.6 : Math.atan(slope(s.x));
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = '#120c08';
      ctx.strokeStyle = '#fff3cf';
      ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(-16 * k, -2 * k); ctx.lineTo(16 * k, -2 * k); ctx.stroke();
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath(); ctx.moveTo(-5 * k, -4 * k); ctx.lineTo(5 * k, -4 * k); ctx.lineTo(2 * k, -20 * k); ctx.lineTo(-3 * k, -20 * k); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -25 * k, 5 * k, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Floating text
      ctx.textAlign = 'center';
      ctx.font = `600 ${14 * k}px Cinzel, serif`;
      for (const f of s.floats) {
        ctx.fillStyle = `rgba(255,243,207,${f.life})`;
        ctx.fillText(f.text, (f.x - camX) * k, (f.y - s.camY) * k);
      }

      // HUD
      if (phaseRef.current === 'playing') {
        ctx.font = `700 ${Math.max(13, 15 * k)}px Cinzel, serif`;
        ctx.fillStyle = '#fff3cf';
        ctx.textAlign = 'left';
        ctx.fillText(`SCORE ${Math.round(s.x / 10) + s.collected * 50}`, 20, 34);
        ctx.textAlign = 'right';
        ctx.fillText(`SUNSET IN ${Math.max(0, Math.ceil(ROUND_SECONDS - s.time))}s`, W - 20, 34);
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(2.5, (now - last) / (1000 / 60));
      last = now;
      if (visible.current) {
        if (phaseRef.current === 'playing') step(dt);
        else {
          // Attract mode: drift along the dunes.
          const s = state.current;
          s.x += 2.2 * dt; s.y = terrain(s.x); s.vy = 0; s.air = false;
        }
        draw();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [reset]);

  const down = (e: React.PointerEvent) => {
    if (phaseRef.current !== 'playing') return;
    e.preventDefault();
    hold.current = true;
  };
  const up = () => (hold.current = false);
  const key = (e: React.KeyboardEvent, isDown: boolean) => {
    if (e.code === 'Space' || e.code === 'ArrowDown') {
      if (phaseRef.current !== 'playing') return;
      e.preventDefault();
      hold.current = isDown;
    }
  };

  return (
    <div
      ref={wrap}
      tabIndex={0}
      role="application"
      aria-label="Dune Glider game. Hold space or press and hold to dive, release to fly."
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
      onKeyDown={(e) => key(e, true)}
      onKeyUp={(e) => key(e, false)}
      className="relative aspect-[4/5] w-full select-none overflow-hidden rounded-[28px] bg-night sm:aspect-[16/9] md:rounded-[36px]"
      style={{ touchAction: phase === 'playing' ? 'none' : 'auto' }}
    >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      {phase !== 'playing' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-night/35 px-6 text-center backdrop-blur-[2px]">
          {phase === 'over' ? (
            <>
              <p className="font-nav text-[13px] uppercase tracking-[0.3em] text-gold">The sun has set</p>
              <p className="tabular font-display text-[clamp(3rem,8vw,5.5rem)] font-extrabold leading-none text-papyrus">{result.score}</p>
              <p className="font-nav text-sm uppercase tracking-[0.2em] text-papyrus/70">Best {result.best}</p>
            </>
          ) : (
            <>
              <p className="font-display text-[clamp(1.8rem,4vw,3rem)] font-bold leading-tight text-papyrus">Hold to dive. Release to soar.</p>
              <p className="max-w-md text-[15px] text-papyrus/80">Ride the dunes before sunset. Land smoothly on the downslopes and collect golden ankhs.</p>
            </>
          )}
          <button
            type="button"
            onClick={start}
            onPointerDown={(e) => e.stopPropagation()}
            className="mt-2 inline-flex h-14 items-center gap-3 rounded-full bg-gold px-8 font-nav text-[14px] font-bold uppercase tracking-[0.18em] text-night transition-colors hover:bg-[#f4c96b]"
          >
            {phase === 'over' ? <RotateCcw size={18} /> : <PlayIcon size={18} fill="currentColor" />}
            {phase === 'over' ? 'Ride again' : 'Start the ride'}
          </button>
        </div>
      )}
    </div>
  );
}
