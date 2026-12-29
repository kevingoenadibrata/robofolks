# v2 implementation checklist

Working list for moving `plan.md` into `src/`. Order follows plan.md's
"Suggested order". Every dashboard frame in `src/core.js` was checked
pixel for pixel against `prototype.mjs` (every option on every build, 300
random full combinations, all nine states, 48 ticks each: 188,352 frames,
no differences beyond the deviations listed below).

## 0. Groundwork
- [x] Seed strategy: **full reshuffle** — pick straight from the bigger lists
- [x] Section 3 states **ship in 2.0.0**
- [x] Half-cell table `FOLK_HALVES` in `eachFolkRect` (`T U A B P Q R E F W`)
- [x] `dx` on frames (SVG, animated SVG, PNG); squash as a row shift in the grid
- [x] Clipping: the PNG surface already clips to the viewBox; sprite sheets carry no glyphs

## 1–8. Parts and the hop
- [x] Eyes `wide dot slant visor` (open, blink, look, needs, shut; side view)
- [x] Head `box round cone taper` (span table, screen inset; ball sphere and seam; side profile at 2/3 width)
- [x] `float` build (pod, skirt, plume, arms; back, side and drift cycle)
- [x] Eye colour `green aqua sand`
- [x] Mouth `line zigzag grin none` — no fallback: `mouth: none` with a lightless chest stays silent
- [x] Chest `none stripe zigzag tuxedo` (+ ball markings); antenna `none bulb horns bar`, `dome` reworked
- [x] Ears `plug floating`
- [x] `needs` hops with a wind-up

## 9. New states
- [x] `celebrate angry confused thinking surprised destroyed`, glyphs, per-state colours, crack, `chin`/`gone` arms
- [x] Periods rounded; `FOLK_LOOP_TICKS` per state (verified to loop)
- [x] `STATE_LABELS`, `FolkState` in `.d.ts`
- [x] Reduced-motion stills: each state's tick-0 frame reads on its own, checked across builds and phases. Weakest: `thinking` between dots on a ball (no arms), and `destroyed` when its eyes have flickered off

## 10. Surface and release
- [x] `FOLK_PARTS`, `FOLK_PART_NAMES`, overrides, `.d.ts` types
- [x] CLI `--head --eyes --eye-color --mouth`; element attributes (`eye-color`); React labels
- [x] Snapshot cases: every option on every build, head × eyes/antenna/ears, every paint
- [x] Type-check the `.d.ts` files (by hand, `--strict`; no `tsc` in devDependencies)
- [x] `npm run test:browser`, with and without reduced motion
- [x] `npm run images`, demo page (`docs/`), README, CHANGELOG with a migration note
- [x] Version 2.0.0

## Where the implementation departs from the prototype
- `needs` keeps v1's eye glint.
- Periods rounded so loops stay short: `thinking` and `destroyed` loop in 48
  ticks (scanner, ball creep, glance-back, sparks 8/12, twitch 24, flicker 12,
  plume cough 8); `confused` and `celebrate` in 24 (12-step roll, confetti
  alternating two seeds).
- The float bobs a step every 3 ticks working and 4 idle (was 2), so it fits
  the 468- and 208-tick loops.
- `folkColors(traits, state, frame)` replaces `(traits, state, light, lit)`:
  the frame carries the state's eye and chest colours.
- Glyph SVG markup omits `opacity` when 1, and a one-pixel glyph is a bare
  `<rect>`; `celebrate` still runs to ~43 KB animated, the largest state.

## Designed here, not in the prototype (worth a look)
- Side views: head profile is 2/3 of the front width; the near eye is the
  left eye's two leftmost columns; `horns` show as one centred horn; `bar`
  floors at x 12–19; `plug` and `floating` ears seen face on.
- Back views: a `stripe` or `zigzag` runs round under the battery pack;
  `tuxedo` doesn't show from behind (nor on the ball's back or side).
- Float walk cycle: bobs `[0,-1,-2,-1]`, arms sway, plume flickers; from the
  side the arm and plume trail behind.
- Walk sprites still show no mouth, as in 1.x.
