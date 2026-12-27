// Draws one playing card in the chosen face or back.
import { store } from '../app.js';
import { BACKS } from '../data/decks.js';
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

/* Street Smile: suits that grin, and court cards with a face under the hat. */
const SUIT_SHAPE = {
  s: '<path d="M20 3C30 12 37 17 37 24C37 29 33 32 29 32C26 32 23.5 30.5 22 28C22 32 23.5 35 26 37H14C16.5 35 18 32 18 28C16.5 30.5 14 32 11 32C7 32 3 29 3 24C3 17 10 12 20 3z"/>',
  h: '<path d="M20 37C8 28 3 21 3 13.5C3 7.5 7.5 4 12 4C16 4 19 6.5 20 10C21 6.5 24 4 28 4C32.5 4 37 7.5 37 13.5C37 21 32 28 20 37z"/>',
  d: '<path d="M20 2Q27 12 37 20Q27 28 20 38Q13 28 3 20Q13 12 20 2z"/>',
  c: '<circle cx="20" cy="11.5" r="8.5"/><circle cx="11" cy="23" r="8.5"/><circle cx="29" cy="23" r="8.5"/><path d="M15 16H25V25H22C22 31 23.5 35 26 37H14C16.5 35 18 31 18 25H15z"/>'
};
const SPRAY = '<path d="M2 8h1.2v1.2H2zM36 34h1.5v1.5H36zM5 34h1v1H5zM34 4h1v1h-1zM1 28h.9v.9H1zM38 12h1v1h-1z"/>';
const GRIN = '<g class="grin"><ellipse cx="15" cy="16.5" rx="1.5" ry="2.5"/><ellipse cx="25" cy="16.5" rx="1.5" ry="2.5"/><path d="M11 21.5C14 28.5 26 28.5 29 21.5"/></g>';
const HAT = {
  11: '<path d="M7 16C8 7 15 3 24 4C31 5 34 10 34 16z"/><path d="M4 15H37V18.5H4z"/><path d="M26 6C28 0 34 -2 39 0C38 5 34 9 28 10z"/>',
  12: '<path d="M8 17L5 5L13 11L20 2L27 11L35 5L32 17z"/><circle cx="5" cy="4" r="2"/><circle cx="20" cy="1" r="2"/><circle cx="35" cy="4" r="2"/>',
  13: '<path d="M7 17V4L13 9V2L20 7L27 2V9L33 4V17z"/><path d="M6 15H34V18.5H6z"/>'
};
const LOOK = {
  11: '<path d="M12 25L17 26M23 24.5V28"/><path d="M12 32C16 38 25 37 28 31"/><path d="M20 35.5V39Q23 41 24 37V34.5z" fill="#F0457E"/>',
  12: '<path d="M12 27Q14.5 23.5 17 27M23 27Q25.5 23.5 28 27M11 24.5L12.5 25.5M29 24.5L27.5 25.5"/><path d="M13 32Q20 39 27 32"/>',
  13: '<path d="M14.5 24V28M22.5 24L27 28M27 24L22.5 28"/><path d="M11 32Q20 40 29 32"/>'
};
function smile({ r, s }) {
  if (r < 11 || r > 13) return `<span class="art${r === 14 ? ' ace' : ''}"><svg viewBox="0 0 40 40">${SUIT_SHAPE[s]}${SPRAY}${GRIN}</svg></span>`;
  return `<span class="art court"><svg viewBox="-3 -6 46 60"><circle class="sun" cx="20" cy="28" r="16"/><circle class="cheek" cx="10" cy="31" r="2.5"/><circle class="cheek" cx="30" cy="31" r="2.5"/>
    <g${r > 11 ? ' class="crown"' : ''}>${HAT[r]}</g><g class="look">${LOOK[r]}</g><path d="M3 54C4 46 12 45 20 49C28 45 36 46 37 54z"/><path class="trim" d="M10 52L14 48.5L18 52L20 50L22 52L26 48.5L30 52"/></svg></span>`;
}

const cls = (...xs) => xs.filter(Boolean).join(' ');

export function cardFace(c, extra = '', face = store.cfg.cardFace) {
  const rank = RANK_STR[c.r];
  return `<div class="${cls('card', `s-${c.s}`, `f-${face}`, extra)}" data-r="${rank}"><span class="rank">${rank}</span><span class="suit">${SUIT_SYM[c.s]}</span>${face === 'pips' ? art(c) : face === 'smile' ? smile(c) : ''}</div>`;
}

const PATTERNS = new Set(BACKS.filter(b => b.pattern).map(b => b.id));

export function cardBack(tag = 'div', back = store.cfg.cardBack, tint = store.cfg.backTint) {
  return `<${tag} class="${cls('card back', `b-${back}`, PATTERNS.has(back) && `pattern tint-${tint}`)}"></${tag}>`;
}
