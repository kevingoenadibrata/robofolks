#!/usr/bin/env node
/* Regenerates the README images in docs/. Run `npm run images` after changing
   how robots are drawn. Each robot keeps its own <svg> (and its own CSS class
   names), nested inside one wrapper, so a gallery animates as one file. */
import fs from 'node:fs';
import { folkTraits, folkAnimatedSvg } from '../src/index.js';
import { FOLK_STATES, FOLK_VIEWBOX } from '../src/core.js';
import { folkSheetPng } from '../src/png.js';

const DOCS = new URL('../docs/', import.meta.url);
const [, , UNIT_W, UNIT_H] = FOLK_VIEWBOX;
const GAP = 2;

/** Lay robots out in rows of `columns`, each in its own nested <svg>. */
function gallery(robots, { scale = 3, columns = robots.length } = {}) {
  const rows = Math.ceil(robots.length / columns);
  const width = columns * UNIT_W + (columns - 1) * GAP;
  const height = rows * UNIT_H + (rows - 1) * GAP;
  const parts = robots.map(({ seed, overrides, state, view }, i) => {
    const svg = folkAnimatedSvg(folkTraits(seed, overrides), state, { view, scale });
    // Drop the outer sizing so the nested <svg> scales with the wrapper.
    const inner = svg.replace(/^<svg [^>]*?(viewBox=)/, '<svg $1');
    return inner.replace('<svg ', `<svg x="${(i % columns) * (UNIT_W + GAP)}" y="${Math.floor(i / columns) * (UNIT_H + GAP)}" width="${UNIT_W}" height="${UNIT_H}" `);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}"`
    + ` viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${parts.join('')}</svg>\n`;
}

fs.mkdirSync(DOCS, { recursive: true });

// A row of robots: the four builds, working, idle, needing you and walking.
// Parts are picked by hand so the row shows a spread of them.
fs.writeFileSync(new URL('robots.svg', DOCS), gallery([
  { seed: 'nova', overrides: { build: 'walker', body: 'Orange', head: 'box', eyes: 'wide', antenna: 'mast', ears: 'bolt', chest: 'lights' }, state: 'active' },
  { seed: 'grace', overrides: { build: 'float', body: 'Blue', head: 'round', eyes: 'visor', antenna: 'bulb', ears: 'plug', chest: 'stripe' }, state: 'active' },
  { seed: 'linus', overrides: { build: 'ball', body: 'Pink', head: 'cone', eyes: 'wide', antenna: 'bulb', ears: 'fin', chest: 'tuxedo' }, state: 'needs' },
  { seed: 'margaret', overrides: { build: 'walker', body: 'Lime', head: 'taper', eyes: 'slant', antenna: 'twin', ears: 'floating', chest: 'zigzag' }, state: 'waiting' },
  { seed: 'alan', overrides: { build: 'tank', body: 'Cream', head: 'round', eyes: 'dot', antenna: 'horns', ears: 'bolt', chest: 'grille' }, state: 'active', view: 'left' },
]));

// The same seed in each state, in FOLK_STATES order, for the states section.
fs.writeFileSync(new URL('states.svg', DOCS), gallery(
  FOLK_STATES.map((state) => ({ seed: 'nova', state })),
  { columns: 3 },
));

fs.writeFileSync(new URL('sprite-sheet.png', DOCS), await folkSheetPng('grace', { scale: 3 }));

console.log('Wrote docs/robots.svg, docs/states.svg, docs/sprite-sheet.png');
