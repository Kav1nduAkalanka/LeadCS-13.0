# M7: Real content, cleanup, merge

**Goal:** no placeholders, no dead code, merged into `main`. Polishing starts after this.

## 1. Real content (see `content-checklist.md`)
- [ ] `git grep -n TBD -- src` returns nothing.
- [ ] `SITE.registerFormUrl`, `SITE.email`, `SITE.socials` (no `#` hrefs left), `SITE.themeAudioSrc` (file in `public/assets/audio/`).
- [ ] `COUNTDOWN.start`, `VENUE` (name, address, map link/coordinates), `ABOUT.facts` venue.
- [ ] `PHOTOS`: real LeadCS 12.0 photos in `public/assets/photos/` (WebP, ≤ 1600 px, ≤ 300 KB each); no Unsplash URLs.
- [ ] `TEAM` and `KEEPERS`: names, roles, photos (`public/assets/team/`), LinkedIn.
- [ ] `MERCH`: names, prices, sizes, front/back photos.
- [ ] `SITE.aftermovieYoutubeId` confirmed.

## 2. Delete what's no longer used
- [ ] Move `components/hero/shapes.ts` to `lib/shapes.ts` (if anything still imports it) and update imports.
- [ ] Delete: `components/film/Film.tsx`, `components/film/scenes.tsx`, `components/hero/*`, `hooks/useMagnetic.ts`, `scripts/recolor.mjs`, `Sunrise.tsx` (if unused), any leftover `hall/` file.
- [ ] Delete unused assets: `public/assets/art/`, `public/assets/story/`, `public/assets/film-stills/`, `public/assets/prophecy-intro-10s.mp4` (if `SITE.aftermovieSrc` no longer uses it). Check each with `git grep` first.
- [ ] Remove `FILM.narration`, `FILM.prophecy`, `SITE.artCredit` (Freepik art no longer shown) from `data.ts`; keep `MODEL_CREDITS`. Remove the Cinzel font link if nothing uses it.
- [ ] Delete `docs/roadmap/harvest/` once everything in it has been ported.

## 3. Retire old branches
- [ ] `git branch -D claude/vector-pyramid-intro claude/luxury-prototype`
- [ ] `git push origin --delete claude/vector-pyramid-intro` (and `claude/premium-polish` once merged)
- [ ] `git stash drop stash@{0}`

## 4. Final gate and merge
- [ ] `npx tsc -b` and `npm run build` pass; note the bundle sizes.
- [ ] Full run, gate to footer, at 1440×810 and 390×844, plus reduced motion, plus a real phone.
- [ ] Rewrite `AGENTS.md` to describe the finished site (remove the "old intro film" section).
- [ ] Merge `feature/pyramid-world` into `main` (with the owner's OK) and deploy.

## Done when
- [ ] All boxes above are ticked. Next: polishing.
