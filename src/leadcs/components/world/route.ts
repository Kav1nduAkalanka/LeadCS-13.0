/* ------------------------------------------------------------------
   The journey's camera route, in world metres.
   The court runs along +z towards the temple; the temple's pylon front
   stands at z = 0 and its rooms run back along -z. Keys inside the temple
   use M(x, y, z): x and z in the temple model's own units (so they stay
   right if TEMPLE.scale changes), y in metres. The model's rooms:
     pylon gate      model z 15.6 … 12   (colossi at z ≈ 13.5)
     open court      model z    9 … 3    (colonnades at x = ±4)
     hypostyle hall  model z    1 … -3   (three pairs of columns at x = ±2, z = 1, -1, -3: one bay per trial)
     sanctuary hall  model z   -6 … -13  (columns at x = ±3, the shrine at z ≈ -10)
   Every section has a station: two keys close together, so the camera
   eases to a stop, drifts while the panel is read, then moves on.
   A `cut` key starts a new leg: the camera jumps there, hidden in the flash.
   Retime the whole walk with the `p` values; there is one scroll span.
------------------------------------------------------------------- */

/** The temple model in the world: 1 model unit = `scale` metres, its pylon front at z = 0. */
export const TEMPLE = { scale: 4, front: 15.65, x: 0.1 };

/** A point inside the temple: x, z in model units, y in metres. */
export const M = (x: number, y: number, z: number): V3 => [x * TEMPLE.scale, y, (z - TEMPLE.front) * TEMPLE.scale];

export type V3 = readonly [number, number, number];
export type Key = { p: number; pos: V3; look: V3; stop?: boolean; cut?: boolean };

/**
 * The camera's stops, in global progress: one per chapter of the page, in the page's
 * order (the Catalyst structure). Journey.tsx ties each to an element in the page and
 * moves the camera between them as those elements pass a line on screen.
 */
export const STOPS = {
  opening: 0,
  hero: 0.12,
  about: 0.22,
  prophecy: 0.32,
  trial1: 0.4,
  trial2: 0.46,
  trial3: 0.52,
  gallery: 0.6,
  story: 0.68,
  merch: 0.8,
  partners: 0.88,
  claim: 1,
} as const;
export type StopId = keyof typeof STOPS;

/** The light that hides the cut from the shrine to the sky: fade in, cut at the peak, fade out. */
export const FLASH = { in: [0.71, 0.74], cut: 0.74, out: [0.74, 0.77] } as const;

/** Under the roofs: through the gate into the unroofed court, then under the hypostyle roof. */
export const INSIDE = { court: [0.15, 0.21], roof: [0.34, 0.39] } as const;

export const KEYS: Key[] = [
  // the opening: far down the court, the pylon and its colossi at the end of the canal
  { p: STOPS.opening, pos: [0, 7.8, 77], look: [0, 12.5, 0], stop: true },
  // hero: low before the gate, the colossi either side
  { p: STOPS.hero, pos: [0, 2.8, 31], look: [0, 12, 0], stop: true },
  // through the gate
  { p: 0.17, pos: [0, 2.0, 4], look: M(0, 2.8, 8) },
  // about: the open court, colonnades painted on both sides
  { p: STOPS.about, pos: M(0, 1.8, 9.8), look: M(0, 4.8, 1), stop: true },
  // prophecy: before the portico, looking up at the great painted figure over the door
  { p: STOPS.prophecy, pos: M(0, 1.7, 5.8), look: M(0, 14, 1.4), stop: true },
  // the three trials: down the hypostyle nave, one bay of columns each
  { p: STOPS.trial1, pos: M(0, 1.8, 3.2), look: M(-0.9, 6, -1.5), stop: true },
  { p: STOPS.trial2, pos: M(0, 1.8, 1.6), look: M(0.9, 6, -3.2), stop: true },
  { p: STOPS.trial3, pos: M(0, 1.8, 0.0), look: M(0, 4, -6), stop: true },
  // gallery: the sanctuary hall, its blue painted walls
  { p: STOPS.gallery, pos: M(0, 1.8, -5.3), look: M(0, 2.9, -14), stop: true },
  // the story: before the shrine
  { p: STOPS.story, pos: M(0.7, 1.7, -8.1), look: M(0, 1.6, -10), stop: true },
  // up to the ceiling, into the light
  { p: FLASH.cut, pos: M(0, 2.4, -8.8), look: M(0, 16, -10.2) },
  // merch: after the cut, high over the court, the colossi guarding the gate
  { p: FLASH.cut, pos: [0, 20, 44], look: [0, 10, 0], cut: true, stop: true },
  { p: STOPS.merch, pos: [0, 17, 36], look: [0, 10.5, 0], stop: true },
  // partners: the whole temple from high above, the pyramid behind it
  { p: STOPS.partners, pos: [30, 62, 78], look: [0, 4, -62], stop: true },
  // claim: over the pylon, the pyramid and the sun ahead
  { p: STOPS.claim, pos: [0, 46, 10], look: [0, 37, -240], stop: true },
];
