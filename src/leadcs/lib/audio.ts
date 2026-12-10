import { SITE } from '../data';

/**
 * One shared ambient-music element, so the intro ENTER gate and the navbar
 * toggle stay in sync. Listen for `leadcs:audio` to react to changes.
 */
let audio: HTMLAudioElement | null = null;

const emit = (on: boolean) => window.dispatchEvent(new CustomEvent('leadcs:audio', { detail: on }));

function get() {
  if (!SITE.ambientAudioSrc) return null;
  if (!audio) {
    audio = new Audio(SITE.ambientAudioSrc);
    audio.loop = true;
    audio.volume = 0.45;
    audio.addEventListener('play', () => emit(true));
    audio.addEventListener('pause', () => emit(false));
  }
  return audio;
}

export const isMusicOn = () => Boolean(audio && !audio.paused);

export function playMusic() {
  const a = get();
  return a ? a.play().then(() => true).catch(() => false) : Promise.resolve(false);
}

export function pauseMusic() {
  audio?.pause();
}

export function toggleMusic() {
  if (isMusicOn()) pauseMusic();
  else void playMusic();
}
