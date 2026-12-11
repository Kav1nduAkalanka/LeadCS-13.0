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

export type SectionId = 'home' | 'hero' | 'about' | 'prophecy' | 'trials' | 'showcase' | 'merch' | 'keepers' | 'claim' | 'contact';
export type Section = { id: SectionId; label: string; at: readonly [number, number] };

/** Where each section's panel is on screen (the station's dwell, in global progress). */
export const SECTIONS: Section[] = [
  { id: 'home', label: 'Opening · the evening court', at: [0, 0.06] },
  { id: 'hero', label: 'Hero · before the colossi', at: [0.12, 0.18] },
  { id: 'about', label: 'About · the open court', at: [0.25, 0.31] },
  { id: 'prophecy', label: 'Prophecy · the painted portico', at: [0.35, 0.41] },
  { id: 'trials', label: 'Three Trials · the hypostyle bays', at: [0.45, 0.56] },
  { id: 'showcase', label: 'Showcase · the sanctuary hall', at: [0.6, 0.66] },
  { id: 'merch', label: 'Treasury · the shrine', at: [0.69, 0.75] },
  { id: 'keepers', label: 'Keepers · the colossi from above', at: [0.82, 0.86] },
  { id: 'claim', label: 'Claim · over the pylon to the pyramid', at: [0.89, 0.93] },
  { id: 'contact', label: 'Apex · the whole temple', at: [0.97, 1] },
];

/** The light that hides the cut from the shrine to the sky: fade in, cut at the peak, fade out. */
export const FLASH = { in: [0.765, 0.79], cut: 0.79, out: [0.79, 0.815] } as const;

export const KEYS: Key[] = [
  // the opening: far down the court, the pylon and its colossi at the end of the canal
  { p: 0.0, pos: [0, 7.8, 77], look: [0, 12.5, 0], stop: true },
  { p: 0.06, pos: [0, 6.6, 66], look: [0, 12, 0], stop: true },
  // hero: low before the gate, the colossi either side
  { p: 0.12, pos: [0, 2.8, 34], look: [0, 12, 0], stop: true },
  { p: 0.18, pos: [0, 2.5, 27], look: [0, 11.5, 0], stop: true },
  // through the gate
  { p: 0.215, pos: [0, 2.0, 4], look: M(0, 2.8, 8) },
  // about: the open court, colonnades painted on both sides
  { p: 0.25, pos: M(0, 1.8, 10.6), look: M(0, 4.5, 1), stop: true },
  { p: 0.31, pos: M(0, 1.8, 8.8), look: M(0, 5, 1), stop: true },
  // prophecy: before the portico, tilting up to the great painted figure over the door
  { p: 0.35, pos: M(0, 1.7, 6.4), look: M(0, 11, 1.4), stop: true },
  { p: 0.41, pos: M(0, 1.7, 5.4), look: M(0, 16, 1.4), stop: true },
  // trials: down the hypostyle nave, one bay of columns per trial: left, right, then the door ahead
  { p: 0.45, pos: M(0, 1.8, 3.2), look: M(-0.9, 6, -1.5), stop: true },
  { p: 0.5, pos: M(0, 1.8, 1.6), look: M(0.9, 6, -3.2), stop: true },
  { p: 0.56, pos: M(0, 1.8, 0.0), look: M(0, 4, -6), stop: true },
  // showcase: the sanctuary hall, its blue painted walls
  { p: 0.6, pos: M(0, 1.8, -4.6), look: M(0, 3, -14), stop: true },
  { p: 0.66, pos: M(0, 1.8, -6.0), look: M(0, 2.8, -14), stop: true },
  // treasury: circling the shrine
  { p: 0.69, pos: M(1.1, 1.7, -8.0), look: M(0, 1.6, -10), stop: true },
  { p: 0.75, pos: M(-1.1, 1.7, -8.2), look: M(0, 1.6, -10), stop: true },
  // up to the ceiling, into the light
  { p: FLASH.cut, pos: M(0, 2.4, -8.8), look: M(0, 16, -10.2) },
  // keepers: after the cut, high over the court, looking back at the colossi guarding the gate
  { p: FLASH.cut, pos: [0, 20, 44], look: [0, 10, 0], cut: true, stop: true },
  { p: 0.86, pos: [0, 17, 36], look: [0, 10.5, 0], stop: true },
  // claim: rise over the pylon, the pyramid and the sun ahead
  { p: 0.89, pos: [0, 44, 16], look: [0, 36, -240], stop: true },
  { p: 0.93, pos: [0, 50, 2], look: [0, 38, -240], stop: true },
  // apex: the whole temple from high above, the pyramid behind it
  { p: 0.97, pos: [30, 62, 78], look: [0, 4, -62], stop: true },
  { p: 1.0, pos: [34, 70, 88], look: [0, 6, -70], stop: true },
];
