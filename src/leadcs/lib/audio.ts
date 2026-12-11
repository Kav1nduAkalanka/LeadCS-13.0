import { SITE } from '../data';

/**
 * The site's music, shared so the intro ENTER gate and the navbar toggle stay
 * in sync. Two tracks: the anticipation music from Enter, and the Egypt theme
 * (`SITE.themeAudioSrc`), which crossfades in once the door's light has blinded
 * the visitor (`switchToTheme`). Listen for `leadcs:audio` to react to changes.
 */
type Track = 'ambient' | 'theme';
const els: Partial<Record<Track, HTMLAudioElement>> = {};
let current: Track = 'ambient';
const VOLUME = 0.45;

const emit = (on: boolean) => window.dispatchEvent(new CustomEvent('leadcs:audio', { detail: on }));

function get(track: Track = current) {
  const src = track === 'ambient' ? SITE.ambientAudioSrc : SITE.themeAudioSrc;
  if (!src) return null;
  let a = els[track];
  if (!a) {
    a = new Audio(src);
    a.loop = true;
    a.volume = VOLUME;
    // only the track that is current speaks for "music on/off"
    a.addEventListener('play', () => track === current && emit(true));
    a.addEventListener('pause', () => track === current && emit(false));
    els[track] = a;
  }
  return a;
}

export const isMusicOn = () => Boolean(els[current] && !els[current]!.paused);

export function playMusic() {
  const a = get();
  return a ? a.play().then(() => true).catch(() => false) : Promise.resolve(false);
}

export function pauseMusic() {
  els[current]?.pause();
}

export function toggleMusic() {
  if (isMusicOn()) pauseMusic();
  else void playMusic();
}

/** Fade a track's volume to `to` over `ms`, then run `done`. */
function fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  const from = a.volume;
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    a.volume = from + (to - from) * k;
    if (k < 1) requestAnimationFrame(step);
    else done?.();
  };
  requestAnimationFrame(step);
}

/** Once, when the golden light blinds: crossfade from the anticipation music to the Egypt theme (if there is one). */
export function switchToTheme() {
  if (current === 'theme' || !SITE.themeAudioSrc) return;
  const wasOn = isMusicOn();
  const old = els.ambient;
  current = 'theme';
  if (!wasOn) return; // entered without sound: the navbar toggle will start the theme
  const next = get('theme')!;
  next.volume = 0;
  void next.play().catch(() => {});
  fade(next, VOLUME, 2500);
  if (old) fade(old, 0, 2500, () => old.pause());
}
