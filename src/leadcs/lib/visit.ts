/**
 * Whoever comes to the home page from the About, Gallery, Team, Merch or Register page is inside already: the gate and the corridor are left
 * out for them. The other pages leave a note for it, which is good for one visit, so a refresh starts at the gate again.
 */
const KEY = 'leadcs-inside';
const PLACE = 'leadcs-place';
const elsewhere = /about|team|gallery|merch|register/.test(window.location.pathname);

export const fromInside = (() => {
  try {
    if (elsewhere) sessionStorage.setItem(KEY, '1');
    const note = !elsewhere && sessionStorage.getItem(KEY) !== null;
    if (note) sessionStorage.removeItem(KEY);
    return note;
  } catch {
    return false; // storage is switched off
  }
})();

type Place = {
  /** How far down the page, and how long the page was. */
  y: number;
  of: number;
  /** The 3D scene that was on screen. */
  part: 'river' | 'journey' | 'night';
  /** Left by a link along the way, such as "See all the photos", rather than from the menu. */
  aside: boolean;
};

/** Where on the home page the visitor stepped aside: they go on from there. The menu's Home, after another page of the menu, starts at the river. */
export const place = ((): Place | null => {
  if (elsewhere) return null;
  try {
    const kept = JSON.parse(sessionStorage.getItem(PLACE) ?? 'null') as Place | null;
    sessionStorage.removeItem(PLACE);
    const [arrival] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return kept && fromInside && !window.location.hash && (kept.aside || arrival?.type === 'back_forward') ? kept : null;
  } catch {
    return null;
  }
})();

/** The scene a returning visitor sees first; it is built before the others. */
export const FIRST_PART = place?.part ?? 'river';

const partOnScreen = (): Place['part'] => {
  const temple = document.querySelector('.voyage--temple')?.getBoundingClientRect();
  if (temple && temple.top <= 0 && temple.bottom > window.innerHeight) return 'journey';
  const evening = document.querySelector('.evening')?.getBoundingClientRect();
  return evening && evening.top <= 0 ? 'night' : 'river';
};

if (!elsewhere) {
  document.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
      // still at the gate or in the corridor: there is no place to come back to
      if (!link || link.origin !== window.location.origin || link.pathname === window.location.pathname || document.documentElement.dataset.arrived === undefined) return;
      const aside = link.closest('.voyage') !== null || /gallery/.test(link.pathname);
      const here: Place = { y: window.scrollY, of: document.documentElement.scrollHeight, part: partOnScreen(), aside };
      try {
        sessionStorage.setItem(PLACE, JSON.stringify(here));
      } catch {
        // storage is switched off: they start at the river
      }
    },
    true,
  );
}
