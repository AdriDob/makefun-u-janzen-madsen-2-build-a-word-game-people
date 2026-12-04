// Seeded randomness for EMBERWORD. A mulberry32 PRNG sits behind a uniform
// 0..1 interface so that ?seed=N in the URL replays the exact board letters,
// the exact burn replacements and the exact staged screenshot scenes, every
// single run.

/**
 * mulberry32 — a compact, fast 32-bit generator with decent avalanche.
 * `seed` is coerced to uint32; the returned closure keeps its own counter.
 */
export function createRandom(seed) {
  let counter = seed >>> 0;
  return function nextFloat() {
    counter = (counter + 0x6d2b79f5) | 0;
    let mix = Math.imul(counter ^ (counter >>> 15), counter | 1);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), mix | 61)) ^ mix;
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Weighted pick: returns an index into `weights`. The weights are normalised
 * by their sum, so callers may pass any positive magnitudes. One rand() call.
 */
export function pickWeighted(rand, weights) {
  const norm = weights.reduce((acc, w) => acc + w, 0);
  let roll = rand() * norm;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

/** Uniform integer draw in [0, n). */
export function randInt(rand, n) {
  return Math.floor(rand() * n);
}

/** Bernoulli trial: true with probability `p`. */
export function chance(rand, p) {
  return rand() < p;
}
