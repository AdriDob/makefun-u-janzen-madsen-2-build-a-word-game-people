// Seeded randomness: a mulberry32 generator so a ?seed=N in the URL reproduces the exact
// board, the exact burn replacements and the exact screenshot staging, every time.

/** mulberry32: a tiny, fast, well-distributed 32-bit PRNG. */
export function createRandom(seed) {
  let state = (seed >>> 0) | 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random index into `n` slots, biased by `weights` when given (weights need not sum to 1). */
export function pickWeighted(rand, weights) {
  let total = 0;
  for (const w of weights) total += w;
  let roll = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

/** Random integer in [0, n). */
export function randInt(rand, n) {
  return Math.floor(rand() * n);
}

/** True with probability `p` (0..1). */
export function chance(rand, p) {
  return rand() < p;
}
