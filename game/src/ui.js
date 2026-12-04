// DOM helpers: the three screens, the tile grid, the HUD, the word feed and the
// spoken status line. All rendering is plain DOM writes — no framework, no canvas.

import { CELLS } from './board.js';

const $ = (id) => document.getElementById(id);

const el = {
  screens: { title: $('screen-title'), play: $('screen-play'), end: $('screen-end') },
  score: $('score'), chain: $('chain'), chainN: $('chain-n'), time: $('time'),
  wordsCount: $('words-count'), current: $('current-word'), msg: $('word-msg'),
  board: $('board'), feed: $('feed'), status: $('status'),
  endScore: $('end-score'), endWords: $('end-words'), endBurned: $('end-burned'),
  endLongest: $('end-longest'), endBest: $('end-best'), endList: $('end-list'),
  titleBest: $('title-best'),
  btnStart: $('btn-start'), btnAgain: $('btn-again'),
  btnUndo: $('btn-undo'), btnClear: $('btn-clear'), btnSubmit: $('btn-submit'),
};

let tileEls = [];

/** Show one screen by name ('title' | 'play' | 'end'). */
export function showScreen(name) {
  for (const key of Object.keys(el.screens)) {
    el.screens[key].classList.toggle('hidden', key !== name);
  }
}

/** Build the 25 tile buttons once; returns them for the input layer. */
export function buildTiles() {
  el.board.innerHTML = '';
  tileEls = [];
  for (let i = 0; i < CELLS; i++) {
    const t = document.createElement('button');
    t.type = 'button';
    t.className = 'tile';
    t.dataset.i = String(i);
    t.setAttribute('aria-label', `letter tile ${i + 1}`);
    const ltr = document.createElement('span');
    ltr.className = 'ltr';
    const dots = document.createElement('span');
    dots.className = 'heat';
    dots.innerHTML = '<i></i><i></i><i></i>';
    t.append(ltr, dots);
    el.board.appendChild(t);
    tileEls.push(t);
  }
  return tileEls;
}

/** Repaint every tile from the board model and the current path. */
export function renderTiles(board, path, burningNow) {
  const inPath = new Set(path);
  for (let i = 0; i < CELLS; i++) {
    const t = tileEls[i];
    const heat = board.heat[i];
    t.querySelector('.ltr').textContent = board.burning.has(i) ? '·' : board.letters[i];
    t.className = 'tile'
      + (heat > 0 && heat < 3 ? ` h${heat}` : '')
      + (heat >= 3 && !board.burning.has(i) ? ' h3' : '')
      + (inPath.has(i) ? ' in-path' : '')
      + (burningNow.has(i) ? ' burning' : '');
  }
}

/** Mark freshly spawned tiles so they play their spawn animation. */
export function markSpawned(indices) {
  for (const i of indices) {
    tileEls[i]?.classList.add('spawn');
    setTimeout(() => tileEls[i]?.classList.remove('spawn'), 450);
  }
}

export function setHud({ score, chain, chainFactor, secondsLeft, words }) {
  el.score.textContent = String(score);
  el.chain.classList.toggle('hidden', chain <= 0);
  if (chain > 0) {
    el.chainN.textContent = `×${chainFactor.toFixed(chainFactor % 1 ? 1 : 0)}`;
  }
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  el.time.textContent = `${m}:${String(s).padStart(2, '0')}`;
  el.time.classList.toggle('low', secondsLeft <= 15);
  el.wordsCount.textContent = String(words);
}

export function setCurrent(word) {
  el.current.textContent = word;
}

export function say(message, kind = '') {
  el.msg.textContent = message;
  el.msg.className = `word-msg ${kind}`.trim();
}

const MAX_CHIPS = 24;

/** Add a found word to the feed; returns the chip element for later highlight. */
export function addFeedChip(word, points, chain) {
  const chip = document.createElement('span');
  chip.className = 'chip' + (chain > 0 ? ' hot' : '');
  chip.innerHTML = `${word} <b>+${points}</b>`;
  el.feed.prepend(chip);
  while (el.feed.childElementCount > MAX_CHIPS) el.feed.lastElementChild.remove();
  return chip;
}

export function clearFeed() {
  el.feed.innerHTML = '';
}

export function announce(message) {
  el.status.textContent = message;
}

export function fillEnd(stats) {
  el.endScore.textContent = String(stats.score);
  el.endWords.textContent = String(stats.words);
  el.endBurned.textContent = String(stats.burned);
  el.endLongest.textContent = stats.longest || '—';
  el.endBest.textContent = String(stats.best);
  el.endList.innerHTML = '';
  for (const w of stats.top) {
    const li = document.createElement('li');
    li.innerHTML = `<b>${w.word}</b> — ${w.points} pts (${w.length} letters)`;
    el.endList.appendChild(li);
  }
}

export function setTitleBest(best) {
  el.titleBest.textContent = best > 0 ? `Best score so far: ${best}` : '';
}

export const ui = {
  el,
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
