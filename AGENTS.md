# AGENTS.md

Guide for AI coding agents (and humans) working on the **LeadCS 13.0** website — the event site for AIESEC in Colombo South's leadership seminar. Read this before changing anything.

## What this site is

An Egyptian-themed, scroll-driven "movie" website. The visitor clicks **Enter**, then scrolls through a cinematic vector intro (night desert → sandstorm → dawn pyramid → door opens → torch-lit hall with the title), then continues into the regular sections.

**Creative direction (agreed with the owner — keep to it):**
- **Theme:** Ancient Egypt. The whole journey should feel like travelling *into a pyramid*, like watching a film.
- **Art style:** flat **vector** illustration, mid-century travel-poster look (see `public/assets/hero-egypt.png` for the reference). No photoreal 3D, no textures.
- **Reference sites:** the intro is inspired by the pacing of persepolis.getty.edu (Enter gate → narration → reveal → "X presents"). Borrow techniques, never copy art or layouts.
- **Planned next step:** turn the later sections into chambers deeper inside the pyramid (About = Chamber of Knowledge, photos = Hall of Memories, Merch = Treasury, Contact = exit into sunrise).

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
    film/scenes.tsx       the vector art for every film scene (pure SVG components)
    hero/*                the PREVIOUS hero (no longer rendered; shapes.ts is still used by film + Contact)
    About, Sunrise, PhotoSlideshow, Merch, Contact, Team, Navbar, Cursor, ...
public/assets/            static media referenced from data.ts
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
- **Palette:** use the theme tokens (`night`, `papyrus`, `sand`, `gold`, `gold-deep`, `terracotta`, `lapis`, `ink`, …). Scene art uses the poster palette already in `scenes.tsx` (creams, sand oranges `#EAB152`/`#C9692C`, deep browns `#5A2412`/`#3B180C`, gold `#E8B243`).
- **Fonts:** `font-display` (Caesar Dressing) for the big title only, `font-monument` (Cinzel) for headings/narration, `font-body` (Cairo) for text, Noto Sans Egyptian Hieroglyphs for glyphs. All loaded from Google Fonts in the HTML files.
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
