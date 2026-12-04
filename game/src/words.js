// Dictionary access for EMBERWORD. The word list lives in game/words.txt — one
// lowercase word per line, 4-8 letters, sourced from a system word list. It is
// fetched once per page load and held in a Set; every lookup flows through
// that Set. A lookup miss simply means "not a dictionary word", never an error.

let pendingDictionary = null;

/** Turn raw words.txt contents into a Set of canonical (upper-case) words. */
function buildWordSet(rawText) {
  const accepted = new Set();
  for (const rawLine of rawText.split('\n')) {
    const word = rawLine.trim().toUpperCase();
    if (word.length >= 4 && word.length <= 8 && /^[A-Z]+$/.test(word)) {
      accepted.add(word);
    }
  }
  return accepted;
}

/**
 * Fetch words.txt (relative to this module, so it works from any mount path)
 * and resolve to the word Set. On failure the cached promise is dropped so a
 * later call can retry instead of replaying the same rejection.
 */
export function loadDictionary() {
  if (!pendingDictionary) {
    pendingDictionary = fetch(new URL('../words.txt', import.meta.url))
      .then((response) => {
        if (!response.ok) throw new Error(`words.txt: HTTP ${response.status}`);
        return response.text();
      })
      .then(buildWordSet)
      .catch((err) => {
        pendingDictionary = null;
        throw err;
      });
  }
  return pendingDictionary;
}

/**
 * Build a membership predicate over an already-loaded Set. The predicate
 * upper-cases its input, so callers may pass mixed-case words safely.
 */
export function makeChecker(words) {
  return (word) => words.has(word.toUpperCase());
}
