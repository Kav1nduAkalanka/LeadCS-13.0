# Content checklist (owner)

Everything the site still needs from the organising committee. The milestone in the last column is when it blocks work; placeholders are used until then.

| Item | Where it goes | Needed by | Have it? |
|---|---|---|---|
| Egypt theme music (mp3, ~1-2 min, loopable) | `public/assets/audio/`, `SITE.themeAudioSrc` | M2 | [ ] |
| OK on the 3D models below (shortlist with licences first) | `Svgs/`, `MODEL_CREDITS` | M3 | [ ] |
| LeadCS 12.0 photos (10-20 best, landscape preferred) | `public/assets/photos/`, `PHOTOS` | M4 | [ ] |
| Aftermovie YouTube id (confirm `57OhlDfq90Q`) | `SITE.aftermovieYoutubeId` | M4 | [ ] |
| Merch: names, prices, sizes, front/back photos, how to order | `MERCH` | M4 | [ ] |
| Event year, dates, start time (countdown) | `COUNTDOWN`, hero, `ABOUT.facts` | M5 | [ ] |
| Venue name, address, map link / coordinates | `VENUE`, `ABOUT.facts` | M5 | [ ] |
| Registration form link | `SITE.registerFormUrl` | M5 | [ ] |
| Contact email + Instagram / Facebook / LinkedIn / TikTok links | `SITE.email`, `SITE.socials` | M5 | [ ] |
| OC: names, roles, photos, LinkedIn | `TEAM`, `KEEPERS` | M5 | [ ] |
| FAQ questions and answers (check the drafts in `FAQS`) | `FAQS` | M5 | [ ] |
| The three trials' wording (check the drafts in `TRIALS`) | `TRIALS` | M3 | [ ] |

## 3D models to source

Search Sketchfab (filter: downloadable, CC BY or CC0) or Poly Pizza. Keep each under ~20k triangles; it should end up ≤ 1.5 MB after `scripts/optimize-hall.mjs`. Record title, author, URL and licence for `MODEL_CREDITS`.

| Model | For | Notes |
|---|---|---|
| Empty Egyptian throne | Throne Chamber (M3) | Tall back, winged sun disc, lion legs |
| Treasure chest | Treasury (M4) | Lid as a separate mesh so it can open |
| Canopic jars (set) | Treasury decoration (M4) | |
| Anubis statue | Keepers (M5) | Standing, on a plinth; mirrored for pairs |
| Sphinx | Apex view (M5) | Seen from far away, can be very low detail |
