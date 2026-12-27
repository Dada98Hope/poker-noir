// Draws one playing card in the chosen face or back.
import { store } from '../app.js';
import { RANK_STR, SUIT_SYM } from '../engine/cards.js';

/* Where the symbols go on the traditional face, as [column %, row %]. */
const L = 14, C = 50, R = 86;
const both = (...rows) => rows.flatMap(y => [[L, y], [R, y]]);
const PIPS = {
  2: [[C, 8], [C, 92]],
  3: [[C, 8], [C, 50], [C, 92]],
  4: both(8, 92),
  5: [...both(8, 92), [C, 50]],
  6: both(8, 50, 92),
  7: [...both(8, 50, 92), [C, 29]],
  8: [...both(8, 50, 92), [C, 29], [C, 71]],
  9: [...both(8, 36, 64, 92), [C, 50]],
  10: [...both(8, 36, 64, 92), [C, 22], [C, 78]]
};
/* A cap with a feather, a coronet and a crown. */
const COURT = {
  11: '<path d="M5 30C6 18 14 13 24 14C32 15 36 21 36 30z"/><path d="M2 32H38V37H2z"/><path d="M26 16C24 8 30 2 39 1C39 9 35 15 28 18z"/>',
  12: '<path d="M7 30L3 13L12 21L20 9L28 21L37 13L33 30z"/><path d="M7 32H33V37H7z"/><circle cx="3" cy="10" r="2.6"/><circle cx="20" cy="5.5" r="3"/><circle cx="37" cy="10" r="2.6"/>',
  13: '<path d="M7 30C1 22 2 13 10 13C15 13 18 16 20 20C22 16 25 13 30 13C38 13 39 22 33 30z"/><path d="M6 32H34V37H6z"/><path d="M18.4 1H21.6V4H25V7.2H21.6V13H18.4V7.2H15V4H18.4z"/>'
};

function art({ r, s }) {
  const sym = SUIT_SYM[s];
  if (r === 14) return `<span class="art ace"><i style="left:50%;top:50%">${sym}</i></span>`;
  if (COURT[r]) return `<span class="art court"><svg viewBox="0 0 40 38">${COURT[r]}</svg><b>${sym}</b></span>`;
  return `<span class="art">${PIPS[r].map(([x, y]) => `<i${y > 50 ? ' class="turned"' : ''} style="left:${x}%;top:${y}%">${sym}</i>`).join('')}</span>`;
}

const cls = (...xs) => xs.filter(Boolean).join(' ');

export function cardFace(c, extra = '', face = store.cfg.cardFace) {
  const rank = RANK_STR[c.r];
  return `<div class="${cls('card', `s-${c.s}`, `f-${face}`, extra)}" data-r="${rank}"><span class="rank">${rank}</span><span class="suit">${SUIT_SYM[c.s]}</span>${face === 'pips' ? art(c) : ''}</div>`;
}

export function cardBack(tag = 'div', back = store.cfg.cardBack) {
  return `<${tag} class="card back b-${back}"></${tag}>`;
}
