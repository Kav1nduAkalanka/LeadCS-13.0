# LeadCS 13.0: Build Roadmap

This folder is the plan for finishing the website. **Read this file first, then `engine.md`, then the milestone you're working on.** Work through the milestones in order; each one has its own file with steps and a "Done when" check.

Branch: `feature/pyramid-world` (made from `claude/premium-polish`). Merge into `main` only after M7.

## Locked decisions

| Decision | Choice |
|---|---|
| Direction | The whole site is **one walk through the pyramid**: the existing 3D opening continues after the hero into 3D chambers, one per section, and ends outside on the apex at sunrise. |
| Opening exterior | The **evening processional court** (`components/hall/processionalCourt.ts`), darkened at the start so it follows the dark loader. |
| Organisation name | **AIESEC in University of Moratuwa**, everywhere. |
| 3D look | Same as the current interior: the textured Egypt Chamber (`public/assets/hall/chamber.glb`), torches, bloom. New rooms reuse its walls/columns/reliefs plus code-built geometry. (`docs/archive/SITE_FLOW.md` proposed low-poly flat; that's superseded.) |
| Sections | About, Throne/Prophecy, Trials, Showcase, Merch, Team teaser, Venue + Countdown + Register, FAQ, Contact. |
| Content | Always real HTML over the canvas, text in `src/leadcs/data.ts`. |
| Fallback | Reduced motion, no WebGL, weak device or a failed load: no 3D; the plain HTML sections scroll normally. |

## The journey

| # | Chamber | What the visitor sees | Content | Section id | Screens |
|---|---|---|---|---|---|
| 0 | Gate | Lotus ring fills with real load progress → Enter with / without sound | — | — | 0 |
| 1 | Opening walk *(built)* | Evening court → past the figure into the door → gold → corridor with story subtitles → painted door → gold | `INTRO.subtitles` | `home` | 9 → 7 |
| H | Hero *(built)* | Poster, LEAD CS 13.0, dates, Register. Last line *"The throne is empty."* Scrolling on, the painted door opens and the camera walks through | Title, dates, CTA | `hero` | 1 |
| 2 | Hall of Records | Antechamber; facts carved on wall panels, each panel's torch lights as you reach it | `ABOUT` | `about` | 2 |
| 3 | Throne Chamber | Tall room, one light shaft on an empty throne: *"Not one shall wear the crown alone."* → *"You."* → *"Together."* | `PROPHECY` | `prophecy` | 2 |
| 4 | Three Trials | Crossroads with three doorways, camera pans door to door; in *Rebuild the Pyramid* blocks stack as you scroll | `TRIALS` | `trials` | 2.5 |
| 5 | Grand Gallery | Tall sloped gallery, last year's photos as framed reliefs, aftermovie on the end wall; "View all" opens the gallery overlay | `PHOTOS`, aftermovie | `showcase` | 3 |
| 6 | Treasury | Gold-lit room; a chest opens, merch rises onto pedestals | `MERCH` (filters, sizes, front/back preview) | `merch` | 2 |
| 7 | Keepers | Shaft lined with statues/cartouches, one per OC member, lighting as you pass | `KEEPERS` → `team.html` | `keepers` | 1 |
| 8 | Ascent | Camera climbs to a square of daylight; venue map and countdown carved in the capstone | `VENUE`, `COUNTDOWN`, Register | `claim` | 2 |
| 9 | Apex at sunrise | On top at dawn, golden capstone, desert below; settles into the footer | `FAQS`, contact, socials, credits, back to top | `contact` | 1 + footer |

**Always visible from the hero on:** Register pill, Menu, sound toggle, progress rail (pyramid cross-section; click a chamber to fly there). **During the opening:** Skip intro + Register pills.

## Milestones

| # | File | Result |
|---|---|---|
| M0 | [M0-clean-base.md](M0-clean-base.md) | Clean base, name fixed, all content data in `data.ts`, existing bugs fixed |
| M1 | [M1-world-engine.md](M1-world-engine.md) | World engine + Hall of Records |
| M2 | [M2-hero-handoff.md](M2-hero-handoff.md) | Opening → hero → Hall of Records as one shot |
| M3 | [M3-throne-trials.md](M3-throne-trials.md) | Throne Chamber + Three Trials |
| M4 | [M4-gallery-treasury.md](M4-gallery-treasury.md) | Grand Gallery + Treasury |
| M5 | [M5-keepers-ascent-apex.md](M5-keepers-ascent-apex.md) | Keepers → Ascent → Apex, full journey |
| M6 | [M6-navigation-fallbacks.md](M6-navigation-fallbacks.md) | Progress rail, menu, team page links, fallback stills |
| M7 | [M7-content-cleanup.md](M7-content-cleanup.md) | Real content, cleanup, merge. **Polishing starts after this.** |

Also: [engine.md](engine.md) (3D architecture, read before M1), [content-checklist.md](content-checklist.md) (what the owner must supply), [harvest/](harvest/) (copies of code from the old branch and stash, so they can be deleted).

## Rules for every milestone

1. Read `AGENTS.md` (conventions, palette, fonts, audio, gotchas).
2. Before committing: `npx tsc -b` and `npm run build` must pass.
3. Check in a browser at **1440×810** and **390×844**, and once with reduced motion on (DevTools → Rendering → `prefers-reduced-motion: reduce`).
4. One commit (or a few) per milestone, message starting with the milestone, e.g. `M1: world engine + Hall of Records`.
5. Tick the boxes in the milestone file as you go, and update the status table below.

## Handing a milestone to a coding agent

Paste this, changing the milestone:

> You're working on the LeadCS 13.0 site in this repo, branch `feature/pyramid-world`. Read `AGENTS.md`, `docs/roadmap/README.md`, `docs/roadmap/engine.md` and `docs/roadmap/M1-world-engine.md`. Do only what M1 lists, follow its steps in order, and stop when its "Done when" checks pass. Run `npx tsc -b` and `npm run build` before finishing, tick the boxes in the milestone file, and list anything you couldn't do.

## Status

| Milestone | Status | Notes |
|---|---|---|
| M0 | Done, not pushed | Reduced-motion check still to run by hand; branch not pushed yet |
| M1 | Not started | |
| M2 | Not started | |
| M3 | Not started | |
| M4 | Not started | |
| M5 | Not started | |
| M6 | Not started | |
| M7 | Not started | |
