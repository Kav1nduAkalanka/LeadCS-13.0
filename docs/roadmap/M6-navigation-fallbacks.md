# M6: Navigation and fallbacks

**Goal:** every way of moving through the site works, and the version without 3D still tells the whole story.

## Steps
- [ ] **Progress rail** (`components/ProgressRail.tsx`, replaces `ScrollProgress.tsx` on `index.html`): a small pyramid cross-section on the right edge with one dot per chamber and an explorer marker moving along the path. Clicking a dot flies there (`scrollToTarget` with a long `expo.out` duration). Hidden during the opening; phone: a thin version, or hide it.
- [ ] **Menu:** every `NAV` item lands at the start of its chamber; scroll spy highlights the current one (no dead zones between chambers).
- [ ] **Navbar light/dark:** the 3D chambers are all dark; the navbar only switches to its light style over the papyrus parts of the fallback and the team page.
- [ ] **Register pill** always visible from the hero on (desktop: in the navbar; phone: bottom right).
- [ ] **Team page:** links back into `/#keepers`, `/#merch`, `/#claim` work (the M0 hash fix). The team page keeps `ScrollProgress` (no 3D there).
- [ ] **Fallback stills:** one still image per chamber (render it with `window.__world.debug(p)` and a screenshot, export as WebP ≤ 200 KB to `public/assets/stills/`), shown as a section background in the plain version.
- [ ] **Fallback story:** reduced motion shows `INTRO.subtitles` as a short text block before the plain hero, so the story isn't lost.
- [ ] **Keyboard:** Tab order follows the visible panel; hidden panels are `inert`. Space/PageDown scroll smoothly.

## Done when
- [ ] `npx tsc -b` and `npm run build` pass.
- [ ] Every menu item, rail dot and hash link lands correctly on both pages and both sizes.
- [ ] Reduced motion tells the whole story with stills, top to bottom.
- [ ] The site works with the keyboard only.
