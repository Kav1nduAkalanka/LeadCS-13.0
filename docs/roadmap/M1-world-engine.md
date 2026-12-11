# M1: World engine + Hall of Records

**Goal:** the engine from `engine.md` running, proven with the first new chamber. Scroll from the hero into the Hall of Records and read the About panels. The hero → chamber join can still be a simple fade here; M2 makes it seamless.

## Steps
- [ ] Create `components/world/` with `World.ts`, `timeline.ts` (`W`), `rail.ts`, `loader.ts`, `chambers/types.ts`, `WorldStage.tsx`, `Journey.tsx` (see `engine.md`).
- [ ] `World` owns the renderer, composer (render → `UnrealBloomPass` → `OutputPass`), camera and frame loop. Move the shared parts out of `hall/HallScene.ts`; the opening keeps working through `chambers/opening.ts`, but can keep its own canvas until M2.
- [ ] `loader.ts`: one `GLTFLoader` with `MeshoptDecoder`, a cache keyed by URL, `computeVertexNormals()` where missing.
- [ ] `Journey.tsx`: `section#journey` (height = sum of chamber screens × 100svh, start with ~20 × 100svh), a sticky full-screen stage, one ScrollTrigger → `render(p)`. Absolutely positioned anchor divs at each `W` window start with the section ids (`about`, `prophecy`, `trials`, `showcase`, `merch`, `keepers`, `claim`, `contact`).
- [ ] `App.tsx`: `Intro` → `WorldStage` + `Journey` (when 3D is available) **or** the plain sections (`About`, `PhotoSlideshow`, `Merch`, ... as today) when it isn't. `Contact` stays the footer.
- [ ] Remove `id="about"` etc. from the plain components while `Journey` is active, so ids aren't duplicated (pass `id` as a prop).
- [ ] **Hall of Records** (`chambers/records.ts`): an antechamber built from `chamber.glb` wall/relief pieces and code geometry. 3 carved wall panels (one per `ABOUT.facts` item) and a torch beside each, mounted with the raycast helper; each torch lights (intensity 0 → full over ~0.1 of the window) as the camera reaches it.
- [ ] `About` gets a `layer` mode: the headline + statement as one panel, the facts as labels lined up with the wall panels. Desktop: left third. Phone: bottom sheet.
- [ ] Streaming: the opening + Hall of Records are what `introReady` waits for.
- [ ] Phone settings: DPR ≤ 1.5, bloom half resolution, fewer dust particles.
- [ ] Debug: `window.__world.debug(p)` on localhost.

## Done when
- [ ] `npx tsc -b` and `npm run build` pass.
- [ ] Hero → Hall of Records → About panels readable at 1440×810 and 390×844.
- [ ] Phone (or DevTools 4× CPU throttle at 390×844): ≥ 30 fps in the chamber.
- [ ] Menu → About lands at the start of the Hall of Records.
- [ ] Reduced motion: no canvas, the plain About section shows.
- [ ] `AGENTS.md` "Project layout" lists `components/world/`.
