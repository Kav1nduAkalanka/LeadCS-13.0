// Gradient-map every hex colour in an SVG onto the LeadCS mood-board palette.
// usage: node recolor.mjs <in.svg> <out.svg> <mood: day|dusk|night> [lo hi]
import fs from 'node:fs';

const [, , src, out, mood = 'day', loArg, hiArg] = process.argv;
// mahogany -> rookwood -> copper red -> saucy gold -> goldenrod -> daffodil -> lemon chiffon
const RAMP = [
  [0.0, '#1E0C07'],
  [0.16, '#45190F'],
  [0.34, '#7E2E1F'],
  [0.52, '#B0662B'],
  [0.7, '#E2A43C'],
  [0.85, '#F1D178'],
  [1.0, '#F8EFD2'],
];
const MOOD = { day: [0.06, 1], dusk: [0.03, 0.62], night: [0, 0.4] };
const hex = (h) => (h.length === 4 ? h.slice(1).split('').map((c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const ramp = (t) => {
  t = Math.min(1, Math.max(0, t));
  for (let i = 1; i < RAMP.length; i++) {
    if (t <= RAMP[i][0]) {
      const [a, ca] = RAMP[i - 1];
      const [b, cb] = RAMP[i];
      const k = (t - a) / (b - a);
      const A = hex(ca), B = hex(cb);
      return toHex(A.map((v, j) => v + (B[j] - v) * k));
    }
  }
  return RAMP[RAMP.length - 1][1];
};

let svg = fs.readFileSync(src, 'utf8');
const re = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g;
const colors = [...new Set(svg.match(re) ?? [])].filter((c) => !/^#[0-9a-f]{3}$/i.test(c) || true);
const ls = colors.map((c) => lum(hex(c)));
// stretch the file's own range so every scene uses the full ramp
const lo = loArg ? +loArg : Math.min(...ls);
const hi = hiArg ? +hiArg : Math.max(...ls);
const [m0, m1] = MOOD[mood];
const map = new Map(colors.map((c, i) => [c.toLowerCase(), ramp(m0 + ((ls[i] - lo) / (hi - lo || 1)) * (m1 - m0))]));
// only touch colour values, never ids/hrefs (ours are prefixed, so no #hex ids exist)
svg = svg.replace(/(fill|stroke|stop-color|flood-color|color)(\s*[:=]\s*"?)(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b)/g, (m, k, sep, c) => k + sep + map.get(c.toLowerCase()));
fs.writeFileSync(out, svg);
console.log(out, colors.length, 'colours', lo.toFixed(2), hi.toFixed(2));
