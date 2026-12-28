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

/* Little Monsters: every suit is a creature; the court cards are bigger ones in hats. */
const eye = (x, y, r) => `<circle class="white" cx="${x}" cy="${y}" r="${r}"/><circle class="dark" cx="${x}" cy="${y + r * 0.12}" r="${r * 0.55}"/><circle class="white" cx="${x + r * 0.25}" cy="${y - r * 0.2}" r="${r * 0.2}"/>`;
const EYES = { s: eye(20, 19, 5.6), h: eye(13, 14, 4.6) + eye(27, 14, 4.6), d: eye(20, 17, 5.6), c: eye(20, 11.5, 4) + eye(11.5, 22, 3.4) + eye(28.5, 22, 3.4) };
const MOUTH = {
  s: '<path class="dark" d="M13 27Q20 29 27 27Q25 32.5 20 32.5Q15 32.5 13 27z"/><path class="white" d="M16 27.8L17.5 30L19 28.3z"/>',
  h: '<path class="dark" d="M12 21Q20 24 28 21Q26 30 20 30Q14 30 12 21z"/><path class="white" d="M15 22L16.5 24.5L18 22.7zM22 22.7L23.5 24.5L25 22z"/>',
  d: '<path class="dark" d="M14 25Q20 27 26 25Q24 31 20 31Q16 31 14 25z"/><path class="white" d="M20.5 26.2L22 28.5L23.5 25.8z"/>',
  c: '<path class="dark" d="M16 27Q20 28.5 24 27Q23.5 31.5 20 31.5Q16.5 31.5 16 27z"/>'
};
const HORNS = '<path class="horn" d="M10 9C6 5 6 1 7 -2C9 1 13 2 15 5zM30 9C34 5 34 1 33 -2C31 1 27 2 25 5z"/>';
const MONSTER = {
  11: '<path d="M5 54C3 34 8 18 20 18C32 18 37 34 35 54z"/>' + eye(20, 31, 8) + '<path class="dark" d="M11 42Q20 46 29 42Q27 51 20 51Q13 51 11 42z"/><path class="white" d="M14 43L16 46.5L18 44z"/>',
  12: '<path d="M4 54C6 46 2 40 6 34C5 24 12 18 20 18C28 18 35 24 34 34C38 40 34 46 36 54z"/>' + eye(12, 31, 4.6) + eye(28, 31, 4.6) + eye(20, 26, 4.6) + '<path class="dark" d="M12 41Q20 37 28 41Q26 50 20 50Q14 50 12 41z"/><path class="tongue" d="M16 47Q20 43.5 24 47Q22 50 20 50Q18 50 16 47z"/>',
  13: '<path d="M2 54C1 30 6 18 20 18C34 18 39 30 38 54z"/>' + eye(12.5, 30, 6) + eye(27.5, 30, 6) + '<path class="dark" d="M8 40H32Q32 51 20 51Q8 51 8 40z"/><path class="white" d="M10 40L12.5 44.5L15 40zM17.5 40L20 44.5L22.5 40zM25 40L27.5 44.5L30 40z"/>'
};
function monsters({ r, s }) {
  if (r < 11 || r > 13) return `<span class="art"><svg viewBox="0 -3 40 43">${r === 14 ? HORNS : ''}${SUIT_SHAPE[s]}${EYES[s]}${MOUTH[s]}</svg></span>`;
  return `<span class="art court"><svg viewBox="0 -2 40 56">${MONSTER[r]}<g class="hat">${HAT[r]}</g></svg></span>`;
}

/* Cuties: blushing suits, and a cat, a bunny and a bear on the court cards. */
const cutie = (y, gap = 5) => `<circle class="eye" cx="${20 - gap}" cy="${y}" r="1.7"/><circle class="eye" cx="${20 + gap}" cy="${y}" r="1.7"/><path class="face" d="M18 ${y + 2.5}Q20 ${y + 5} 22 ${y + 2.5}"/><ellipse class="blush" cx="${20 - gap - 3.5}" cy="${y + 3.5}" rx="2.2" ry="1.4"/><ellipse class="blush" cx="${20 + gap + 3.5}" cy="${y + 3.5}" rx="2.2" ry="1.4"/>`;
const FACE_Y = { s: 21, h: 14, d: 18, c: 21 };
const EARS = {
  11: '<path class="fur" d="M7 30L6 14L17 21zM33 30L34 14L23 21z"/>',
  12: '<path class="fur" d="M13 24C6 14 7 2 11 2C15 2 17 12 17 22zM27 24C34 14 33 2 29 2C25 2 23 12 23 22z"/>',
  13: '<circle class="fur" cx="8.5" cy="21" r="5.5"/><circle class="fur" cx="31.5" cy="21" r="5.5"/>'
};
const TOP = {
  11: '<path class="hat" d="M20 21L13 17V25zM20 21L27 17V25z"/>',
  12: '<path class="hat" d="M13 21L12 14L16.5 17L20 12L23.5 17L28 14L27 21z"/>',
  13: '<path class="hat" d="M11 20V9L16 14L20 7L24 14L29 9V20z"/>'
};
function cuties({ r, s }) {
  if (r < 11 || r > 13) return `<span class="art"><svg viewBox="0 0 40 40">${SUIT_SHAPE[s]}${cutie(FACE_Y[s], s === 'c' ? 6 : 5)}</svg></span>`;
  return `<span class="art court"><svg viewBox="0 0 40 54">${EARS[r]}<path class="fur" d="M4 34C4 23 11 18.5 20 18.5C29 18.5 36 23 36 34C36 44 29 48 20 48C11 48 4 44 4 34z"/>${cutie(33, 7)}${r === 11 ? '<path class="face" d="M1 33L7 34M1 38L7 37M39 33L33 34M39 38L33 37"/>' : ''}${TOP[r]}</svg></span>`;
}

/* Pixel: drawn from little maps. # is the suit's colour, o a highlight, g gold. */
const MAPS = {
  s: '....#....|...###...|..#####..|.#o#####.|#o#######|#########|##.###.##|....#....|...###...',
  h: '.........|.##...##.|#o##.####|#o#######|#########|.#######.|..#####..|...###...|....#....',
  d: '....#....|...###...|..#o###..|.#o#####.|#########|.#######.|..#####..|...###...|....#....',
  c: '...###...|..#o###..|..#####..|.#.###.#.|#o#####o#|#########|##..#..##|....#....|...###...',
  11: '...ggg.#.|..ggggg#.|.ggggggg.|.#######.|..#.#.#..|..#####..|..#...#..|..#####..|.#######.',
  12: 'g...g...g|gg.ggg.gg|ggggggggg|.#######.|.#.#.#.#.|.#######.|.##...##.|..#####..|#########',
  13: '....g....|g..ggg..g|ggggggggg|ggggggggg|.#.#.#.#.|.#######.|.##...##.|.#######.|#########'
};
const PIXELS = Object.fromEntries(Object.entries(MAPS).map(([k, map]) => {
  const rows = map.split('|'), layer = (on) => rows.flatMap((row, y) => [...row].map((ch, x) => (on.includes(ch) ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return [k, `<svg viewBox="0 0 9 9"><path d="${layer('#o')}"/><path class="shine" d="${layer('o')}"/><path class="gem" d="${layer('g')}"/></svg>`];
}));
const pixel = ({ r, s }) => `<span class="art${r > 10 && r < 14 ? ' court' : ''}">${PIXELS[r > 10 && r < 14 ? r : s]}</span>`;

const ART = { pips: art, smile, monsters, cuties, pixel };

const cls = (...xs) => xs.filter(Boolean).join(' ');

export function cardFace(c, extra = '', face = store.cfg.cardFace) {
  const rank = RANK_STR[c.r];
  return `<div class="${cls('card', `s-${c.s}`, `f-${face}`, extra)}" data-r="${rank}"><span class="rank">${rank}</span><span class="suit">${SUIT_SYM[c.s]}</span>${ART[face]?.(c) ?? ''}</div>`;
}

const PATTERNS = new Set(BACKS.filter(b => b.pattern).map(b => b.id));

export function cardBack(tag = 'div', back = store.cfg.cardBack, tint = store.cfg.backTint) {
  return `<${tag} class="${cls('card back', `b-${back}`, PATTERNS.has(back) && `pattern tint-${tint}`)}"></${tag}>`;
}
