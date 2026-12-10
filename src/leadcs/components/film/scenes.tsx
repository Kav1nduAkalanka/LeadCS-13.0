/* Vector scenes for the intro film. Every scene shares viewBox 0 0 1600 900.
   Layers are plain <g> groups; Film.tsx moves them with a scroll-driven camera. */
import { useMemo } from 'react';
import { seeded } from '../../lib/motion';
import { obelisk, palm } from '../hero/shapes';

type Pt = [number, number];

/** Smooth Catmull-Rom curve through points (open). */
function curve(points: Pt[]): string {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
const ridge = (points: Pt[], bottom = 1600) => {
  const last = points[points.length - 1];
  return `${curve(points)} L${last[0]} ${bottom} L${points[0][0]} ${bottom} Z`;
};
const poly = (pts: Pt[]) => `M${pts.map((p) => p.join(' ')).join(' L')} Z`;

/* ------------------------------------------------------------------ */
/* Scene 1 — Night desert                                              */
/* ------------------------------------------------------------------ */

export function NightScene() {
  const stars = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 130 }, () => ({ x: r() * 1600, y: r() * 560, s: 0.6 + r() * 1.6, tw: 2.5 + r() * 4, td: r() * 5 }));
  }, []);
  return (
    <>
      <defs>
        <linearGradient id="f-night-sky" x1="0" y1="0" x2="0" y2="820" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0B0F22" />
          <stop offset="0.6" stopColor="#1E2445" />
          <stop offset="1" stopColor="#4A3C58" />
        </linearGradient>
        <radialGradient id="f-moon-glow">
          <stop offset="0" stopColor="#F6ECD2" stopOpacity="0.35" />
          <stop offset="1" stopColor="#F6ECD2" stopOpacity="0" />
        </radialGradient>
        <mask id="f-moon-cut">
          <rect x="1100" y="40" width="260" height="260" fill="#fff" />
          <circle cx="1250" cy="158" r="32" fill="#000" />
        </mask>
      </defs>
      <rect x="-200" y="-200" width="2000" height="1400" fill="url(#f-night-sky)" />
      <g fill="#FFF3CF">
        {stars.map((s, i) => (
          <circle key={i} className="star" cx={s.x} cy={s.y} r={s.s} style={{ ['--tw' as string]: `${s.tw}s`, ['--td' as string]: `${s.td}s` }} />
        ))}
      </g>
      <circle cx="1230" cy="170" r="140" fill="url(#f-moon-glow)" />
      <circle cx="1230" cy="170" r="36" fill="#F6ECD2" mask="url(#f-moon-cut)" />
      <path d={ridge([[-120, 640], [200, 606], [520, 652], [820, 598], [1150, 642], [1450, 604], [1720, 632]])} fill="#2B3156" />
      <path d={curve([[-120, 640], [200, 606], [520, 652], [820, 598], [1150, 642], [1450, 604], [1720, 632]])} fill="none" stroke="#56608F" strokeWidth="2" opacity="0.7" />
      <path d={ridge([[-120, 724], [300, 690], [640, 742], [980, 698], [1300, 738], [1720, 700]])} fill="#1D2243" />
      <path d={curve([[-120, 724], [300, 690], [640, 742], [980, 698], [1300, 738], [1720, 700]])} fill="none" stroke="#3E4677" strokeWidth="2.5" opacity="0.7" />
      <path d={ridge([[-120, 826], [260, 790], [620, 842], [1000, 800], [1350, 836], [1720, 798]])} fill="#11142A" />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 2/3 — Dawn pyramid (layered for the parallax dolly)            */
/* ------------------------------------------------------------------ */

export function DawnSky() {
  return (
    <>
      <defs>
        <linearGradient id="f-dawn-sky" x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F7ECD3" />
          <stop offset="0.65" stopColor="#F4DCAA" />
          <stop offset="1" stopColor="#EEBD76" />
        </linearGradient>
      </defs>
      <rect x="-600" y="-600" width="2800" height="2200" fill="url(#f-dawn-sky)" />
      <g fill="#FBF3E2" opacity="0.9">
        <rect x="140" y="170" width="380" height="14" rx="7" />
        <rect x="220" y="196" width="240" height="10" rx="5" />
        <rect x="1080" y="120" width="320" height="12" rx="6" />
        <rect x="1160" y="142" width="200" height="9" rx="4.5" />
      </g>
      <g fill="none" stroke="#5A2412" strokeWidth="2.4" strokeLinecap="round" className="bird-flock">
        {[
          [1080, 300, 1],
          [1116, 284, 0.8],
          [1148, 308, 0.9],
          [1040, 282, 0.65],
        ].map(([x, y, s], i) => (
          <path key={i} className="bird" style={{ ['--fl' as string]: `${0.8 + i * 0.12}s` }} d={`M${x} ${y} q${7 * s} ${-7 * s} ${13 * s} 0 q${6 * s} ${-7 * s} ${13 * s} 0`} />
        ))}
      </g>
    </>
  );
}

export function DawnSun() {
  return (
    <>
      <circle cx="800" cy="0" r="210" fill="#F2C26C" opacity="0.32" />
      <circle cx="800" cy="0" r="128" fill="#E9A23B" />
    </>
  );
}

export function FarPyramids() {
  const pyr = (cx: number, base: number, w: number, h: number) => (
    <g key={cx}>
      <path d={poly([[cx - w / 2, base], [cx, base - h], [cx + w * 0.08, base]])} fill="#E2A553" />
      <path d={poly([[cx, base - h], [cx + w / 2, base], [cx + w * 0.08, base]])} fill="#C87A3A" />
    </g>
  );
  return (
    <>
      {pyr(250, 660, 300, 156)}
      {pyr(455, 664, 150, 78)}
      {pyr(1340, 660, 340, 178)}
      <path d={ridge([[-300, 668], [200, 650], [600, 676], [1000, 652], [1400, 672], [1900, 650]])} fill="#E3AC60" />
      <path d={ridge([[-300, 716], [260, 696], [700, 722], [1100, 700], [1500, 724], [1900, 704]])} fill="#D69249" />
    </>
  );
}

/** Door geometry (shared with Film.tsx for the camera focus). */
export const DOOR = { cx: 800, cy: 752, top: 700, bottom: 800 };

export function MainPyramid() {
  const courses = useMemo(() => Array.from({ length: 19 }, (_, i) => 232 + i * 30), []);
  const opening = poly([[760, 800], [768, 700], [832, 700], [840, 800]]);
  return (
    <>
      <defs>
        <clipPath id="f-pyr-clip">
          <path d={poly([[170, 800], [800, 186], [1430, 800]])} />
        </clipPath>
        <clipPath id="f-door-clip">
          <path d={opening} />
        </clipPath>
        <radialGradient id="f-door-glow" cx="800" cy="768" r="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFD58A" />
          <stop offset="0.35" stopColor="#F0953A" />
          <stop offset="1" stopColor="#F0953A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="f-spill" x1="0" y1="800" x2="0" y2="920" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE2A3" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFE2A3" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* ground */}
      <rect x="-3000" y="790" width="7600" height="3000" fill="#E5AA5C" />
      <rect x="-3000" y="842" width="7600" height="3000" fill="#DB9C50" />

      {/* pyramid faces */}
      <path d={poly([[170, 800], [800, 186], [868, 800]])} fill="#EAB152" />
      <path d={poly([[800, 186], [1430, 800], [868, 800]])} fill="#C9692C" />
      <g clipPath="url(#f-pyr-clip)" stroke="#5A2412" strokeWidth="2" opacity="0.13">
        {courses.map((y) => (
          <line key={y} x1="0" y1={y} x2="1600" y2={y} />
        ))}
      </g>
      <path d={poly([[800, 186], [770, 216], [800, 213]])} fill="#F7D57E" />
      <path d={poly([[800, 186], [800, 213], [834, 219]])} fill="#D9953A" />

      {/* steps */}
      <path d={poly([[716, 800], [884, 800], [896, 812], [704, 812]])} fill="#D58C44" />
      <path d={poly([[704, 812], [896, 812], [908, 824], [692, 824]])} fill="#C77B39" />

      {/* light spilling out when the door opens */}
      <path data-door-spill d={poly([[760, 800], [840, 800], [990, 930], [610, 930]])} fill="url(#f-spill)" opacity="0" />

      {/* door frame */}
      <path d={poly([[728, 800], [740, 664], [860, 664], [872, 800]])} fill="#A24E28" />
      <rect x="718" y="648" width="164" height="22" fill="#8A3F1F" />
      <rect x="718" y="648" width="164" height="5" fill="#E7A957" />
      <g fill="#F2C46A">
        <circle cx="800" cy="659" r="5" />
        <path d="M770 659 q14 -10 25 0 q-11 10 -25 0z M830 659 q-14 -10 -25 0 q11 10 25 0z" />
      </g>

      {/* opening: corridor + torch glow + sliding slab */}
      <g clipPath="url(#f-door-clip)">
        <rect x="740" y="690" width="120" height="120" fill="#1B0D06" />
        <path d={poly([[760, 800], [840, 800], [806, 766], [794, 766]])} fill="#3A1D0E" />
        <path d={poly([[768, 700], [794, 758], [794, 766], [760, 800]])} fill="#2A1409" />
        <path d={poly([[832, 700], [806, 758], [806, 766], [840, 800]])} fill="#24110A" />
        <circle data-door-glow cx="800" cy="768" r="60" fill="url(#f-door-glow)" opacity="0" />
        <g data-door-slab>
          <path d={poly([[756, 804], [766, 696], [834, 696], [844, 804]])} fill="#B5652F" />
          <path d={poly([[798, 696], [834, 696], [844, 804], [800, 804]])} fill="#A35A2A" />
          <g fill="none" stroke="#6E2E15" strokeWidth="3" strokeLinecap="round">
            <circle cx="800" cy="726" r="8" />
            <path d="M800 734 V770 M786 744 H814" />
          </g>
        </g>
      </g>

      {/* dust kicked up by the slab */}
      <g data-door-dust fill="#FBE7C0" opacity="0">
        {[
          [772, 799, 4],
          [788, 796, 5.5],
          [810, 797, 5],
          [828, 800, 4],
          [756, 803, 3],
          [846, 803, 3],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} data-dust-i={i} />
        ))}
      </g>
    </>
  );
}

export function MidDunes() {
  return (
    <>
      <path d={ridge([[-600, 770], [-100, 742], [300, 780], [560, 836], [660, 900]])} fill="#D0843E" />
      <path d={ridge([[940, 900], [1060, 830], [1300, 778], [1700, 744], [2200, 772]])} fill="#C67636" />
    </>
  );
}

export function Monuments() {
  const ob = obelisk(1300, 880, 50, 440);
  return (
    <>
      <path d={ob} fill="#7A2F17" />
      <path d={`M1300 440 L1309 476 L1316 880 L1300 880 Z`} fill="#5E2210" />
      <g fill="#E8B243" opacity="0.75">
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={1293} y={500 + i * 38} width={9} height={18} rx={2} />
        ))}
      </g>
      {/* temple pylon, left */}
      <path d={poly([[40, 880], [70, 560], [250, 560], [280, 880]])} fill="#8A3A1C" />
      <rect x="58" y="540" width="204" height="24" fill="#6E2C14" />
      <rect x="58" y="540" width="204" height="5" fill="#E8B243" opacity="0.8" />
      <path d={poly([[250, 560], [280, 880], [262, 880], [238, 572]])} fill="#6E2C14" />
      <g fill="#E8B243" opacity="0.7">
        <circle cx="160" cy="640" r="20" />
        <path d="M120 640 q-40 -14 -60 4 q30 -2 60 8z M200 640 q40 -14 60 4 q-30 -2 -60 8z" />
      </g>
      <rect x="128" y="700" width="64" height="180" fill="#3B180C" />
    </>
  );
}

export function Foreground() {
  const left = palm(10, 1080, 700, 70, 0.4);
  const right = palm(1610, 1080, 600, -60, 0.38);
  return (
    <>
      <path d={ridge([[-600, 884], [200, 860], [800, 878], [1400, 858], [2200, 884]])} fill="#5A2412" />
      <g fill="#3B180C">
        {left.map((d, i) => (
          <path key={`l${i}`} d={d} />
        ))}
        {right.map((d, i) => (
          <path key={`r${i}`} d={d} />
        ))}
      </g>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Sandstorm wipe (vector stand-in for a fog transition)               */
/* ------------------------------------------------------------------ */

export const STORM_LEN = 5200;
const STORM_COLORS = ['#F0CD8A', '#E7B265', '#D99345', '#C57434', '#E4A557', '#B85F2C', '#D2873F'];

export function Sandstorm() {
  const bands = useMemo(() => {
    const r = seeded(31);
    const n = STORM_COLORS.length;
    const h = 1100 / n;
    return STORM_COLORS.map((c, i) => {
      const y0 = -100 + i * h - 30;
      const y1 = y0 + h + 60;
      const top: Pt[] = [];
      const bottom: Pt[] = [];
      const steps = 26;
      for (let s = 0; s <= steps; s++) {
        const x = (s / steps) * STORM_LEN;
        top.push([x, y0 + Math.sin(s * 0.9 + i) * 26 + (r() - 0.5) * 20]);
        bottom.push([STORM_LEN - x, y1 + Math.sin(s * 0.8 + i * 2) * 26 + (r() - 0.5) * 20]);
      }
      // ragged swirl at the leading edge
      const lead = `C${-260} ${y1 - 10} ${-300} ${y0 + 30} 0 ${top[0][1]}`;
      const d = `${curve(top)} L${STORM_LEN + 200} ${(y0 + y1) / 2} ${curve(bottom).replace('M', 'L')} ${lead} Z`;
      return { d, c, delay: r() * 260 };
    });
  }, []);
  const wisps = useMemo(() => {
    const r = seeded(77);
    return Array.from({ length: 18 }, () => ({ y: -60 + r() * 1020, x: r() * STORM_LEN, w: 300 + r() * 700, c: r() > 0.5 ? '#FFF1CF' : '#8C4220' }));
  }, []);
  return (
    <>
      {bands.map((b, i) => (
        <path key={i} data-storm-band={b.delay} d={b.d} fill={b.c} />
      ))}
      <g data-storm-wisps fill="none" strokeLinecap="round" strokeWidth="5" opacity="0.6">
        {wisps.map((w, i) => (
          <path key={i} d={`M${w.x} ${w.y} q${w.w / 2} -40 ${w.w} 0`} stroke={w.c} />
        ))}
      </g>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 4 — Inside the pyramid: torch-lit hall                        */
/* ------------------------------------------------------------------ */

export const VP: Pt = [800, 440];
const NEAR = { l: -1000, r: 1000, t: -560, b: 600 };
const FAR = { l: -400, r: 400, t: -235, b: 235 };
const PLANES = [1, 0.62, 0.38, 0.22, 0.1, 0];
const plane = (f: number) => ({
  l: VP[0] + FAR.l + (NEAR.l - FAR.l) * f,
  r: VP[0] + FAR.r + (NEAR.r - FAR.r) * f,
  t: VP[1] + FAR.t + (NEAR.t - FAR.t) * f,
  b: VP[1] + FAR.b + (NEAR.b - FAR.b) * f,
});

/** Affine matrix mapping a 100×100 local box onto a wall segment (approximate perspective). */
function wallMatrix(o: Pt, u: Pt, v: Pt) {
  return `matrix(${(u[0] - o[0]) / 100} ${(u[1] - o[1]) / 100} ${(v[0] - o[0]) / 100} ${(v[1] - o[1]) / 100} ${o[0]} ${o[1]})`;
}

const GLYPHS = ['𓀀', '𓂀', '𓃀', '𓆣', '𓇳', '𓋹', '𓅓', '𓊹', '𓁐', '𓄿', '𓈖', '𓉐'];

export function InteriorScene() {
  const p = PLANES.map(plane);
  const back = p[p.length - 1];
  const segs = PLANES.slice(0, -1).map((_, i) => [p[i], p[i + 1]] as const);
  // torches sit on pillars at planes 1..4 (near to far)
  const torches = [1, 2, 3, 4].flatMap((i) => {
    const q = p[i];
    const s = PLANES[i] * 0.85 + 0.15;
    const y = q.t + (q.b - q.t) * 0.44;
    const pw = (q.r - q.l) * 0.06;
    return [
      { x: q.l + pw * 1.5, y, s, i },
      { x: q.r - pw * 1.5, y, s, i },
    ];
  });

  return (
    <>
      <defs>
        <radialGradient id="f-torch">
          <stop offset="0" stopColor="#FFD58A" stopOpacity="0.95" />
          <stop offset="0.3" stopColor="#F59A3C" stopOpacity="0.45" />
          <stop offset="1" stopColor="#F59A3C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="f-back-glow" cx={VP[0]} cy={VP[1]} r="420" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F7B455" stopOpacity="0.55" />
          <stop offset="1" stopColor="#F7B455" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* shell */}
      <rect x="-400" y="-400" width="2400" height="1700" fill="#1B0D06" />
      <path d={poly([[p[0].l, p[0].t], [p[0].r, p[0].t], [back.r, back.t], [back.l, back.t]])} fill="#2A140B" />
      <path d={poly([[p[0].l, p[0].b], [p[0].r, p[0].b], [back.r, back.b], [back.l, back.b]])} fill="#3A1C0E" />
      <path d={poly([[VP[0] - 260, p[0].b], [VP[0] + 260, p[0].b], [VP[0] + 70, back.b], [VP[0] - 70, back.b]])} fill="#4B2512" />
      <path d={poly([[p[0].l, p[0].t], [back.l, back.t], [back.l, back.b], [p[0].l, p[0].b]])} fill="#5B2A14" />
      <path d={poly([[p[0].r, p[0].t], [back.r, back.t], [back.r, back.b], [p[0].r, p[0].b]])} fill="#4B2210" />

      {/* wall friezes + glyph rows */}
      {segs.map(([a, b], i) => {
        const hA = a.b - a.t;
        const hB = b.b - b.t;
        const leftM = wallMatrix([a.l, a.t + hA * 0.16], [b.l, b.t + hB * 0.16], [a.l, a.t + hA * 0.84]);
        const rightM = wallMatrix([a.r, a.t + hA * 0.16], [b.r, b.t + hB * 0.16], [a.r, a.t + hA * 0.84]);
        const content = (
          <>
            <rect x="0" y="-3" width="100" height="3" fill="#E8B243" opacity="0.8" />
            <rect x="0" y="100" width="100" height="3" fill="#E8B243" opacity="0.8" />
            {[0, 1, 2].map((row) => (
              <text key={row} x="50" y={22 + row * 33} textAnchor="middle" fontSize="20" fill="#E8B243" opacity="0.55" style={{ fontFamily: '"Noto Sans Egyptian Hieroglyphs", serif' }}>
                {Array.from({ length: 4 }, (_, k) => GLYPHS[(i * 5 + row * 3 + k) % GLYPHS.length]).join(' ')}
              </text>
            ))}
          </>
        );
        return (
          <g key={i}>
            <g transform={leftM}>{content}</g>
            <g transform={rightM}>{content}</g>
          </g>
        );
      })}

      {/* back wall: cartouche + winged sun */}
      <rect x={back.l} y={back.t} width={back.r - back.l} height={back.b - back.t} fill="#6B3318" />
      <rect x={back.l + 14} y={back.t + 14} width={back.r - back.l - 28} height={back.b - back.t - 28} fill="none" stroke="#E8B243" strokeWidth="3" opacity="0.7" />
      <circle data-back-glow cx={VP[0]} cy={VP[1]} r="420" fill="url(#f-back-glow)" opacity="0" />
      <g data-winged-sun fill="#E8B243" opacity="0.35">
        <circle cx={VP[0]} cy={back.t + 58} r="20" />
        <path d={`M${VP[0] - 24} ${back.t + 58} q-60 -26 -130 -6 q50 4 70 14 q-40 0 -62 12 q70 -4 122 -6z`} />
        <path d={`M${VP[0] + 24} ${back.t + 58} q60 -26 130 -6 q-50 4 -70 14 q40 0 62 12 q-70 -4 -122 -6z`} />
      </g>

      {/* pillars */}
      {[1, 2, 3, 4].map((i) => {
        const q = p[i];
        const pw = (q.r - q.l) * 0.06;
        const cap = (q.b - q.t) * 0.07;
        return (
          <g key={i}>
            {[q.l, q.r - pw].map((x, k) => (
              <g key={k}>
                <rect x={x} y={q.t} width={pw} height={q.b - q.t} fill="#7A3A1A" />
                <rect x={k ? x : x + pw * 0.72} y={q.t} width={pw * 0.28} height={q.b - q.t} fill="#5A2A12" />
                <rect x={x - pw * 0.18} y={q.t} width={pw * 1.36} height={cap} fill="#8C4620" />
                <rect x={x - pw * 0.18} y={q.t + cap} width={pw * 1.36} height={cap * 0.18} fill="#E8B243" opacity="0.7" />
                <rect x={x - pw * 0.1} y={q.b - cap * 0.8} width={pw * 1.2} height={cap * 0.8} fill="#5A2A12" />
              </g>
            ))}
          </g>
        );
      })}

      {/* darkness that lifts as torches ignite */}
      <rect data-interior-dark x="-400" y="-400" width="2400" height="1700" fill="#0E0603" opacity="0.85" />

      {/* torches */}
      {torches.map((t, k) => (
        <g key={k} data-torch={t.i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
          <circle data-torch-glow r="170" fill="url(#f-torch)" opacity="0" />
          <path d="M-9 0 L9 0 L5 42 L-5 42 Z" fill="#3B180C" />
          <rect x="-14" y="-6" width="28" height="9" rx="2" fill="#8C5214" />
          <g data-torch-flame style={{ opacity: 0 }}>
            <path className="torch-flame" d="M0 -64 C14 -44 20 -28 14 -14 C10 -4 -10 -4 -14 -14 C-20 -28 -10 -40 0 -64 Z" fill="#F59A3C" />
            <path className="torch-flame torch-flame--inner" d="M0 -42 C7 -32 10 -22 7 -14 C4 -8 -4 -8 -7 -14 C-10 -22 -5 -30 0 -42 Z" fill="#FFE2A3" />
          </g>
        </g>
      ))}

    </>
  );
}
