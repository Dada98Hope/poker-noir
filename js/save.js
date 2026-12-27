// What a save contains and every way it can change. All changes go through
// applyOp(), and anything read from outside goes through sanitizeState().

import { BACKS, FACES } from './data/decks.js';
import { EVENTS } from './data/tiers.js';

export const START_BANKROLL = 5000;
export const RELOAD_BELOW = 500;
export const RELOAD_AMOUNT = 1000;

// Also bounds timestamps, so it must stay well above Date.now() (about 1.8e12).
const LIMIT = 1e15;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, d = 0) => (Number.isFinite(v) ? Math.max(-LIMIT, Math.min(LIMIT, v)) : d);
const int = (v, d = 0) => Math.round(num(v, d));
const count = v => Math.max(0, int(v));
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const oneOf = (...opts) => v => opts.includes(v);
const between = (lo, hi) => v => Number.isInteger(v) && v >= lo && v <= hi;
const bool = v => typeof v === 'boolean';

/** Number of the week a time falls in, starting Mondays (UTC). */
export const weekOf = ts => Math.floor((ts / 864e5 + 3) / 7);

/* ---------------------------------------------------------------- settings */

export const DEFAULT_CFG = {
  lang: 'en', theme: 'noir', deckStyle: '2color', cardFace: 'classic', cardBack: 'theme', speed: 1, sound: true, ambience: true, reactions: true, autoMuck: true, revealTraits: false,
  chatEnabled: true, showTicker: true, showBB: false, handBar: true, autoDeal: true, shotClock: true,
  heroName: 'You', heroCountry: 'CZ', qpTierIdx: 1, qpBuyin: 1000, trSize: 6, trTierIdx: 1, trBig: true, trEvent: 'owl'
};

const CFG_OK = {
  theme: oneOf('noir', 'realistic', 'light-pastel', 'dark-pastel', 'contrast', 'retro', 'velvet', 'ocean', 'neon', 'cabin', 'winter', 'monaco'),
  lang: oneOf('en', 'cs'),
  deckStyle: oneOf('2color', 'mono', '4color'),
  cardFace: oneOf(...FACES.map(f => f.id)), cardBack: oneOf(...BACKS.map(b => b.id)),
  speed: oneOf(0.7, 1, 2),
  sound: bool, ambience: bool, reactions: bool, autoMuck: bool, revealTraits: bool, chatEnabled: bool, showTicker: bool,
  showBB: bool, handBar: bool, autoDeal: bool, shotClock: bool,
  heroName: v => typeof v === 'string' && v.length >= 1 && v.length <= 16,
  heroCountry: v => typeof v === 'string' && /^[A-Z]{2}$/.test(v),
  trSize: between(2, 6), qpTierIdx: between(0, 3), trTierIdx: between(0, 3), trBig: bool, trEvent: oneOf(...EVENTS.map(e => e.id)),
  qpBuyin: between(1, 1e6)
};
const cfgOk = (k, v) => Object.hasOwn(CFG_OK, k) && CFG_OK[k](v);

const TAGS = ['', 'shark', 'fish', 'nit', 'maniac', 'reg'];
const MAX_NOTES = 1000, MAX_PEOPLE = 1000;
const vibe = v => Math.max(-10, Math.min(10, int(v))); // how someone feels about you
// Names are used as object keys; the prefix check keeps "__proto__" and friends out.
const noteNameOk = n => typeof n === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/.test(n) && !(n in {});

/* ------------------------------------------------------------------- state */

export function emptyBucket() {
  return {
    hands: 0, handsWon: 0, net: 0, bbWon: 0, bigPot: 0, bestCat: -1, bestLabel: '—',
    vpip: 0, pfr: 0, threeBet: 0, threeBetOpp: 0, aggActs: 0, callActs: 0,
    sawFlop: 0, wtsd: 0, wsd: 0, cbet: 0, cbetOpp: 0, foldCbet: 0, foldCbetOpp: 0, uncontested: 0,
    dist: Array(10).fill(0), trend: [0], recent: []
  };
}

const emptyStats = () => ({ quick: emptyBucket(), tourney: emptyBucket(), allTrend: [0], tPlayed: 0, tWon: 0, tCash: 0 });

export const newState = () => ({
  bankroll: START_BANKROLL, stats: emptyStats(), cfg: { ...DEFAULT_CFG }, cfgTs: {}, notes: {}, people: {},
  week: { id: 0, net: 0, hands: 0 } // cash results since Monday, for the weekly ranking
});

const COUNTERS = ['hands', 'handsWon', 'vpip', 'pfr', 'threeBet', 'threeBetOpp', 'aggActs', 'callActs', 'sawFlop',
  'wtsd', 'wsd', 'cbet', 'cbetOpp', 'foldCbet', 'foldCbetOpp', 'uncontested', 'bigPot'];

const cleanHole = h => (Array.isArray(h) ? h : []).slice(0, 2)
  .filter(c => isObj(c) && between(2, 14)(c.r) && 'shdc'.includes(c.s) && c.s.length === 1)
  .map(({ r, s }) => ({ r, s }));

const cleanTrend = a => {
  const t = (Array.isArray(a) ? a : []).slice(-60).map(v => int(v));
  return t.length ? t : [0];
};

function cleanBucket(raw) {
  const b = emptyBucket();
  if (!isObj(raw)) return b;
  for (const k of COUNTERS) b[k] = count(raw[k]);
  b.net = int(raw.net);
  b.bbWon = num(raw.bbWon);
  b.bestCat = between(-1, 8)(raw.bestCat) ? raw.bestCat : -1;
  b.bestLabel = text(raw.bestLabel, 48) || '—';
  b.dist = b.dist.map((_, i) => count(raw.dist?.[i]));
  b.trend = cleanTrend(raw.trend);
  b.recent = (Array.isArray(raw.recent) ? raw.recent : []).slice(0, 25).filter(isObj)
    .map(h => ({ ts: count(h.ts), hole: cleanHole(h.hole), label: text(h.label, 48), net: int(h.net), ...(h.chips === true && { chips: true }) }));
  return b;
}

/** Turn any untrusted object (imported file, older save) into a valid state. */
export function sanitizeState(raw) {
  const s = newState();
  if (!isObj(raw)) return s;
  const bank = raw.bankroll ?? raw.profile?.bankroll; // v1 kept it under profile
  if (Number.isFinite(bank)) s.bankroll = int(bank);
  if (isObj(raw.stats)) {
    s.stats.quick = cleanBucket(raw.stats.quick);
    s.stats.tourney = cleanBucket(raw.stats.tourney);
    s.stats.allTrend = cleanTrend(raw.stats.allTrend);
    s.stats.tPlayed = count(raw.stats.tPlayed);
    s.stats.tWon = count(raw.stats.tWon);
    s.stats.tCash = Math.max(s.stats.tWon, count(raw.stats.tCash));
  }
  if (isObj(raw.cfg)) for (const k of Object.keys(CFG_OK)) if (cfgOk(k, raw.cfg[k])) s.cfg[k] = raw.cfg[k];
  if (isObj(raw.cfgTs)) for (const k of Object.keys(CFG_OK)) if (raw.cfgTs[k]) s.cfgTs[k] = count(raw.cfgTs[k]);
  const notes = isObj(raw.notes) ? raw.notes : isObj(raw.playerNotes) ? raw.playerNotes : {};
  for (const [name, n] of Object.entries(notes).slice(0, MAX_NOTES)) {
    if (noteNameOk(name) && isObj(n)) {
      s.notes[name] = { tag: TAGS.includes(n.tag) ? n.tag : '', note: text(n.note, 300), ts: count(n.ts) };
    }
  }
  if (isObj(raw.week)) s.week = { id: count(raw.week.id), net: int(raw.week.net), hands: count(raw.week.hands) };
  if (isObj(raw.people)) for (const [name, p] of Object.entries(raw.people).slice(0, MAX_PEOPLE)) {
    if (noteNameOk(name) && isObj(p)) s.people[name] = { hands: count(p.hands), net: int(p.net), vibe: vibe(p.vibe), ts: count(p.ts) };
  }
  return s;
}

/** Bankroll as shown and spent. */
export const bankrollOf = s => Math.max(0, s.bankroll);

/* -------------------------------------------------------------- operations */

/** Your shared history with a regular, started on first meeting. Null if it can't be recorded. */
function known(s, name) {
  if (!noteNameOk(name)) return null;
  if (!s.people[name] && Object.keys(s.people).length >= MAX_PEOPLE) return null;
  return s.people[name] ||= { hands: 0, net: 0, vibe: 0, ts: 0 };
}

const push = (arr, v, max) => { arr.push(v); if (arr.length > max) arr.shift(); };
const pushAllTrend = s => push(s.stats.allTrend, s.stats.quick.net + s.stats.tourney.net, 60);
const bucketFor = (s, m) => (m === 'quick' ? s.stats.quick : m === 'tourney' ? s.stats.tourney : null);

function bookPrize(s, d) {
  const b = s.stats.tourney;
  b.net = int(b.net + d);
  push(b.trend, b.net, 60);
  pushAllTrend(s);
}

const OPS = {
  /** Chips moving between bankroll and a table: {d} */
  bank(s, op) {
    if (!Number.isFinite(op.d)) return false;
    s.bankroll = int(s.bankroll + num(op.d));
  },
  reload(s) {
    if (bankrollOf(s) >= RELOAD_BELOW) return false;
    s.bankroll = bankrollOf(s) + RELOAD_AMOUNT;
  },
  /** Entering a tournament: {cost, big}. In small ones a chip is worth a dollar, so hands add up to the result; in big ones the money is booked here. */
  entry(s, op) {
    s.bankroll -= count(op.cost);
    s.stats.tPlayed++;
    if (op.big) bookPrize(s, -count(op.cost));
  },
  /** A prize: {amount, place, big} */
  prize(s, op) {
    s.bankroll = int(s.bankroll + count(op.amount));
    s.stats.tCash++;
    if ((op.place ?? 1) === 1) s.stats.tWon++;
    if (op.big) bookPrize(s, count(op.amount));
  },
  /** One finished hand: {m: mode, rec, chips}. `chips` means the amounts are tournament chips, not money. rec.with is who was at the table, rec.rival who you won from or lost to. */
  hand(s, op) {
    const b = bucketFor(s, op.m), r = op.rec;
    if (!b || !isObj(r) || !Number.isFinite(r.net)) return false;
    const net = int(r.net);
    b.hands++;
    if (r.won) b.handsWon++;
    if (!op.chips) b.net = int(b.net + net);
    b.bbWon = num(b.bbWon + net / Math.max(1, num(r.bb, 1)));
    if (!op.chips) b.bigPot = Math.max(b.bigPot, count(r.pot));
    for (const k of ['vpip', 'pfr', 'threeBet', 'threeBetOpp', 'sawFlop', 'wtsd', 'wsd', 'cbet', 'cbetOpp', 'foldCbet', 'foldCbetOpp', 'uncontested']) if (r[k]) b[k]++;
    b.aggActs += Math.min(20, count(r.aggActs));
    b.callActs += Math.min(20, count(r.callActs));
    if (between(0, 9)(r.dist)) b.dist[r.dist]++;
    if (between(0, 8)(r.cat) && r.cat > b.bestCat) {
      b.bestCat = r.cat;
      b.bestLabel = text(r.label, 48);
    }
    if (op.m === 'quick') {
      const id = weekOf(count(op.ts));
      if (s.week.id !== id) s.week = { id, net: 0, hands: 0 };
      s.week.net = int(s.week.net + net);
      s.week.hands++;
    }
    if (!op.chips) {
      push(b.trend, b.net, 60);
      pushAllTrend(s);
    }
    b.recent.unshift({ ts: count(op.ts), hole: cleanHole(r.hole), label: text(r.label, 48), net, ...(op.chips && { chips: true }) });
    b.recent.sort((x, y) => y.ts - x.ts);
    b.recent.length = Math.min(25, b.recent.length);
    for (const name of (Array.isArray(r.with) ? r.with : []).slice(0, 5)) {
      const p = known(s, name);
      if (!p) continue;
      p.hands++;
      p.ts = Math.max(p.ts, count(op.ts));
      // Tournament chips aren't money.
      if (op.m === 'quick' && r.rival?.name === name) p.net = int(p.net + num(r.rival.d));
    }
  },
  /** Someone warmed to you, or didn't: {name, d} */
  vibe(s, op) {
    const p = known(s, op.name);
    if (!p || !Number.isFinite(op.d)) return false;
    p.vibe = vibe(p.vibe + num(op.d));
  },
  /** Chips given up outside a hand, e.g. forfeiting a tournament: {m, d} */
  adjust(s, op) {
    const b = bucketFor(s, op.m);
    if (!b || !Number.isFinite(op.d)) return false;
    b.net = int(b.net + num(op.d));
    push(b.trend, b.net, 60);
    pushAllTrend(s);
  },
  /** Settings: {set: {key: value}}. */
  cfg(s, op) {
    if (!isObj(op.set)) return false;
    for (const [k, v] of Object.entries(op.set)) {
      if (cfgOk(k, v) && op.ts >= (s.cfgTs[k] || 0)) {
        s.cfg[k] = v;
        s.cfgTs[k] = op.ts;
      }
    }
  },
  /** Opponent note: {name, tag, note}. */
  note(s, op) {
    if (!noteNameOk(op.name)) return false;
    const old = s.notes[op.name];
    if (old && old.ts > op.ts) return false;
    if (!old && Object.keys(s.notes).length >= MAX_NOTES) return false;
    s.notes[op.name] = { tag: TAGS.includes(op.tag) ? op.tag : '', note: text(op.note, 300), ts: op.ts };
  },
  reset(s) {
    s.bankroll = START_BANKROLL;
    s.stats = emptyStats();
    s.people = {};
    s.week = { id: 0, net: 0, hands: 0 };
  }
};

/** Apply one operation in place. Returns false if it was invalid or had no effect. */
export function applyOp(state, op) {
  if (!isObj(op) || !Object.hasOwn(OPS, op.t)) return false;
  return OPS[op.t](state, { ...op, ts: count(op.ts) }) !== false;
}
