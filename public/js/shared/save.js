// The save file and every way it can change.
//
// This module runs both in the browser and on the server. The client never sends
// "here is my new bankroll"; it sends small operations ("won this hand", "bought in
// for 1,000"). Both sides apply them with the same code, so progress made offline on
// two phones adds up instead of one phone overwriting the other.

export const START_BANKROLL = 5000;
export const RELOAD_BELOW = 500;
export const RELOAD_AMOUNT = 1000;
export const MAX_OPS_PER_SYNC = 200;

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

/* ---------------------------------------------------------------- settings */

export const DEFAULT_CFG = {
  theme: 'noir', deckStyle: '2color', speed: 1, sound: true, autoMuck: true, revealTraits: false,
  chatEnabled: true, showTicker: true, showBB: false, autoDeal: true, shotClock: true,
  heroName: 'You', heroCountry: 'CZ', qpSize: 6, qpTierIdx: 1, qpBuyin: 1000, trSize: 6, trTierIdx: 1
};

const CFG_OK = {
  theme: oneOf('noir', 'realistic', 'light-pastel', 'dark-pastel', 'contrast', 'retro'),
  deckStyle: oneOf('2color', 'mono', '4color'),
  speed: oneOf(0.7, 1, 2),
  sound: bool, autoMuck: bool, revealTraits: bool, chatEnabled: bool, showTicker: bool,
  showBB: bool, autoDeal: bool, shotClock: bool,
  heroName: v => typeof v === 'string' && v.length >= 1 && v.length <= 16,
  heroCountry: v => typeof v === 'string' && /^[A-Z]{2}$/.test(v),
  qpSize: between(2, 6), trSize: between(2, 6), qpTierIdx: between(0, 3), trTierIdx: between(0, 3),
  qpBuyin: between(1, 1e6)
};
const cfgOk = (k, v) => Object.hasOwn(CFG_OK, k) && CFG_OK[k](v);

const TAGS = ['', 'shark', 'fish', 'nit', 'maniac', 'reg'];
const MAX_NOTES = 500;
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

const emptyStats = () => ({ quick: emptyBucket(), tourney: emptyBucket(), allTrend: [0], tPlayed: 0, tWon: 0 });

export const newState = () => ({
  bankroll: START_BANKROLL, stats: emptyStats(), cfg: { ...DEFAULT_CFG }, cfgTs: {}, notes: {}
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
    .map(h => ({ ts: count(h.ts), hole: cleanHole(h.hole), label: text(h.label, 48), net: int(h.net) }));
  return b;
}

/** Turn any untrusted object (server upload, backup code, v1 save) into a valid state. */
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
  }
  if (isObj(raw.cfg)) for (const k of Object.keys(CFG_OK)) if (cfgOk(k, raw.cfg[k])) s.cfg[k] = raw.cfg[k];
  if (isObj(raw.cfgTs)) for (const k of Object.keys(CFG_OK)) if (raw.cfgTs[k]) s.cfgTs[k] = count(raw.cfgTs[k]);
  const notes = isObj(raw.notes) ? raw.notes : isObj(raw.playerNotes) ? raw.playerNotes : {};
  for (const [name, n] of Object.entries(notes).slice(0, MAX_NOTES)) {
    if (noteNameOk(name) && isObj(n)) {
      s.notes[name] = { tag: TAGS.includes(n.tag) ? n.tag : '', note: text(n.note, 300), ts: count(n.ts) };
    }
  }
  return s;
}

/** Bankroll as shown and spent. The ledger itself may dip below zero while two offline phones are merging. */
export const bankrollOf = s => Math.max(0, s.bankroll);

/* -------------------------------------------------------------- operations */

const push = (arr, v, max) => { arr.push(v); if (arr.length > max) arr.shift(); };
const pushAllTrend = s => push(s.stats.allTrend, s.stats.quick.net + s.stats.tourney.net, 60);
const bucketFor = (s, m) => (m === 'quick' ? s.stats.quick : m === 'tourney' ? s.stats.tourney : null);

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
  entry(s, op) {
    s.bankroll -= count(op.cost);
    s.stats.tPlayed++;
  },
  prize(s, op) {
    s.bankroll = int(s.bankroll + count(op.amount));
    s.stats.tWon++;
  },
  /** One finished hand: {m: mode, rec} */
  hand(s, op) {
    const b = bucketFor(s, op.m), r = op.rec;
    if (!b || !isObj(r) || !Number.isFinite(r.net)) return false;
    const net = int(r.net);
    b.hands++;
    if (r.won) b.handsWon++;
    b.net = int(b.net + net);
    b.bbWon = num(b.bbWon + net / Math.max(1, num(r.bb, 1)));
    b.bigPot = Math.max(b.bigPot, count(r.pot));
    for (const k of ['vpip', 'pfr', 'threeBet', 'threeBetOpp', 'sawFlop', 'wtsd', 'wsd', 'cbet', 'cbetOpp', 'foldCbet', 'foldCbetOpp', 'uncontested']) if (r[k]) b[k]++;
    b.aggActs += Math.min(20, count(r.aggActs));
    b.callActs += Math.min(20, count(r.callActs));
    if (between(0, 9)(r.dist)) b.dist[r.dist]++;
    if (between(0, 8)(r.cat) && r.cat > b.bestCat) {
      b.bestCat = r.cat;
      b.bestLabel = text(r.label, 48);
    }
    push(b.trend, b.net, 60);
    pushAllTrend(s);
    b.recent.unshift({ ts: count(op.ts), hole: cleanHole(r.hole), label: text(r.label, 48), net });
    // Hands from an offline phone can arrive after newer ones.
    b.recent.sort((x, y) => y.ts - x.ts);
    b.recent.length = Math.min(25, b.recent.length);
  },
  /** Chips given up outside a hand, e.g. forfeiting a tournament: {m, d} */
  adjust(s, op) {
    const b = bucketFor(s, op.m);
    if (!b || !Number.isFinite(op.d)) return false;
    b.net = int(b.net + num(op.d));
    push(b.trend, b.net, 60);
    pushAllTrend(s);
  },
  /** Settings: {set: {key: value}}. The most recent change to each key wins, whichever phone made it. */
  cfg(s, op) {
    if (!isObj(op.set)) return false;
    for (const [k, v] of Object.entries(op.set)) {
      if (cfgOk(k, v) && op.ts >= (s.cfgTs[k] || 0)) {
        s.cfg[k] = v;
        s.cfgTs[k] = op.ts;
      }
    }
  },
  /** Opponent note: {name, tag, note}. Also latest-change-wins. */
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
  },
  /** Restore from a backup code. Replaces everything. */
  import(s, op) {
    if (!isObj(op.state)) return false;
    Object.assign(s, sanitizeState(op.state));
  }
};

/** Apply one operation in place. Returns false if it was invalid or had no effect. */
export function applyOp(state, op) {
  if (!isObj(op) || !Object.hasOwn(OPS, op.t)) return false;
  return OPS[op.t](state, { ...op, ts: count(op.ts) }) !== false;
}

export const opIdOk = id => typeof id === 'string' && /^[\w:-]{8,80}$/.test(id);

/* ---------------------------------------------------------------- accounts */

export function credentialError(nick, pass) {
  if (typeof nick !== 'string' || !/^[A-Za-z0-9_-]{3,16}$/.test(nick)) return 'Nicknames are 3–16 letters, numbers, _ or -.';
  if (typeof pass !== 'string' || pass.length < 8) return 'Passwords need at least 8 characters.';
  if (pass.length > 128) return 'Passwords can be at most 128 characters.';
  return '';
}
