/* robofolks: seeded pixel-robot avatars.

   This module is pure: seeds and traits in, frames and SVG strings out. It
   touches no globals, so it runs in Node, workers and at build time. Mounting
   robots into a page and animating them is in ./dom.js.

   Each agent gets a robot drawn on a 32x16 grid of "terminal pixels": one
   pixel is half a character cell, so it's twice as tall as it is wide, like
   block-character art in a terminal. The project path seeds its paint,
   body type, head, eyes and their colour, mouth, antenna, ears and chest
   panel.

   On the dashboard a robot faces you and its state picks the animation:
     working   -- walks in place with arms swinging (a tank rolls its treads
                  and snaps its claws, a ball slides its markings along, a
                  float bobs on its plume), looks around, talks, chest lights
                  chasing, antenna blinking
     idle      -- eyes shut, slow breathing, z's drifting up
     needs you -- big yellow eyes and a blinking "!", hopping with a wind-up
   and six more: celebrate, angry, confused, thinking, surprised, destroyed.

   Sprites: every robot can also be drawn facing front, back, left or right,
   in a 4-frame walk cycle (folkWalkFrame), and painted onto a canvas for a
   sprite sheet (paintFolkSheet).

   Animations advance one tick every FOLK_TICK_MS. */
export const FOLK_TICK_MS = 160;
export const FOLK_W = 32;
export const FOLK_H = 16;
// [highlight, base, shade] -- lit from the top left.
export const FOLK_BODIES = [
  ['#ffa95e', '#fe8019', '#af3a03'], ['#e9b0c0', '#d3869b', '#8f3f71'],
  ['#a9c6ba', '#83a598', '#076678'], ['#fbf1c7', '#d5c4a1', '#7c6f64'],
  ['#ff8474', '#fb4934', '#9d0006'], ['#dcde5c', '#b8bb26', '#79740e'],
  ['#928374', '#7c6f64', '#504945'],
];
export const FOLK_BODY_NAMES = ['Orange', 'Pink', 'Blue', 'Cream', 'Red', 'Lime', 'Dark gray'];
// Every part a robot can be built from; the seed picks one of each. A traits
// object missing a part gets the first option.
export const FOLK_PARTS = {
  build: ['walker', 'tank', 'ball', 'float'],
  head: ['box', 'round', 'cone', 'taper'],
  eyes: ['wide', 'dot', 'slant', 'visor'],
  eyeColor: ['green', 'aqua', 'sand'],
  mouth: ['line', 'zigzag', 'grin', 'none'],
  antenna: ['mast', 'twin', 'dome', 'none', 'bulb', 'horns', 'bar'],
  ears: ['bolt', 'fin', 'none', 'plug', 'floating'],
  chest: ['lights', 'core', 'grille', 'none', 'stripe', 'zigzag', 'tuxedo'],
};
// What to call each part option in the UI.
export const FOLK_PART_NAMES = {
  build: { walker: 'Walker', tank: 'Tank', ball: 'Ball', float: 'Float' },
  head: { box: 'Box', round: 'Round', cone: 'Cone', taper: 'Taper' },
  eyes: { wide: 'Wide', dot: 'Dots', slant: 'Slanted', visor: 'Visor' },
  eyeColor: { green: 'Green', aqua: 'Aqua', sand: 'Sand' },
  mouth: { line: 'Line', zigzag: 'Zigzag', grin: 'Grin', none: 'No mouth' },
  antenna: {
    mast: 'Mast', twin: 'Twin stalks', dome: 'Dome light', none: 'No antenna',
    bulb: 'Bulb', horns: 'Horns', bar: 'Light bar',
  },
  ears: { bolt: 'Bolt lights', fin: 'Fins', none: 'No ears', plug: 'Plugs', floating: 'Floating pods' },
  chest: {
    lights: 'Three lights', core: 'Single light', grille: 'Grille', none: 'Plain',
    stripe: 'Stripe', zigzag: 'Zigzag', tuxedo: 'Tuxedo',
  },
};
export const FOLK_VIEWS = ['front', 'back', 'left', 'right'];
export const FOLK_STATES = ['active', 'needs', 'waiting', 'celebrate', 'angry', 'confused', 'thinking', 'surprised', 'destroyed'];
// Pixel glyphs that float beside a robot, drawn in the same tall pixels as the
// robot and snapped to its grid ('#' = pixel).
const FOLK_GLYPHS = {
  '!': ['##', '##', '##', '..', '##'],
  z: ['####', '..#.', '.#..', '####'],
  Z: ['#####', '..##.', '.##..', '#####'],
  '?': ['###.', '...#', '.##.', '....', '.#..'],
  vein: ['.#.#.', '##.##', '.....', '##.##', '.#.#.'], // four brackets, corners in: the cartoon anger mark
  dot: ['##'],
  burstL: ['#.', '.#'], burstR: ['.#', '#.'], // shock lines off the top corners
  puff: ['##'],
  cloud: ['.##.', '####', '.##.'],
  spark: ['#.#', '.#.', '#.#'],
  bit: ['#'], bitw: ['##'], // confetti, tumbling between a tall and a wide pixel
};
export const FOLK_WALK_FRAMES = 4;
const LIGHT = { active: '#8ec07c', needs: '#fabd2f', waiting: '#665c54' };
const LIGHT_OFF = '#3c3836';
const DIM = '#504945';
const EYE_COLORS = { green: '#8ec07c', aqua: '#83a598', sand: '#d5c4a1' };
const RED = '#fb4934', PURPLE = '#d3869b', AQUA = '#83a598', SPARK = '#fabd2f';
const SMOKE = '#a89984', STEAM = '#ebdbb2';
const CONFETTI = ['#8ec07c', '#fabd2f', '#fe8019', '#d3869b', '#83a598', '#fb4934'];

function seededRandom(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The robot for `seed` (a project path). `overrides` holds any parts picked
 *  by hand -- { body: 'Blue', build: 'tank', ... } -- which win over the
 *  seed's picks; values it doesn't recognize are ignored. */
export function folkTraits(seed, overrides = null) {
  const traits = seededTraits(seed);
  if (!overrides) return traits;
  const paint = FOLK_BODY_NAMES.indexOf(overrides.body);
  if (paint >= 0) traits.body = FOLK_BODIES[paint];
  for (const part of Object.keys(FOLK_PARTS)) {
    if (FOLK_PARTS[part].includes(overrides[part])) traits[part] = overrides[part];
  }
  return traits;
}

function seededTraits(seed) {
  const r = seededRandom(String(seed));
  const pick = (list) => list[Math.floor(r() * list.length)];
  const body = pick(FOLK_BODIES);
  const parts = {};
  for (const [part, options] of Object.entries(FOLK_PARTS)) parts[part] = pick(options);
  const phase = Math.floor(r() * 40); // so a row of folks doesn't move in lockstep
  return { body, ...parts, phase };
}

/** Traits with any missing part filled in with its first option. */
function complete(traits) {
  const out = { phase: 0, ...traits };
  for (const [part, options] of Object.entries(FOLK_PARTS)) if (!options.includes(out[part])) out[part] = options[0];
  return out;
}

/* Grid chars:
 *  h/#/d  body highlight, base, shade     v visor   g visor glare
 *  e eye  w eye glint  l shut eyelid  m mouth  a antenna/ear light
 *  1 2 3  chest lights   k tread   n tread gap / ball seam   o wheel hub
 *  c crack
 * and the half-height pixels in FOLK_HALVES. */

// Half-height pixels: [char whose colour fills the half, which half (0 top,
// 1 bottom), char whose colour fills the other half or none]. They round off
// corners on a grid whose cells are twice as tall as they are wide. On the
// body or the screen the other half can't be left empty -- it would punch a
// hole -- so it takes the body or visor colour.
const FOLK_HALVES = {
  T: ['m', 0, 'v'], U: ['m', 1, 'v'], // mouth
  A: ['a', 1], B: ['a', 0], // the light, with nothing behind it
  P: ['d', 0, '#'], Q: ['d', 1, '#'], // zigzag chest
  R: ['h', 0, 'd'], // tuxedo: shirt above the lapel line
  E: ['e', 1, 'v'], F: ['e', 0, 'v'], W: ['w', 0, 'v'], // eyes, low and high
};

// Head outlines, rows 2-9 as [from, to]. The screen is inset 2 from the
// outline and clamped to x 9-22, so it follows a tapering head.
const HEADS = {
  box: [[8, 23], [7, 24], [7, 24], [7, 24], [7, 24], [7, 24], [7, 24], [8, 23]],
  round: [[10, 21], [8, 23], [7, 24], [7, 24], [7, 24], [7, 24], [8, 23], [10, 21]],
  cone: [[13, 18], [10, 21], [8, 23], [7, 24], [7, 24], [7, 24], [7, 24], [7, 24]],
  taper: [[5, 26], [6, 25], [7, 24], [7, 24], [8, 23], [9, 22], [10, 21], [12, 19]],
};
// From the side a head is two thirds as wide, centred, and never under 2.
const sideSpan = ([x0, x1]) => {
  const w = Math.max(2, 2 * Math.round((x1 - x0 + 1) / 3));
  return [16 - w / 2, 15 + w / 2];
};

// Eye shapes: the left eye's cells (mirrored for the right one, unless it's a
// single visor), open, tall for `needs`, the glint on the top row, and the
// slit it shuts to.
const range = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [y, x0 + i]);
const EYES = {
  wide: { open: [...range(4, 11, 13), ...range(5, 11, 13)], needs: [...range(4, 11, 13), ...range(5, 11, 13), ...range(6, 11, 13)], glint: [4, 11], shut: range(5, 11, 13) },
  dot: { open: range(5, 11, 12), needs: [...range(4, 11, 12), ...range(5, 11, 12)], glint: null, shut: range(5, 11, 12) },
  slant: { open: [...range(4, 12, 13), ...range(5, 11, 13)], needs: [...range(4, 12, 13), ...range(5, 11, 13), ...range(6, 11, 13)], glint: [4, 12], shut: range(5, 11, 13) },
  visor: { single: true, open: range(5, 11, 20), needs: [...range(4, 11, 20), ...range(5, 11, 20)], glint: [5, 12], shut: range(5, 11, 20) },
};
const mirror = (x) => FOLK_W - 1 - x;
const cells = (y, x0, x1, c) => range(y, x0, x1).map(([yy, x]) => [yy, x, c]);
const pair = (list) => [...list, ...list.map(([y, x, c]) => [y, mirror(x), c])];

/** An eye shape's cells, both eyes placed: open, needs (tall) or shut. */
function eyeCells(shape, mode) {
  const e = EYES[shape];
  const both = (list) => (e.single ? list : pair(list));
  if (mode === 'shut') return both(e.shut.map(([y, x]) => [y, x, 'l']));
  const out = both(e[mode].map(([y, x]) => [y, x, 'e']));
  if (e.glint) {
    // Lit from the top left: the glint sits on each eye's left edge.
    const [gy, gx] = e.glint;
    out.push([gy, gx, 'w']);
    if (!e.single) out.push([gy, mirror(Math.max(...e.open.filter(([y]) => y === gy).map(([, x]) => x))), 'w']);
  }
  return out;
}

// Mouths, on row 7 in half-height pixels so they stay clear of the eyes.
// `open` is the talking beat.
const MOUTHS = {
  line: (open) => cells(7, open ? 14 : 15, open ? 17 : 16, 'm'),
  zigzag: (open) => range(7, 12, 19).map(([y, x]) => [y, x, (x + (open ? 0 : 1)) % 2 ? 'U' : 'T']),
  grin: (open) => (open ? [[7, 13, 'T'], ...cells(7, 14, 17, 'm'), [7, 18, 'T']] : [[7, 14, 'T'], ...cells(7, 15, 16, 'm'), [7, 17, 'T']]),
  none: () => [],
};

/** A blank grid plus drawing helpers for every body part, from any side.
 *  "side" pieces are drawn facing right; a left view mirrors the whole grid. */
function folkPieces(traits) {
  const g = Array.from({ length: FOLK_H }, () => Array(FOLK_W).fill('.'));
  const set = (y, x, c) => { if (y >= 0 && y < FOLK_H && x >= 0 && x < FOLK_W) g[y][x] = c; };
  const row = (y, x0, x1, c) => { for (let x = x0; x <= x1; x++) set(y, x, c); };
  const both = (y, x, c) => { set(y, x, c); set(y, mirror(x), c); };
  const { build } = traits;
  const tank = build === 'tank';
  const ballBody = build === 'ball';
  const floatBody = build === 'float';
  const spans = HEADS[traits.head];
  const span = (y) => spans[y - 2];
  const screen = (y) => { const [x0, x1] = span(y); return [Math.max(x0 + 2, 9), Math.min(x1 - 2, 22)]; };
  const onScreen = (y, x) => y >= 4 && y <= 7 && x >= screen(y)[0] && x <= screen(y)[1];

  // ---------- head ----------
  // Highlight on the top and left edges, shade on the right and bottom. Front:
  // a dark screen for a face. Back: a vent plate. Side: a narrower head with
  // the screen wrapping round the front edge.
  const outline = (rows) => rows.forEach(([x0, x1], i) => {
    const y = i + 2;
    if (y === 2) return row(y, x0, x1, 'h');
    if (y === 9) return row(y, x0, x1, 'd');
    set(y, x0, 'h'); row(y, x0 + 1, x1, '#');
    if (y !== 3) set(y, x1, 'd'); // row 3's top-right corner catches the light
  });
  const head = (view) => {
    if (view === 'side') {
      const sides = spans.map(sideSpan);
      outline(sides);
      for (let y = 4; y <= 7; y++) {
        const x1 = sides[y - 2][1];
        const x0 = Math.max(x1 - 4, sides[y - 2][0] + 2);
        row(y, x0, x1 - 1, 'v');
        if (y === 4 || y === 7) set(y, x0, '#');
      }
      set(4, sides[2][1] - 3, 'g');
      sideEars();
      sideAntenna(sides[0]);
      return;
    }
    outline(spans);
    for (let y = 4; y <= 7; y++) {
      const [a, b] = screen(y);
      if (view === 'back') {
        if (y === 4 || y === 7) { set(y, a + 1, 'd'); set(y, b - 1, 'd'); } // screws
        if (y === 5 || y === 6) for (let x = 12; x <= 19; x += 2) set(y, x, 'd'); // vent
        continue;
      }
      row(y, a, b, 'v');
      if (y === 4 || y === 7) { set(y, a, '#'); set(y, b, '#'); }
    }
    if (view !== 'back') { set(4, 10, 'g'); set(4, 11, 'g'); }
    ears();
    antenna(spans[0]);
  };

  // Ears sit k columns outboard of the head's outline at their row, so they
  // step in with a narrow jaw instead of floating. They only take empty
  // cells; arms are drawn after, so a raised one covers the ear it overlaps.
  const ears = () => {
    const put = (y, k, c) => {
      const [x0, x1] = span(y);
      for (const x of [x0 - k, x1 + k]) if (g[y][x] === '.') set(y, x, c);
    };
    const EARS = {
      bolt: () => { for (const y of [5, 6]) { put(y, 1, 'd'); put(y, 2, 'a'); } },
      fin: () => { for (let y = 4; y <= 7; y++) put(y, 1, 'd'); for (const y of [5, 6]) put(y, 2, 'd'); },
      none: () => {},
      // a T on its side: a short stem off the head, a flange standing on its end
      plug: () => { for (const y of [5, 6]) { put(y, 1, '#'); put(y, 2, '#'); } for (let y = 4; y <= 7; y++) put(y, 3, 'd'); },
      // a half-circle of light that never touches the head: k 1 is left empty
      floating: () => { for (let y = 4; y <= 7; y++) put(y, 2, 'a'); put(4, 3, 'A'); put(5, 3, 'a'); put(6, 3, 'a'); put(7, 3, 'B'); },
    };
    EARS[traits.ears]();
  };
  // From the side an ear is seen face on, on the side of the head.
  const sideEars = () => {
    const e = traits.ears;
    if (e === 'bolt') for (const y of [5, 6]) { set(y, 13, 'd'); set(y, 14, 'a'); set(y, 15, 'd'); }
    if (e === 'fin') { for (let y = 4; y <= 7; y++) row(y, 13, 14, 'd'); set(5, 12, 'd'); set(6, 12, 'd'); }
    if (e === 'plug') { row(4, 13, 14, 'd'); row(5, 13, 14, '#'); row(6, 13, 14, '#'); row(7, 13, 14, 'd'); }
    if (e === 'floating') { row(4, 13, 14, 'A'); row(5, 13, 14, 'a'); row(6, 13, 14, 'a'); row(7, 13, 14, 'B'); }
  };

  // Antenna, rows 0-1. `dome`, `horns` and `bar` follow the crown so they stay
  // seated on a narrow head; the rest stay centred.
  const antenna = ([x0, x1]) => {
    const a = traits.antenna;
    if (a === 'mast') { row(0, 15, 16, 'a'); row(1, 15, 16, '#'); }
    if (a === 'twin') { both(0, 10, 'a'); both(1, 10, '#'); }
    if (a === 'dome') row(1, Math.max(14, x0 + 1), Math.min(17, x1 - 1), 'a');
    if (a === 'bulb') { row(0, 14, 17, 'a'); row(1, 15, 16, '#'); }
    // a small triangle on each outer corner of the crown, tip outboard
    if (a === 'horns') { set(0, x0, 'd'); set(0, x1, 'd'); row(1, x0, x0 + 1, 'd'); row(1, x1 - 1, x1, 'd'); }
    // one light the width of the crown, never narrower than x 10-21 (or it
    // would be a second dome); its end cells are half height, so the ends
    // curve down onto the head
    if (a === 'bar') {
      const from = Math.min(x0, 10), to = Math.max(x1, 21);
      row(1, from, to, 'a'); set(1, from, 'A'); set(1, to, 'A');
    }
  };
  const sideAntenna = ([x0, x1]) => {
    const a = traits.antenna;
    if (a === 'mast' || a === 'twin') { set(0, 15, 'a'); set(1, 15, '#'); if (a === 'mast') { set(0, 16, 'a'); set(1, 16, '#'); } }
    if (a === 'dome') row(1, Math.max(14, x0 + 1), Math.min(17, x1 - 1), 'a');
    if (a === 'bulb') { row(0, 14, 17, 'a'); row(1, 15, 16, '#'); }
    if (a === 'horns') { set(0, 15, 'd'); row(1, 15, 16, 'd'); } // the near horn hides the far one
    if (a === 'bar') {
      const from = Math.min(x0, 12), to = Math.max(x1, 19);
      row(1, from, to, 'a'); set(1, from, 'A'); set(1, to, 'A');
    }
  };

  // ---------- face ----------
  // [row, column, char] cells, shifted `look` columns; only what lands on the
  // screen is drawn.
  const face = (list, look = 0) => {
    for (const [y, x, c] of list) if (onScreen(y, x + look)) set(y, x + look, c);
  };
  // From the side only the near eye shows, at the front of the screen: the
  // left eye's two leftmost columns, or the visor's end.
  const sideEye = () => {
    const e = EYES[traits.eyes];
    const end = Math.min(sideSpan(span(4))[1], sideSpan(span(5))[1]) - 1; // the screen's front edge
    if (e.single) { row(5, end - 3, end, 'e'); set(5, end - 2, 'w'); return; }
    const from = Math.min(...e.open.map(([, x]) => x));
    const shift = end - 1 - from;
    const near = e.open.filter(([, x]) => x <= from + 1);
    for (const [y, x] of near) set(y, x + shift, 'e');
    if (e.glint) {
      const top = Math.min(...near.map(([y]) => y));
      set(top, Math.min(...near.filter(([y]) => y === top).map(([, x]) => x)) + shift, 'w');
    }
  };

  // ---------- chest ----------
  // One panel table for every build: row 12, x 12-19, the walker's and tank's
  // chest and the float pod's last row. `[x0, x1]` is the body's whole row 12,
  // outline included, for the bands that wrap round it.
  const TUX = ['PRhhhhRP', '##PRRP##'];
  const chestPanel = ([x0, x1]) => {
    const c = traits.chest;
    if (c === 'lights') { row(12, 12, 19, 'v'); set(12, 13, '1'); row(12, 15, 16, '2'); set(12, 18, '3'); }
    if (c === 'core') { row(12, 14, 17, 'v'); row(12, 15, 16, '2'); }
    if (c === 'grille') for (let x = 12; x <= 19; x++) set(12, x, x % 2 ? 'd' : 'v');
    if (c === 'stripe') row(12, x0, x1, 'h');
    if (c === 'zigzag') for (let x = x0; x <= x1; x++) set(12, x, Math.floor(x / 2) % 2 ? 'Q' : 'P');
    // a V-neck over rows 11-12: shade lapels, a highlight shirt front between
    // them, and the body as the jacket
    if (c === 'tuxedo') TUX.forEach((line, i) => [...line].forEach((ch, dx) => set(11 + i, 12 + dx, ch)));
  };
  // The back has a battery pack; a stripe or zigzag runs round under it.
  const backPanel = (bodySpan) => {
    if (traits.chest === 'stripe' || traits.chest === 'zigzag') chestPanel(bodySpan);
    row(12, 13, 18, 'd');
  };
  // From the side, the edge of the panel.
  const sidePanel = ([x0, x1]) => {
    const c = traits.chest;
    if (c === 'lights' || c === 'core' || c === 'grille') set(12, x1, 'v');
    if (c === 'stripe' || c === 'zigzag') chestPanel([x0, x1]);
    if (c === 'tuxedo') { set(11, x1, 'h'); set(12, x1, 'h'); }
  };

  // ---------- torso ----------
  // A walker is slim and hangs from a neck; a tank is broad and its body runs
  // straight up into the head. A float is a pod flush to the head over a
  // skirt and a plume. A ball has no torso -- see ball() below.
  const torso = (view) => {
    if (ballBody) return;
    if (floatBody) {
      const [p0, p1] = view === 'side' ? [12, 19] : [11, 20];
      for (let y = 10; y <= 12; y++) { set(y, p0, 'h'); row(y, p0 + 1, p1 - 1, '#'); set(y, p1, 'd'); }
      if (view === 'side') { row(13, 14, 17, 'd'); sidePanel([p0, p1]); return; }
      if (view === 'back') backPanel([p0, p1]);
      else chestPanel([p0, p1]);
      row(13, 13, 18, 'd'); // skirt
      return;
    }
    if (view === 'side') {
      const [t0, t1] = tank ? [10, 21] : [11, 20];
      if (tank) { set(10, t0, 'h'); row(10, t0 + 1, t1, '#'); }
      else row(10, 14, 17, 'd');
      set(11, t0, 'h'); row(11, t0 + 1, t1, '#');
      set(12, t0, 'h'); row(12, t0 + 1, t1 - 1, '#'); set(12, t1, 'd');
      row(13, t0, t1, 'd');
      sidePanel([t0, t1]);
      return;
    }
    const [t0, t1] = tank ? [7, 24] : [9, 22];
    if (tank) { set(10, t0, 'h'); row(10, t0 + 1, t1, '#'); }
    else row(10, 13, 18, 'd');
    set(11, t0, 'h'); row(11, t0 + 1, t1, '#');
    set(12, t0, 'h'); row(12, t0 + 1, t1 - 1, '#'); set(12, t1, 'd');
    row(13, t0, t1, 'd');
    if (view === 'back') backPanel([t0, t1]);
    else chestPanel([t0, t1]);
  };

  // ---------- walker limbs ----------
  // Front/back: drawn for the left side and mirrored for the right. `chin` is
  // a hand up under the jaw, `gone` the arm lying on the ground.
  const WALKER_ARMS = {
    down: [[11, 7, '#'], [12, 7, '#'], [13, 7, 'd'], [14, 6, 'd'], [14, 7, 'd']],
    swing: [[11, 7, '#'], [12, 7, '#'], [13, 6, 'd'], [13, 5, 'd']],
    'up-out': [[11, 7, '#'], [10, 6, '#'], [9, 5, '#'], [8, 4, '#'], [7, 3, 'd'], [7, 4, 'd']],
    'up-in': [[11, 7, '#'], [10, 6, '#'], [9, 5, '#'], [8, 5, '#'], [7, 5, 'd'], [7, 6, 'd']],
    chin: [[11, 7, '#'], [10, 7, '#'], [9, 7, 'h'], [9, 8, 'h']],
  };
  const walkerArm = (side, pose) => {
    const S = (y, x, c) => set(y, side < 0 ? x : mirror(x), c);
    if (pose === 'gone') { S(15, 3, 'd'); S(15, 4, '#'); S(15, 5, '#'); S(15, 6, 'd'); return; }
    S(11, 8, '#');
    for (const [y, x, c] of WALKER_ARMS[pose]) S(y, x, c);
  };
  const walkerLeg = (side, lifted) => {
    const S = (y, x, c) => set(y, side < 0 ? x : mirror(x), c);
    if (lifted) { S(14, 11, '#'); S(14, 12, '#'); S(14, 13, '#'); return; }
    S(14, 12, 'd'); S(14, 13, 'd'); S(15, 11, '#'); S(15, 12, '#'); S(15, 13, '#');
  };
  // Side: the far leg is drawn in shade behind the near one, and the near arm
  // swings against the near leg, clear of the body so it reads.
  // stride: -1 near leg back, 0 passing, 1 near leg forward.
  const sideWalkerLimbs = (stride) => {
    const leg = (at, near) => {
      const x = { back: 12, mid: 15, front: 18 }[at];
      const c = near ? '#' : 'd';
      set(14, x, c); set(14, x + 1, c);
      row(15, x, x + 2, c);
    };
    if (stride === 0) leg('mid', true);
    else {
      leg(stride > 0 ? 'back' : 'front', false);
      leg(stride > 0 ? 'front' : 'back', true);
    }
    set(11, 15, 'd'); // shoulder
    if (stride === 0) { set(12, 15, 'd'); set(13, 15, 'h'); } // hanging straight down
    else if (stride > 0) { set(12, 10, 'd'); set(13, 9, 'h'); } // swung back
    else { set(12, 21, 'd'); set(13, 22, 'h'); } // swung forward
  };

  // ---------- tank limbs ----------
  // Front/back: stubby arms ending in pincer claws, and a tread instead of
  // legs. An arm is [up, open], or 'gone' (the claw lying past the tread).
  const tankArm = (side, pose) => {
    const S = (y, x, c) => set(y, side < 0 ? x : mirror(x), c);
    if (pose === 'gone') { S(15, 0, 'h'); S(15, 1, 'd'); S(15, 2, '#'); S(15, 3, '#'); return; }
    const [up, open] = pose;
    const claw = (y) => { S(y, 3, 'd'); S(y, 5, 'd'); if (!open) S(y, 4, 'd'); S(y + 1, 3, 'h'); S(y + 1, 5, 'h'); };
    S(11, 6, '#');
    if (up) { S(10, 5, '#'); S(9, 4, '#'); S(8, 4, '#'); claw(6); }
    else { S(11, 5, '#'); S(11, 4, '#'); claw(12); }
  };
  const tread = (roll, every = 3) => {
    row(14, 6, 25, 'k');
    for (const x of [8, 12, 19, 23]) set(14, x, 'o'); // wheel hubs
    row(15, 5, 26, 'k');
    for (let x = 5; x <= 26; x++) if ((x + roll) % every === 0) set(15, x, 'n'); // gaps between tread plates
  };
  // Side: one arm reaching forward with its claw, and the long side of the
  // tread, whose underside runs backward as the tank drives forward.
  const sideTankLimbs = (roll, open) => {
    row(14, 9, 22, 'k');
    for (const x of [10, 13, 16, 19, 22]) set(14, x, 'o');
    row(15, 8, 23, 'k');
    for (let x = 8; x <= 23; x++) if ((x + roll) % 4 === 0) set(15, x, 'n');
    row(11, 16, 22, 'd'); // arm
    set(10, 23, 'd'); set(12, 23, 'd'); set(10, 24, 'h'); set(12, 24, 'h');
    if (!open) set(11, 24, 'd');
  };

  // ---------- float limbs ----------
  // Short arms off the pod, no legs, and a plume of the antenna's light under
  // the skirt: wide at the top, narrowing to a point, flickering a column.
  const floatArm = (side, pose) => {
    const S = (y, x, c) => set(y, side < 0 ? x : mirror(x), c);
    if (pose === 'down') { S(11, 10, '#'); S(12, 10, '#'); S(13, 10, 'd'); }
    if (pose === 'out') { S(11, 10, '#'); S(12, 9, '#'); S(13, 8, 'd'); S(13, 9, 'd'); }
    if (pose === 'up') { S(11, 10, '#'); S(10, 9, '#'); S(9, 9, '#'); S(8, 9, 'd'); }
    if (pose === 'tuck') { S(11, 10, '#'); S(12, 10, 'd'); }
    if (pose === 'gone') { S(15, 8, '#'); S(15, 7, '#'); S(15, 6, 'd'); } // lying on the ground below
  };
  // plume: 'off', 'wide', or a flicker step
  const plume = (p) => {
    if (p === 'off') return;
    const wide = p === 'wide' ? 1 : 0;
    const w = wide || p % 2;
    row(14, 14 - w, 17 + w, 'a');
    row(15, 15 - wide, 16 + wide, 'a');
  };
  // Side: one arm trailing back as it drifts forward, then hanging, and the
  // plume trailing a column behind.
  const sideFloatLimbs = (f) => {
    set(11, 15, 'd');
    if (f % 2 === 0) { set(12, 14, 'd'); set(13, 13, 'h'); } else { set(12, 15, 'd'); set(13, 15, 'h'); }
    const w = f % 2;
    row(14, 14 - w, 17 + w, 'a');
    row(15, 14, 15, 'a');
  };

  // ---------- ball ----------
  // A big sphere with the head sitting in front of its top half, like BB-8.
  // It's 22 across by 11 down (pixels are twice as tall as wide, so it's
  // round); above row 10 it only fills cells the head and ears leave empty, so
  // its rim peeks out either side of the head. The shading stays put because
  // the light doesn't move; the chest part becomes markings round its waist
  // -- ring panels with one light, strips of three lights, grille slits, a
  // stripe or a wave -- that slide sideways while it's moving.
  const BALL = { 5: [11, 20], 6: [8, 23], 7: [7, 24], 8: [6, 25], 9: [5, 26], 10: [5, 26],
    11: [5, 26], 12: [6, 25], 13: [7, 24], 14: [8, 23], 15: [11, 20] }; // row: [from, to]
  const BALL_CENTER = { x: 15.5, y: 10 };
  const onBall = (y, x) => { const s = BALL[y]; return y >= 11 && s && x >= s[0] && x <= s[1]; };
  const sphere = (seam) => {
    for (const [y, [x0, x1]] of Object.entries(BALL)) {
      for (let x = x0; x <= x1; x++) if (y >= 10 || g[y][x] === '.') set(+y, x, '#');
    }
    const shade = (y, x, c) => { if (y >= 10 || g[y][x] === '#') set(y, x, c); };
    shade(8, 6, 'h'); shade(9, 5, 'h'); shade(9, 6, 'h'); set(10, 5, 'h'); set(11, 5, 'h');
    shade(9, 26, 'd'); set(11, 26, 'd'); set(12, 25, 'd'); row(13, 23, 24, 'd'); row(14, 20, 23, 'd'); row(15, 15, 20, 'd');
    row(10, seam[0], seam[1], 'n'); // where the head sits on the ball
  };
  const MARKING = { core: ['ddddd', 'd222d', 'ddddd'], lights: ['d1d2d3d'] };
  const stamp = (rows, cx, top = Math.round(12 - (rows.length - 1) / 2)) => {
    rows.forEach((line, i) => {
      const left = Math.round(cx - (line.length - 1) / 2);
      [...line].forEach((c, dx) => { if (onBall(top + i, left + dx)) set(top + i, left + dx, c); });
    });
  };
  // Markings slide sideways across the waist: step `n` moves ring panels and
  // light strips `stride` columns (one every 12) and grille slits and the
  // wave one column (one every 4), so the patterns come back round in step
  // with each other. The tuxedo is a shirt front, not a marking: it stays
  // centred, facing you, and only from the front.
  const ballSlide = (n, seam = spans[7], stride = 1, view = 'front') => {
    sphere(seam);
    const mod = (a, m) => ((a % m) + m) % m;
    const [x0, x1] = BALL[12];
    const c = traits.chest;
    if (c === 'stripe') return row(12, x0, x1, 'h');
    if (c === 'zigzag') { for (let x = x0; x <= x1; x++) set(12, x, mod(Math.floor((x - n) / 2), 2) ? 'Q' : 'P'); return; }
    if (c === 'grille') { for (let x = x0 + 1; x < x1; x++) if (mod(x - n, 4) === 0) set(12, x, 'd'); return; }
    if (c === 'tuxedo') { if (view === 'front') stamp(TUX, 15.5, 11); return; }
    if (!MARKING[c]) return;
    const first = BALL_CENTER.x + mod(n * stride, 12) - 24;
    for (let cx = first; cx <= FOLK_W + 6; cx += 12) stamp(MARKING[c], cx);
  };

  return {
    g, set, row, tank, ballBody, floatBody, spans,
    head, face, sideEye, torso,
    walkerArm, walkerLeg, sideWalkerLimbs,
    tankArm, tread, sideTankLimbs,
    floatArm, plume, sideFloatLimbs,
    ballSlide,
  };
}

/* ---------- dashboard states ----------
   A state is, per tick: a pose for each build (the ball has no arms, so each
   state also says what it does instead), the eyes and mouth, the lights, and
   any glyphs. Every one reads on every build, with every eye shape, and by
   more than colour.

   Each entry takes (t, traits) and returns:
     walker: { arms: [left, right], legs: [lifted, lifted] }
     tank:   { arms: [left, right], roll, dy? }   an arm is [up, open] or 'gone'
     ball:   { slide, dy? }
     float:  { arms: [left, right], plume?, dy }
     dy, dx  the whole robot's offset, unless the build sets its own dy
     face    eye cells; look shifts them; mouth cells
     light   antenna and ear colour; chest: { lit, on }; eye: colour override
     glyphs, squash (a row lower above the feet), broken */

const BOB = [0, -1, -2, -1]; // a float is always airborne

/* A hop with a wind-up, shared by `needs` and `celebrate`: rest, crouch,
   take-off, two ticks in the air, falling, a squashed landing, rest. The
   crouch and the landing squash the robot a row. `arms` is generic and each
   build maps it to its own pose. */
const HOP = [
  { dy: 0, arms: 'down' },
  { dy: 0, arms: 'back', squash: true },
  { dy: -3, arms: 'up' },
  { dy: -6, arms: 'up', tuck: true },
  { dy: -7, arms: 'up', tuck: true },
  { dy: -4, arms: 'up' },
  { dy: 0, arms: 'out', squash: true },
  { dy: 0, arms: 'down' },
];
const HOP_ARMS = {
  walker: { down: 'down', back: 'swing', up: 'up-out', out: 'swing' },
  tank: { down: [false, false], back: [false, true], up: [true, true], out: [false, true] },
  float: { down: 'down', back: 'tuck', up: 'up', out: 'out' },
};
const hopPose = (p, extra) => ({
  dy: p.dy, squash: p.squash, ...extra,
  walker: { arms: [HOP_ARMS.walker[p.arms], HOP_ARMS.walker[p.arms]], legs: [!!p.tuck, !!p.tuck] },
  tank: { arms: [HOP_ARMS.tank[p.arms], HOP_ARMS.tank[p.arms]], roll: 0 },
  ball: { slide: 0 },
  float: { arms: [HOP_ARMS.float[p.arms], HOP_ARMS.float[p.arms]], plume: p.dy < 0 && p.dy > -5 ? 'wide' : p.squash ? 'off' : undefined, dy: p.dy },
});

// Confetti: a burst of single pixels from above the crown at tick `t0`,
// thrown mostly outward (the frame ends five rows above the antenna) and
// falling back past the robot. Hidden for two ticks, so it doesn't clump on
// the head, and gone by 12.
const confetti = (t, t0, seed) => {
  const k = t - t0;
  if (k < 2 || k > 12) return [];
  return Array.from({ length: 12 }, (_, i) => {
    const vx = (i - 5.5) * 0.5, vy = -0.3 - ((i + seed) % 3) * 0.3;
    const col = Math.round(15.5 + vx * k), row = Math.round(-3 + vy * k + 0.18 * k * k);
    return { ch: (i + k) % 2 ? 'bit' : 'bitw', col, row, color: CONFETTI[(i + seed) % 6], opacity: k > 8 ? 1 - (k - 8) / 5 : 1 };
  }).filter((p) => p.row <= 16 && p.col >= -2 && p.col <= 33);
};

const STATES = {
  active: (t, tr) => {
    const step = Math.floor(t / 2) % 2;
    const rumble = t % 4 === 0 ? -1 : 0; // the ball bumps along, the tank's engine rumbles
    return {
      walker: { arms: step ? ['down', 'swing'] : ['swing', 'down'], legs: [step === 1, step === 0] },
      tank: { arms: [[false, step === 1], [false, step !== 1]], roll: t % 3, dy: rumble },
      ball: { slide: t, dy: rumble },
      float: { arms: step ? ['out', 'down'] : ['down', 'out'], dy: BOB[Math.floor(t / 3) % 4] },
      look: [0, 0, 1, 0, 0, -1][Math.floor(t / 6) % 6],
      face: eyeCells(tr.eyes, t % 26 === 0 ? 'shut' : 'open'), // blinks now and then
      mouth: MOUTHS[tr.mouth](t % 4 < 2),
      light: t % 6 < 3 ? LIGHT.active : DIM,
      chest: { lit: Math.floor(t / 2) % 3 },
    };
  },
  waiting: (t, tr) => ({
    dy: Math.floor(t / 8) % 2, // slow breathing
    walker: { arms: ['down', 'down'], legs: [false, false] },
    tank: { arms: [[false, false], [false, false]], roll: 0 },
    ball: { slide: 0 },
    float: { arms: ['tuck', 'tuck'], plume: t % 4 < 2 ? undefined : 'off', dy: BOB[Math.floor(t / 4) % 4] },
    face: eyeCells(tr.eyes, 'shut'),
    light: DIM, chest: { lit: -1 },
    // Two z's take turns drifting up and to the right a pixel at a time: a
    // small one rising off the head, then a big one higher up, fading out.
    glyphs: [0, 13].map((offset) => {
      const q = (t + offset) % 26;
      const small = q < 13;
      return {
        ch: small ? 'z' : 'Z',
        col: small ? 25 + Math.floor(q / 7) : 27 + Math.floor((q - 13) / 7),
        row: small ? -Math.floor(q / 7) : -5,
        color: '#a89984',
        opacity: small ? 1 : 1 - (q - 13) / 13,
      };
    }),
  }),
  // Yellow eyes, flashing lights and a "!", and every build hops with a
  // wind-up every 12 ticks; a walker waves its arms between hops.
  needs: (t, tr) => {
    const k = t % 12;
    const pose = hopPose(HOP[Math.min(k, 7)], {
      face: eyeCells(tr.eyes, 'needs'),
      light: t % 2 ? DIM : LIGHT.needs, chest: { lit: t % 2 ? -1 : 3, on: LIGHT.needs },
      glyphs: t % 6 < 4 ? [{ ch: '!', col: 27, row: -3, color: LIGHT.needs }] : [],
    });
    if (k >= 8) pose.walker.arms = t % 2 ? ['up-out', 'up-in'] : ['up-in', 'up-out'];
    return pose;
  },
  // Done: happy ^ ^ eyes and a grin, hopping on a loop -- a burst of confetti
  // at each take-off, then a cheer. The last burst is still falling when the
  // next goes up.
  celebrate: (t, tr) => {
    const k = t % 12, n = Math.floor(t / 12), at = t - k + 2;
    const base = {
      face: tr.eyes === 'visor' ? [[5, 11, 'F'], ...cells(4, 12, 19, 'E'), [5, 20, 'F']] : pair([[5, 11, 'F'], [4, 12, 'E'], [5, 13, 'F']]),
      mouth: [[7, 13, 'T'], ...cells(7, 14, 17, 'm'), [7, 18, 'T']],
      light: t % 2 ? LIGHT.active : DIM, chest: { lit: t % 3, on: LIGHT.active },
      glyphs: [...confetti(t, at - 12, (n + 1) % 2), ...confetti(t, at, n % 2)],
    };
    if (k < 8) return hopPose(HOP[k], base);
    const p = hopPose(HOP[0], base); // cheer: arms alternating overhead, claws snapping
    p.walker.arms = t % 2 ? ['up-out', 'up-in'] : ['up-in', 'up-out'];
    p.tank.arms = [[true, t % 2 === 0], [true, t % 2 === 1]];
    p.float.arms = ['up', 'up'];
    return p;
  },
  // Red eyes with the inner top corners cut (brows down), a frown, trembling
  // and stomping, steam off the crown.
  angry: (t, tr) => {
    const fist = t % 2 ? 'up-in' : 'up-out', stomp = t % 8 >= 4 && t % 8 < 6;
    const glyphs = t % 4 < 3 ? [{ ch: 'vein', col: 26, row: -3, color: RED }] : [];
    for (const [col, dir] of [[5, -1], [26, 1]]) {
      const q = t % 6;
      glyphs.push({ ch: q < 3 ? 'puff' : 'cloud', col: col + dir * Math.floor(q / 2) - (q < 3 ? 0 : 1), row: 1 - q, color: STEAM, opacity: 1 - q / 6 });
    }
    const shape = tr.eyes;
    return {
      dx: t % 8 < 4 ? [0, 1, 0, -1][t % 4] : 0, // trembles, then a beat of stillness
      dy: stomp ? -1 : 0,
      walker: { arms: [fist, 'down'], legs: [false, stomp] },
      tank: { arms: [[true, t % 2 === 0], [false, t % 2 === 1]], roll: t % 3 }, // one claw raised, both snapping, tread revving
      ball: { slide: t % 2 ? 1 : -1 }, // rocks on the spot
      float: { arms: [t % 2 ? 'up' : 'out', 'down'], plume: 'wide', dy: 0 },
      face: shape === 'visor'
        ? [...cells(4, 11, 12, 'e'), [4, 13, 'E'], ...cells(5, 13, 18, 'e'), [4, 18, 'E'], ...cells(4, 19, 20, 'e')]
        : shape === 'dot' ? pair([[4, 11, 'E'], [5, 11, 'e'], [5, 12, 'e']])
          : pair([[4, 11, 'e'], [4, 12, 'E'], [5, 11, 'e'], [5, 12, 'e'], [5, 13, 'e']]),
      mouth: [[7, 13, 'U'], ...cells(7, 14, 17, 'T'), [7, 18, 'U']], // a frown
      eye: RED, light: t % 2 ? RED : DIM, chest: { lit: t % 2 ? 3 : -1, on: RED },
      glyphs,
    };
  },
  // Eyes darting side to side with a double blink, scratching its head, a
  // squiggle mouth and a bobbing "?".
  confused: (t, tr) => {
    const scratch = Math.floor(t / 2) % 2 ? 'up-in' : 'up-out';
    const bar = tr.eyes === 'visor';
    let face;
    if (t % 24 === 20 || t % 24 === 22) face = bar ? cells(5, 11, 20, 'E') : pair(EYES[tr.eyes].open.filter(([y]) => y === 5).map(([y, x]) => [y, x, 'E']));
    else {
      const d = [-1, -1, 1, 1, 0, 0, 1, -1, -1, 0, 1, 1][Math.floor(t / 2) % 12];
      face = (bar ? cells(5, 11, 20, 'e') : pair(EYES[tr.eyes].open.map(([y, x]) => [y, x, 'e']))).map(([y, x, c]) => [y, x + d, c]);
    }
    return {
      dy: 0,
      walker: { arms: [scratch, 'down'], legs: [false, false] },
      tank: { arms: [[true, Math.floor(t / 2) % 2 === 0], [false, false]], roll: 0 },
      ball: { slide: [0, 1, 2, 3, 2, 1, 0, -1, -2, -3, -2, -1][t % 12] }, // rolls one way, thinks better of it, rolls back
      float: { arms: ['up', 'tuck'], dy: [0, -1, -1, 0, 0, -1][Math.floor(t / 4) % 6] },
      face,
      mouth: cells(7, 14, 18, 'T').map(([y, x], i) => [y, x, (i + Math.floor(t / 4)) % 2 ? 'U' : 'T']),
      light: [1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0][t % 12] ? PURPLE : DIM, // out of rhythm
      chest: { lit: [0, 2, -1, 1, 2, 0][Math.floor(t / 2) % 6], on: PURPLE }, // lights out of order
      glyphs: [{ ch: '?', col: 26, row: Math.floor(t / 4) % 2 ? -5 : -4, color: PURPLE }],
    };
  },
  // Eyes rolled up and to one side, a hand to the chin, a typing indicator.
  thinking: (t, tr) => {
    let face;
    if (tr.eyes === 'visor') {
      const p = [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1][Math.floor(t / 3) % 16]; // a scanner
      face = [...cells(5, 11, 20, 'F'), [5, 11 + p, 'W'], [5, 12 + p, 'W']];
    } else if (tr.eyes === 'dot') face = pair([...cells(4, 11, 12, 'E'), ...cells(5, 11, 12, 'F')]);
    else face = pair(EYES[tr.eyes].open.map(([y, x]) => [y, x, y === 5 ? 'F' : 'e']));
    return {
      dy: 0,
      look: t % 48 < 36 ? 1 : -1, // gazes to one side, glancing back now and then
      walker: { arms: ['chin', 'down'], legs: [false, false] },
      tank: { arms: [[true, false], [false, false]], roll: 0 },
      ball: { slide: Math.floor(t / 4) }, // the markings creep round
      float: { arms: ['up', 'tuck'], dy: Math.floor(t / 8) % 2 ? -1 : 0 },
      face,
      mouth: cells(7, 16, 18, 'U'), // pursed, off to one side
      light: t % 8 < 4 ? AQUA : DIM, chest: { lit: Math.floor(t / 4) % 3, on: AQUA },
      // three dots in turn, then a beat empty
      glyphs: [0, 1, 2].filter((i) => Math.floor(t / 3) % 4 > i).map((i) => ({ ch: 'dot', col: 25 + i * 3, row: -2, color: STEAM })),
    };
  },
  // A jump with ring eyes and an o mouth, then frozen staring, hands out.
  // Told from `needs` by the rings in its own colour, no "!", and holding
  // still after the start.
  surprised: (t, tr) => {
    const q = t % 24, jump = q < 2, startled = q < 6;
    const shape = tr.eyes;
    const dy = [-4, -2][q] ?? 0;
    return {
      dy,
      walker: { arms: startled ? ['up-out', 'up-out'] : ['swing', 'swing'], legs: [jump, jump] },
      tank: { arms: startled ? [[true, true], [true, true]] : [[false, true], [false, true]], roll: 0 },
      ball: { slide: 0 },
      float: { arms: startled ? ['up', 'up'] : ['out', 'out'], dy },
      face: shape === 'visor'
        ? [...cells(4, 11, 20, 'e'), [5, 11, 'e'], [5, 20, 'e'], ...cells(6, 11, 20, 'e')]
        : shape === 'dot' ? pair([...cells(4, 11, 12, 'e'), ...cells(5, 11, 12, 'e'), ...cells(6, 11, 12, 'e')])
          : pair([...cells(4, 11, 13, 'e'), [5, 11, 'e'], [5, 13, 'e'], ...cells(6, 11, 13, 'e')]),
      mouth: cells(7, 15, 16, 'm'),
      light: startled ? STEAM : DIM, chest: { lit: jump ? 3 : -1, on: STEAM },
      glyphs: startled ? [
        { ch: 'burstL', col: 3, row: 0, color: STEAM }, { ch: 'dot', col: 1, row: 4, color: STEAM },
        { ch: 'burstR', col: 27, row: 0, color: STEAM }, { ch: 'dot', col: 29, row: 4, color: STEAM },
      ] : [],
    };
  },
  // Slumped, X eyes, a cracked screen, an arm off, smoke and sparks.
  destroyed: (t, tr) => {
    const glyphs = [];
    for (const off of [0, 8]) {
      const q = (t + off) % 16;
      glyphs.push({ ch: q < 6 ? 'puff' : 'cloud', col: 18 + Math.floor(q / 4), row: 1 - Math.floor(q / 2), color: SMOKE, opacity: 1 - q / 16 });
    }
    if (t % 8 === 3) glyphs.push({ ch: 'spark', col: 25, row: 3, color: SPARK });
    if (t % 12 === 8) glyphs.push({ ch: 'spark', col: 4, row: 9, color: SPARK });
    const twitch = t % 24 === 0;
    return {
      dy: twitch ? 0 : 1, // slumped, but it twitches
      walker: { arms: ['down', 'gone'], legs: [false, false] },
      tank: { arms: [[false, true], 'gone'], roll: 0 },
      ball: { slide: 0 },
      float: { arms: ['down', 'gone'], plume: t % 8 === 4 ? undefined : 'off', dy: 2 }, // grounded; the plume coughs
      face: tr.eyes === 'visor'
        ? [...cells(5, 11, 13, 'e'), ...cells(5, 15, 16, 'e'), [6, 18, 'e'], ...cells(5, 19, 20, 'e')]
        : pair([[4, 11, 'e'], [4, 13, 'e'], [5, 12, 'e'], [6, 11, 'e'], [6, 13, 'e']]),
      eye: twitch ? RED : t % 12 === 5 ? '#1d2021' : '#bdae93', // grey X eyes that flicker
      light: t % 8 === 4 ? SPARK : LIGHT_OFF, chest: { lit: -1 },
      glyphs, broken: true,
    };
  },
};

/** Dashboard frame: facing you, animated by state. */
export function folkFrame(traits, state, tick) {
  traits = complete(traits);
  const t = tick + traits.phase;
  const s = (STATES[state] ?? STATES.waiting)(t, traits);
  const b = s[traits.build];
  const p = folkPieces(traits);
  p.head('front');
  p.torso('front');
  if (traits.build === 'ball') p.ballSlide(b.slide);
  if (traits.build === 'tank') { p.tread(b.roll); p.tankArm(-1, b.arms[0]); p.tankArm(1, b.arms[1]); }
  if (traits.build === 'walker') {
    p.walkerLeg(-1, b.legs[0]); p.walkerLeg(1, b.legs[1]);
    p.walkerArm(-1, b.arms[0]); p.walkerArm(1, b.arms[1]);
  }
  if (traits.build === 'float') { p.plume(b.plume ?? Math.floor(t / 2)); p.floatArm(-1, b.arms[0]); p.floatArm(1, b.arms[1]); }
  p.face(s.face, s.look);
  p.face(s.mouth ?? []);

  const g = p.g;
  if (s.broken) {
    // A dent in the shell and a crack down the screen, then the head knocked a
    // column off the body and the antenna bent over.
    for (const [y, x, c] of [[2, 18, 'd'], [3, 17, 'd'], [4, 17, 'c'], [5, 16, 'c'], [6, 16, 'c'], [7, 15, 'c']]) if (g[y][x] !== '.') g[y][x] = c;
    for (let y = 0; y <= 9; y++) { g[y].unshift('.'); g[y].pop(); }
    g[0].unshift('.'); g[0].pop();
  }
  if (s.squash) {
    // Everything above the feet (or the ball's lower half) drops a row onto them.
    for (let y = traits.build === 'ball' ? 10 : 13; y >= 1; y--) g[y] = g[y - 1];
    g[0] = Array(FOLK_W).fill('.');
  }
  return {
    grid: g, dx: s.dx ?? 0, dy: b.dy ?? s.dy ?? 0, glyphs: s.glyphs ?? [],
    light: s.light, lit: s.chest.lit, on: s.chest.on, eye: s.eye, scorched: !!s.broken,
  };
}

/** Sprite frame: one step of the walk cycle, facing `view`
 *  ('front' | 'back' | 'left' | 'right'). Frames 0 and 2 are the two
 *  strides, 1 and 3 the passing poses between them. */
export function folkWalkFrame(traits, view, frame) {
  traits = complete(traits);
  const f = ((frame % FOLK_WALK_FRAMES) + FOLK_WALK_FRAMES) % FOLK_WALK_FRAMES;
  const p = folkPieces(traits);
  const side = view === 'left' || view === 'right';
  const passing = f % 2 === 1;
  let dy = passing ? -1 : 0; // body rises as a leg passes under it

  p.head(side ? 'side' : view);
  p.torso(side ? 'side' : view);

  if (side) {
    if (p.ballBody) { p.ballSlide(f, sideSpan(p.spans[7]), 3, 'side'); dy = 0; }
    else if (p.tank) { p.sideTankLimbs(f, f < 2); dy = f === 0 ? -1 : 0; }
    else if (p.floatBody) { p.sideFloatLimbs(f); dy = BOB[f]; }
    else p.sideWalkerLimbs(passing ? 0 : f === 0 ? 1 : -1);
    p.sideEye();
  } else {
    if (p.ballBody) {
      // Seen from behind, the markings slide the other way.
      p.ballSlide(view === 'front' ? f : -f, p.spans[7], 3, view);
      dy = 0;
    } else if (p.tank) {
      p.tankArm(-1, [false, f < 2]); p.tankArm(1, [false, f >= 2]);
      p.tread(f, 4); // gaps every 4 columns so the cycle loops in 4 frames
      dy = f === 0 ? -1 : 0;
    } else if (p.floatBody) {
      // No legs to walk on: it drifts, bobbing, its arms swaying.
      p.plume(f);
      p.floatArm(-1, f < 2 ? 'down' : 'out'); p.floatArm(1, f < 2 ? 'out' : 'down');
      dy = BOB[f];
    } else if (passing) {
      p.walkerArm(-1, 'down'); p.walkerArm(1, 'down');
      p.walkerLeg(-1, false); p.walkerLeg(1, false);
    } else {
      p.walkerArm(-1, f === 2 ? 'down' : 'swing'); p.walkerArm(1, f === 2 ? 'swing' : 'down');
      p.walkerLeg(-1, f === 0);
      p.walkerLeg(1, f === 2);
    }
    if (view === 'front') p.face(eyeCells(traits.eyes, 'open'));
  }

  if (view === 'left') for (const line of p.g) line.reverse();
  return { grid: p.g, dx: 0, dy, glyphs: [], light: f < 2 ? LIGHT.active : DIM, lit: f % 3 };
}

/** The colour of every grid char in `frame`, a frame of `state`. */
export function folkColors(traits, state, frame) {
  traits = complete(traits);
  const { light, lit } = frame;
  const on = frame.on ?? (state === 'needs' ? LIGHT.needs : LIGHT.active);
  const chest = (i) => (lit === 3 || lit === i ? on : LIGHT_OFF);
  // The eye colour trait shows while the robot is up and about; `needs` stays
  // yellow and `waiting` is shut, so the dashboard's language survives.
  const eye = frame.eye ?? (state === 'needs' ? LIGHT.needs : state === 'waiting' ? LIGHT.waiting : EYE_COLORS[traits.eyeColor]);
  return {
    h: frame.scorched ? traits.body[1] : traits.body[0], '#': traits.body[1], d: traits.body[2],
    v: '#1d2021', g: '#32302f', e: eye, w: '#fbf1c7', l: '#7c6f64',
    m: state === 'waiting' ? DIM : eye,
    a: light, 1: chest(0), 2: chest(1), 3: chest(2), k: '#665c54', n: '#282828', o: '#a89984', c: '#665c54',
  };
}

/** Walk a frame's grid as merged horizontal runs: fn(x, y, width, height, color),
 *  in grid units (a pixel is 1 wide, 2 tall). */
export function eachFolkRect(frame, colors, fn) {
  const dx = frame.dx ?? 0;
  frame.grid.forEach((line, y) => {
    const top = y * 2 + frame.dy;
    for (let x = 0; x < line.length; ) {
      const c = line[x];
      let end = x;
      while (end + 1 < line.length && line[end + 1] === c) end++;
      const w = end - x + 1;
      const half = FOLK_HALVES[c];
      // A shut eye is a thin slit at the bottom of the eye pixel, on the visor
      // colour so the background doesn't show through the rest of the pixel.
      if (c === 'l') {
        fn(x + dx, top, w, 2, colors.v);
        fn(x + dx, top + 1.3, w, 0.7, colors[c]);
      } else if (half) {
        const [fill, lower, other] = half;
        fn(x + dx, top + lower, w, 1, colors[fill]);
        if (other) fn(x + dx, top + 1 - lower, w, 1, colors[other]);
      } else if (c !== '.') fn(x + dx, top, w, 2, colors[c]);
      x = end + 1;
    }
  });
}

export const FOLK_VIEWBOX = [-2, -10, 36, 44];

/** A glyph's pixels: fn(x, y, width, height) in grid units. Glyphs sit on the
 *  grid (row -1 is just above the antenna) and don't move with the robot. */
export function eachGlyphRect(glyph, fn) {
  FOLK_GLYPHS[glyph.ch].forEach((line, r) => [...line].forEach((c, dc) => {
    if (c === '#') fn(glyph.col + dc, (glyph.row + r) * 2, 1, 2);
  }));
}

/** A frame as SVG markup: the robot's rects (offset by frame.dx and dy) and
 *  the glyphs beside it. Internal; shared with animated.js. */
export function frameShapes(traits, state, frame) {
  const colors = folkColors(traits, state, frame);
  const rects = [];
  eachFolkRect(frame, colors, (x, y, w, h, fill) => {
    const pad = h >= 1 ? 0.02 : 0; // overlap runs slightly so no hairlines show between them
    rects.push(`<rect x="${x}" y="${y}" width="${w + pad}" height="${h + pad}" fill="${fill}"/>`);
  });
  const glyphs = frame.glyphs.map((gl) => {
    const px = [];
    eachGlyphRect(gl, (x, y, w, h) => px.push(`<rect x="${x}" y="${y}" width="${w + 0.02}" height="${h + 0.02}"/>`));
    const paint = `fill="${gl.color}"${(gl.opacity ?? 1) < 1 ? ` opacity="${gl.opacity.toFixed(2)}"` : ''}`;
    // A one-pixel glyph (confetti, mostly) carries its paint itself.
    return px.length === 1 ? px[0].replace('/>', ` ${paint}/>`) : `<g ${paint}>${px.join('')}</g>`;
  });
  return { rects, glyphs };
}

function frameSvg(traits, state, frame) {
  const { rects, glyphs } = frameShapes(traits, state, frame);
  return `<svg viewBox="${FOLK_VIEWBOX.join(' ')}" shape-rendering="crispEdges">${rects.join('')}${glyphs.join('')}</svg>`;
}

export function folkSvg(traits, state, tick) {
  return frameSvg(traits, state, folkFrame(traits, state, tick));
}

export function folkWalkSvg(traits, view, frame) {
  return frameSvg(traits, 'active', folkWalkFrame(traits, view, frame));
}

/** Paint a sprite sheet onto a canvas: one row per view (front, back, left,
 *  right), one column per walk frame. Each cell is 34 x 34 grid units (the
 *  32-wide robot plus a unit of room on each side for the walk bob), and one
 *  grid unit is `scale` canvas pixels. Transparent background. */
export function paintFolkSheet(canvas, traits, scale = 4) {
  const cell = 34;
  canvas.width = FOLK_WALK_FRAMES * cell * scale;
  canvas.height = FOLK_VIEWS.length * cell * scale;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  FOLK_VIEWS.forEach((view, r) => {
    for (let f = 0; f < FOLK_WALK_FRAMES; f++) {
      const frame = folkWalkFrame(traits, view, f);
      const colors = folkColors(traits, 'active', frame);
      const ox = f * cell + 1;
      const oy = r * cell + 1;
      eachFolkRect(frame, colors, (x, y, w, h, fill) => {
        ctx.fillStyle = fill;
        ctx.fillRect(Math.round((ox + x) * scale), Math.round((oy + y) * scale), Math.round(w * scale), Math.round(h * scale));
      });
    }
  });
  return canvas;
}
