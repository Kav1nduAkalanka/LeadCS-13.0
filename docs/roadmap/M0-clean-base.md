# M0: Clean base and shared fixes

**Goal:** one clean, committed branch with the opening working end to end, the right name everywhere, all content data in `data.ts`, and the bugs that exist regardless of the 3D fixed. No new 3D here.

## 1. Commit the evening court
- [ ] Review the uncommitted changes against `claude/premium-polish`: `components/hall/processionalCourt.ts` (new), `hall/HallScene.ts`, `hall/textures.ts`, `components/Intro.tsx`.
- [ ] Fix the overlap: `Intro.tsx:155` puts "`<presenter>` presents" at `md:top-[8svh]` (~65 px at 810 px tall), under the fixed `md:h-24` (96 px) navbar. Move it below the navbar (e.g. `md:top-[16svh]`), or hide `[data-site-nav]` for `p < H.reveal[0]` and show it again after.
- [ ] Darken the start of the evening sky (`buildEveningSky` in `processionalCourt.ts`) so the first frame follows the loader's `#120C08` without a jump; let it warm up as the camera moves.
- [ ] `processionalCourt.ts` looks up materials in `chamber.glb` by name (`first_hallway`). Wrap the lookup so a missing name logs a warning and uses a plain stone material instead of crashing.
- [ ] Update `AGENTS.md` "Opening" and "How the 3D scene works": the exterior is now the evening processional court (palms, water, pylon, stepped pyramid), not night dunes.

## 2. One organisation name: "AIESEC in University of Moratuwa"
- [ ] `src/leadcs/data.ts:9` `SITE.org` → `'AIESEC in University of Moratuwa'`; make `FILM.presenter` (`data.ts:118`) read `SITE.org`.
- [ ] `data.ts:154` (`ABOUT.statement`): replace "AIESEC in CS".
- [ ] `index.html:7-8` and `team.html:7-8`: `<title>` and meta description.
- [ ] Comments in `components/Logo.tsx:3` and `components/Navbar.tsx:24`.
- [ ] Check the logo wordmark still fits on phone with the longer name (shorten to "AIESEC in UoM" in the wordmark only, if needed).

## 3. Move all content into `data.ts`
Sources are copied into `docs/roadmap/harvest/` so the old branch and stash can be deleted later.
- [ ] `TRIALS` from `harvest/luxury-prototype/content.ts` (3 trials: numeral, name, text, emblem). Emblem art is in `harvest/luxury-prototype/art.tsx`.
- [ ] `PROPHECY`: `{ crown: 'Not one shall wear the crown alone.', you: 'You.', together: 'Together.', empty: 'The throne is empty.' }` (from `REVEAL` in the same file).
- [ ] `KEEPERS` teaser roles from the same file (8 roles + glyphs; names "To be revealed").
- [ ] `COUNTDOWN`: `{ start: '2027-02-13T08:00:00+05:30' }`, marked TBD (confirm with owner).
- [ ] `VENUE` and `FAQS` from `harvest/stash/data.ts` (types `FaqItem`, venue fields).
- [ ] Add `spec` and `sizes?` to each `MERCH` item from `harvest/stash/data.ts`.
- [ ] Mark every placeholder value with a `/** TBD */` comment so M7 can find them (`git grep TBD`).

## 4. Fix existing bugs
- [ ] **Hero left unclickable on fast scroll:** in `Intro.tsx` (`ScrollTrigger.create`, ~lines 103-108) add `onLeave: () => render(1)` and `onEnterBack: self => render(self.progress)`, as `film/Film.tsx:257` does.
- [ ] **Skip intro pill:** a small pill (bottom right, `.eyebrow` style) visible while `p < H.reveal[0]`, which calls `scrollToTarget` to the point where the hero is fully shown (`p = 0.97` of `section#home`).
- [ ] **Loader timeout:** if `introReady` hits the 20 s limit (`film/Loader.tsx:30`), set a flag (e.g. in `lib/ready.ts`) so `Intro` renders the plain `<Hero />` fallback instead of an empty canvas (`HallScene.ts` `renderFrame()` returns early while not ready).
- [ ] **Hash links lost on Enter:** `App.tsx:20-21` and `Loader` scroll to the top. After Enter, if `location.hash` is set (e.g. `/#merch` from the team page), `scrollToTarget(hash)`.
- [ ] **Aftermovie over the music:** `AftermovieModal.tsx` pauses music on open (`pauseMusic()`) and resumes on close only if it was on. Add a focus trap and return focus to the button on close.
- [ ] **Broken fallback image:** `About.tsx:38` falls back to `/assets/hero-explorer.jpg`, which doesn't exist. Use `/assets/hero-egypt.png`.
- [ ] **Team page:** `TeamPage.tsx` copies the `ScrollTrigger.refresh()` on load / fonts ready from `App.tsx:36-41`. `Team.tsx:82` (mobile LinkedIn link) gets `target="_blank" rel="noreferrer"`.
- [ ] **Scroll indicator colour:** `ScrollProgress.tsx` only looks for `#team`; make it treat `#showcase` and `#merch` (and later any papyrus section) as light.

## 5. Housekeeping
- [ ] `.gitignore` already ignores `Svgs/` and `LeadCS-Artwork/` (keep a copy of the `.glb` sources outside the repo).
- [ ] Push the branch: `git push -u origin feature/pyramid-world`.

## Done when
- [ ] `npx tsc -b` and `npm run build` pass.
- [ ] Gate → opening → hero plays at 1440×810 and 390×844 with no overlap, and Skip intro works.
- [ ] Reduced motion shows the plain hero; fast-scrolling past the opening leaves the hero clickable.
- [ ] `git grep "AIESEC in CS"` returns nothing.
- [ ] `/team.html` → Menu → Merch lands on `#merch` after Enter.
