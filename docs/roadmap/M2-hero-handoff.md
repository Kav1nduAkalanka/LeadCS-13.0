# M2: Opening → hero → Hall of Records as one shot

**Goal:** gate → opening → hero → Hall of Records plays as one unbroken camera move on one canvas.

## Steps
- [ ] Move the opening onto `World`'s canvas: `Intro.tsx` stops creating its own `HallScene`; `chambers/opening.ts` drives the outside court and inside walk from `section#home`'s progress. Delete what's left of `hall/HallScene.ts`.
- [ ] Join the two rails: the end of `INSIDE` (the painted door) is the start of the journey rail into the Hall of Records.
- [ ] Shorten the opening from 9 to 7 screens (`Intro.tsx` `h-[900vh]` → `h-[700vh]`); retime `H` in `hall/timeline.ts` so no beat feels rushed. Check every subtitle stays on screen ≥ ~0.8 screens.
- [ ] Hero: add the line `PROPHECY.empty` ("The throne is empty.") after the details.
- [ ] Hand-off: today the hero sits over gold at the end of `section#home`. Instead, while the hero is on screen, render the painted door behind it (dimmed). As `section#journey` starts, the hero fades and lifts, the door opens (two leaves swing, or slide into the floor) and the camera walks through into the Hall of Records. No gold flash here.
- [ ] Theme music: `switchToTheme()` still fires at `H.cut`. Leave `SITE.themeAudioSrc` empty until the owner supplies the file (M7), but test with any local mp3.
- [ ] Navbar: visible from the hero on.

## Done when
- [ ] `npx tsc -b` and `npm run build` pass.
- [ ] One continuous shot from the first frame to the Hall of Records at both sizes; no black frame, no camera jump.
- [ ] Scrolling back up from the Hall of Records to the court works the same in reverse.
- [ ] Skip intro still lands on the full hero.
