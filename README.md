# robofolks

[![test](https://github.com/kevingoenadibrata/robofolks/actions/workflows/test.yml/badge.svg)](https://github.com/kevingoenadibrata/robofolks/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/robofolks.svg)](https://www.npmjs.com/package/robofolks)

Seeded, animated pixel-robot avatars, in one dependency-free package.

**[Demo Page →](https://kevingoenadibrata.github.io/robofolks/)**

<p align="center">
  <img src="docs/robots.svg" alt="Five pixel robots: an orange walker working, a blue float hovering on its plume, a pink ball with a ! over its head, a lime walker dozing with z's, a cream tank walking" width="564" />
</p>

Any string — a username, an email, a project path — always produces the same
robot: paint, build (walker, tank, ball, float), head, eyes, mouth, antenna,
ears and chest panel, 1,317,120 combinations in all. They animate by
themselves: working, idle, needing you, six moods more, or walking in four
directions.

> **Coming from 1.x?** Every seed picks a new robot in 2.0. See
> [Upgrading](#upgrading-from-1x).

- **No dependencies**, about 37 kB packed.
- **Animated SVGs that need no JavaScript**, so they work in `<img>`, READMEs
  and docs. 1–4 kB gzipped.
- **A web component**, a React component, a DOM helper, PNGs, sprite sheets
  and a CLI — all on the same drawing code.
- **Quiet under `prefers-reduced-motion`**: robots hold still.
- **TypeScript types** for every entry point.

## States

<p align="center">
  <img src="docs/states.svg" alt="The same robot in all nine states, three to a row: working, needing attention, idle; celebrating, angry, confused; thinking, surprised, destroyed" width="336" />
</p>

Left to right, top to bottom:

| State | Shows |
| --- | --- |
| `active` | working |
| `needs` | needs you: yellow eyes, a `!`, hopping |
| `waiting` | idle, dozing (the default) |
| `celebrate` | done: happy eyes, hops and confetti |
| `angry` | red eyes, trembling, steam |
| `confused` | darting eyes and a `?` |
| `thinking` | looking up, a hand to its chin, `...` |
| `surprised` | a jump, then a stare |
| `destroyed` | crashed or failed for good: X eyes, a cracked screen, smoke |

## Parts

The seed picks one of each. Any of them can be set by hand instead; the
[robot builder](https://kevingoenadibrata.github.io/robofolks/builder.html)
lets you try them and copies out the code.

| Part | Options |
| --- | --- |
| `body` | `Orange`, `Pink`, `Blue`, `Cream`, `Red`, `Lime`, `Dark gray` |
| `build` | `walker`, `tank`, `ball`, `float` |
| `head` | `box`, `round`, `cone`, `taper` |
| `eyes` | `wide`, `dot`, `slant`, `visor` |
| `eyeColor` | `green`, `aqua`, `sand` |
| `mouth` | `line`, `zigzag`, `grin`, `none` |
| `antenna` | `mast`, `twin`, `dome`, `none`, `bulb`, `horns`, `bar` |
| `ears` | `bolt`, `fin`, `none`, `plug`, `floating` |
| `chest` | `lights`, `core`, `grille`, `none`, `stripe`, `zigzag`, `tuxedo` |

`eyeColor` is `eye-color` as an attribute of `<robo-folk>` and `--eye-color`
on the command line. Some states use their own eye colour: `needs` is always
yellow, `angry` red.

## Install

```sh
npm install robofolks
```

ES modules with TypeScript types. CommonJS can `require()` it too, on
Node 20.19+ or 22.12+.

## Use

Pure functions, anywhere (Node, workers, build time, the browser):

```js
import { folkTraits, folkSvg } from 'robofolks';

const svg = folkSvg(folkTraits('kevingo'), 'waiting', 0); // SVG string
```

An animated SVG file, no JavaScript needed to play it. Use it in `<img>`,
READMEs, docs, or write it to disk:

```js
import { writeFileSync } from 'node:fs';
import { folkAnimatedSvg } from 'robofolks';

writeFileSync('kevingo.svg', folkAnimatedSvg('kevingo', 'active'));
writeFileSync('kevingo-walk.svg', folkAnimatedSvg('kevingo', 'active', { view: 'left' }));
```

In React:

```jsx
import { RoboFolk } from 'robofolks/react';

<RoboFolk seed="kevingo" state="active" size={48} />
```

As an element, in plain HTML or any framework:

```html
<script type="module">
  import 'robofolks/element'; // registers <robo-folk>
</script>

<robo-folk seed="kevingo" state="active"></robo-folk>
```

Mounted by hand in a page and animating:

```js
import { mountFolk, setFolkState } from 'robofolks/dom';

const folk = mountFolk(document.getElementById('me'), 'kevingo', 'active');
setFolkState(folk, 'needs'); // any of the nine states
```

Without a bundler, point an import map at the two modules:

```html
<script type="importmap">
  { "imports": { "robofolks": "/robofolks/index.js", "robofolks/dom": "/robofolks/dom.js" } }
</script>
<script type="module">
  import { mountFolk } from 'robofolks/dom';
</script>
```

From the command line:

```sh
npx robofolks svg kevingo --state active -o kevingo.svg
npx robofolks sheet kevingo --scale 2 -o robot.png --meta robot.json
npx robofolks info kevingo
```

`sheet` writes a walk-cycle sprite sheet — a row per direction, a column per
frame — with `--meta` giving the frame layout for a game engine's atlas:

<p align="center">
  <img src="docs/sprite-sheet.png" alt="A 4 by 4 sprite sheet: front, back, left and right walk cycles" width="408" />
</p>

## API

### `robofolks`

- `folkTraits(seed, overrides?)`: the robot for `seed`. `overrides` like
  `{ body: 'Blue', build: 'tank', eyeColor: 'aqua' }` win over the seed's picks;
  unknown values are ignored.
- `folkSvg(traits, state, tick)`: one animation frame as an SVG string.
- `folkWalkSvg(traits, view, frame)`: one walk-cycle frame (`front` | `back` |
  `left` | `right`).
- `folkAnimatedSvg(seedOrTraits, state?, { view?, scale? })`: the whole
  animation loop as one self-contained SVG string, played by CSS keyframes.
  It holds its first frame under `prefers-reduced-motion`, and its class names
  are unique to the drawing, so several can sit inline in one page. About
  4–43 kB, or 1–4 kB gzipped; `celebrate` is the largest. `scale` is pixels
  per grid unit (default 4, so 144×176).
- `FOLK_LOOP_TICKS`: how many ticks each animation takes to loop.
- `paintFolkSheet(canvas, traits, scale?)`: a 4×4 walk-cycle sprite sheet on
  any canvas with a 2D context.
- `folkFrame`, `folkWalkFrame`, `folkColors`, `eachFolkRect`: the raw pixel grid,
  for drawing robots some other way. `folkColors(traits, state, frame)` takes
  the frame being drawn; move the drawing by the frame's `dx` and `dy`.
- `FOLK_PARTS`, `FOLK_PART_NAMES`, `FOLK_BODY_NAMES`, `FOLK_BODIES`, `FOLK_STATES`,
  `FOLK_VIEWS`: every option, for building an editor.
- `FOLK_TICK_MS`: how long one animation tick lasts.

### `robofolks/dom`

- `mountFolk(el, seedOrTraits, state?, { view? })`: draw into `el` and keep
  animating. Pass `view` to show a walk cycle instead of a state.
- `updateFolk(folk, { who?, state?, view? })`: change a mounted robot and redraw.
- `setFolkState(folk, state)`, `unmountFolk(folk)`
- `onFolkTick(fn)`: runs `fn(tick)` on the shared clock; returns an unsubscribe
  function.
- `currentFolkTick()`, `prefersReducedMotion()`

All robots share one clock. It runs only while something is mounted or
listening, drops robots whose element has left the page, and holds still under
`prefers-reduced-motion`.

### `robofolks/element`

Importing it registers `<robo-folk>`. In Node it imports without error and
registers nothing, so server rendering is safe.

| Attribute | Values |
| --- | --- |
| `seed` | any string |
| `state` | any of the nine [states](#states); default `waiting` |
| `view` | `front`, `back`, `left`, `right`: walk that way instead of showing a state |
| `motion` | `css` (default): the animated SVG, no timer. `clock`: the shared clock from `robofolks/dom`, in step with other clock robots, and state changes carry on mid-animation. `none`: the first frame. |
| `body`, `build`, `head`, `eyes`, `eye-color`, `mouth`, `antenna`, `ears`, `chest` | [parts](#parts) picked by hand |

- `seed`, `state`, `view` and `motion` are also properties; `traits` is the
  robot being shown.
- It's 72px wide at 36:44 by default. Size it with CSS `width`. The drawing
  sits in a shadow root, so page CSS can't reach inside it; style it through
  `::part(robot)`.
- The first frame draws immediately. The animated SVG is built when the
  browser is idle and cached (100 most recent), so a page of robots doesn't
  stall.
- It's an image to assistive tech, labeled "Robot avatar, working" and so on.
  Set `aria-label` to name it yourself.
- `defineRoboFolk(name)` registers it under another tag name too.

Frameworks:

- **React 19+:** use it like any element. To type it in TSX:

  ```ts
  import type { RoboFolkAttributes, RoboFolkElement } from 'robofolks/element';

  declare module 'react' {
    namespace JSX {
      interface IntrinsicElements {
        'robo-folk': RoboFolkAttributes & React.HTMLAttributes<RoboFolkElement>;
      }
    }
  }
  ```

- **Vue:** with templates, tell the compiler it's a custom element:
  `compilerOptions.isCustomElement: (tag) => tag === 'robo-folk'`.
- **Svelte 5:** works as is.

### `robofolks/react`

`<RoboFolk />` draws the SVG itself rather than wrapping the element, so
server rendering gives you the finished robot: no flicker, nothing to hydrate.
Works on React 18 and 19. React is an optional peer dependency.

| Prop | |
| --- | --- |
| `seed` | any string |
| `traits` | a robot to show instead of a seed's, from `folkTraits` |
| `state` | any of the nine [states](#states); default `waiting` |
| `view` | walk this way instead of showing a state |
| `motion` | `css` (default), `clock`, `none`, as for the element |
| `size` | CSS width; default 72 |

Anything else (`className`, `style`, `onClick`, `aria-label`, …) goes to the
wrapping `<span>`.

### `robofolks/png`

- `folkPng(seedOrTraits, state?, { view?, tick?, scale? })`: one frame as PNG
  bytes, transparent background.
- `folkSheetPng(seedOrTraits, { scale? })`: a 4×4 walk-cycle sprite sheet
  (a row per view, a column per frame).
- `folkSheetLayout(scale?)`: where each frame sits, for a game engine's atlas.
- `encodePng({ width, height, data })`: RGBA pixels to PNG bytes.

No dependencies: compression uses `CompressionStream`, so it runs in Node,
Deno, Bun, workers and browsers.

### Command line

```
robofolks svg   <seed> [options]   an animated SVG that plays itself
robofolks png   <seed> [options]   one frame as a PNG
robofolks sheet <seed> [options]   a 4x4 walk-cycle sprite sheet PNG
robofolks info  <seed> [--json]    which robot a seed picks
```

Options: `-o/--out`, `-s/--state`, `-v/--view`, `--scale`, `--tick`,
`--still`, `--meta`, and `--body`, `--build`, `--head`, `--eyes`,
`--eye-color`, `--mouth`, `--antenna`, `--ears`, `--chest` to pick
[parts](#parts) by hand. `robofolks --help` lists them with their
values. Without `--out`, text goes to stdout and images can be piped.

## Stability

A seed always gets the same robot within a major version.

- **Major:** a seed picks a different robot, or an existing robot looks
  different.
- **Minor:** new parts, states or functions that leave existing robots alone.
  New parts must not shift the seed's random draws: add new draws at the end
  of `seededTraits` in `src/core.js`, never in the middle.

The markup inside `folkAnimatedSvg` output can change in any release (to make
it smaller, say); what it shows can't.

## Upgrading from 1.x

- **Every seed gets a different robot.** 2.0 picks from longer lists of parts,
  so avatars don't carry over. If yours have to stay put, stay on 1.x
  (`npm install robofolks@1`, or `robofolks@1` in a CDN URL), or save each
  robot's traits from 1.x's `folkTraits` and pass those instead of the seed.
- **Traits have four more parts:** `head`, `eyes`, `eyeColor` and `mouth`.
  Missing parts get their first option, which is how 1.x drew them, so traits
  saved from 1.x still give the same robot.
- **Two things are redrawn:** the `dome` antenna, and `needs`, which now hops
  with a wind-up.
- **`folkColors(traits, state, frame)`** replaces
  `folkColors(traits, state, light, lit)`. Only matters if you draw the pixel
  grid yourself; so does the new `dx` on frames, and the new glyphs.
- **`FolkState` has six more members** in TypeScript, so an exhaustive `switch`
  over it needs more cases.

## Tests

```sh
npm test             # snapshots plus the package entry points
npm run test:update  # regenerate snapshots after an intended change
```

The snapshots pin two things (see `test/cases.js`):

- **seeds:** which robot each of 50 seeds picks. A failure here is a breaking
  change.
- **builds:** every combination of parts, hashed across a full cycle of every
  animation state and every walk direction. A failure here means a robot is
  drawn differently; check it's intended, then update.

`test/animated.test.js` checks that the animated SVG's keyframe plan shows
exactly what the frame-by-frame drawing shows at every tick of every loop, for
every build and chest.

Browser tests run in headless Chrome (set `CHROME_PATH` if it isn't found):

```sh
npm run test:browser                      # <robo-folk>, and animated SVGs played by the browser
npm run test:browser -- --reduced-motion  # the same with reduced motion forced on
```

## Contributing

Issues and pull requests are welcome.

```sh
npm install      # only dev dependencies: React, for its tests
npm test         # 661 tests, no browser needed
npm run images   # regenerate the README images in docs/
```

Two things to keep in mind:

- A seed must keep picking the same robot within a major version (see
  Stability above). `npm test` fails loudly if that changes.
- Every drawing change needs `npm run test:update`, and the diff should be
  checked before committing: it's the record of how the robots look.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

MIT © Kevin Goenadibrata
