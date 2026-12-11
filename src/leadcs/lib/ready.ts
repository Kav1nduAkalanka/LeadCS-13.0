/**
 * "The intro can play": resolved by the intro once its 3D scene has loaded (or
 * once it has fallen back to the plain hero). The loader waits for it, with a
 * time limit, so the visitor never enters onto a half-loaded opening.
 */
let resolve: () => void = () => {};
export const introReady = new Promise<void>((r) => (resolve = r));
export const markIntroReady = () => resolve();
