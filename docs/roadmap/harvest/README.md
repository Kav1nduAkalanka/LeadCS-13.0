# Harvest: code kept from old work

Reference copies, **not compiled** (outside `src/`). They let the old branch and stash be deleted safely. Port what's needed into `src/leadcs/`, restyled to `leadcs.css`, then delete this folder (M7).

| File | From | Use in |
|---|---|---|
| `luxury-prototype/content.ts` | branch `claude/luxury-prototype`, `src/luxury/content.ts` | M0: `TRIALS`, `PROPHECY` (from `REVEAL`), `KEEPERS`, countdown start |
| `luxury-prototype/App.tsx` | same branch, `src/luxury/App.tsx` | M3 `Trials`, M5 `Keepers` + `Countdown` (`#claim`) sections |
| `luxury-prototype/art.tsx` | same branch, `src/luxury/art.tsx` | M3: trial emblems (gate, compass, pyramid) |
| `stash/data.ts` | `stash@{0}` (`src/leadcs/data.ts`) | M0: `VENUE`, `FAQS`, merch `spec` / `sizes` |
| `stash/Merch.tsx` | `stash@{0}` | M4: filter tabs, sizes, quick-look overlay with front/back |
| `stash/VenueShowcase.tsx` | `stash@{0}` (untracked part) | M5: `Venue` |
| `stash/Faq.tsx` | `stash@{0}` (untracked part) | M5: FAQ accordion |

Note: the luxury prototype uses its own CSS classes (`src/luxury/luxury.css`, not copied). Take the structure and content, not the styling.
