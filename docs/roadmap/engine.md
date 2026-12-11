# Engine: how the 3D world is built

Read before M1. This grows the existing opening (`components/hall/`) into one world that runs the whole page.

## Today

- `components/Intro.tsx`: `section#home` (`h-[900vh]`, sticky stage). One ScrollTrigger maps scroll to `p ∈ [0, 1]` and calls `render(p)`, which drives overlays and `HallScene.setProgress(p)`. Ends with `<Hero layer />` inside the stage.
- `components/hall/HallScene.ts`: renderer, camera, two scenes (outside court / inside chamber), `OUTSIDE` and `INSIDE` camera rails, torches via `mount()`, bloom via `EffectComposer`. Pacing in `hall/timeline.ts` (`H`).
- `lib/ready.ts`: `introReady`, which the Loader waits for (20 s limit).

## Target

```
src/leadcs/components/world/
  World.ts            one renderer + one camera + composer for the whole page; owns the frame loop
  timeline.ts         W: one scroll window per chamber (plus H kept for the opening)
  rail.ts             the camera path: one CatmullRom spline through all chambers + look-at targets
  loader.ts           GLTF loading with meshopt, a cache, and stream/dispose by distance
  chambers/
    types.ts          interface Chamber
    opening.ts        the existing outside court + inside walk (moved out of HallScene.ts)
    records.ts        2 Hall of Records
    throne.ts         3 Throne Chamber
    trials.ts         4 Three Trials
    gallery.ts        5 Grand Gallery
    treasury.ts       6 Treasury
    keepers.ts        7 Keepers
    ascent.ts         8 Ascent
    apex.ts           9 Apex at sunrise
  WorldStage.tsx      React: the fixed <canvas>, creates World lazily, falls back when needed
  Journey.tsx         section#journey: tall scroll span with chamber anchors and HTML panels
```

`hall/HallScene.ts` becomes `world/World.ts` + `chambers/opening.ts`. Keep `hall/textures.ts` and `hall/processionalCourt.ts` (move them into `world/` when convenient).

### The chamber interface

```ts
export interface Chamber {
  id: string;                       // matches the section id: 'about', 'prophecy', ...
  load(ctx: WorldCtx): Promise<void>; // fetch models, build meshes; must not block the frame loop
  enter?(): void;                   // add to scene (called when within streaming distance)
  update(t: number, time: number): void; // t ∈ [0,1] local progress through this chamber
  exit?(): void;                    // remove from scene
  dispose(): void;                  // free geometry/textures
}
```

### Scroll → camera

- Two scroll spans: `section#home` (the opening + hero, as now) and `section#journey` (chambers 2–9). Each maps to its own `p`; `World` turns them into one global position along the rail, so the camera never cuts.
- `W` in `world/timeline.ts` lists each chamber's window in `section#journey`'s progress, the same style as `H`:

```ts
export const W = {
  records:  [0.00, 0.10],
  prophecy: [0.10, 0.20],
  trials:   [0.20, 0.33],
  showcase: [0.33, 0.49],
  merch:    [0.49, 0.60],
  keepers:  [0.60, 0.66],
  claim:    [0.66, 0.88],
  contact:  [0.88, 1.00],
} as const;
```

- `render(p)` stays the single source of truth: it moves the camera, calls `chamber.update(localT)` for the live chambers and writes panel opacity/transform straight to the DOM (`data-*` attributes). **No React state per frame.**
- **Anchors:** inside `section#journey`, put an empty `<div id="about">`, `<div id="prophecy">`... absolutely positioned at each window's start (`top: W.x[0] * height`). Then `NAV`, hash links and `scrollToTarget()` keep working unchanged.

### HTML panels

- Each content component gets a `layer` prop, like `Hero`: `layer` = absolutely positioned panel over the canvas, driven by `render(p)`; no `layer` = the normal section used by the fallback.
- Desktop: panels beside the focal object (left or right third). Phone: bottom sheet, max 45 % of the viewport height.
- Panels that are hidden get `inert` and `aria-hidden` so keyboard users don't tab into them.

### Loading and streaming

- Behind the loader: the opening + Hall of Records only. `introReady` resolves when those are ready.
- While the opening plays, load the rest in order (`requestIdleCallback`). A chamber more than one window behind the camera calls `exit()`; more than two windows behind, `dispose()`.
- The frame loop pauses when the tab is hidden, and while a full-screen overlay (gallery, merch preview, aftermovie) is open.

### Budgets

| | Limit |
|---|---|
| All 3D assets | ≤ 12 MB (today ~5 MB) |
| Each new model | ≤ 1.5 MB after `scripts/optimize-hall.mjs` |
| Desktop | 60 fps at 1440×810 |
| Mid-range phone | ≥ 30 fps; DPR capped at 1.5, bloom at half resolution, half the particles |
| Draw calls per frame | ≤ 150 (use `InstancedMesh` for repeated columns, blocks, statues) |

### Fallback

`WorldStage` renders nothing 3D and the page shows the plain sections when any of these is true: `prefersReducedMotion()`, no WebGL2, `navigator.hardwareConcurrency <= 4` on a phone, or a load failure/timeout. The plain sections are the existing components without `layer` (`About`, `PhotoSlideshow`, `Merch`, ...), plus a still image per chamber (made in M6).

### Models

- Sources go in `Svgs/*.glb` (git-ignored, keep a copy outside the repo). Add each new one to `scripts/optimize-hall.mjs`, output to `public/assets/hall/`.
- Every Sketchfab CC BY model gets an entry in `MODEL_CREDITS` (`data.ts`); the footer prints them.
- Until a model is ready, use a grey placeholder block of the right size so the camera and panels can be tuned.
- Needed: empty throne (M3), treasure chest with separate lid (M4), Anubis statue (M5, mirrored for a pair), canopic jars (M4), sphinx (M5).

### Existing gotchas that still apply

- A mesh without normals gives NaN and blacks out the bloom: `computeVertexNormals()` on load.
- Clamp anything fed to `pow()` in shaders.
- Torches: mount with the raycast `mount()` helper, never by hand coordinates.
- On localhost, keep a debug hook: `window.__world.debug(globalP)` jumps the camera.
