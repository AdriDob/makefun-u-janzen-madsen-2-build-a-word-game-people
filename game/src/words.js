// The dictionary: game/words.txt, one lowercase word per line (4-8 letters, from a system
// word list), fetched once and held in a Set. Everything else in the game asks this module
// `isWord(w)`; a miss just means "not in the list", never an error.

let dictPromise = null;

/** Parse raw words.txt text into a Set of accepted words (upper-case, 4-8 letters). */
function parseWordList(text) {
  const words = new Set();
  for (const line of text.split('\n')) {
    const w = line.trim().toUpperCase();
    if (w.length >= 4 && w.length <= 8 && /^[A-Z]+$/.test(w)) words.add(w);
  }
  return words;
}

/** Loads words.txt and resolves to a Set of accepted words (upper-case keys for fast lookup). */
export function loadDictionary() {
  if (!dictPromise) {
    dictPromise = fetch(new URL('../words.txt', import.meta.url))
      .then((res) => {
        if (!res.ok) throw new Error(`words.txt: HTTP ${res.status}`);
        return res.text();
      })
      .then(parseWordList)
      .catch((err) => {
        // A failed load must not poison every later call: allow a retry.
        dictPromise = null;
        throw err;
      });
  }
  return dictPromise;
}

/** Whether `word` (upper-cased here, so any case works) is in the dictionary. */
export function makeChecker(words) {
  return (word) => words.has(word.toUpperCase());
}
