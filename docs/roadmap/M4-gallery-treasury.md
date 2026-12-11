# M4: Grand Gallery + Treasury

**Goal:** last year's photos, the aftermovie and the merch, in 3D and in the fallback.

## Grand Gallery (`chambers/gallery.ts`, id `showcase`)
- [ ] A tall, sloped gallery (corbelled walls narrowing upwards, built in code with `chamber.glb` textures).
- [ ] Photos from `PHOTOS` hung as framed reliefs along both walls (plane + gold frame, texture loaded lazily). The camera walks the length; each photo's caption shows as it passes.
- [ ] End wall: the aftermovie poster in an Eye of Horus frame, with a Play button panel that opens `AftermovieModal` (pause the frame loop while it's open).
- [ ] "View all photos" button → a full-screen **Gallery overlay** that replaces `InfiniteLayersShowcase.tsx`: night background, site fonts, a grid on phone / horizontal strip on desktop, touch swipe, arrow keys, Esc, focus trap, reduced-motion friendly. Then delete `InfiniteLayersShowcase.tsx`, the `#ilg-hero` styles and the unused `.showcase-modal*` styles in `leadcs.css`.
- [ ] `PhotoSlideshow.tsx` stays as the fallback, using the same Gallery overlay.

## Treasury (`chambers/treasury.ts`, id `merch`)
- [ ] Source the chest model (lid a separate part) and canopic jars for decoration; placeholders first; add credits.
- [ ] A gold-lit room. As the camera arrives, the chest lid opens and the merch cards rise from it onto four pedestals in a row (cards are HTML panels lined up with the pedestals; on phone, one pedestal at a time, swipeable).
- [ ] Merch UI ported from `harvest/stash/Merch.tsx`, restyled to `leadcs.css`: filter tabs (All / Apparel / Accessories), sizes, `spec`, and a quick-look overlay with front/back toggle.
- [ ] Reserve opens an enquiry for that item: link to `SITE.registerFormUrl` (or a merch form if the owner has one) with the item name prefilled, not just `#contact`.

## Done when
- [ ] `npx tsc -b` and `npm run build` pass.
- [ ] Both rooms work at 1440×810 and 390×844; overlays work with keyboard and touch.
- [ ] `git grep InfiniteLayers` returns nothing.
- [ ] Reduced motion: plain Showcase and Merch sections with the same overlays.
