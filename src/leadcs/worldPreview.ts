/* Dev-only preview of the journey world (world.html): scroll drives the camera.
   Shows which section's station you're at, so the route can be tuned before
   the world replaces the page's sections. `?p=0.45` opens at that progress;
   `window.__world.debug(p)` jumps from the console. */
import { World } from './components/world/World';
import { SECTIONS } from './components/world/route';

const SCREENS = 24;

document.body.style.cssText = 'margin:0;background:#120c08;color:#f2e6cc;font:13px/1.4 system-ui,sans-serif';
const canvas = document.createElement('canvas');
canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
const flash = document.createElement('div');
flash.style.cssText =
  'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 40%,#fffaf0 0%,#fbe7b0 25%,#f0c463 55%,#c98a2c 100%)';
const hud = document.createElement('div');
hud.style.cssText =
  'position:fixed;left:16px;bottom:16px;max-width:calc(100% - 32px);padding:8px 12px;border-radius:8px;background:rgba(18,12,8,.7);letter-spacing:.02em';
const track = document.createElement('div');
track.style.height = `${SCREENS * 100}svh`;
document.body.append(canvas, flash, hud, track);

const world = new World({
  canvas,
  onReady: () => {
    hud.dataset.ready = '1';
    update();
  },
  onError: (e) => (hud.textContent = `Failed to load: ${String(e)}`),
});
(window as unknown as { __world: World }).__world = world;
world.start();

const max = () => document.documentElement.scrollHeight - window.innerHeight;
function update() {
  const p = max() > 0 ? window.scrollY / max() : 0;
  world.setProgress(p);
  flash.style.opacity = world.flash(p).toFixed(3);
  const here = SECTIONS.find((s) => p >= s.at[0] - 0.02 && p <= s.at[1] + 0.02);
  hud.textContent = `${p.toFixed(3)}  ${here ? here.label : '…'}`;
}
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('resize', () => {
  world.resize();
  update();
});

const start = Number(new URLSearchParams(location.search).get('p'));
if (start > 0) requestAnimationFrame(() => window.scrollTo(0, start * max()));
update();
