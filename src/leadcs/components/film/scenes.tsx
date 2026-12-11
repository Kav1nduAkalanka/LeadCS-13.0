/* Vector worlds for the intro film "The Prophecy". Every world shares viewBox 0 0 1600 900. */
import { useMemo } from 'react';
import { seeded } from '../../lib/motion';
import { FILM } from '../../data';

const FILM_PROPHECY = FILM.prophecy;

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
/* ------------------------------------------------------------------ */
/* The three worlds of the prophecy. Illustrations are Freepik stock   */
/* SVGs recoloured into the mood-board palette (public/assets/story).  */
/* Anything with data-ox is pulled towards the centre on narrow        */
/* screens (see Film.tsx layout()).                                    */
/* ------------------------------------------------------------------ */

const STORY = '/assets/story/';
/** <image> sized by height, placed by its bottom-centre (feet) point. */
function Cut({ name, cx, base, h, aspect, flip, ...rest }: { name: string; cx: number; base: number; h: number; aspect: number; flip?: boolean } & React.SVGProps<SVGImageElement>) {
  const w = h * aspect;
  return (
    <image
      href={STORY + name + '.svg'}
      x={cx - w / 2}
      y={base - h}
      width={w}
      height={h}
      preserveAspectRatio="xMidYMid meet"
      transform={flip ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}
      {...rest}
    />
  );
}
const ASPECT = { pharaoh: 77.9 / 245.62, temple: 389.26 / 253.07, torch: 48.17 / 270.45, anubis: 66.66 / 245.64 };
/** Where the doorway sits inside temple.svg, as a share of its height. */
const DOOR_Y = 0.59;

/* World A: the kingdom, day fading to dusk. */
export const KINGDOM = { templeX: 640, templeBase: 672, templeH: 290, pharaohX: 1135 };
export const kingdomDoor = () => [KINGDOM.templeX, KINGDOM.templeBase - KINGDOM.templeH * (1 - DOOR_Y)] as const;

export function KingdomWorld() {
  const { templeX, templeBase, templeH, pharaohX } = KINGDOM;
  return (
    <>
      <g data-layer data-k="0.55">
        <image href={STORY + 'kingdom-day.svg'} x={-100} y={-560} width={1800} height={1800} preserveAspectRatio="xMidYMid slice" />
        <image data-dusk href={STORY + 'kingdom-dusk.svg'} x={-100} y={-560} width={1800} height={1800} preserveAspectRatio="xMidYMid slice" opacity={0} />
      </g>
      <g data-layer data-k="1">
        <g data-ox={templeX - 800}>
          <Cut name="temple" cx={templeX} base={templeBase} h={templeH} aspect={ASPECT.temple} />
          <Cut data-dusk name="temple-dusk" cx={templeX} base={templeBase} h={templeH} aspect={ASPECT.temple} opacity={0} />
        </g>
      </g>
      <g data-layer data-k="1.7">
        <g data-ox={pharaohX - 800}>
          <Cut name="pharaoh" cx={pharaohX} base={940} h={780} aspect={ASPECT.pharaoh} />
          <Cut data-dusk name="pharaoh-dusk" cx={pharaohX} base={940} h={780} aspect={ASPECT.pharaoh} opacity={0} />
        </g>
      </g>
    </>
  );
}

/* World B: the prophecy chamber. */
export const CHAMBER = { panel: { x: 370, y: 205, w: 860, h: 370 } };

export function ChamberWorld() {
  const { panel } = CHAMBER;
  const glyphRows = useMemo(() => {
    const r = seeded(13);
    return [0, 1, 2].map(() => Array.from({ length: 24 }, () => String.fromCodePoint(0x13000 + Math.floor(r() * 0x42f))).join(''));
  }, []);
  const cx = panel.x + panel.w / 2;
  return (
    <>
      <defs>
        <pattern id="f-blocks" width="200" height="90" patternUnits="userSpaceOnUse">
          <rect width="200" height="90" fill="#3A160D" />
          <path d="M0 89.5H200M0 44.5H200M100 0V44.5M0 45V90M200 45V90" stroke="#220D07" strokeWidth="3" fill="none" />
        </pattern>
        <radialGradient id="f-torchlight">
          <stop offset="0" stopColor="#F1A743" stopOpacity="0.55" />
          <stop offset="1" stopColor="#F1A743" stopOpacity="0" />
        </radialGradient>
        <filter id="f-carve-glow" x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <clipPath id="f-carve-0">
          <rect data-carve x={panel.x} y={panel.y} width={0} height={panel.h / 2 + 8} />
        </clipPath>
        <clipPath id="f-carve-1">
          <rect data-carve x={panel.x} y={panel.y + panel.h / 2 + 8} width={0} height={panel.h / 2} />
        </clipPath>
      </defs>
      <rect x={-400} y={-200} width={2400} height={1300} fill="url(#f-blocks)" />
      <g data-ox={-520}>
        <ellipse cx={330} cy={360} rx={420} ry={420} fill="url(#f-torchlight)" className="f-flicker" />
        <Cut name="anubis-night" cx={240} base={850} h={600} aspect={ASPECT.anubis} />
        <Cut name="torch" cx={370} base={790} h={360} aspect={ASPECT.torch} />
      </g>
      <g data-ox={520}>
        <ellipse cx={1270} cy={360} rx={420} ry={420} fill="url(#f-torchlight)" className="f-flicker" style={{ animationDelay: '-0.7s' }} />
        <Cut name="anubis-night" cx={1360} base={850} h={600} aspect={ASPECT.anubis} flip />
        <Cut name="torch" cx={1230} base={790} h={360} aspect={ASPECT.torch} />
      </g>
      <rect x={-400} y={850} width={2400} height={300} fill="#1E0C07" />
      {/* the carved panel */}
      <g data-panel-group>
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} fill="#2C110A" stroke="#B0662B" strokeWidth="5" />
        <rect x={panel.x + 14} y={panel.y + 14} width={panel.w - 28} height={panel.h - 28} fill="none" stroke="#7E2E1F" strokeWidth="2" />
        <g fontFamily="'Noto Sans Egyptian Hieroglyphs', serif" fontSize="34" fill="#B0662B" opacity="0.5" textAnchor="middle">
          <text x={cx} y={panel.y + 62}>{glyphRows[0]}</text>
          <text x={cx} y={panel.y + 104}>{glyphRows[1]}</text>
          <text x={cx} y={panel.y + panel.h - 34}>{glyphRows[2]}</text>
        </g>
        <g fontFamily="Cinzel, serif" fontWeight="700" fontSize="60" letterSpacing="5" textAnchor="middle" style={{ textTransform: 'uppercase' }}>
          {[0, 1].map((i) => (
            <g key={i} clipPath={`url(#f-carve-${i})`}>
              <text x={cx} y={panel.y + 190 + i * 74} fill="#F1A743" filter="url(#f-carve-glow)" opacity="0.8">
                {FILM_PROPHECY[i]}
              </text>
              <text x={cx} y={panel.y + 190 + i * 74} fill="#F1D178" stroke="#7E2E1F" strokeWidth="1.2">
                {FILM_PROPHECY[i]}
              </text>
            </g>
          ))}
        </g>
      </g>
    </>
  );
}

/* World C: the same temple, in ruins at night. */
export const RUINS = { templeBase: 724, templeH: 350 };
export const ruinsDoor = () => [800, RUINS.templeBase - RUINS.templeH * (1 - DOOR_Y)] as const;
export const RUIN_TORCHES = [-470, -300, 300, 470];

export function RuinsWorld() {
  const { templeBase, templeH } = RUINS;
  const [dx, dy] = ruinsDoor();
  return (
    <>
      <defs>
        <radialGradient id="f-doorlight">
          <stop offset="0" stopColor="#F8EFD2" />
          <stop offset="0.35" stopColor="#F1D178" stopOpacity="0.85" />
          <stop offset="1" stopColor="#E2A43C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="f-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F1D178" stopOpacity="0.55" />
          <stop offset="1" stopColor="#F1D178" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g data-layer data-k="0.55">
        <image href={STORY + 'ruins-night.svg'} x={-100} y={-640} width={1800} height={1800} preserveAspectRatio="xMidYMid slice" />
      </g>
      <g data-layer data-k="1">
        {/* light rays fanning out of the doorway */}
        <g data-rays opacity={0}>
          <path d={`M${dx - 40} ${dy} L${dx - 520} ${dy + 600} L${dx - 200} ${dy + 600} Z`} fill="url(#f-ray)" />
          <path d={`M${dx + 40} ${dy} L${dx + 520} ${dy + 600} L${dx + 200} ${dy + 600} Z`} fill="url(#f-ray)" />
          <path d={`M${dx - 30} ${dy} L${dx - 110} ${dy + 600} L${dx + 110} ${dy + 600} L${dx + 30} ${dy} Z`} fill="url(#f-ray)" />
        </g>
        <Cut name="temple-night" cx={800} base={templeBase} h={templeH} aspect={ASPECT.temple} />
        <ellipse data-door-glow cx={dx} cy={dy} rx={90} ry={110} fill="url(#f-doorlight)" opacity={0} />
        {/* drifted sand against the ruin */}
        <path d={`M440 ${templeBase + 6} C520 ${templeBase - 40} 590 ${templeBase - 90} 640 ${templeBase - 120} C660 ${templeBase - 60} 700 ${templeBase - 10} 760 ${templeBase + 6} Z`} fill="#3C150C" />
        <path d={`M840 ${templeBase + 6} C900 ${templeBase - 20} 940 ${templeBase - 70} 965 ${templeBase - 96} C1010 ${templeBase - 50} 1080 ${templeBase - 10} 1170 ${templeBase + 6} Z`} fill="#3C150C" />
        <rect x={-400} y={templeBase + 4} width={2400} height={400} fill="#2A0F08" />
      </g>
      <g data-layer data-k="1.25">
        {RUIN_TORCHES.map((ox, i) => (
          <g key={i} data-ox={ox} data-ruin-torch>
            <ellipse cx={800 + ox} cy={templeBase - 230} rx={170} ry={170} fill="url(#f-torchlight)" opacity={0} data-torch-glow className="f-flicker" style={{ animationDelay: `${-i * 0.37}s` }} />
            <Cut name="torch" cx={800 + ox} base={templeBase + 80} h={Math.abs(ox) > 400 ? 330 : 290} aspect={ASPECT.torch} data-torch-img style={{ filter: 'brightness(0.3)' }} />
          </g>
        ))}
      </g>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Sandstorm wipe: hides the jump from the storyboard to the hero      */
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
