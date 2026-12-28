// Draws a table. Reads state, never changes it.
import { store } from '../app.js';
import { AVATARS } from '../data/avatars.js';
import { RANK_PLURAL, RANK_STR, bestHand, handRank } from '../engine/cards.js';
import { portrait } from '../engine/people.js';
import { isCash } from '../engine/table.js';
import { cardBack, cardFace } from './cardView.js';
import { nth } from './field.js';
import { $, L, badgeText, blinds, cash, dec, esc, fmt, handName, setHTML } from './dom.js';
import { swing } from './prefs.js';

const SEATS = {
  1: ['top'], 2: ['ul', 'ur'], 3: ['ul', 'top', 'ur'], 4: ['ll', 'ul', 'ur', 'lr'], 5: ['ll', 'ul', 'top', 'ur', 'lr']
};
export const TAGS = { shark: ['Shark', '#22C55E'], fish: ['Fish', '#38BDF8'], nit: ['Nit', '#F59E0B'], maniac: ['Maniac', '#EF4444'], reg: ['Regular', '#A855F7'] };

/** Amount in dollars, tournament chips, or big blinds, depending on mode and settings. */
export function chips(t, n) {
  if (store.cfg.amounts === 'bb') {
    const bb = n / t.bb;
    return `${bb >= 1 ? fmt(Math.round(bb)) : dec(Number(bb.toFixed(1)))} BB`; // whole numbers, except the small blind
  }
  return isCash(t) ? cash(n) : fmt(n);
}

/** What someone 'says' while they're still typing. */
export const TYPING = Symbol('typing');

const cls = (...xs) => xs.filter(Boolean).join(' ');
const glow = (t, c) => (t.result?.winIds.length ? (t.result.winIds.includes(c.id) ? 'win' : 'dim') : '');

/** Out of the tournament for good, and in which place. */
const outIn = place => (place ? L('Out, {place}', { place: nth(place) }) : L('Out'));

let seatEls = [];

export function mountSeats(t) {
  const pos = SEATS[t.players.length - 1];
  $('seats').innerHTML = pos.map((p, i) => `<div class="seat seat-${p}" data-seat="${i + 1}">
    <button class="seat-main" aria-label="${L('Opponent details')}"><span class="avatar"></span></button>
    <div class="side"></div><div class="badge-slot"></div><button class="plate" tabindex="-1"></button><div class="say" hidden></div></div>`).join('');
  seatEls = [...$('seats').children];
}

/**
 * @param {object} ui transient view state from the game controller:
 *   eq (Map seat->%), says (Map seat->text), think and clock (an opponent's and your turn clock, {sec, total, banked}|null), dealing, flipFrom
 */
export function renderTable(t, ui) {
  const hero = t.players[0];
  $('table-info').textContent = isCash(t)
    ? `${t.room || L('Table {n}', { n: String(t.tableNo) })} · ${blinds(t.sb, t.bb)}`
    : t.field ? L('{left} of {total} left · {blinds}', { left: t.field.left, total: t.field.total, blinds: [t.sb, t.bb].map(n => (n >= 10000 ? `${n / 1000}k` : n)).join('/') })
    : L('Level {level} · {blinds} · Hand {n}', { level: t.level, blinds: `${t.sb}/${t.bb}`, n: t.handNum });

  renderPot(t);
  renderSeats(t, ui);
  renderBoard(t, ui);

  setHTML($('hero-cards'), hero.hole.map((c, i) =>
    cardFace(c, cls(hero.folded ? 'dim laid' : glow(t, c), ui.dealing && 'deal'))).join(''));
  setHTML($('hero-meta'), heroMeta(t, ui));
  renderRankBar(t);
  $('hero-name').textContent = hero.sittingOut ? L('Sitting out') : `${t.champ === '' ? '♛ ' : ''}${hero.name}`;
  $('hero-stack').textContent = hero.busted ? L('Out') : chips(t, hero.stack);
  renderHeroAvatar(t, ui);
}

/** Ten segments, one per hand from high card to royal flush, lit up to what you have now. */
function renderRankBar(t) {
  const hero = t.players[0], el = $('rank-bar');
  el.hidden = !store.cfg.handBar || hero.hole.length < 2;
  if (el.hidden) return;
  if (!el.children.length) el.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
  const rank = handRank(hero.hole, t.community);
  [...el.children].forEach((seg, i) => seg.classList.toggle('on', i < rank));
  el.classList.toggle('dim', hero.folded);
  el.setAttribute('aria-label', L('Hand rank {n} of 10', { n: rank }));
}

function heroMeta(t, ui) {
  const hero = t.players[0];
  if (hero.hole.length < 2) return '';
  const parts = [];
  if (hero.bet > 0 && t.phase !== 'idle') parts.push(`<span class="bet">${chips(t, hero.bet)}</span>`);
  if (t.community.length >= 3) {
    const label = esc(handName(bestHand([...hero.hole, ...t.community]).label));
    parts.push(`<span>${hero.folded ? (t.rabbit.length ? L('Would have had: {hand}', { hand: label }) : L('Folded')) : label}</span>`);
  } else if (hero.folded) parts.push(`<span>${L('Folded')}</span>`);
  else {
    const [a, b] = hero.hole.slice().sort((x, y) => y.r - x.r);
    parts.push(`<span>${a.r === b.r ? handName(`Pocket ${RANK_PLURAL[a.r]}`) : `${RANK_STR[a.r]}-${RANK_STR[b.r]} ${a.s === b.s ? L('suited') : L('offsuit')}`}</span>`);
  }
  if (ui.eq.has(0)) parts.push(`<span class="equity">${ui.eq.get(0)}%</span>`);
  return parts.join('');
}

/**
 * An avatar with the turn clock around it. The same for you and for opponents.
 * @param {{sec, total, banked}|null} c the clock, or null when it isn't their turn
 */
function drawAvatar(el, base, c, dealer) {
  const mood = c ? (c.sec <= 5 ? 'urgent' : c.banked ? 'bank' : '') : '';
  const left = c && 100 - (c.sec / c.total) * 100;
  const sec = el.querySelector('.seconds');
  if (c && sec) { // update in place so the ring glides
    const svg = el.querySelector('.ring');
    svg.setAttribute('class', `ring ${mood}`);
    svg.firstChild.style.strokeDashoffset = left;
    sec.className = `seconds tabular ${mood}`;
    sec.textContent = c.sec;
    return;
  }
  setHTML(el, base + (c ? `<svg class="ring ${mood}" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" style="stroke-dashoffset:${left};transition:stroke-dashoffset 1s linear"/></svg>
    <span class="seconds tabular ${mood}">${c.sec}</span>` : '') + (dealer ? '<span class="puck">D</span>' : ''));
}

export function renderHeroAvatar(t, ui) {
  drawAvatar($('hero-avatar'), AVATARS.hero, ui.clock, t.dealer === 0 && !t.players[0].busted);
}

/** A soft light on the felt under whoever's turn it is. It glides on to the next player. */
function renderSpot(t) {
  const el = $('spot'), on = t.phase === 'act', lit = el.classList.contains('on');
  $('hero-seat').classList.toggle('turn', on && t.turn === 0);
  if (on) {
    const felt = $('felt').getBoundingClientRect(), r = (t.turn ? seatEls[t.turn - 1].querySelector('.avatar') : $('hero-seat')).getBoundingClientRect();
    if (!lit) el.style.transition = 'none'; // after a pause it appears in place instead of travelling there
    el.style.left = `${((r.left - felt.left + r.width / 2) / felt.width) * 100}%`;
    el.style.top = `${((r.top - felt.top + r.height / 2) / felt.height) * 100}%`;
    if (!lit) { el.getBoundingClientRect(); el.style.transition = ''; }
  }
  el.classList.toggle('on', on);
}

export function renderSeats(t, ui) {
  const over = t.phase === 'idle';
  renderSpot(t);
  t.players.slice(1).forEach((b, i) => {
    const el = seatEls[i];
    const turn = t.phase === 'act' && t.turn === b.id;
    const say = el.querySelector('.say');
    const text = store.cfg.chatEnabled && ui.says.get(b.id);
    say.hidden = !text;
    if (text === TYPING) setHTML(say, '<i></i><i></i><i></i>');
    else { say._html = null; say.textContent = text || ''; }
    say.classList.toggle('typing', text === TYPING);
    if (b.gone) {
      el.className = cls('seat', `seat-${SEATS[t.players.length - 1][i]}`, 'open');
      for (const c of ['.avatar', '.badge-slot', '.side']) setHTML(el.querySelector(c), '');
      setHTML(el.querySelector('.plate'), b.was ? `<span class="plate-name">${esc(b.was.name)}</span><span class="plate-stack">${b.was.place ? outIn(b.was.place) : L('Moved away')}</span>` : `<span class="plate-name">${L('Open seat')}</span>`);
      return;
    }
    el.className = cls('seat', `seat-${SEATS[t.players.length - 1][i]}`, turn && 'turn', (b.busted || b.folded) && 'out');

    drawAvatar(el.querySelector('.avatar'), portrait(b.name), turn ? ui.think : null, t.dealer === b.id && !b.busted);

    const badge = turn && ui.think?.banked ? { type: 'bank', verb: 'Time bank' } : over && !b.folded ? null : b.last || (b.fresh && { type: 'fresh', verb: b.fresh });
    setHTML(el.querySelector('.badge-slot'), badge && !b.busted ? `<span class="badge ${badge.type}">${badgeText(badge.verb)}</span>` : '');

    const show = t.revealed.includes(b.id);
    let side = '';
    if (b.hole.length === 2 && !b.folded) {
      side += `<div class="mini ${show ? 'shown' : ''}">${b.hole.map(c => (show ? cardFace(c, glow(t, c)) : cardBack())).join('')}</div>`;
    }
    if (ui.eq.has(b.id)) side += `<span class="equity tabular">${ui.eq.get(b.id)}%</span>`;
    else if (b.bet > 0 && !over) side += `<span class="bet tabular">${chips(t, b.bet)}</span>`;
    setHTML(el.querySelector('.side'), side);

    const note = store.state.notes[b.name];
    const tag = note?.tag ? `<i class="tag" style="background:${TAGS[note.tag][1]}"></i>` : '';
    setHTML(el.querySelector('.plate'), `<span class="plate-name">${tag}${t.champ === b.name ? '<i class="crown-mark">♛</i>' : t.rivals?.includes(b.name) ? '<i class="rival-mark">⚔\uFE0E</i>' : ''}${esc(b.name)}</span><span class="plate-stack tabular">${b.busted ? outIn(b.place) : b.sittingOut ? L('Away') : chips(t, b.stack)}</span>
      ${store.cfg.revealTraits && !b.busted ? `<span class="plate-trait">${esc(L(b.trait.name))}</span>` : ''}`);
  });
}

function renderBoard(t, ui) {
  let html = '';
  for (let i = 0; i < 5; i++) {
    const c = t.community[i];
    if (!c) { html += cardBack(t.result?.canRabbit ? 'button' : 'div'); continue; }
    const face = cardFace(c, t.rabbit.includes(c.id) ? 'rabbit' : glow(t, c));
    html += i >= ui.flipFrom ? `<div class="turning" style="--n:${i - ui.flipFrom}">${cardBack()}${face}</div>` : face;
  }
  setHTML($('board'), html);
}

let shownPot = 0, potFrame = 0;
function renderPot(t) {
  cancelAnimationFrame(potFrame);
  const el = $('pot'), to = t.pot, from = Math.max(shownPot, Math.min(to, t.bb));
  el.parentElement.style.visibility = '';
  if (to <= from) {
    shownPot = to;
    el.textContent = chips(t, to);
    el.parentElement.style.visibility = to ? '' : 'hidden';
    return;
  }
  const t0 = performance.now(), dur = 420 * swing();
  const step = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / dur));
    shownPot = Math.round(from + (to - from) * (1 - (1 - p) ** 3));
    el.textContent = chips(t, shownPot);
    if (p < 1) potFrame = requestAnimationFrame(step);
  };
  step(t0);
}

/* ------------------------------------------------------------- effects */

function centre(el) {
  const a = $('fx').getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 };
}
const seatPoint = seat => centre(seat === 0 ? $('hero-seat') : seatEls[seat - 1].querySelector('.avatar'));
const potPoint = () => centre($('pot').parentElement);

function fly(el, from, to, ms, delay = 0, spin = 0) {
  $('fx').append(el);
  const at = (p, s, r) => `translate(${p.x - el.offsetWidth / 2}px, ${p.y - el.offsetHeight / 2}px) scale(${s}) rotate(${r}deg)`;
  const anim = el.animate([{ transform: at(from, 1, 0), opacity: 1 }, { transform: at(to, 0.9, spin), opacity: 0.6 }],
    { duration: ms, delay, easing: 'cubic-bezier(.25,.85,.35,1)', fill: 'both' });
  return anim.finished.catch(() => {}).finally(() => el.remove());
}

/** Chips slide seat → pot, or pot → seat for winnings. */
export function flyChips(seat, count, toSeat = false) {
  if (document.hidden) return;
  const a = seatPoint(seat), b = potPoint();
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'fly-chip';
    fly(el, toSeat ? b : a, toSeat ? a : b, 520 * swing(), i * 60);
  }
}

const still = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Folding: the cards slide face down into the middle. Call it before the table is redrawn. */
export function muckCards(seat) {
  if (still()) return;
  const box = $('fx').getBoundingClientRect(), to = { x: box.width / 2, y: box.height * 0.38 };
  const cards = seat === 0 ? $('hero-cards').children : seatEls[seat - 1].querySelectorAll('.mini .card');
  [...cards].forEach((card, i) => {
    const from = centre(card), w = card.offsetWidth, size = seat === 0 ? 0.45 : 0.95, turn = (i ? 1 : -1) * 20 + (from.x < to.x ? 120 : -120);
    $('fx').insertAdjacentHTML('beforeend', cardBack());
    const el = $('fx').lastElementChild;
    el.style.setProperty('--w', `${w}px`);
    const at = (p, s, r) => `translate(${p.x - el.offsetWidth / 2}px, ${p.y - el.offsetHeight / 2}px) rotate(${r}deg) scale(${s})`;
    const end = { x: to.x + (i ? 7 : -7), y: to.y + (i ? 3 : -3) };
    el.animate([{ transform: at(from, 1, 0), opacity: 1 }, { transform: at(end, size, turn), opacity: 0.9, offset: 0.72 }, { transform: at(end, size * 0.94, turn), opacity: 0 }],
      { duration: 560 * swing(), delay: i * 45, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'both' }).finished.catch(() => {}).finally(() => el.remove());
  });
}

/** Checking: two taps on the table. */
export function knock(seat) {
  if (still()) return;
  const box = $('fx').getBoundingClientRect(), from = seatPoint(seat), dx = box.width / 2 - from.x, dy = box.height * 0.45 - from.y;
  const reach = (box.width * (seat === 0 ? 0.11 : 0.17)) / Math.hypot(dx, dy);
  (seat === 0 ? $('hero-seat') : seatEls[seat - 1].querySelector('.avatar')).animate([0, 3, 0, 3, 0].map(y => ({ translate: `0 ${y}px` })), { duration: 280, easing: 'ease-in-out' });
  for (const delay of [40, 180]) {
    const el = document.createElement('div');
    el.className = 'knock';
    $('fx').append(el);
    const at = s => `translate(${from.x + dx * reach - el.offsetWidth / 2}px, ${from.y + dy * reach - el.offsetHeight / 2}px) scale(${s})`;
    el.animate([{ transform: at(0.25), opacity: 0.75 }, { transform: at(1), opacity: 0 }], { duration: 480, delay, easing: 'ease-out', fill: 'both' })
      .finished.catch(() => {}).finally(() => el.remove());
  }
}

export function tossEmoji(from, to, emoji) {
  if (document.hidden) return Promise.resolve();
  const el = document.createElement('div');
  el.className = 'fly-emoji';
  el.textContent = emoji;
  return fly(el, seatPoint(from), seatPoint(to), 700, 0, 360);
}

/** A face someone pulls, floating up from their seat. */
export function popEmoji(seat, emoji) {
  if (document.hidden) return;
  const el = document.createElement('div'), p = seatPoint(seat);
  el.className = 'fly-emoji';
  el.textContent = emoji;
  $('fx').append(el);
  const at = (dy, s) => `translate(${p.x - el.offsetWidth / 2}px, ${p.y - el.offsetHeight / 2 + dy}px) scale(${s})`;
  el.animate([
    { transform: at(6, 0.2), opacity: 0 }, { transform: at(-4, 1.35), opacity: 1, offset: 0.12 }, { transform: at(-6, 1.1), offset: 0.22 },
    { transform: at(-12, 1.1), opacity: 1, offset: 0.75 }, { transform: at(-30, 0.9), opacity: 0 }
  ], { duration: 2000, easing: 'ease-out', fill: 'both' }).finished.catch(() => {}).finally(() => el.remove());
}

/** For the pots you'll remember. */
export function confetti() {
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = $('fx').getBoundingClientRect(), root = getComputedStyle(document.documentElement);
  const colours = ['--accent', '--rank-hi', '--rank-mid', '--rank-lo'].map(v => root.getPropertyValue(v));
  for (let i = 0; i < 36; i++) {
    const el = document.createElement('div'), x = Math.random() * box.width, drift = (Math.random() - 0.5) * 90;
    el.className = 'confetti';
    el.style.background = colours[i % colours.length];
    $('fx').append(el);
    el.animate([
      { transform: `translate(${x}px, -20px) rotate(0)`, opacity: 1 }, { opacity: 1, offset: 0.8 },
      { transform: `translate(${x + drift}px, ${box.height * 0.95}px) rotate(${360 + Math.random() * 720}deg)`, opacity: 0 }
    ], { duration: 1700 + Math.random() * 1500, delay: Math.random() * 500, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' }).finished.catch(() => {}).finally(() => el.remove());
  }
}
