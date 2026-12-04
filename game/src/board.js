// The letter lattice: a 5x5 grid of letter tiles. Each tile carries a letter and a heat
// count (0-2 cracks shown, 3 means it burns). Words are paths through edge- or
// corner-adjacent tiles, each tile at most once per word.
//
// The twist lives here: heatPath() heats every tile the word touched, and a tile at
// max heat burns out — it is removed at once and respawned as a fresh letter shortly
// after, so the board you planned around keeps shifting under you.

import { randInt } from './rng.js';

export const SIZE = 5;
export const CELLS = SIZE * SIZE;
export const MAX_HEAT = 3;
export const MIN_WORD = 4;

// Letter frequency, Scrabble-ish but vowel-boosted so boards stay playable.
const BAG = 'EEEEEEEEEEEEAAAAAAAAAIIIIIIIOOOOOOOONNNNRRRRTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

/** Tiles touching tile `i` (all 8 neighbours), as indices. */
export function neighbors(i) {
  const r = Math.floor(i / SIZE);
  const c = i % SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push(nr * SIZE + nc);
    }
  }
  return out;
}

const ADJ = Array.from({ length: CELLS }, (_, i) => neighbors(i));

export function adjacent(a, b) {
  return ADJ[a].includes(b);
}

/** Draw one letter from the weighted bag. */
function drawLetter(rand) {
  return BAG[randInt(rand, BAG.length)];
}

/** A fresh board: letters drawn from the weighted bag, all cool. */
export function createBoard(rand) {
  const letters = new Array(CELLS);
  const heat = new Array(CELLS).fill(0);
  for (let i = 0; i < CELLS; i++) letters[i] = drawLetter(rand);
  return { letters, heat, burning: new Set() };
}

/** The word spelled by a path of tile indices. */
export function pathWord(board, path) {
  return path.map((i) => board.letters[i]).join('');
}

/** Whether `tile` may extend `path` (empty path accepts any tile). */
export function canExtend(board, path, tile) {
  if (path.includes(tile)) return false;
  if (path.length === 0) return true;
  return adjacent(path[path.length - 1], tile);
}

/**
 * Apply a found word: heat every tile on its path; tiles reaching MAX_HEAT burn.
 * Returns { gained, burned } — burned tile indices are already marked burning and
 * their letters already cleared; the caller schedules their respawn.
 */
export function heatPath(board, path) {
  const burned = [];
  for (const i of path) {
    board.heat[i] += 1;
    if (board.heat[i] >= MAX_HEAT && !board.burning.has(i)) {
      board.burning.add(i);
      burned.push(i);
    }
  }
  return { burned };
}

/** Respawn one burned tile with a fresh letter (called after the burn animation). */
export function respawnTile(board, i, rand) {
  board.letters[i] = drawLetter(rand);
  board.heat[i] = 0;
  board.burning.delete(i);
}

/** A deterministic letter for shot staging / tests: cycle through a pleasant mix. */
export function stagedLetter(i) {
  const mix = 'ETAOINSHRDLUETAOINSHRDLUETAOINSHRDLUETAO';
  return mix[i % mix.length];
}
