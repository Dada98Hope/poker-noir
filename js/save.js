// What a save contains and every way it can change. All changes go through
// applyOp(), and anything read from outside goes through sanitizeState().

import { BACKS, FACES } from './data/decks.js';
import { EVENTS } from './data/tiers.js';
import { BROKE, STAGES, WEEKS, backerCut, canMoveUp, crownOther, eventById, mainEvent, newCareer, pointsFor, race, rivalsPlay } from './career.js';
import { HANDLES } from './data/players.js';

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
  trSize: between(2, 6), qpTierIdx: between(0, 3), trTierIdx: between(0, 3), trBig: bool, trEvent: oneOf(...EVENTS.filter(e => !e.career).map(e => e.id)),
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
  bankroll: START_BANKROLL, stats: emptyStats(), cfg: { ...DEFAULT_CFG }, cfgTs: {}, notes: {}, people: {}, career: null,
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

const eventOk = id => EVENTS.some(e => e.id === id);

function cleanCareer(raw) {
  if (!isObj(raw)) return null;
  // Careers from 3.9 had no rivals or champion yet; they get the same ones every time the old save is read.
  const c = newCareer(count(raw.seed) || 1 + count(raw.bank)), who = n => (n === '' || HANDLES.includes(n) ? n : null), list = (a, max) => (Array.isArray(a) ? a : []).filter(isObj).slice(-max);
  for (const k of ['bank', 'debt', 'cashes', 'finals', 'pts', 'poy']) c[k] = count(raw[k]);
  c.net = int(raw.net);
  c.stage = Math.min(STAGES.length - 1, count(raw.stage));
  c.season = Math.max(1, count(raw.season));
  c.week = Math.min(WEEKS, Math.max(1, count(raw.week)));
  c.ticket = eventOk(raw.ticket) ? raw.ticket : '';
  c.seat = raw.seat === true;
  c.champ = who(raw.champ) ?? c.champ;
  const rivals = list(raw.rivals, 3).filter(r => who(r.name)).map(r => ({ name: r.name, pts: count(r.pts), ev: eventOk(r.ev) ? r.ev : '', place: count(r.place) }));
  if (new Set(rivals.map(r => r.name)).size === 3) c.rivals = rivals;
  c.recap = raw.recap === true;
  c.results = list(raw.results, WEEKS).filter(r => eventOk(r.ev)).map(r => ({ week: count(r.week), ev: r.ev, room: text(r.room, 24), place: count(r.place), field: count(r.field), prize: count(r.prize), ...(r.ticket === true && { ticket: true }) }));
  c.history = list(raw.history, 30).map(h => ({ champ: who(h.champ), poy: who(h.poy), season: count(h.season), stage: Math.min(STAGES.length - 1, count(h.stage)), played: count(h.played), cashes: count(h.cashes), wins: count(h.wins), net: int(h.net), best: isObj(h.best) && eventOk(h.best.ev) ? { ev: h.best.ev, place: count(h.best.place), field: count(h.best.field) } : null }));
  const won = Array.isArray(raw.trophies) ? list(raw.trophies, 200) : [...c.history.filter(h => h.best?.place === 1).map(h => ({ season: h.season, ev: h.best.ev })), ...c.results.filter(r => r.place === 1).map(r => ({ season: c.season, ev: r.ev }))];
  c.trophies = won.filter(x => eventOk(x.ev) && !eventById(x.ev).seats).map(x => ({ season: count(x.season), ev: x.ev }));
  return c;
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
  s.career = cleanCareer(raw.career);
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

/** The week is over; after the last one the season is summed up and a new one begins. `champ` is who won the Main Event, if you played it. */
function nextWeek(c, champ = null) {
  if (++c.week <= WEEKS) return;
  const main = c.results.filter(r => !r.ev.startsWith('sat-'));
  const best = main.slice().sort((a, b) => b.prize - a.prize || a.place / a.field - b.place / b.field)[0];
  c.champ = champ ?? crownOther(c.seed, c.season, c.rivals.map(r => r.name));
  const top = race(c)[0], poy = top.pts ? top.name : null;
  if (poy === '') c.poy++;
  c.history = [...c.history, {
    champ: c.champ, poy,
    season: c.season, stage: c.stage, played: c.results.length, cashes: main.filter(r => r.prize).length, wins: main.filter(r => r.place === 1).length, net: c.net,
    best: best ? { ev: best.ev, place: best.place, field: best.field } : null
  }].slice(-30);
  for (const r of c.rivals) r.pts = 0;
  Object.assign(c, { season: c.season + 1, week: 1, net: 0, pts: 0, seat: false, results: [], recap: true });
}

const CAREER = {
  /** Chips moving between career money and a cash table: {d, gain}. The backer shares in what you won there. */
  carBank(c, op) {
    if (!Number.isFinite(op.d) || c.bank + op.d < 0) return false;
    const cut = backerCut(c, num(op.gain));
    c.bank = count(c.bank + num(op.d) - cut);
    c.debt -= cut;
    c.net = int(c.net + num(op.gain) - cut);
  },
  /** Entering a tournament: {ev, cost, ticket} */
  carEntry(c, op) {
    const cost = count(op.cost);
    if (cost > c.bank) return false;
    c.bank -= cost;
    c.net -= cost;
    if (op.ticket && op.ev === 'wson') c.seat = false;
    else if (op.ticket) c.ticket = '';
  },
  /** How it went: {ev, room, place, field, prize, ticket, rivals: {name: place}, champ}. Uses up the week. */
  carResult(c, op) {
    if (!eventOk(op.ev)) return false;
    const prize = count(op.prize), cut = backerCut(c, prize), place = count(op.place), stage = STAGES.findIndex(x => op.ev === x.event || op.ev === `${x.event}-final`);
    c.bank += prize - cut;
    c.debt -= cut;
    c.net += prize - cut;
    if (stage >= c.stage || op.ev === 'wson') {
      if (prize) c.cashes++;
      if (place <= 6) c.finals++;
    }
    if (op.ticket === 'wson') c.seat = true;
    else if (eventOk(op.ticket)) c.ticket = op.ticket;
    const ev = eventById(op.ev);
    c.pts += pointsFor(ev, place);
    if (place === 1 && !ev.seats) push(c.trophies, { season: c.season, ev: op.ev }, 200);
    rivalsPlay(c, ev.seats ? mainEvent(c) : op.ev, isObj(op.rivals) ? op.rivals : null);
    c.results.push({ week: c.week, ev: op.ev, room: text(op.room, 24), place, field: count(op.field), prize, ...(eventOk(op.ticket) && { ticket: true }) });
    nextWeek(c, op.ev !== 'wson' ? null : place === 1 ? '' : HANDLES.includes(op.champ) ? op.champ : null);
  },
  carSkip(c) {
    rivalsPlay(c, mainEvent(c));
    nextWeek(c);
  },
  carUp(c) {
    if (!canMoveUp(c)) return false;
    Object.assign(c, { stage: c.stage + 1, cashes: 0, finals: 0 });
  },
  /** Broke: someone who believes in you puts up new money. */
  carBacker(c) {
    if (c.bank >= BROKE) return false;
    const { stake } = STAGES[c.stage];
    c.bank += stake;
    c.debt += stake;
  },
  carSeen(c) { c.recap = false; }
};

const OPS = {
  carStart(s, op) {
    if (s.career) return false;
    s.career = newCareer(count(op.seed) || 1);
  },
  carEnd(s) { s.career = null; },
  ...Object.fromEntries(Object.entries(CAREER).map(([k, fn]) => [k, (s, op) => (s.career ? fn(s.career, op) : false)])),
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
  /** One finished hand: {m: mode, rec, chips}. `chips` means the amounts aren't money from the bankroll: tournament chips, or career play. rec.with is who was at the table, rec.rival who you won from or lost to. */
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
    if (op.m === 'quick' && !op.chips) {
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
      if (op.m === 'quick' && !op.chips && r.rival?.name === name) p.net = int(p.net + num(r.rival.d));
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
