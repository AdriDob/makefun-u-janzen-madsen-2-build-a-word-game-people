// EMBERWORD — boot, input, the game loop and the screenshot staging.
//
// One round lasts ROUND_SECONDS. The player spells words by clicking (or dragging
// across, or typing) adjacent tiles; each accepted word heats its tiles toward burning
// and feeds the chain multiplier. ?seed=N fixes the board; ?shot=help|play|end stages a
// deterministic scene and sets window.__shotReady once painted, for screenshots.

import { CELLS, MIN_WORD, canExtend, createBoard, heatPath, neighbors, pathWord, respawnTile } from './board.js';
import { createRandom } from './rng.js';
import { chainFactor, sharesLetter, wordPoints } from './scoring.js';
import { loadDictionary, makeChecker } from './words.js';
import { ui } from './ui.js';

const ROUND_SECONDS = 90;
const BEST_KEY = 'emberword.best.v1';
const BURN_MS = 560;
const MAX_FEED_WORDS = 200;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam >>> 0 : Math.floor(Math.random() * 4294967296);

// ---------------------------------------------------------------- game state

let rand = createRandom(seed);
let board = null;
let isWord = () => false;
let path = [];
let score = 0;
let chain = 0;
let lastWord = '';
let wordsFound = 0;
let burnedCount = 0;
let longest = '';
let topWords = [];
let foundWords = new Set();
let secondsLeft = ROUND_SECONDS;
let timerId = 0;
let dragging = false;
let burningNow = new Set();
let respawnTimers = [];

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function currentWord() {
  return pathWord(board, path);
}

function refresh() {
  ui.renderTiles(board, path, burningNow);
  ui.setCurrent(currentWord());
  ui.setHud({
    score,
    chain,
    chainFactor: chainFactor(chain),
    secondsLeft,
    words: wordsFound,
  });
}

// ---------------------------------------------------------------- actions

function clearPath() {
  path = [];
  refresh();
}

function undoPath() {
  if (path.length > 0) {
    path.pop();
    refresh();
  }
}

/** Try to extend the path with tile `i`; returns true when the path changed. */
function extendPath(i) {
  if (!board || board.burning.has(i)) return false;
  if (path.includes(i)) {
    // Clicking a tile already on the path backtracks to it.
    const at = path.indexOf(i);
    if (at === path.length - 1) return false;
    path = path.slice(0, at + 1);
    refresh();
    return true;
  }
  if (!canExtend(board, path, i)) {
    // A non-adjacent tile starts a fresh path.
    path = [i];
    refresh();
    return true;
  }
  path.push(i);
  refresh();
  return true;
}

/** Keyboard entry: type a letter to grab a matching tile next to the path's tip. */
function extendByLetter(ch) {
  if (!board) return;
  const letter = ch.toUpperCase();
  let candidates;
  if (path.length === 0) {
    candidates = [];
    for (let i = 0; i < CELLS; i++) if (!board.burning.has(i) && board.letters[i] === letter) candidates.push(i);
  } else {
    const last = path[path.length - 1];
    candidates = neighbors(last).filter((i) =>
      !board.burning.has(i) && !path.includes(i) && board.letters[i] === letter);
  }
  if (candidates.length === 0) return;
  extendPath(candidates[Math.floor(rand() * candidates.length)]);
}

function submitPath() {
  if (!board || path.length === 0) return;
  const word = currentWord();
  const reject = (msg) => {
    ui.say(msg, 'bad');
    ui.announce(msg);
    setTimeout(() => { if (currentWord() === word) ui.say(''); }, 1400);
  };
  if (word.length < MIN_WORD) return reject(`Too short — ${MIN_WORD}+ letters`);
  if (!isWord(word)) return reject('Not a word');
  if (foundWords.has(word)) return reject('Already found');

  // The chain: share a letter with the last accepted word and the multiplier grows.
  const linked = lastWord !== '' && sharesLetter(lastWord, word);
  chain = linked ? chain + 1 : 0;
  const factor = chainFactor(chain);
  const points = wordPoints(word, chain);
  score += points;
  wordsFound += 1;
  foundWords.add(word);
  if (word.length > longest.length) longest = word;
  topWords.push({ word, points, length: word.length });
  topWords.sort((a, b) => b.points - a.points);
  topWords = topWords.slice(0, 8);

  const { burned } = heatPath(board, path);
  burnedCount += burned.length;
  burningNow = new Set(burned);
  for (const i of burned) {
    respawnTimers.push(setTimeout(() => {
      respawnTile(board, i, rand);
      burningNow.delete(i);
      refresh();
    }, BURN_MS));
  }

  ui.addFeedChip(word, points, chain);
  ui.say(linked ? `${word}  +${points}  (chain ×${factor.toFixed(1)})` : `${word}  +${points}`, 'ok');
  ui.announce(`${word} accepted, ${points} points${linked ? `, chain ${chain}` : ''}.`);
  lastWord = word;
  path = [];
  refresh();
}

// ---------------------------------------------------------------- flow

function cancelRespawns() {
  for (const t of respawnTimers) clearTimeout(t);
  respawnTimers = [];
}

function startGame() {
  cancelRespawns();
  rand = createRandom(seed);
  board = createBoard(rand);
  path = [];
  score = 0;
  chain = 0;
  lastWord = '';
  wordsFound = 0;
  burnedCount = 0;
  longest = '';
  topWords = [];
  foundWords = new Set();
  secondsLeft = ROUND_SECONDS;
  burningNow = new Set();
  ui.clearFeed();
  ui.showScreen('play');
  refresh();
  ui.announce(`Game started. ${ROUND_SECONDS} seconds. Find words of ${MIN_WORD} or more letters.`);

  clearInterval(timerId);
  const tick = () => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      secondsLeft = 0;
      refresh();
      endGame();
      return;
    }
    refresh();
  };
  timerId = setInterval(tick, 1000);
}

function endGame() {
  clearInterval(timerId);
  const best = Math.max(readBest(), score);
  saveBest(best);
  ui.fillEnd({
    score,
    words: wordsFound,
    burned: burnedCount,
    longest,
    best,
    top: topWords,
  });
  ui.setTitleBest(best);
  ui.showScreen('end');
  ui.announce(`Game over. Score ${score}. Best ${best}.`);
}

// ---------------------------------------------------------------- input

function wireInput() {
  ui.el.board.addEventListener('pointerdown', (ev) => {
    const t = ev.target.closest('.tile');
    if (!t) return;
    dragging = true;
    extendPath(Number(t.dataset.i));
  });
  ui.el.board.addEventListener('pointerover', (ev) => {
    if (!dragging) return;
    const t = ev.target.closest('.tile');
    if (t) extendPath(Number(t.dataset.i));
  });
  const stop = () => { dragging = false; };
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);

  ui.el.btnStart.addEventListener('click', startGame);
  ui.el.btnAgain.addEventListener('click', startGame);
  ui.el.btnSubmit.addEventListener('click', submitPath);
  ui.el.btnUndo.addEventListener('click', undoPath);
  ui.el.btnClear.addEventListener('click', clearPath);

  window.addEventListener('keydown', (ev) => {
    const playing = !ui.el.screens.play.classList.contains('hidden');
    if (ev.key === ' ' || ev.key === 'Spacebar') {
      if (!playing) { ev.preventDefault(); startGame(); }
      return;
    }
    if (!playing) return;
    if (ev.key === 'Enter') { ev.preventDefault(); submitPath(); }
    else if (ev.key === 'Backspace') { ev.preventDefault(); undoPath(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); clearPath(); }
    else if (/^[a-zA-Z]$/.test(ev.key)) extendByLetter(ev.key);
  });
}

// ---------------------------------------------------------------- shot staging
// ?shot=play builds a real mid-game scene: it samples real words off the seeded board
// and submits them through the same submitPath() a player uses.

function sampleWord(rand, boardLocal, dict, maxLen = 8) {
  // A few randomized self-avoiding walks, biased toward 4-5 letter words (the most
  // common on a board); return the first dictionary hit.
  for (let attempt = 0; attempt < 1500; attempt++) {
    const start = Math.floor(rand() * CELLS);
    if (boardLocal.burning.has(start)) continue;
    const p = [start];
    const used = new Set(p);
    const r = rand();
    const len = r < 0.55 ? MIN_WORD : r < 0.85 ? MIN_WORD + 1 : MIN_WORD + 2 + Math.floor(rand() * (maxLen - MIN_WORD - 1));
    for (let step = 1; step < len; step++) {
      const last = p[p.length - 1];
      const opts = neighbors(last).filter((i) => !used.has(i) && !boardLocal.burning.has(i));
      if (opts.length === 0) break;
      const next = opts[Math.floor(rand() * opts.length)];
      p.push(next);
      used.add(next);
    }
    const w = pathWord(boardLocal, p);
    if (p.length >= MIN_WORD && dict.has(w)) return { word: w, path: p };
  }
  return null;
}

function stagePlay(dict) {
  startGame();
  // Freeze the clock visually at a plausible mid-game moment.
  secondsLeft = 74;
  // Sample real words off the seeded board and submit them through submitPath(), the
  // same path a player's clicks take. A generous attempt budget fills the feed even on
  // boards that deal few long words.
  let attempts = 0;
  let submitted = 0;
  while (submitted < 16 && attempts < 400) {
    attempts += 1;
    const hit = sampleWord(rand, board, dict);
    if (!hit) break;
    path = hit.path.slice();
    const before = wordsFound;
    submitPath();
    if (wordsFound > before) submitted += 1;
  }
  ui.say('');
  // Leave a partial word on the board for the screenshot.
  const open = [];
  for (let i = 0; i < CELLS; i++) if (!board.burning.has(i)) open.push(i);
  if (open.length > 0) {
    const start = open[Math.floor(rand() * open.length)];
    path = [start];
    const opts = neighbors(start).filter((i) => !board.burning.has(i));
    if (opts.length) path.push(opts[Math.floor(rand() * opts.length)]);
  }
  refresh();
}

function stageEnd() {
  startGame();
  secondsLeft = 0;
  score = 4820;
  wordsFound = 23;
  burnedCount = 9;
  longest = 'STONE';
  topWords = [
    { word: 'QUARTZ', points: 640, length: 6 },
    { word: 'JUNGLE', points: 520, length: 6 },
    { word: 'STONES', points: 410, length: 6 },
    { word: 'STREAM', points: 380, length: 6 },
    { word: 'PLANET', points: 350, length: 6 },
    { word: 'FROSTY', points: 300, length: 6 },
    { word: 'CRICKET', points: 260, length: 7 },
    { word: 'EMBER', points: 240, length: 5 },
  ];
  clearInterval(timerId);
  ui.fillEnd({ score, words: wordsFound, burned: burnedCount, longest, best: Math.max(readBest(), score), top: topWords });
  ui.showScreen('end');
}

// ---------------------------------------------------------------- boot

async function boot() {
  const dict = await loadDictionary();
  isWord = makeChecker(dict);
  ui.buildTiles();
  ui.setTitleBest(readBest());
  wireInput();

  if (shot === 'play') stagePlay(dict);
  else if (shot === 'end') stageEnd();
  else ui.showScreen('title');

  // Let the browser paint twice, then tell the screenshot tool the scene is ready.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
  }));
}

boot().catch((err) => {
  ui.announce(`Could not start: ${err.message}`);
  console.error(err);
});
