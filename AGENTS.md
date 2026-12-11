# AGENTS.md

Guide for AI coding agents (and humans) working on the **LeadCS 13.0** website — the event site for AIESEC in University of Moratuwa's leadership seminar. Read this before changing anything.

## What this site is

An Egyptian-themed, scroll-driven "movie" website. The visitor clicks **Enter**, then scrolls through a short film called **The Prophecy** (the Pharaoh's kingdom by day, then dusk → the camera flies into the temple doorway → the prophecy carves itself into the chamber wall → sandstorm, centuries pass → the same temple in ruins at night, torches light → the door opens and light floods out, "<presenter> presents" → lands on the hero poster `hero-egypt.png` with the title), then continues into the regular sections.

**Creative direction (agreed with the owner — keep to it):**
- **Theme:** Ancient Egypt, told like a short film. The message is the tagline: *Not one shall wear the crown alone* — leadership is shared.
- **Motion reference:** an ink-style story reel in `../mood_board/` (big sun discs, silhouettes, morphing transitions, sparse narration).
- **Art style:** flat **vector** illustration, mid-century travel-poster look (see `public/assets/hero-egypt.png` for the reference). No photoreal 3D, no textures — **except the About walk** ("Into the pyramid"), which the owner asked for in 3D: an evening processional court built in code (`hall/processionalCourt.ts`), then the textured Egypt Chamber model inside.
- **Reference sites:** the intro is inspired by the pacing of persepolis.getty.edu (Enter gate → narration → reveal → "X presents"). Borrow techniques, never copy art or layouts.
- **Planned next step:** turn the later sections into chambers deeper inside the pyramid (the opening walk into the pyramid — done, photos = Hall of Memories, Merch = Treasury, Contact = exit into sunrise).

## Commands

```bash
npm install
npm run dev       # Vite dev server on http://localhost:5173
npm run build     # tsc -b && vite build  → dist/
npm run preview   # serve the production build
```

There are no tests or linters. Before finishing any change, run `npx tsc -b` and `npm run build`; both must pass. For visual changes, check the page in a browser at desktop (1440×810) and phone (390×844) sizes.

## Stack

- **Vite 6 + React 19 + TypeScript** (strict). Two pages: `index.html` → `src/leadcs/main.tsx`, `team.html` → `src/leadcs/teamMain.tsx`.
- **Tailwind CSS v4** via `@tailwindcss/vite`. Theme tokens live in the `@theme` block at the top of `src/leadcs/leadcs.css`.
- **GSAP + ScrollTrigger** for scroll-linked animation, **Lenis** for smooth scrolling (created once in `App.tsx`, reachable via `getLenis()` in `lib/motion.ts`).
- **framer-motion** (navbar menu), **three.js** (the About walk in `components/hall/`, loaded lazily; `InfiniteLayersShowcase` behind "View the full showcase"), **lucide-react** icons.

## Project layout

```
src/leadcs/
  App.tsx                 page order: Loader, ScrollProgress, Navbar, Journey, Contact
  data.ts                 ALL editable content: SITE, NAV, PHOTOS, TEAM, MERCH, FILM, INTRO, ABOUT, PROPHECY, TRIALS, KEEPERS, COUNTDOWN, VENUE, FAQS, MODEL_CREDITS (placeholders marked TBD: `git grep TBD`)
  leadcs.css              theme tokens + global/keyframe CSS (intro film styles at the bottom)
  lib/motion.ts           reduced-motion / pointer checks, Lenis handle, scrollToTarget, seeded RNG
  lib/audio.ts            the ONE shared music player: anticipation track, then the Egypt theme (`switchToTheme`) — used by Loader, Intro, Navbar
  hooks/useMagnetic.ts    magnetic hover (legacy hero only; the live site no longer uses it)
  components/
    film/Loader.tsx       lotus-ring preloader + ENTER gate; locks scroll until entered
    Journey.tsx           THE PAGE: the temple world on a fixed canvas behind a normally scrolling page (opening, hero, a timeline of chapters); static sections as the fallback
    Intro.tsx             the previous opening (walk into the pyramid; no longer rendered, kept for reference)
    Hero.tsx              poster, LEAD CS title, Register + Merch; the intro's last frame (`layer`) or a plain section (fallback)
    About.tsx             after the hero: headline, statement, facts, aftermovie
  lib/ready.ts            `introReady`: the loader waits for the intro's 3D scene (20 s limit); `introTimedOut`: the limit was hit, the intro shows the plain hero
    film/Film.tsx         the OLD intro film (taken off the page on request; kept for reference, not rendered)
    film/scenes.tsx       the old film's three worlds + sandstorm (not rendered)
    hall/HallScene.ts     the opening walk: camera rails, lights, torches, bloom; builds the outside from processionalCourt.ts, the Egypt Chamber inside
    hall/processionalCourt.ts  the outside: evening court (columns, canal, palms, painted pylon, stepped pyramid) + painted evening sky
    hall/textures.ts      procedural canvas textures: neutral stone courses, rippled sand, carved glyphs
    hall/timeline.ts      the intro's pacing (`H`): beats as windows of scroll progress
    world/World.ts        the journey world: light moods (`insideAt`, `MOOD`), the evening court leading to the
                          Egyptian Temple model; one camera, one scroll span; preview at /world.html (dev only)
    world/route.ts        the journey's camera route: STOPS (one per chapter, in page order), KEYS (camera keys; M() places
                          a point in temple-model units), FLASH (the light that hides the shrine → sky cut)
    world/life.ts         what moves: braziers, light shafts, dust, birds, pennants
    hero/*                the PREVIOUS hero (no longer rendered; shapes.ts is still used by film + Contact)
    About, Sunrise, PhotoSlideshow, Merch, Contact, Team, Navbar, ...
public/assets/            static media referenced from data.ts (3D models for the About walk in public/assets/hall/)
```

## Opening: the walk into the pyramid (`Intro.tsx`)

- The SVG intro film was replaced (owner's request) by the 3D walk, which now opens the site as `section#home` (`h-[900vh]`, sticky stage). Beats, in `hall/timeline.ts` (`H`):
  1. **The door of light** (style: minimal cinematic posters; the owner's moodboard): the evening processional court — two rows of columns along a canal of still water, palms, a painted pylon (falcon panels, bronze torches) with one doorway pouring gold, a stepped pyramid with the sun behind it, and a lone cloaked figure in the light. The first frame starts dark (close to the loader's `#120C08`) and warms to dusk over `H.dusk`. First screen: "`FILM.presenter` presents" at the top, "Scroll to enter" at the bottom, the anticipation music playing. Scrolling pushes the camera past the figure into the door until its **golden light blinds** (`H.blind`; at the cut, `switchToTheme()` crossfades to the Egypt music if `SITE.themeAudioSrc` is set).
  2. **Inside**, out of the gold: corridor → hall of columns → painted door, with the story as subtitles (`INTRO.subtitles` in `data.ts`, spread evenly over `H.subs` by `subWindow()`), dust drifting in the torchlight. From the fifth line the camera rises and tilts up to the winged sun over the door (`H.rise`).
  3. **At the painted door:** the exposure climbs and a second gold flash covers the screen.
  4. **The gold fades into the hero** (`<Hero layer />`, inside the same stage), revealed like a drone climbing from the sand (the poster sinks and widens), while the title plays in letter by letter, then the details and buttons. The section ends on the full hero, which then scrolls away into About.
- `render(p)` drives every overlay from scroll progress; the 3D loop stops once the gold covers it, and while the section is off screen.
- `Loader` (the Enter gate) runs first and owns the music start; it waits for `introReady` so visitors don't enter onto a half-loaded scene. After 20 s it gives up and resolves `introTimedOut`, and `Intro` falls back to the plain hero if its scene still isn't ready. After Enter, a URL hash (e.g. `/#merch` from the team page) jumps straight to that section.
- **Skip intro** (bottom right, visible while `p < H.reveal[0]`) jumps to the gold of the painted door and glides onto the full hero (`p = 0.97`). The ScrollTrigger's `onLeave` renders `p = 1`, so a fast scroll past the opening still leaves the hero clickable.
- Reduced motion, no WebGL or a failed load: `Intro` renders the plain `<Hero />` section instead (its title plays in on `leadcs:enter`).
- **Planned next:** carry the journey through the rest of the page (each section a chamber of the temple) and make the 3D more lively still.

## How the old intro film worked (not rendered)

- `Film` is a tall section (`.film { height: 600vh }`) with a `sticky` 100svh stage. One `ScrollTrigger` maps the section's scroll to progress `p ∈ [0, 1]` and calls `render(p)`.
- **`render(p)` is the single source of truth.** It writes transforms/opacity straight to DOM nodes (found via `data-*` attributes) — no React state per frame. Keep it that way for performance.
- **Pacing** is the `T` object at the top of `Film.tsx`: every beat is a `[start, end]` window of progress. To retime the film, edit `T`, not the render code.
- **Story:** follows the owner's storyline in `../mood_board/Egyptian moodboard*.pdf` (the Pharaoh's prophecy: *Not one shall wear the crown alone, for the future belongs to those who lead together*). Narration lines are `FILM.narration`, the carved text is `FILM.prophecy`.
- **Three worlds, one place:** the same temple appears in every world (gold by day, dusk, ruined at night) so the film reads as one continuous story. Each world is SVG in `scenes.tsx`; `flyInto()` in `Film.tsx` flies the camera into a doorway (layers scale by `zoom^k`, so near things rush past faster).
- **Art and palette:** every illustration is a Freepik stock SVG from `/Svgs` recoloured into the mood-board palette by `scripts/recolor.mjs` (a gradient map: mahogany → copper red → saucy gold → goldenrod → lemon chiffon; moods `day`, `dusk`, `night`). Output lives in `public/assets/story/`; sources are `public/assets/art/` (cut-outs) and the landscapes in `/Svgs` (titles and watermark removed first). Don't drop raw, un-recoloured stock art into the film — mixed styles are what made earlier versions feel random.
- **Narrow screens:** groups with `data-ox` are pulled towards the centre by `layout()` (phones only see the middle ~420 units of the 1600-wide viewBox); the carved panel scales down to fit.
- **Transitions:** kingdom → chamber through the dark of the doorway (`[data-black]`); chamber → ruins under the `Sandstorm` wipe; ruins → hero through the light from the door (`[data-flood]`, which also carries "presents").
- **Hero:** the film's last frame *is* the hero (same poster, title and "Scroll to continue" as the old `hero/Hero.tsx`); letterbox, vignette and grain fade out before it.
- **Text overlays** (narration, "presents", title, tagline, CTA) are real HTML over the SVG — keep them as HTML for accessibility/SEO.
- **Navbar** (`[data-site-nav]`) is hidden by the film until the title scene; the film restores it on unmount.
- **Enter flow:** `Loader` adds `html.is-locked` and stops Lenis; clicking Enter plays music (optional), unlocks, and dispatches `window` event `leadcs:enter`, which `Film` listens for to fade in the first narration line.
- **Reduced motion:** the film collapses to 100svh and renders the hero (final frame) statically; the loader skips its animation. Any new motion must respect `prefersReducedMotion()`.

## How the 3D scene works (`hall/HallScene.ts`)

- `Intro` maps scroll to `p ∈ [0, 1]` and calls `HallScene.setProgress(p)`. Retime it in `hall/timeline.ts` (`H`), the same way as the old film's `T`.
- **Life:** `buildLife()` / `animateLife()` hold the blowing sand (a haze layer and a grain layer), the gold dust in the door's light and the chamber dust.
- `HallScene` has two scenes and one camera. Outside (`buildOutside()` + `buildProcessionalCourt()` / `buildEveningSky()` in `processionalCourt.ts`): sand, a low raking sun whose shadow is drawn once (the court is static), the court's columns (the middle shaft cut out of `chamber.glb`'s `colum_left` row and instanced), stone and foliage merged into a few batched meshes, an animated canal, the painted pylon (`DOOR`) whose panels sample the `first_hallway` relief atlas, a blazing HDR back plane in the doorway and a faint light shaft (clamp anything fed to `pow()` in its shader: NaN blacks out the bloom), far pyramids and a painted sky matte. If `chamber.glb` lacks `colum_left` or `first_hallway`, a warning is logged and code-built columns / plain painted panels are used. The camera follows the `OUTSIDE` rail (its keys bunch up near the door, so the push slows); the doorway dims as it fills the view. The cut to the inside (the Egypt Chamber, scaled to metres, `INSIDE` rail: corridor → hall of columns → painted door) is hidden in the golden blind.
- Frames go through an `EffectComposer` (render → `UnrealBloomPass` → `OutputPass`) so flames and the moon glow. A mesh without normals turns into NaN and blacks out the bloom, so `load()` computes missing normals (the palms ship without them).
- **Torches** are placed with `mount()`: inside, a raycast from the walkway finds the wall at each `WALL_TORCHES` spot and the sconce's back plate is set flush on it (`SCONCE` holds the model's plate and cup offsets). Don't hand-place torches by coordinates; they end up floating.
- The scene module (its own JS chunk) and its models start loading as soon as the page opens, behind the loader. Reduced motion, no WebGL or a failed load fall back to the plain hero. On localhost, `window.__hall.debug(p)` jumps the camera for checking frames.
- **Models:** sources are the Sketchfab downloads in `/Svgs/*.glb`; `scripts/optimize-hall.mjs` strips unseen parts, converts textures to WebP and meshopt-compresses them into `public/assets/hall/` (about 5 MB in total, WebP q90, up to 1024 px; see the script header for how to run it). The footer credits every model from `MODEL_CREDITS` in `data.ts` — CC BY requires it, keep it.

## Conventions

- **Content goes in `data.ts`**, not hard-coded in components (the film reads `FILM.presenter`, `FILM.narration` and `FILM.prophecy`).
- **Palette (premium rules):** UI uses three colours: `night`, `papyrus` (+ `papyrus-deep`, `ink`, `ink-muted` for text on it) and `gold` (+ `gold-deep` on light backgrounds). `terracotta` is a rare accent only. Metallic gold comes from `.text-gold-sheen` (on dark), `.text-gold-bronze` (on light) and `.btn-gold` (the one primary button style) in `leadcs.css`; use them sparingly (about one gold moment per section). Scene art uses the poster palette already in `scenes.tsx` (creams, sand oranges `#EAB152`/`#C9692C`, deep browns `#5A2412`/`#3B180C`, gold `#E8B243`).
- **Fonts:** `font-display` (Caesar Dressing) for the LEAD CS title only, `font-monument` (Kufam, medium weight, uppercase with positive tracking) for headings/narration, `font-body` and `font-nav` (Cairo; light 300 for long text) for text, buttons and labels. Small spaced-capital labels use the `.eyebrow` class. Cinzel is still loaded for the carved SVG text in `film/scenes.tsx`, and Noto Sans Egyptian Hieroglyphs for glyphs. All loaded from Google Fonts in both HTML files.
- **Motion:** one effect per section, one easing (`expo.out` / `--ease-expo`), slow reveals (1.2–1.8 s). No custom cursor, magnetic buttons or decorative widgets.
- **SVG art:** every scene uses `viewBox="0 0 1600 900"` with `preserveAspectRatio="xMidYMid slice"` — keep important content near the centre so it survives phone cropping. Prefix SVG ids with `f-` (film) to avoid collisions. Film illustrations live in `public/assets/story/` (Freepik, recoloured — keep the footer credit `SITE.artCredit`). Use `seeded()` for any randomness so renders are stable.
- **Audio:** never create another `Audio` element outside `lib/audio.ts` (`playMusic`, `pauseMusic`, `toggleMusic`, `isMusicOn`, `switchToTheme`, event `leadcs:audio`). The Egypt theme is `SITE.themeAudioSrc` (empty until the owner adds the track).
- **Section ids** used by navigation/ScrollTriggers: `home` (the intro), `about`, `showcase`, `merch`, `team` (team page), `contact`. Don't rename them without updating `NAV` and `Navbar`.
- The organisation is **AIESEC in University of Moratuwa** everywhere: `SITE.org` (`FILM.presenter` reads it). The built-in wordmark shows "aiesec" + `SITE.orgShort` ("in UoM") so it fits a phone navbar.

## Gotchas

- `data.ts` uses absolute asset paths (`/assets/...`). That's right for a normal deploy at a domain root. If the site is hosted under a sub-path, build with `--base=./` **and** make those runtime paths relative.
- Remote images (Unsplash photos in `PHOTOS`, YouTube thumbnails) are placeholders; replace them with real event photos in `public/assets/`.
- The main JS chunks are >500 kB (three.js + GSAP). The build warns about it; it isn't an error, but don't add heavy dependencies casually.
- `components/hero/` is legacy. Don't delete `hero/shapes.ts` — `film/scenes.tsx` and `Contact.tsx` import from it.

## Git

- Work on a feature branch; don't commit straight to `main` unless the owner asks.
- Don't commit `dist/`, `node_modules/`, or an incidental `package-lock.json` change from a plain `npm install`.

## The journey (`Journey.tsx` + `world/`): the page

- Direction (Dec 2026): the whole site is one camera journey through an Egyptian temple, laid out like a timeline (technique from the MIT-licensed sen-3d-resume; none of its content or assets are used). Page order follows the Catalyst 7.0 structure the owner chose: opening → hero → I About (open court) → II Prophecy (portico) → III–V the three Trials (hypostyle bays) → VI Gallery (sanctuary) → VII the story (shrine) → flash → VIII Merch (above the court) → IX Partners (the whole temple) → X Claim (over the pylon to the pyramid) → footer.
- How it works: the world is a `fixed` canvas behind `section#home`; the page scrolls normally. Every element with `data-stop="<id>"` is tied to `STOPS[id]` in `route.ts`. When its top reaches a line on screen (`data-line`, default `LINE = 0.3` of the screen height; the opening and hero use 0), the camera arrives at that stop. Between two stops the camera rests for the first and last `DWELL` share of the scroll and moves in the middle; `World.setTarget(p)` eases it there, so a fast wheel still glides. To add a chapter: add a stop to `STOPS` (and a camera key at that `p`), then a `<Chapter stop=…>` in `Journey.tsx`.
- Chapters (`<Chapter>`): a dot on the line (gold while being read, `data-active`), "Chapter N · place", a heading and the content, which rise in one after another once (`[data-entry][data-in] [data-r]` in `leadcs.css`). On phones each chapter sits on a dark card. On wide screens the picture is shifted left (`offset` in `World`, via `setViewOffset`) so the temple isn't hidden behind the text.
- `.world-grain` (leadcs.css) is the film grain over the world; `.grain` is the older papyrus texture on the light sections.
- Anchors: chapters carry the ids `#about`, `#showcase`, `#merch`, so the navbar and hash links work. The Navbar and ScrollProgress only switch to their light style over a real `section#showcase` / `section#merch` (the fallback).
- Fallback (reduced motion, no WebGL, failed load, or the loader's 20 s limit): the old sections, Hero, About, Sunrise, PhotoSlideshow, Merch.
- Partners content is `PARTNERS` in `data.ts` (TBD).
- Light: `insideAt(p)` (0 outdoors, 0.45 in the unroofed court, 1 under the roofs) blends two moods in `World.ts` (`MOOD.out` dusk, `MOOD.in` dark with brazier light); the braziers, shafts and dust in `life.ts` follow it.
- Dev: `/world.html` shows the world alone (`?p=0.45` opens there); `window.__world.debug(p)` jumps the camera on localhost. A hidden browser pane pauses animation, so the loader never readies there.
- Route: evening court (opening) → before the pylon and its colossi (hero) → open court (About) → the painted portico (Prophecy) → the three column bays of the hypostyle (Three Trials) → sanctuary hall (Showcase) → the shrine (Treasury) → a flash of light, cut → above the court, the colossi (Keepers) → over the pylon to the pyramid and sun (Claim) → the whole temple from above (Apex). Stations and timing live in `world/route.ts`.
- The temple is "Egyptian Temple" by CG BANG! (CC BY 4.0), `public/assets/world/temple.glb` (2.4 MB; metal/roughness/occlusion maps dropped, normals at 512). Source: `Svgs/egyptian_temple.zip`, unzipped to `Svgs/egyptian_temple/` for `scripts/optimize-hall.mjs` (job `temple`). Scale and placement: `TEMPLE` in `route.ts` (1 model unit = 4 m, pylon front at z = 0).
- The court is `buildProcessionalCourt(..., { pylon: false, pyramid })`: the temple stands where its code-built pylon was, and the pyramid moves back behind the temple.
