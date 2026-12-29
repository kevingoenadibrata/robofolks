# Changelog

All notable changes are listed here. The rule the versions follow is in
[Stability](README.md#stability): a seed keeps its robot for the life of a
major version.

## 2.0.0 — 2026-12-29

More ways for a robot to look: 1,317,120 combinations, up from 567.

**Breaking: every seed now picks a different robot.** To keep the robots you
have, stay on `robofolks@1`. The rest of the migration notes are in
[Upgrading from 1.x](README.md#upgrading-from-1x).

- A fourth build, `float`, which hovers on a plume.
- New parts: `head` (`box`, `round`, `cone`, `taper`), `eyes` (`wide`, `dot`,
  `slant`, `visor`), `eyeColor` (`green`, `aqua`, `sand`) and `mouth` (`line`,
  `zigzag`, `grin`, `none`).
- More options for the parts there were: antennas `none`, `bulb`, `horns` and
  `bar`; ears `plug` and `floating`; chests `none`, `stripe`, `zigzag` and
  `tuxedo`. The `dome` antenna is redrawn.
- Six new states: `celebrate`, `angry`, `confused`, `thinking`, `surprised` and
  `destroyed`.
- `needs` hops with a wind-up.
- `<robo-folk>` takes `head`, `eyes`, `eye-color` and `mouth` attributes, and
  the CLI `--head`, `--eyes`, `--eye-color` and `--mouth`.
- **Breaking:** `folkColors(traits, state, frame)` replaces
  `folkColors(traits, state, light, lit)`.
- **Breaking:** frames have a horizontal offset, `dx`, beside `dy`, and more
  kinds of glyph. Only code that draws frames itself needs to change.
- Traits saved from 1.x still draw the same robot, apart from the `dome`
  antenna and the `needs` hop: each missing part gets its first option.

## 1.0.1 — 2026-09-28

- Shut eyes no longer let the background show through the visor.

## 1.0.0 — 2026-09-21

The API and the seed-to-robot mapping are settled. Nothing about the robots
changed from 0.1.0; this release makes the promise binding.

- Any change to which robot a seed picks, or to how an existing robot is
  drawn, now means a major version.
- [Demo page](https://kevingoenadibrata.github.io/robofolks/): type a seed and
  watch the robot, switch states, send it walking.

## 0.1.0 — 2026-09-21

First release, extracted from the agenthub dashboard.

- `robofolks`: `folkTraits`, `folkSvg`, `folkWalkSvg`, `folkAnimatedSvg`,
  `paintFolkSheet` and the part lists. Pure functions — seeds and traits in,
  SVG out — so they run in Node, workers, at build time and in the browser.
- `folkAnimatedSvg` puts a whole animation loop in one self-contained SVG
  played by CSS keyframes: no JavaScript needed, 1–3 kB gzipped, and it holds
  its first frame under `prefers-reduced-motion`.
- `robofolks/dom`: `mountFolk`, `updateFolk`, `setFolkState`, `unmountFolk`
  and `onFolkTick`, sharing one clock that runs only while something is
  mounted.
- `robofolks/element`: the `<robo-folk>` custom element, with `motion="css"`
  (the animated SVG), `"clock"` (the shared clock) or `"none"`. Shadow DOM,
  labeled for assistive tech, safe to import while server rendering.
- `robofolks/react`: `<RoboFolk />`, which renders the SVG itself, so server
  rendering needs no hydration. React 18 and 19.
- `robofolks/png`: `folkPng`, `folkSheetPng`, `folkSheetLayout` and
  `encodePng` — a rasterizer and PNG encoder with no dependencies.
- `robofolks` on the command line: `svg`, `png`, `sheet` and `info`.
- TypeScript types for every entry point. No runtime dependencies.
