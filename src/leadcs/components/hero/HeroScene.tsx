import { useMemo } from 'react';
import { seeded } from '../../lib/motion';
import { obelisk, palm, PERCHED_BIRD, pylon, pyramid, ridge } from './shapes';

/* Every layer shares viewBox 0 0 1600 900 anchored bottom-centre (xMidYMax slice). */

export function SkyLayer() {
  const stars = useMemo(() => {
    const r = seeded(13);
    return Array.from({ length: 90 }, () => ({
      x: -150 + r() * 1900,
      y: -500 + r() * 900 * (0.35 + r() * 0.5),
      s: 0.6 + r() * 1.5,
      tw: 2.5 + r() * 4,
      td: r() * 5,
    }));
  }, []);
  return (
    <>
      <defs>
        <linearGradient id="h-sky" x1="0" y1="-300" x2="0" y2="760" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1A100B" />
          <stop offset="0.34" stopColor="#421B0D" />
          <stop offset="0.55" stopColor="#7A3015" />
          <stop offset="0.72" stopColor="#B84A21" />
          <stop offset="0.85" stopColor="#DE7A35" />
          <stop offset="0.96" stopColor="#F6C873" />
        </linearGradient>
        <mask id="h-moon">
          <rect x="1180" y="90" width="120" height="120" fill="#fff" />
          <circle cx="1252" cy="142" r="21" fill="#000" />
        </mask>
      </defs>
      <rect x="-300" y="-1400" width="2200" height="2400" fill="url(#h-sky)" />
      <g fill="#FFF3CF">
        {stars.map((s, i) => (
          <circle key={i} className="star" cx={s.x} cy={s.y} r={s.s} style={{ ['--tw' as string]: `${s.tw}s`, ['--td' as string]: `${s.td}s` }} />
        ))}
      </g>
      <circle cx="1240" cy="150" r="22" fill="#FFF3CF" mask="url(#h-moon)" opacity="0.92" />
    </>
  );
}

export function SunLayer() {
  return (
    <>
      <defs>
        <radialGradient id="h-glow" cx="800" cy="470" r="560" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF7DF" stopOpacity="0.95" />
          <stop offset="0.22" stopColor="#F9C971" stopOpacity="0.58" />
          <stop offset="0.52" stopColor="#E6883E" stopOpacity="0.2" />
          <stop offset="1" stopColor="#E6883E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="h-disk" x1="0" y1="355" x2="0" y2="585" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFF9E6" />
          <stop offset="1" stopColor="#FAD47D" />
        </linearGradient>
      </defs>
      <circle className="sun-glow" cx="800" cy="470" r="560" fill="url(#h-glow)" />
      <circle cx="800" cy="470" r="116" fill="url(#h-disk)" />
    </>
  );
}

export function Birds() {
  const birds = [
    [1140, 368, 1.0, 0.85],
    [1182, 350, 0.8, 1.05],
    [1218, 378, 0.9, 0.95],
    [1254, 338, 0.65, 1.2],
    [1102, 342, 0.6, 1.1],
  ];
  return (
    <g className="bird-flock" fill="none" stroke="#2A120A" strokeWidth="2.6" strokeLinecap="round">
      {birds.map(([x, y, s, fl], i) => (
        <path
          key={i}
          className="bird"
          style={{ ['--fl' as string]: `${fl}s`, animationDelay: `${i * 0.17}s` }}
          d={`M${x} ${y} q${7 * s} ${-7 * s} ${13 * s} 0 q${6 * s} ${-7 * s} ${13 * s} 0`}
        />
      ))}
    </g>
  );
}

function Grad({ id, top, bottom, y1, y2 }: { id: string; top: string; bottom: string; y1: number; y2: number }) {
  return (
    <linearGradient id={id} x1="0" y1={y1} x2="0" y2={y2} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor={top} />
      <stop offset="1" stopColor={bottom} />
    </linearGradient>
  );
}

export function FarLayer() {
  const pyr: [number, number, number, number, 'left' | 'right'][] = [
    [140, 612, 150, 80, 'right'],
    [290, 616, 90, 46, 'right'],
    [1310, 602, 170, 92, 'left'],
    [1475, 608, 100, 52, 'left'],
  ];
  return (
    <>
      <defs>
        <Grad id="h-far" top="#A65229" bottom="#D98548" y1={500} y2={700} />
        <Grad id="h-far-lit" top="#C96E3B" bottom="#E8A664" y1={500} y2={700} />
      </defs>
      {pyr.map(([cx, b, w, h, lit], i) => {
        const [sh, li] = pyramid(cx, b + 4, w, h, lit);
        return (
          <g key={i}>
            <path d={sh} fill="url(#h-far)" />
            <path d={li} fill="url(#h-far-lit)" />
          </g>
        );
      })}
      <path d={obelisk(560, 612, 10, 70)} fill="url(#h-far)" />
      <path d={obelisk(1060, 610, 10, 62)} fill="url(#h-far)" />
      <path
        d={ridge([[-260, 612], [0, 602], [200, 616], [420, 600], [640, 612], [800, 606], [980, 613], [1200, 597], [1420, 610], [1600, 601], [1860, 612]])}
        fill="url(#h-far)"
      />
    </>
  );
}

export function PyramidLayer() {
  const [gSh, gLit] = pyramid(800, 656, 470, 248, 'left');
  const [lSh, lLit] = pyramid(520, 654, 300, 158, 'right');
  const [rSh, rLit] = pyramid(1092, 652, 340, 182, 'left');
  const [sSh, sLit] = pyramid(1262, 650, 150, 72, 'left');
  return (
    <>
      <defs>
        <Grad id="h-pyr" top="#6E2C15" bottom="#9E4420" y1={400} y2={700} />
        <Grad id="h-pyr-lit" top="#98431F" bottom="#C66532" y1={400} y2={700} />
      </defs>
      <path d={lSh} fill="url(#h-pyr)" />
      <path d={lLit} fill="url(#h-pyr-lit)" />
      <path d={sSh} fill="url(#h-pyr)" />
      <path d={sLit} fill="url(#h-pyr-lit)" />
      <path d={rSh} fill="url(#h-pyr)" />
      <path d={rLit} fill="url(#h-pyr-lit)" />
      <path d={gSh} fill="url(#h-pyr)" />
      <path d={gLit} fill="url(#h-pyr-lit)" />
      <path d={ridge([[-260, 652], [300, 642], [800, 654], [1300, 644], [1860, 652]])} fill="url(#h-pyr)" />
    </>
  );
}

export function TempleLayer() {
  const temple = pylon(255, 700, 270, 150);
  const palms = [
    palm(92, 694, 112, -10),
    palm(565, 714, 88, 8),
    palm(1332, 702, 122, 12),
    palm(1404, 698, 90, -7),
  ];
  return (
    <>
      <defs>
        <Grad id="h-tmp" top="#3D1A0E" bottom="#632B17" y1={520} y2={760} />
        <linearGradient id="h-door" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE5A3" stopOpacity="0.92" />
          <stop offset="1" stopColor="#E8A842" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <g fill="url(#h-tmp)">
        {temple.paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
        <path d={obelisk(440, 708, 22, 152)} />
        <path d={obelisk(1182, 710, 24, 172)} />
        {palms.flat().map((d, i) => (
          <path key={i} d={d} />
        ))}
        <path d={PERCHED_BIRD} transform="translate(1182 539) scale(0.9)" />
        <path d={ridge([[-260, 702], [150, 690], [420, 705], [700, 722], [900, 724], [1180, 706], [1450, 688], [1860, 700]])} />
      </g>
      <rect x={temple.door.x} y={temple.door.y} width={temple.door.w} height={temple.door.h} fill="url(#h-door)" />
    </>
  );
}

export function NearLayer() {
  const palms = [palm(118, 724, 205, -16), palm(1468, 722, 226, 18), palm(1572, 728, 150, -8), palm(36, 734, 140, 10)];
  return (
    <>
      <defs>
        <Grad id="h-near" top="#241109" bottom="#3B1C0F" y1={640} y2={900} />
      </defs>
      <g fill="url(#h-near)">
        {palms.flat().map((d, i) => (
          <path key={i} d={d} />
        ))}
        <path d={ridge([[-260, 724], [60, 716], [300, 760], [560, 800], [800, 814], [1040, 798], [1300, 752], [1520, 718], [1860, 726]])} />
      </g>
    </>
  );
}

export function ForegroundLayer() {
  return (
    <path
      d={ridge([[-260, 804], [100, 792], [380, 852], [640, 882], [800, 888], [960, 882], [1220, 848], [1500, 790], [1860, 800]], 2200)}
      fill="#120C08"
    />
  );
}
