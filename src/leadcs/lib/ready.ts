/**
 * "The intro can play": resolved by the intro once its 3D scene has loaded (or
 * once it has fallen back to the plain hero). The loader waits for it, with a
 * time limit, so the visitor never enters onto a half-loaded opening.
 */
let resolve: () => void = () => {};
export const introReady = new Promise<void>((r) => (resolve = r));
export const markIntroReady = () => resolve();

/**
 * Resolved by the loader when it stops waiting for `introReady` (the time limit).
 * The intro then shows the plain hero instead of a canvas that may never draw.
 */
let timeout: () => void = () => {};
export const introTimedOut = new Promise<void>((r) => (timeout = r));
export const markIntroTimedOut = () => timeout();
