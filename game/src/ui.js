// UI layer for EMBERWORD: screen switching, tile grid construction, tile
// repainting, HUD updates, the scrolling word feed and the screen-reader
// status line. Everything is plain DOM writes — no framework, no canvas, no
// virtual DOM.

import { CELLS } from './board.js';

const byId = (id) => document.getElementById(id);

// Grab every element the game touches once, up front.
const refs = {
  screens: {
    title: byId('screen-title'),
    play: byId('screen-play'),
    end: byId('screen-end'),
  },
  score: byId('score'),
  chain: byId('chain'),
  chainN: byId('chain-n'),
  time: byId('time'),
  wordsCount: byId('words-count'),
  current: byId('current-word'),
  msg: byId('word-msg'),
  board: byId('board'),
  feed: byId('feed'),
  status: byId('status'),
  endScore: byId('end-score'),
  endWords: byId('end-words'),
  endBurned: byId('end-burned'),
  endLongest: byId('end-longest'),
  endBest: byId('end-best'),
  endList: byId('end-list'),
  titleBest: byId('title-best'),
  btnStart: byId('btn-start'),
  btnAgain: byId('btn-again'),
  btnUndo: byId('btn-undo'),
  btnClear: byId('btn-clear'),
  btnSubmit: byId('btn-submit'),
};

let tileButtons = [];

/** Toggle the three .screen sections so exactly `name` is visible. */
export function showScreen(name) {
  Object.keys(refs.screens).forEach((key) => {
    refs.screens[key].classList.toggle('hidden', key !== name);
  });
}

/**
 * Create the CELLS tile <button>s inside #board once. Each tile holds a
 * letter span and a three-dot heat indicator. Returns the button list for
 * the input layer.
 */
export function buildTiles() {
  refs.board.innerHTML = '';
  tileButtons = [];
  for (let i = 0; i < CELLS; i += 1) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile';
    btn.dataset.i = String(i);
    btn.setAttribute('aria-label', `letter tile ${i + 1}`);

    const letter = document.createElement('span');
    letter.className = 'ltr';

    const heatDots = document.createElement('span');
    heatDots.className = 'heat';
    heatDots.innerHTML = '<i></i><i></i><i></i>';

    btn.append(letter, heatDots);
    refs.board.appendChild(btn);
    tileButtons.push(btn);
  }
  return tileButtons;
}

/**
 * Repaint all tiles from the board model. Heat drives the h1/h2/h3 crack
 * classes (3 = fully cracked), the current path adds 'in-path', tiles that
 * just ignited add 'burning', and burning tiles show a dot instead of a letter.
 */
export function renderTiles(board, path, burningNow) {
  const pathSet = new Set(path);
  for (let i = 0; i < CELLS; i += 1) {
    const btn = tileButtons[i];
    const heat = board.heat[i];
    btn.querySelector('.ltr').textContent = board.burning.has(i)
      ? '·'
      : board.letters[i];
    btn.className = 'tile'
      + (heat > 0 && heat < 3 ? ` h${heat}` : '')
      + (heat >= 3 && !board.burning.has(i) ? ' h3' : '')
      + (pathSet.has(i) ? ' in-path' : '')
      + (burningNow.has(i) ? ' burning' : '');
  }
}

/** Flash the spawn animation on freshly respawned tiles. */
export function markSpawned(indices) {
  for (const i of indices) {
    tileButtons[i]?.classList.add('spawn');
    setTimeout(() => tileButtons[i]?.classList.remove('spawn'), 450);
  }
}

/** Top-bar numbers: score, chain chip, countdown clock, words found. */
export function setHud({ score, chain, chainFactor, secondsLeft, words }) {
  refs.score.textContent = String(score);
  refs.chain.classList.toggle('hidden', chain <= 0);
  if (chain > 0) {
    refs.chainN.textContent = `×${chainFactor.toFixed(chainFactor % 1 ? 1 : 0)}`;
  }
  const minutes = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  refs.time.textContent = `${minutes}:${String(secs).padStart(2, '0')}`;
  refs.time.classList.toggle('low', secondsLeft <= 15);
  refs.wordsCount.textContent = String(words);
}

/** The word currently being spelled, shown above the board. */
export function setCurrent(word) {
  refs.current.textContent = word;
}

/** Feedback line under the board; `kind` is 'ok' or 'bad' for colouring. */
export function say(message, kind = '') {
  refs.msg.textContent = message;
  refs.msg.className = `word-msg ${kind}`.trim();
}

const MAX_CHIPS = 24;

/**
 * Prepend an accepted word to the feed (newest first), trimmed to MAX_CHIPS.
 * Returns the chip element so callers can highlight it later.
 */
export function addFeedChip(word, points, chain) {
  const chip = document.createElement('span');
  chip.className = 'chip' + (chain > 0 ? ' hot' : '');
  chip.innerHTML = `${word} <b>+${points}</b>`;
  refs.feed.prepend(chip);
  while (refs.feed.childElementCount > MAX_CHIPS) refs.feed.lastElementChild.remove();
  return chip;
}

/** Empty the word feed (called on restart). */
export function clearFeed() {
  refs.feed.innerHTML = '';
}

/** Polite live-region announcement for screen readers. */
export function announce(message) {
  refs.status.textContent = message;
}

/** Fill the end screen: five stat tiles plus the best-scoring words list. */
export function fillEnd(stats) {
  refs.endScore.textContent = String(stats.score);
  refs.endWords.textContent = String(stats.words);
  refs.endBurned.textContent = String(stats.burned);
  refs.endLongest.textContent = stats.longest || '—';
  refs.endBest.textContent = String(stats.best);
  refs.endList.innerHTML = '';
  stats.top.forEach((entry) => {
    const li = document.createElement('li');
    li.innerHTML = `<b>${entry.word}</b> — ${entry.points} pts (${entry.length} letters)`;
    refs.endList.appendChild(li);
  });
}

/** The title screen's "best score" line (blank when no best exists). */
export function setTitleBest(best) {
  refs.titleBest.textContent = best > 0 ? `Best score so far: ${best}` : '';
}

// Named export bundle used by main.js.
export const ui = {
  el: refs,
  showScreen,
  buildTiles,
  renderTiles,
  markSpawned,
  setHud,
  setCurrent,
  say,
  addFeedChip,
  clearFeed,
  announce,
  fillEnd,
  setTitleBest,
};
