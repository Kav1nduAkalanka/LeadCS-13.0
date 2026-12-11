/* ------------------------------------------------------------------
   The intro walk's scroll timeline ("Into the pyramid").
   Every beat is a window of scroll progress p ∈ [0, 1] across the
   sticky intro section. Two-number windows are [start, end];
   four-number windows fade in over [a, b] and out over [c, d].
   Retime the walk here, not in the render code.
------------------------------------------------------------------- */
export const H = {
  // the first screen: "<presenter> presents" and "Scroll to enter" over the door of light
  opening: [0, 0, 0.02, 0.055],
  // the court comes up out of the loader's dark and warms to dusk as the camera starts to move
  dusk: [0, 0.09],
  // outside: the camera pushes across the dunes into the door…
  approach: [0, 0.2],
  blind: [0.12, 0.2], // …and its golden light blinds
  cut: 0.2, // the walk continues inside, hidden by the gold
  // inside: corridor → hall of columns → the painted door, with the story as subtitles
  walk: [0.2, 0.84],
  eyes: [0.2, 0.28], // the gold fades as your eyes adjust to the chamber
  subs: [0.28, 0.77], // the subtitles share this span, one line after another
  rise: [0.66, 0.82], // at the painted door the camera rises and tilts up to the winged sun
  // at the painted door: a second flash of gold, which fades into the hero (revealed like a drone climbing)
  flash: [0.76, 0.82],
  reveal: [0.84, 0.9],
  title: [0.86, 0.95],
  details: [0.92, 0.99],
} as const;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const win = (p: number, w: readonly number[]) => (w[1] <= w[0] ? (p >= w[0] ? 1 : 0) : clamp01((p - w[0]) / (w[1] - w[0])));
export const band = (p: number, w: readonly number[]) => win(p, [w[0], w[1]]) * (1 - win(p, [w[2], w[3]]));
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** The i-th of n subtitle windows inside `H.subs`: fade in, hold, fade out. */
export function subWindow(i: number, n: number): [number, number, number, number] {
  const [a, b] = H.subs;
  const len = (b - a) / n;
  const s = a + i * len;
  const f = len * 0.16;
  return [s, s + f, s + len - f, s + len];
}
