// Everyone else in a big tournament. Your own table is played out for real in
// table.js; the others play a simplified hand each time you play one, tuned so
// people go broke about as fast as they do at your table.
//
// t.field = { total, paid, pays, left, tables, finals, news, money, final }
//   tables  the other tables, each a list of [name, stack]
//   pays    prize for each paid place, first place first
//   gone    career rivals and the place they went out in, 0 while they're playing
//   finals  who finished where, paid places only: [{place, name}], name null for you

import { HANDLES } from '../data/players.js';
import { onlineNow, person } from './people.js';

export const SEATS = 6;
const pick = (arr, random) => arr[Math.floor(random() * arr.length)];

/* ------------------------------------------------------------------ prizes */

/** About the top 15% get paid, never less than one and a half buy-ins. Adds up to exactly what everyone paid in. `first` promises the winner a set amount. */
export function payouts(players, buyin, first = 0) {
  const paid = Math.max(1, Math.round(players * 0.15)), pool = players * buyin;
  const least = buyin * 1.5, spare = pool - (first ? first + least * (paid - 1) : least * paid);
  const share = Array.from({ length: paid }, (_, i) => (first && !i ? 0 : 1 / (i + 1)));
  const sum = share.reduce((a, b) => a + b, 0), step = buyin / 10;
  // Below the final table people are paid in groups.
  for (let from = SEATS; from < paid;) {
    const to = Math.min(paid, from + (from < 12 ? 3 : from < 18 ? 6 : from < 36 ? 9 : from < 90 ? 18 : 30));
    const mean = share.slice(from, to).reduce((a, b) => a + b, 0) / (to - from);
    share.fill(mean, from, to);
    from = to;
  }
  const pays = share.map(s => Math.floor((least + (spare * s) / sum) / step) * step);
  if (first) pays[0] = first;
  pays[first ? 1 : 0] += pool - pays.reduce((a, b) => a + b, 0);
  return pays;
}
/** The prize list of an event. In a satellite every prize is an entry to a bigger one. */
export const paysOf = ev => (ev.seats ? Array(ev.seats).fill((ev.field * ev.buyin) / ev.seats) : payouts(ev.field, ev.buyin, ev.first));

/** What finishing in this place is worth. */
export const prizeFor = (f, place) => f.pays[place - 1] || 0;

/* ------------------------------------------------------------------- setup */

/** Who turns up: people who are online and play about these stakes first, and faces you know a little more often. */
function entrants(ev, known, rivals, random, now) {
  const on = new Set(onlineNow(now));
  return HANDLES
    .map(n => [n, random() + (on.has(n) ? 0.8 : 0) - Math.abs(person(n).stake - ev.stake) * 0.35 + (known[n] ? 0.25 : 0) + (rivals.includes(n) ? 9 : 0)])
    .sort((a, b) => b[1] - a[1]).slice(0, ev.field - 1).map(([n]) => n);
}

/** @returns {{field: object, lineup: string[]}} the rest of the tournament, and who sits down with you */
export function createField(ev, { known = {}, rivals = [], random = Math.random, now = Date.now() } = {}) {
  const names = entrants(ev, known, rivals, random, now);
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  const count = Math.ceil(ev.field / SEATS);
  // Half the time a rival starts at your table (the seat next to yours is filled by the last of the first round).
  if (rivals.length && random() < 0.5) {
    const i = names.indexOf(pick(rivals, random));
    if (i >= 0) [names[i], names[count - 1]] = [names[count - 1], names[i]];
  }
  const groups = Array.from({ length: count }, () => []);
  groups[0].push(null); // you
  let k = 1;
  for (const n of names) groups[k++ % count].push(n);
  const pays = paysOf(ev);
  return {
    lineup: groups[0].filter(Boolean),
    field: { total: ev.field, paid: pays.length, pays, left: ev.field, tables: groups.slice(1).map(g => g.map(n => [n, ev.stack])), finals: [], news: [], money: false, final: false, ...(rivals.length && { gone: Object.fromEntries(rivals.map(n => [n, 0])) }) }
  };
}

/* ------------------------------------------------------------ other tables */

/** One hand at another table. Chips only ever move between two people, which is close enough. */
function playHand(g, bb, random) {
  if (g.length < 2) return;
  const a = pick(g, random);
  let b = pick(g, random);
  while (b === a) b = pick(g, random);
  const short = Math.min(a[1], b[1]) / bb, r = random();
  let size, edge = 0.22;
  if (r < 0.5) size = 1 + random() * 0.6; // the blinds, or a small bet
  else if (r > 0.9 || (short < 14 && random() < 0.36 - short * 0.014)) { size = Infinity; edge = 0.1; }
  else if (r < 0.8) size = 2.5 + random() * 6;
  else size = 8 + random() * 22;
  const wins = random() < 0.5 + (person(a[0]).trait.iq - person(b[0]).trait.iq) * edge;
  const [w, l] = wins ? [a, b] : [b, a];
  const d = Math.min(w[1], l[1], size === Infinity ? Infinity : Math.max(1, Math.round((size * bb) / 25) * 25));
  w[1] += d;
  l[1] -= d;
}

/** A hand at every other table. Returns who went broke: [{name, had}]. */
export function playOthers(f, bb, random) {
  const out = [];
  for (const g of f.tables) {
    const had = new Map(g);
    if (random() < 0.94) playHand(g, bb, random); // some tables are slower
    const broke = g.findIndex(m => m[1] <= 0); // at most one: two people play the hand
    if (broke >= 0) {
      const [[name]] = g.splice(broke, 1);
      out.push({ name, had: had.get(name) });
    }
  }
  return out;
}

/** Give places to everyone who went broke in the same hand; whoever started it with more chips finishes higher. */
export function eliminate(f, busts) {
  busts.sort((a, b) => a.had - b.had);
  for (const b of busts) {
    b.place = f.left--;
    if (f.gone && Object.hasOwn(f.gone, b.name)) f.gone[b.name] = b.place;
    if (b.place <= f.paid) f.finals.unshift({ place: b.place, name: b.name });
    f.news = [{ place: b.place, name: b.name }, ...f.news].slice(0, 12);
  }
  return busts;
}

/**
 * Close tables that are no longer needed and even out the rest. Works in place on lists
 * of members and never moves anyone it doesn't have to.
 * @param {any[][]} groups
 * @param {(m) => boolean} fixed members who are only moved when their table closes
 */
export function regroupTables(groups, random, fixed = () => false) {
  const left = groups.reduce((s, g) => s + g.length, 0), need = Math.max(1, Math.ceil(left / SEATS));
  const smallest = () => groups.reduce((a, b) => (b.length < a.length ? b : a));
  while (groups.length > need) {
    const low = smallest().length;
    const closing = pick(groups.filter(g => g.length === low), random);
    groups.splice(groups.indexOf(closing), 1);
    for (const m of closing) smallest().push(m);
  }
  for (;;) {
    const big = groups.reduce((a, b) => (b.length > a.length ? b : a)), small = smallest();
    if (big.length - small.length < 2) return groups;
    const movable = big.filter(m => !fixed(m));
    const m = pick(movable, random);
    big.splice(big.indexOf(m), 1);
    small.push(m);
  }
}

/** Play the tournament to its end without you, so there's a winner to read about. */
export function playOut(t, ev, random) {
  const f = t.field;
  let level = t.level, hands = 0;
  const chips = p => p.stack + (t.phase === 'idle' ? 0 : p.totalBet);
  f.tables.push(t.players.filter(p => !p.isHero && !p.gone && !p.busted && chips(p) > 0).map(p => [p.name, chips(p)]));
  f.tables = f.tables.filter(g => g.length);
  while (f.left > 1 && hands < 5000) {
    if (++hands % ev.hands === 0) level = Math.min(ev.levels.length, level + 1);
    regroupTables(f.tables, random);
    eliminate(f, playOthers(f, ev.levels[level - 1][1], random));
  }
  const champion = f.tables.flat()[0];
  if (champion) f.finals.unshift({ place: 1, name: champion[0] });
}

/* ------------------------------------------------------------------ status */

/** Everyone still in, biggest stack first: [{name, stack, you}]. Chips in a running pot still count as yours. */
export function standings(t) {
  const here = t.players.filter(p => !p.gone && !p.busted).map(p => ({ name: p.name, stack: p.stack + (t.phase === 'idle' ? 0 : p.totalBet), you: p.isHero }));
  return [...here, ...t.field.tables.flat().map(([name, stack]) => ({ name, stack, you: false }))].sort((a, b) => b.stack - a.stack);
}

/** Players still to go before the prizes start, or 0. */
export const toMoney = f => Math.max(0, f.left - f.paid);
export const onBubble = f => toMoney(f) > 0 && toMoney(f) <= Math.max(1, Math.round(f.paid * 0.12));

/**
 * How much someone has to lose by going broke now, 0 to 1. Highest just before the money
 * for a middling stack; the desperate and the reckless hardly feel it.
 */
export function pressure(t, p) {
  const f = t.field;
  if (!f || p.isHero) return 0;
  const away = toMoney(f);
  let heat = away ? Math.max(0, 1 - away / Math.max(3, f.paid * 0.5)) : 0;
  if (!away && f.left > 1) {
    const now = prizeFor(f, f.left), next = prizeFor(f, f.left - 1);
    heat = f.left <= SEATS + 1 ? 0.45 : next > now ? 0.4 : 0.1;
  }
  const bbs = (p.stack + p.bet) / t.bb;
  const afford = bbs < 5 ? 0.25 : bbs < 9 ? 0.7 : 1;
  return heat * afford * (0.35 + p.trait.iq * 0.65) * (1.25 - p.trait.nerve * 0.5);
}
