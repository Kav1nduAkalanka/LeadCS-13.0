/**
 * Some browsers on iPhones say the page is as tall as the whole phone, although their bars lie over the foot of it: 100svh is too tall
 * there, and words at the bottom of a screen end up beneath the bar. So the height that can really be seen is measured here, and
 * `--under` (leadcs.css) is how much of 100svh lies out of sight. It is 0 wherever the browser is right.
 */
const probe = document.createElement('div');
probe.setAttribute('aria-hidden', 'true');
probe.style.cssText = 'position:fixed;top:0;bottom:0;left:0;width:0;visibility:hidden;pointer-events:none';
document.body.append(probe);

const phone = window.matchMedia('(pointer: coarse)').matches;
/** More than any browser's bars take away together: the window itself has changed. */
const BARS = 200;
let width = 0;
let seen = 0;

function measure() {
  const zoomed = Math.abs((window.visualViewport?.scale ?? 1) - 1) > 0.01;
  const typing = document.activeElement?.matches('input, textarea, select');
  if (zoomed || typing) return;
  const now = Math.min(window.innerHeight, probe.clientHeight || window.innerHeight);
  // the bars come and go while a phone scrolls; the words keep to the smallest height, so they never jump
  const keep = phone && window.innerWidth === width && now >= seen && now - seen < BARS;
  if (keep) return;
  width = window.innerWidth;
  seen = now;
  document.documentElement.style.setProperty('--seen', `${now}px`);
}
measure();
new ResizeObserver(measure).observe(probe);
window.addEventListener('resize', measure);
