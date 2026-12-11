# M5: Keepers → Ascent → Apex

**Goal:** the journey runs all the way from the gate to the footer.

## Keepers (`chambers/keepers.ts`, id `keepers`)
- [ ] A vertical shaft (or long narrow hall) lined with statues: the Anubis model, instanced and mirrored; placeholder pillars first.
- [ ] One cartouche per `KEEPERS` entry (glyph + role, name when revealed); each lights up as the camera passes.
- [ ] Panel: "The Keepers of LeadCS 13.0" + a button to `/team.html`.
- [ ] New plain component `Keepers.tsx` (fallback + `layer`), based on `Keepers` in `harvest/luxury-prototype/App.tsx`.

## Ascent (`chambers/ascent.ts`, id `claim`)
- [ ] The camera climbs a steep passage toward a growing square of daylight (fog colour shifts from torch orange to dawn).
- [ ] On the capstone wall: the venue (`VENUE`) as a carved map panel and a live countdown to `COUNTDOWN.start` (days / hours / minutes / seconds; after the start, show "The trials have begun").
- [ ] Big Register button (`.btn-gold`) to `SITE.registerFormUrl`.
- [ ] New plain components: `Countdown.tsx` (from `harvest/luxury-prototype/App.tsx`, `#claim`) and `Venue.tsx` (from `harvest/stash/VenueShowcase.tsx`), restyled.

## Apex at sunrise (`chambers/apex.ts`, id `contact`)
- [ ] Out on top of the pyramid at dawn: golden capstone lighting up, desert and the sphinx below, sun disc rising.
- [ ] FAQ ("Before you go") from `FAQS`: an accordion, ported from `harvest/stash/Faq.tsx`, over the sky.
- [ ] Then `section#journey` ends and the page scrolls into the `Contact` footer (contact, socials, credits, `MODEL_CREDITS`). Add a "Back to the gate" (back to top) link.
- [ ] Remove `Sunrise.tsx` from the page (the apex replaces it); keep it only if the fallback needs a bridge.

## Navigation
- [ ] `NAV` in `data.ts`: Home, About, Trials, Showcase, Merch, Team (→ `#keepers`), Register (→ `#claim`), Contact.

## Done when
- [ ] `npx tsc -b` and `npm run build` pass.
- [ ] Gate → footer in one scroll at 1440×810 and 390×844, ≥ 30 fps on the phone check.
- [ ] The countdown ticks; Register and team links go to the right places.
- [ ] Reduced motion: Keepers, Venue, Countdown, FAQ show as plain sections.
