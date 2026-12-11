# M3: Throne Chamber + Three Trials

**Goal:** the theme and the three trials, each in its own room.

## Throne Chamber (`chambers/throne.ts`, id `prophecy`)
- [ ] Source the throne model (see `content-checklist.md`; placeholder block first). Run it through `scripts/optimize-hall.mjs`, add its credit to `MODEL_CREDITS`.
- [ ] A tall room (columns from `chamber.glb`, instanced), dark except one light shaft from above onto the empty throne (spotlight + a soft additive cone; clamp `pow()` input).
- [ ] Camera: enters low, slowly rises and settles facing the throne.
- [ ] Three text beats over the window, one at a time, big and centred, `font-monument`: `PROPHECY.crown` → `PROPHECY.you` → `PROPHECY.together`. On "Together." the shaft widens and torches along the walls light.
- [ ] The plain version (fallback): a short centred section with the three lines.

## Three Trials (`chambers/trials.ts`, id `trials`)
- [ ] A crossroads room with three doorways side by side (pylon frames built in code, carved emblem above each from `harvest/luxury-prototype/art.tsx`).
- [ ] Camera pans door to door over the window; each door's panel (`TRIALS[i]`: numeral, name, text) shows while it's in front.
- [ ] Trial III, *Rebuild the Pyramid*: inside its doorway, ~30 stone blocks (`InstancedMesh`) fly into place as a small pyramid with the scroll.
- [ ] New plain component `Trials.tsx` (fallback + `layer` mode), based on the `Trials` section in `harvest/luxury-prototype/App.tsx`, restyled to `leadcs.css` tokens.
- [ ] Add `{ id: 'trials', label: 'Trials' }` to `NAV`.

## Done when
- [ ] `npx tsc -b` and `npm run build` pass.
- [ ] Both rooms read clearly at 1440×810 and 390×844; ≥ 30 fps on the phone check.
- [ ] Menu → Trials lands on the first door.
- [ ] Reduced motion shows the prophecy lines and the Trials section.
