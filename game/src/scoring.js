// Scoring: Scrabble-style letter values, a length bonus, and the chain multiplier.
// A word scores its base points times the current chain factor; the chain grows when
// consecutive accepted words share at least one letter and resets when they don't.

export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8,
  K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1,
  U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** Base points of a word before the chain multiplier: letter sum + length bonus. */
export function basePoints(word) {
  let sum = 0;
  for (const ch of word) sum += LETTER_VALUES[ch] ?? 1;
  return sum + (word.length - 4) * 10;
}

/** Whether two words share at least one letter (the chain test). */
export function sharesLetter(a, b) {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  const letters = new Set(short);
  for (const ch of long) if (letters.has(ch)) return true;
  return false;
}

/** The multiplier for a chain of `n` links (0 = no chain): ×1, ×1.5, ×2, ×2.5, … capped. */
export function chainFactor(chain) {
  return Math.min(1 + chain * 0.5, 5);
}

/** Total points for a word accepted while the chain stands at `chain` links. */
export function wordPoints(word, chain) {
  return Math.round(basePoints(word) * chainFactor(chain));
}

// Re-exported for callers that only need the letter table.
export { LETTER_VALUES as VALUES };
