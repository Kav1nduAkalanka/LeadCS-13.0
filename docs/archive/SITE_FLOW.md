# LeadCS 13.0 — Site Flow Plan (draft for review)

> **Archived.** Superseded by `docs/roadmap/README.md`. Kept for the chamber ideas; its 2D Act I and low-poly flat 3D look were not adopted.

> Status: **proposal**. Nothing here is built yet. Once the owner approves, update the
> "Art style" line in `AGENTS.md` (it currently says "No photoreal 3D") to match the 3D rule below.

## The big idea

**The past is a painting. The present is a place.**

- **Act I — The Legend** is told in flat 2D vector, like a painting on a temple wall. This is the
  existing intro film, kept and tightened.
- At the hero, the poster's temple door opens and the camera **steps through into 3D**. From here
  on, the visitor isn't watching a legend. They are inside the pyramid, walking it themselves.
- **Act II — The Descent** is one continuous 3D world on one fixed canvas (the lesson from the
  LB 27.28 site). Every content section is a chamber deeper inside the pyramid. The camera never
  cuts; it walks from room to room as you scroll.
- **Act III — The Ascent**: the path climbs to the apex and out into sunrise, where you register.

The visitor is the main character: *the throne is empty, and it's waiting for you — together.*

## Map (pyramid cross-section)

```
                               ▲  8. APEX — exit into sunrise (contact, footer)
                              ╱ ╲
                             ╱ 7 ╲   7. THE ASCENT — countdown, venue, REGISTER
                            ╱  ║  ╲
                           ╱ 6 ║   ╲  6. THE KEEPERS — the OC, statues along the shaft
                          ╱    ║ 5  ╲ 5. THE TREASURY — merch
                         ╱  4 ═╝     ╲4. GRAND GALLERY — aftermovie + LeadCS 12.0 photos
                        ╱    ║    3   ╲3. THE THREE TRIALS — Obstacle / Hunt / Rebuild
                       ╱  2 ═╬═══      ╲2. THRONE CHAMBER — the prophecy, the empty throne
      HERO DOOR ══ 1 ═══════╝           ╲1. HALL OF TORCHES — what LeadCS is, quick facts
 ─────────────────────────────────────────────────
  0. Gate → Act I film (2D) → Hero poster → camera enters the door ↗
```

A small version of this cross-section sits in the right margin as the **progress rail**. A tiny
explorer marker moves along the path, and clicking a chamber flies the camera there.

## Flow, start to end

Screens = viewport heights of scroll. The LB site is about 15 screens; this plan is about 22,
because it carries much more content.

| # | Chapter | What the visitor sees | Content it carries | Screens |
|---|---|---|---|---|
| 0 | **The Gate** | Lotus ring fills with *real* load progress → `Enter with sound` / `Enter without` | — | 0 |
| I | **The Legend** (2D, existing film) | Kingdom by day → dusk → into the doorway → prophecy carves itself → sandstorm, centuries → ruins at night, torches → door floods with light → "AIESEC in … presents" | Story + prophecy | **6** (down from 9) |
| H | **Hero** | Poster `hero-egypt.png`, `LEAD CS 13.0`, `FEB 13 · 14`. Last line: *"The throne is empty."* Then the temple door on the poster opens and the 2D poster splits into depth layers as the camera pushes in | Title, dates, Register | 1 |
| 1 | **Hall of Torches** | Long corridor. Each torch lights as you reach it; carved wall panels hold the facts | What LeadCS is, who it's for, dates, organiser | 2 |
| 2 | **Throne Chamber** | High room, single shaft of light on an **empty 3D throne**. Text: *"Not one shall wear the crown alone."* → *"You."* → *"Together."* | Theme + central message | 2 |
| 3 | **The Three Trials** | A crossroads with three doorways. The camera pans door to door. In *Rebuild the Pyramid*, stone blocks **stack themselves as you scroll** | The 3 OBT trials | 2.5 |
| 4 | **Grand Gallery** | Tall, sloped gallery (like the real Great Pyramid's). Last year's photos hang on the walls as framed reliefs; the aftermovie plays on the end wall inside an Eye of Horus frame | Aftermovie + LeadCS 12.0 photos | 3 |
| 5 | **The Treasury** | Gold-lit room; a chest opens and the merch cards rise out of it onto pedestals | Merch + pre-order | 2 |
| 6 | **The Keepers** | Statues and carved cartouches along a shaft, one per OC member, and they light up as you pass | OC teaser → link to `team.html` | 1 |
| 7 | **The Ascent** | Camera climbs the shaft towards a growing square of daylight. The countdown is carved into the capstone | Countdown, venue, **Register** | 2 |
| 8 | **Sunrise** | Out on the apex at dawn; the golden capstone lights up, the desert below | Contact, socials, credits, back to top | 1 |

**Always visible** from the hero onwards: `Register` pill, `Menu`, sound toggle, the progress
rail. **During Act I**: a `Skip intro` pill and a `Register` pill (today the navbar is hidden for
the whole film).

## 3D: how it's made

### Look
Stylised, **not** photoreal, so it matches the vector poster:
- Low-poly, flat colours, **no textures** apart from small carved-hieroglyph decals.
- Toon shading with 2–3 light bands, painted with the poster palette (mahogany `#3B180C` /
  `#5A2412`, copper `#C9692C`, sand `#EAB152`, gold `#E8B243`, cream). Every model is **repainted in
  code** with that palette, as `scripts/recolor.mjs` does for the SVGs. So a model's original
  colours don't matter.
- Warm fog per chamber, glow sprites on torches, plus the existing CSS grain and vignette over the top.

### What I build in code (no assets needed)
Corridors, walls, columns, doorways, stairs, the pyramid exterior, pedestals, the stacking
pyramid blocks, torches with particle flames, the sun disc, dust motes, dunes, and carved panels
(drawn from the hieroglyph font).

### What you source (`.glb` models)
Get these from Meshy / Tripo / Rodin (text- or image-to-3D), or free from Poly Pizza (CC0) or
Sketchfab (check the licence; CC-BY needs a credit line). Example prompts, all ending in the same
style suffix:

> *Style suffix:* `low-poly stylised game asset, flat colours, no textures, clean silhouette, single object, centred, neutral pose, under 20k triangles`

1. **Empty throne** (the hero object): `ancient Egyptian pharaoh's throne, tall backrest with winged sun disk, lion-paw legs, empty seat` + suffix
2. **Anubis guardian statue** ×1 (mirrored for a pair): `standing Anubis statue holding a was-sceptre, on a plinth` + suffix
3. **Treasure chest**, opening: `Egyptian wooden treasure chest with gold trim and hinged lid, lid as a separate part` + suffix
4. **Explorer with lantern** (rigged if possible, walk cycle from Mixamo): `young explorer in desert clothing holding a lantern, A-pose` + suffix
5. **Canopic jars / vases** (set of 3): `set of three Egyptian canopic jars with animal-head lids` + suffix
6. **Sphinx** (for the sunrise exit): `Great Sphinx of Giza, simplified` + suffix

Budget: each GLB **≤ 1.5 MB** (Draco/meshopt compressed), whole 3D world **≤ 8 MB**, lazy-loaded
chamber by chamber while the visitor watches Act I.

### Engine (for whoever builds it)
- `components/world/World.tsx`: **one** fixed `<canvas>`, one three.js renderer, one camera.
- The camera moves along a single spline through all chambers. One ScrollTrigger over the
  post-hero sections maps scroll → `p`, and `render(p)` is the single source of truth, the same
  pattern as `Film.tsx`. Pacing lives in one `T` table.
- Chamber content (text, cards, photos, buttons) stays **real HTML** over the canvas, for
  accessibility, SEO and easy editing in `data.ts`.
- Phones: device pixel ratio capped at 1.5, fewer particles, text panels as bottom sheets. The
  canvas pauses when off-screen.
- **Reduced motion or a weak device**: no WebGL. Each chamber shows a still render and the page
  scrolls normally.
- Remove the old unused three.js canvases (`SpiralCorridorCanvas`, `WebGLReelCanvas`,
  `InfiniteLayersShowcase`) once nothing imports them.

## Build order (one chamber at a time, with owner feedback between each)

1. **Tighten Act I**: 9 → 6 screens, add `Skip intro` + `Register` pills, end the hero on *"The throne is empty."*
2. **World engine + Hall of Torches**: proves the look and phone performance before anything else.
3. **Hero → 3D hand-off**: the poster door opens into the Hall of Torches.
4. **Throne Chamber** (needs the throne model) + **Three Trials**.
5. **Grand Gallery** (needs real LeadCS 12.0 photos) + **Treasury** (needs the chest model + merch info).
6. **Keepers → Ascent → Sunrise**, including Register.
7. Polish: progress rail, menu fly-to, mobile pass, reduced-motion stills, performance.

## Open questions for the owner

- [ ] **Hybrid (2D legend → 3D present) or all-3D?** Recommended: hybrid. It keeps the finished film and gives the 3D a story reason.
- [ ] Who makes the 3D models: you generate or download them, or I build placeholder blocks first and you swap them in later?
- [ ] Organiser name: `SITE.org` says "AIESEC in CS" but the film says "AIESEC in University of Moratuwa". Pick one to show.
- [ ] Still `[TBD]`: event year, venue + coordinates, registration form link, merch prices, real 12.0 photos, OC names and photos.
