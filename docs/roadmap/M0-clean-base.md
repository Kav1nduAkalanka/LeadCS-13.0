# M0: Clean base and shared fixes

**Goal:** one clean, committed branch with the opening working end to end, the right name everywhere, all content data in `data.ts`, and the bugs that exist regardless of the 3D fixed. No new 3D here.

## 1. Commit the evening court
- [x] Review the uncommitted changes against `claude/premium-polish`: `components/hall/processionalCourt.ts` (new), `hall/HallScene.ts`, `hall/textures.ts`, `components/Intro.tsx`.
- [x] Fix the overlap: `Intro.tsx:155` puts "`<presenter>` presents" at `md:top-[8svh]` (~65 px at 810 px tall), under the fixed `md:h-24` (96 px) navbar. Move it below the navbar (e.g. `md:top-[16svh]`), or hide `[data-site-nav]` for `p < H.reveal[0]` and show it again after.
- [x] Darken the start of the evening sky (`buildEveningSky` in `processionalCourt.ts`) so the first frame follows the loader's `#120C08` without a jump; let it warm up as the camera moves.
- [x] `processionalCourt.ts` looks up materials in `chamber.glb` by name (`first_hallway`). Wrap the lookup so a missing name logs a warning and uses a plain stone material instead of crashing.
- [x] Update `AGENTS.md` "Opening" and "How the 3D scene works": the exterior is now the evening processional court (palms, water, pylon, stepped pyramid), not night dunes.

## 2. One organisation name: "AIESEC in University of Moratuwa"
- [x] `src/leadcs/data.ts:9` `SITE.org` → `'AIESEC in University of Moratuwa'`; make `FILM.presenter` (`data.ts:118`) read `SITE.org`.
- [x] `data.ts:154` (`ABOUT.statement`): replace "AIESEC in CS".
- [x] `index.html:7-8` and `team.html:7-8`: `<title>` and meta description.
- [x] Comments in `components/Logo.tsx:3` and `components/Navbar.tsx:24`.
- [x] Check the logo wordmark still fits on phone with the longer name (shorten to "AIESEC in UoM" in the wordmark only, if needed).

## 3. Move all content into `data.ts`
Sources are copied into `docs/roadmap/harvest/` so the old branch and stash can be deleted later.
- [x] `TRIALS` from `harvest/luxury-prototype/content.ts` (3 trials: numeral, name, text, emblem). Emblem art is in `harvest/luxury-prototype/art.tsx`.
- [x] `PROPHECY`: `{ crown: 'Not one shall wear the crown alone.', you: 'You.', together: 'Together.', empty: 'The throne is empty.' }` (from `REVEAL` in the same file).
- [x] `KEEPERS` teaser roles from the same file (8 roles + glyphs; names "To be revealed").
- [x] `COUNTDOWN`: `{ start: '2027-02-13T08:00:00+05:30' }`, marked TBD (confirm with owner).
- [x] `VENUE` and `FAQS` from `harvest/stash/data.ts` (types `FaqItem`, venue fields).
- [x] Add `spec` and `sizes?` to each `MERCH` item from `harvest/stash/data.ts`.
- [x] Mark every placeholder value with a `/** TBD */` comment so M7 can find them (`git grep TBD`).

## 4. Fix existing bugs
- [x] **Hero left unclickable on fast scroll:** in `Intro.tsx` (`ScrollTrigger.create`, ~lines 103-108) add `onLeave: () => render(1)` and `onEnterBack: self => render(self.progress)`, as `film/Film.tsx:257` does.
- [x] **Skip intro pill:** a small pill (bottom right, `.eyebrow` style) visible while `p < H.reveal[0]`, which calls `scrollToTarget` to the point where the hero is fully shown (`p = 0.97` of `section#home`).
- [x] **Loader timeout:** if `introReady` hits the 20 s limit (`film/Loader.tsx:30`), set a flag (e.g. in `lib/ready.ts`) so `Intro` renders the plain `<Hero />` fallback instead of an empty canvas (`HallScene.ts` `renderFrame()` returns early while not ready).
- [x] **Hash links lost on Enter:** `App.tsx:20-21` and `Loader` scroll to the top. After Enter, if `location.hash` is set (e.g. `/#merch` from the team page), `scrollToTarget(hash)`.
- [x] **Aftermovie over the music:** `AftermovieModal.tsx` pauses music on open (`pauseMusic()`) and resumes on close only if it was on. Add a focus trap and return focus to the button on close.
- [x] **Broken fallback image:** `About.tsx:38` falls back to `/assets/hero-explorer.jpg`, which doesn't exist. Use `/assets/hero-egypt.png`.
- [x] **Team page:** `TeamPage.tsx` copies the `ScrollTrigger.refresh()` on load / fonts ready from `App.tsx:36-41`. `Team.tsx:82` (mobile LinkedIn link) gets `target="_blank" rel="noreferrer"`.
- [x] **Scroll indicator colour:** `ScrollProgress.tsx` only looks for `#team`; make it treat `#showcase` and `#merch` (and later any papyrus section) as light.

## 5. Housekeeping
- [x] `.gitignore` already ignores `Svgs/` and `LeadCS-Artwork/` (keep a copy of the `.glb` sources outside the repo).
- [ ] Push the branch: `git push -u origin feature/pyramid-world`.

## Notes from the M0 pass
- The "Done when" reduced-motion check still needs a manual run (DevTools → Rendering → `prefers-reduced-motion: reduce`); the browser used for M0 couldn't emulate it.
- `git grep "AIESEC in CS"` still matches `docs/` (the harvest copies, the archive and this roadmap). Nothing in `src/`, the HTML files, `README.md` or `AGENTS.md` uses it. The harvest copies go in M7.
- The longer name needed a tighter phone navbar: the wordmark reads "aiesec in UoM" (`SITE.orgShort`), and the sound, Register and Menu pills are 44 px tall with less padding below `md`.
- The skip pill jumps to the gold of the painted door (`H.flash[1]`), then glides to `p = 0.97`, so the hero title still plays in.

## Done when
- [x] `npx tsc -b` and `npm run build` pass.
- [x] Gate → opening → hero plays at 1440×810 and 390×844 with no overlap, and Skip intro works.
- [ ] Reduced motion shows the plain hero; fast-scrolling past the opening leaves the hero clickable.
- [ ] `git grep "AIESEC in CS"` returns nothing.
- [x] `/team.html` → Menu → Merch lands on `#merch` after Enter.
