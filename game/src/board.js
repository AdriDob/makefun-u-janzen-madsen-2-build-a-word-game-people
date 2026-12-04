// The letter lattice — the heart of EMBERWORD. A SIZE×SIZE grid of tiles,
// each holding one letter plus a heat count. Words are self-avoiding walks
// across the eight neighbours (edges and corners both count).
//
// The ember mechanic lives here: heatPath() raises the heat of every tile a
// word touched; once a tile reaches MAX_HEAT it burns — flagged in `burning`
// and its letter blanked — then respawnTile() deals it a fresh letter after
// the burn animation. The board therefore shifts under the player's plans.

import { randInt } from './rng.js';

export const SIZE = 5;
export const CELLS = SIZE * SIZE;
export const MAX_HEAT = 3;
export const MIN_WORD = 4;

// Letter bag: Scrabble-ish frequencies but vowel-boosted so boards stay
// playable. Draws are uniform over this string, so its contents must never
// be reordered or the seeded boards change.
const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIOOOOOOOONNNNRRRRTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

/**
 * Indices of the up-to-8 tiles touching tile `i` (all neighbours, diagonals
 * included), as flat indices into the grid.
 */
export function neighbors(i) {
  const row = Math.floor(i / SIZE);
  const col = i % SIZE;
  const result = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        result.push(nr * SIZE + nc);
      }
    }
  }
  return result;
}

// Precomputed adjacency lists: ADJ[i] is exactly neighbors(i).
const ADJ = Array.from({ length: CELLS }, (_, idx) => neighbors(idx));

/** Whether two tile indices are neighbours. */
export function adjacent(a, b) {
  return ADJ[a].includes(b);
}

/** Deal one letter uniformly from the bag. */
function drawLetter(rand) {
  return LETTER_BAG[randInt(rand, LETTER_BAG.length)];
}

/** Fresh board: CELLS letters drawn from the bag, every tile cool. */
export function createBoard(rand) {
  const letters = new Array(CELLS);
  const heat = new Array(CELLS).fill(0);
  for (let i = 0; i < CELLS; i += 1) letters[i] = drawLetter(rand);
  return { letters, heat, burning: new Set() };
}

/** The string spelled by walking `path` (an array of tile indices). */
export function pathWord(board, path) {
  return path.map((i) => board.letters[i]).join('');
}

/**
 * May `tile` extend `path`? Rules: no repeats within a word, an empty path
 * accepts anything, otherwise the tile must touch the path's last tile.
 */
export function canExtend(board, path, tile) {
  if (path.includes(tile)) return false;
  if (path.length === 0) return true;
  return adjacent(path[path.length - 1], tile);
}

/**
 * Apply an accepted word to the board: every tile on `path` gains one heat.
 * Tiles that reach MAX_HEAT are moved into `burning` (the caller blanks and
 * later respawns them). Returns { burned } with the indices that ignited.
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

/** Deal a fresh letter into a burned tile and clear its heat flag. */
export function respawnTile(board, i, rand) {
  board.letters[i] = drawLetter(rand);
  board.heat[i] = 0;
  board.burning.delete(i);
}

/** Deterministic letter for shot staging / tests: cycles a pleasant mix. */
export function stagedLetter(i) {
  const mix = 'ETAOINSHRDLUETAOINSHRDLUETAOINSHRDLUETAO';
  return mix[i % mix.length];
}
