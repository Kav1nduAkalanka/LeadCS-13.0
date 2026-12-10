# AGENTS.md

Guide for AI coding agents (and humans) working on the **LeadCS 13.0** website — the event site for AIESEC in Colombo South's leadership seminar. Read this before changing anything.

## What this site is

An Egyptian-themed, scroll-driven "movie" website. The visitor clicks **Enter**, then scrolls through a cinematic vector intro (night desert → sandstorm → dawn pyramid → door opens → torch-lit hall with the title), then continues into the regular sections.

**Creative direction (agreed with the owner — keep to it):**
- **Theme:** Ancient Egypt. The whole journey should feel like travelling *into a pyramid*, like watching a film.
- **Art style:** flat **vector** illustration, mid-century **screen-printed travel poster** look. No photoreal 3D. The owner compared this with a Kurzgesagt-like style (rim lights, soft glows) and **chose the poster style**. The current intro art reads as "AI-made"; the fix is the rules in *Art direction rules* below, not a new medium.
- **Reference sites:** the intro is inspired by the pacing of persepolis.getty.edu (Enter gate → narration → reveal → "X presents"). Borrow techniques, never copy art or layouts. Visual references: Tom Haugomat, DKNG Studios, Mads Berg, the game *Journey*, and the Met's (Open Access) Nina de Garis Davies tomb-painting facsimiles for real Egyptian motifs. `public/assets/hero-egypt.png` is itself AI-generated: take its palette and composition, not its details (smudged palm, fake hieroglyphs).
- **The hero stays.** The film must still land on today's title screen: presenter line, **LEAD CS 13.0** in Caesar Dressing with the orange edition, tagline · dates, "Claim your place", and the navbar, all as HTML in the same layout. Only the art behind it changes.
- **Planned next step:** replace the intro film's art with the approved keyframes (see *Intro film: story and keyframes*). After that, turn the later sections into chambers deeper inside the pyramid (About = Chamber of Knowledge, photos = Hall of Memories, Merch = Treasury, Contact = exit into sunrise).

## Intro film: story and keyframes (approved direction, not built yet)

The film tells the tagline, *"Not one shall wear the crown alone"*: one traveller → a caravan → many hands → every torch lit by someone different. Keyframes live in `design/keyframes/` (1600×900, `viewBox 0 0 1600 900`, Inkscape layers named as below). The owner refines them by hand in Inkscape to make them feel more human; **treat the latest SVGs there as the source of truth for the art**, and keep their layer names, because each layer becomes a parallax/animated group in `Film.tsx`.

| # | File | Beat | Narration / text | Layers |
|---|---|---|---|---|
| 1 | `1-night.svg` | One traveller with a lantern on a dune, moon, tiny pyramids far away | `FILM.narration[0]` | sky · stars · moon · far · dunes · fg · traveller · grain |
| 2 | `2-storm.svg` | A wall of sand rolls in; the traveller braces. The wipe hides the cut to dawn (storm motion stays in code) | `FILM.narration[1]` | … · storm · traveller · grain |
| 3 | `3-dawn.svg` | Storm gone; the traveller is now part of a caravan walking to the pyramid. Camera pushes toward the small door | `FILM.presenter` presents | sky · sun · far · pyramid · mid (caravan) · fg · grain |
| 4 | `4-door.svg` | The door is too heavy for one: four people push the stone slab aside; a wedge of light spills out. Camera dives through | none | wall · relief · portal · light · door-slab · ground · pushers · grain |
| 5 | `5-hall.svg` | Torch-lit hall; each torch is lit by a different person, near to far. Back wall sized like today's hero panel (gold frame + winged sun), left empty for the HTML title | the hero (see above) | shell · back-wall · torchlight · columns-1…4 · lighters · shafts · grain |

Notes for building it:
- Map these layers onto the existing system: `DAWN_LAYERS` depth factors (`k`), the `T` timeline and `render(p)` stay the single source of truth; the `door-slab` layer slides, the `torch-*`/`lighters` groups ignite near-to-far, the `traveller` is the same character in frames 1–3.
- Hieroglyphs in the keyframes are already converted to paths, and they are real signs: the lintel spells L-E-A-D K-S with uniliteral signs (𓃭𓇋𓄿𓂧 𓎡𓋴); the columns use 𓋹𓍑𓋴 (*ankh wedja seneb*, "life, prosperity, health").
- Keep the key subject (traveller, pyramid door, title) within x ≈ 590–1010 of the 1600-wide frame: a 390×844 phone with `slice` shows only that strip.
- The `grain` layer is a feTurbulence overlay; in the site it can be the existing `.film-grain` element instead.

## Art direction rules

1. **Light is a shape.** No blurs, radial glows, halos or vignettes. Sun, moon, lanterns, torches and door light are 2–3 flat, hard-edged steps (rings, wedges, rays, bands). Exception: the faint translucent light shafts in the hall.
2. **Few inks, one dark.** Day/interior: papyrus `#F1E4C8`, sun sand `#E8B04E`, ochre `#D4822F`, terracotta `#B5482A`, oxblood `#6B2316`, ink `#2A1E1A`. Night adds lapis `#24305A`/`#2A3460` and night ink `#141A33`/`#0E1226`. Skies are stepped bands, not gradients. Every scene has a big dark framing shape.
3. **Facets, not waves.** Dunes and stone are straight-edged: each form is a lit face plus a shadow face, lit from one consistent side per scene.
4. **Composed, not centred.** Off-centre subjects, a low horizon, tiny figures for scale. Symmetry only inside the pyramid.
5. **Specific, not stock.** Cavetto cornices with palm-leaf grooves, papyrus columns, relief figures, real hieroglyphs. No ankh-on-a-door, dash "hieroglyphs" or generic clip art.
6. **Printed, not rendered.** A light paper grain is allowed (it is not a "texture" in the photoreal sense); colour layers may be offset 2–3 px like a misprint.
7. **People are hand-made.** Characters vary in height, build, clothing and expression; avoid one template recoloured. No outlines.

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
- **framer-motion** (navbar menu), **three.js** (some older canvases: `SpiralCorridorCanvas`, `WebGLReelCanvas`, `InfiniteLayersShowcase`), **lucide-react** icons.

## Project layout

```
src/leadcs/
  App.tsx                 page order: Loader, Cursor, ScrollProgress, Navbar, Film, About, Sunrise, PhotoSlideshow, Merch, Contact
  data.ts                 ALL editable content: SITE, FILM, NAV, PHOTOS, TEAM, MERCH
  leadcs.css              theme tokens + global/keyframe CSS (intro film styles at the bottom)
  lib/motion.ts           reduced-motion / pointer checks, Lenis handle, scrollToTarget, seeded RNG
  lib/audio.ts            the ONE shared ambient-music player (used by Loader + Navbar)
  hooks/useMagnetic.ts    magnetic hover for buttons
  components/
    film/Loader.tsx       lotus-ring preloader + ENTER gate; locks scroll until entered
    film/Film.tsx         the intro film: sticky stage, scroll timeline, camera, text overlays
    film/scenes.tsx       the vector art for every film scene (pure SVG components; to be replaced by the keyframes)
    hero/*                the PREVIOUS hero (no longer rendered; shapes.ts is still used by film + Contact)
    About, Sunrise, PhotoSlideshow, Merch, Contact, Team, Navbar, Cursor, ...
public/assets/            static media referenced from data.ts
design/keyframes/         approved intro-film keyframes (Inkscape SVGs, owner-edited); not shipped by Vite
```

## How the intro film works

- `Film` is a tall section (`.film { height: 760vh }`) with a `sticky` 100svh stage. One `ScrollTrigger` maps the section's scroll to progress `p ∈ [0, 1]` and calls `render(p)`.
- **`render(p)` is the single source of truth.** It writes transforms/opacity straight to DOM nodes (found via `data-*` attributes) — no React state per frame. Keep it that way for performance.
- **Pacing** is the `T` object at the top of `Film.tsx`: every beat is a `[start, end]` window of progress. To retime the film, edit `T`, not the render code.
- **Camera:** the dawn scene is split into layers (`DAWN_LAYERS`), each with a depth factor `k`. Each layer is scaled by `zoom^k` around the door (`DOOR` in `scenes.tsx`), so far layers barely move and foreground layers rush past — that's the dolly/parallax. Layers whose scale passes 90 are hidden.
- **Transitions:** night → dawn is a crossfade hidden under the `Sandstorm` wipe; exterior → interior is a crossfade during the dive through the glowing doorway.
- **Interior hall** is a fake one-point perspective around `VP`; wall glyph panels use `wallMatrix()` (affine approximation). Torches ignite near-to-far.
- **Text overlays** (narration, "presents", title, tagline, CTA) are real HTML over the SVG — keep them as HTML for accessibility/SEO.
- **Navbar** (`[data-site-nav]`) is hidden by the film until the title scene; the film restores it on unmount.
- **Enter flow:** `Loader` adds `html.is-locked` and stops Lenis; clicking Enter plays music (optional), unlocks, and dispatches `window` event `leadcs:enter`, which `Film` listens for to fade in the first narration line.
- **Reduced motion:** the film collapses to 100svh and renders the final title scene statically; the loader skips its animation. Any new motion must respect `prefersReducedMotion()`.

## Conventions

- **Content goes in `data.ts`**, not hard-coded in components (the film reads `FILM.presenter` and `FILM.narration`).
- **Palette:** use the theme tokens (`night`, `papyrus`, `sand`, `gold`, `gold-deep`, `terracotta`, `lapis`, `ink`, …) for UI. Film art follows the inks in *Art direction rules* (the old `scenes.tsx` palette, `#EAB152`/`#C9692C`/`#5A2412`/`#3B180C`/`#E8B243`, is being replaced).
- **Fonts:** `font-display` (Caesar Dressing) for the big title only (kept because the owner wants today's hero unchanged; Limelight was proposed as a poster-style alternative if that ever changes), `font-monument` (Cinzel) for headings/narration, `font-body` (Cairo) for text, Noto Sans Egyptian Hieroglyphs for glyphs. All loaded from Google Fonts in the HTML files.
- **SVG art:** every scene uses `viewBox="0 0 1600 900"` with `preserveAspectRatio="xMidYMid slice"` — keep important content near the centre so it survives phone cropping. Prefix SVG ids with `f-` (film) to avoid collisions. Use `seeded()` for any randomness so renders are stable.
- **Audio:** never create another `Audio` element — use `lib/audio.ts` (`playMusic`, `pauseMusic`, `toggleMusic`, `isMusicOn`, event `leadcs:audio`).
- **Section ids** used by navigation/ScrollTriggers: `home` (film), `about`, `showcase`, `merch`, `team` (team page), `contact`. Don't rename them without updating `NAV` and `Navbar`.
- Keep `SITE.org` as-is unless the owner asks; the presenter name shown in the film is `FILM.presenter` ("AIESEC in Colombo South").

## Gotchas

- `data.ts` uses absolute asset paths (`/assets/...`). That's right for a normal deploy at a domain root. If the site is hosted under a sub-path, build with `--base=./` **and** make those runtime paths relative.
- Remote images (Unsplash photos in `PHOTOS`, YouTube thumbnails) are placeholders; replace them with real event photos in `public/assets/`.
- The main JS chunks are >500 kB (three.js + GSAP). The build warns about it; it isn't an error, but don't add heavy dependencies casually.
- `components/hero/` is legacy. Don't delete `hero/shapes.ts` — `film/scenes.tsx` and `Contact.tsx` import from it.

## Git

- Work on a feature branch; don't commit straight to `main` unless the owner asks.
- Don't commit `dist/`, `node_modules/`, or an incidental `package-lock.json` change from a plain `npm install`.
