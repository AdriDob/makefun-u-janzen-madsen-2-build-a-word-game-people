// Scoring for EMBERWORD: Scrabble-flavoured letter values plus a length bonus,
// then a chain multiplier. A word accepted right after another word that shares
// at least one letter raises the chain; a word sharing nothing resets it.
// The multiplier ladder runs ×1, ×1.5, ×2, ×2.5 … and stops at ×5.

/** Per-letter point costs (Q and Z are the heavy hitters). */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8,
  K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1,
  U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

const LENGTH_BONUS_STEP = 10;
const BASE_LENGTH = 4;
const CHAIN_STEP = 0.5;
const CHAIN_CAP = 5;

/**
 * Pre-multiplier score: sum of letter values plus a bonus that grows by
 * LENGTH_BONUS_STEP for every letter past BASE_LENGTH (4-letter words get
 * no bonus; a 7-letter word gets +30).
 */
export function basePoints(word) {
  let letterSum = 0;
  for (const ch of word) letterSum += LETTER_VALUES[ch] ?? 1;
  return letterSum + (word.length - BASE_LENGTH) * LENGTH_BONUS_STEP;
}

/** True when `a` and `b` share at least one letter. Iterates the shorter word. */
export function sharesLetter(a, b) {
  const [probe, hay] = a.length <= b.length ? [a, b] : [b, a];
  const probeSet = new Set(probe);
  for (const ch of hay) {
    if (probeSet.has(ch)) return true;
  }
  return false;
}

/** Chain multiplier for a chain standing at `links` links (0 = fresh start). */
export function chainFactor(chain) {
  return Math.min(1 + chain * CHAIN_STEP, CHAIN_CAP);
}

/** Rounded final score of `word` submitted while the chain has `links` links. */
export function wordPoints(word, chain) {
  return Math.round(basePoints(word) * chainFactor(chain));
}

// Alias kept for any caller that imports the letter table under a short name.
export { LETTER_VALUES as VALUES };
