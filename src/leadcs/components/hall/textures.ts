import * as THREE from 'three';

/* ------------------------------------------------------------------
   Procedural textures for the outside of the pyramid: sandstone
   blocks, rippled sand and carved hieroglyphs. Drawn once on load,
   seeded so every visit looks the same. All tile seamlessly.
------------------------------------------------------------------- */

export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const canvas = (w: number, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

/** Per-pixel grain (and a matching bump grain), so flat colour never reads as plastic. */
function grain(ctx: CanvasRenderingContext2D, amount: number, seed: number) {
  const { width, height } = ctx.canvas;
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  const rnd = seeded(seed);
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n * 0.9;
  }
  ctx.putImageData(img, 0, 0);
}

/** Soft darker/lighter blotches: weathering. */
function blotches(ctx: CanvasRenderingContext2D, count: number, seed: number, dark = 'rgba(70,35,12,', light = 'rgba(255,236,200,') {
  const { width, height } = ctx.canvas;
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * width;
    const y = rnd() * height;
    const r = (0.04 + rnd() * 0.12) * width;
    const col = rnd() < 0.65 ? dark : light;
    const a = 0.05 + rnd() * 0.08;
    for (const ox of [-width, 0, width]) {
      for (const oy of [-height, 0, height]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, `${col}${a})`);
        g.addColorStop(1, `${col}0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }
}

/** Neutral relief colours multiply the flat-shaded poster palette. Geometry supplies metre-based UVs. */
function repeatTile(image: HTMLCanvasElement, metres: number, aniso: number) {
  const tile = new THREE.CanvasTexture(image);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.repeat.setScalar(1 / metres);
  tile.anisotropy = aniso;
  return tile;
}

export function stoneTexture(aniso: number) {
  const size = 512, rows = 6, metres = 6;
  const surface = canvas(size);
  const c = surface.getContext('2d')!;
  const rnd = seeded(17);
  c.fillStyle = '#aaa7a1';
  c.fillRect(0, 0, size, size);
  for (let row = 0; row < rows; row++) {
    const y = row * size / rows;
    const count = 3 + Math.floor(rnd() * 2);
    const start = rnd() * size;
    let left = start;
    for (let i = 0; i < count; i++) {
      const right = start + (i + 1 + (i === count - 1 ? 0 : (rnd() - 0.5) * 0.45)) * size / count;
      const tone = 213 + Math.floor(rnd() * 35);
      for (const offset of [-size, 0]) {
        c.fillStyle = `rgb(${tone},${tone},${tone})`;
        c.fillRect(left + offset + 1, y + 1.3, right - left - 1.7, size / rows - 2.2);
        c.fillStyle = 'rgba(255,255,255,0.32)';
        c.fillRect(left + offset + 1, y + 1.3, right - left - 1.7, 1.3);
      }
      left = right;
    }
  }
  blotches(c, 38, 18);
  grain(c, 22, 19);
  return repeatTile(surface, metres, aniso);
}

/** Wind-rippled sand. One tile covers `metres` × `metres`. */
export function sandTexture(aniso: number, seed = 11, metres = 12, size = 512) {
  const color = canvas(size);
  const c = color.getContext('2d')!;
  const ci = c.createImageData(size, size);
  const rnd = seeded(seed);
  const TAU = Math.PI * 2;
  const ph = Array.from({ length: 6 }, () => rnd() * TAU);
  const ripples = 34;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const bend = 0.05 * Math.sin(TAU * u * 2 + ph[0]) + 0.025 * Math.sin(TAU * u * 5 + ph[1]) + 0.012 * Math.sin(TAU * (u * 3 + v * 2) + ph[2]);
      const s = Math.sin(TAU * (v + bend) * ripples);
      const ridge = Math.pow(0.5 + 0.5 * s, 3); // sharp crests, soft troughs
      const broad = 0.5 + 0.5 * Math.sin(TAU * (u * 2 + v) + ph[3]) * Math.sin(TAU * (v * 3) + ph[4]);
      const n = rnd();
      const i = (y * size + x) * 4;
      const l = 0.82 + ridge * 0.12 + broad * 0.06 + (n - 0.5) * 0.1;
      ci.data[i] = ci.data[i + 1] = ci.data[i + 2] = 245 * l;
      ci.data[i + 3] = 255;
    }
  }
  c.putImageData(ci, 0, 0);
  return repeatTile(color, metres, aniso);
}

/* ---------------------------------------------------------------- glyphs */

export const GLYPH_FONT = '"Noto Sans Egyptian Hieroglyphs"';
const GLYPHS = Array.from(
  '\u{13000}\u{13080}\u{131A3}\u{132F9}\u{131F3}\u{13153}\u{130ED}\u{132BD}\u{1313F}\u{13216}\u{133CF}\u{13191}\u{1309D}\u{131CB}\u{13171}\u{132AA}\u{133A1}\u{132F4}\u{13050}\u{1302D}\u{13079}\u{131BC}\u{1340D}\u{13283}'
);

/** Loads the hieroglyph font if it can; false means draw no glyphs (never tofu boxes). */
export async function glyphFontReady(): Promise<boolean> {
  try {
    const spec = `64px ${GLYPH_FONT}`;
    await Promise.race([document.fonts.load(spec, GLYPHS.join('')), new Promise((r) => setTimeout(r, 3500))]);
    return document.fonts.check(spec, GLYPHS[0]);
  } catch {
    return false;
  }
}

/** One carved glyph: a dark recess with a lit lower-right lip. */
function carve(ctx: CanvasRenderingContext2D, ch: string, x: number, y: number, size: number, gold: boolean) {
  ctx.font = `${size}px ${GLYPH_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const o = Math.max(1.5, size * 0.035);
  ctx.fillStyle = 'rgba(255,232,190,0.55)';
  ctx.fillText(ch, x + o, y + o);
  ctx.fillStyle = gold ? '#b9821f' : 'rgba(78,40,14,0.92)';
  ctx.fillText(ch, x, y);
}

/**
 * A carved panel for the gate: a recessed frame with two columns of glyphs,
 * a cartouche of gold glyphs at the top. Transparent around the carving.
 */
export function glyphPanel(seed: number): THREE.CanvasTexture {
  const w = 512;
  const h = 1280;
  const cv = canvas(w, h);
  const ctx = cv.getContext('2d')!;
  const rnd = seeded(seed);
  // recessed frame
  ctx.strokeStyle = 'rgba(78,40,14,0.75)';
  ctx.lineWidth = 7;
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.strokeStyle = 'rgba(255,232,190,0.4)';
  ctx.lineWidth = 3;
  ctx.strokeRect(29, 29, w - 58, h - 58);
  // cartouche at the top
  ctx.strokeStyle = 'rgba(78,40,14,0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 70, 70, 140, 330, 70);
  ctx.stroke();
  for (let i = 0; i < 3; i++) carve(ctx, GLYPHS[Math.floor(rnd() * GLYPHS.length)], w / 2, 140 + i * 95, 78, true);
  // two columns
  ctx.strokeStyle = 'rgba(78,40,14,0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w / 2, 440);
  ctx.lineTo(w / 2, h - 60);
  ctx.stroke();
  for (const cx of [w * 0.29, w * 0.71]) {
    for (let y = 500; y < h - 80; y += 104) carve(ctx, GLYPHS[Math.floor(rnd() * GLYPHS.length)], cx, y, 84, false);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A row of glyphs for the lintel over the gate. */
export function glyphFrieze(seed: number, count = 9): THREE.CanvasTexture {
  const w = 1536;
  const h = 192;
  const cv = canvas(w, h);
  const ctx = cv.getContext('2d')!;
  const rnd = seeded(seed);
  ctx.strokeStyle = 'rgba(78,40,14,0.7)';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  for (let i = 0; i < count; i++) carve(ctx, GLYPHS[Math.floor(rnd() * GLYPHS.length)], (w / count) * (i + 0.5), h / 2, 112, i === Math.floor(count / 2));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Obelisk shaft: a single stone with one column of glyphs down the middle of each face.
 * Laid out for a 4-sided CylinderGeometry (u wraps the four faces, v runs up the shaft).
 */
export function obeliskMap(aniso: number, glyphs: boolean, seed = 23): THREE.CanvasTexture {
  const w = 1024;
  const h = 2048;
  const cv = canvas(w, h);
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#c8955a';
  ctx.fillRect(0, 0, w, h);
  blotches(ctx, 40, seed);
  grain(ctx, 22, seed + 1);
  if (glyphs) {
    const rnd = seeded(seed + 2);
    for (let f = 0; f < 4; f++) {
      const cx = (f + 0.5) * (w / 4);
      ctx.strokeStyle = 'rgba(78,40,14,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 62, 90, 124, h - 380);
      for (let y = 170; y < h - 320; y += 120) carve(ctx, GLYPHS[Math.floor(rnd() * GLYPHS.length)], cx, h - y, 92, false);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
