/* What the snapshot tests pin down, in two layers:

   seeds  -- which robot each seed picks (its traits). This is the public
             contract: change it and everyone's avatar changes, so it's a
             major version bump.
   builds -- what every combination of parts looks like, in every animation
             state and walk direction, independent of any seed. A change here
             is a redraw: check it's intended before updating. */

import crypto from 'node:crypto';
import * as folk from '../src/index.js';

export const SEEDS = [
  // Project paths, the way agenthub seeds its robots.
  ...['agenthub', 'cellar', 'alasmas', 'bggen', 'curator', 'firejack', 'huhwhut', 'kmbook', 'paragraf',
    'ticketscan', 'youtube', '100reasons', 'dotfiles', 'api', 'web', 'mobile', 'infra', 'docs', 'blog', 'scratch']
    .map((name) => `/Users/kevingo/Projects/${name}`),
  // Usernames and other ids.
  'kevingo', 'ada', 'grace', 'linus', 'margaret', 'alan', 'octocat', 'claude', 'root', 'guest',
  'user@example.com', 'team-alpha', 'team-beta', 'agent-1', 'agent-2', 'agent-3',
  'C:\\code\\app', '/home/dev/work/monorepo/packages/ui', 'https://github.com/acme/widgets',
  // Edge cases.
  'a', '', '0', '🤖', 'ロボット', 'seed with spaces', 'x'.repeat(300),
  'null', 'undefined', 'constructor', '__proto__',
];


const hash = (svgs) => crypto.createHash('sha256').update(svgs.join('\n')).digest('hex').slice(0, 16);

/** A seed's traits with the paint as its name, so the snapshot reads. */
export function seedTraits(seed, overrides = null) {
  const { body, ...parts } = folk.folkTraits(seed, overrides);
  return { body: folk.FOLK_BODY_NAMES[folk.FOLK_BODIES.indexOf(body)], ...parts };
}

/** One hash per animation state and per walk direction, each covering every
 *  frame of the state's whole loop. */
function frameHashes(traits) {
  const out = {};
  for (const state of folk.FOLK_STATES) {
    out[state] = hash(Array.from({ length: folk.FOLK_LOOP_TICKS[state] }, (_, t) => folk.folkSvg(traits, state, t)));
  }
  for (const view of folk.FOLK_VIEWS) {
    out[view] = hash(Array.from({ length: folk.FOLK_WALK_FRAMES }, (_, f) => folk.folkWalkSvg(traits, view, f)));
  }
  return out;
}

/** Every option of every part, on every build, with the other parts at their
 *  first option; every pairing of the parts that share cells (head shape with
 *  eyes, antenna and ears); and every paint once, since paint only swaps
 *  colors. Every combination would be over a million robots. */
function buildCases() {
  const cases = [];
  const { build: builds, ...parts } = folk.FOLK_PARTS;
  const add = (picked) => {
    const all = { body: 'Orange', build: 'walker', ...picked };
    cases.push({ name: Object.entries(all).map(([part, v]) => (part === 'body' || part === 'build' ? v : `${part}=${v}`)).join(' '), parts: all });
  };
  for (const build of builds) {
    add({ build });
    for (const [part, options] of Object.entries(parts)) for (const option of options.slice(1)) add({ build, [part]: option });
  }
  for (const head of parts.head.slice(1)) {
    for (const part of ['eyes', 'antenna', 'ears']) for (const option of parts[part].slice(1)) add({ head, [part]: option });
  }
  for (const body of folk.FOLK_BODY_NAMES.slice(1)) add({ body });
  return cases;
}

/** Everything the snapshot file holds, freshly computed. */
export function computeSnapshots() {
  return {
    seeds: SEEDS.map((seed) => ({ seed, traits: seedTraits(seed) })),
    builds: buildCases().map(({ name, parts }) => {
      // phase 0 so frames line up with ticks; the seed's own phase is covered by `seeds`.
      const traits = { ...folk.folkTraits('', parts), phase: 0 };
      return { name, frames: frameHashes(traits) };
    }),
  };
}
