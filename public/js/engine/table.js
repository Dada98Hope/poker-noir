// No-Limit Hold'em table as a plain-JSON state machine.
//
// Everything about a table lives in one serialisable object, so it can be saved
// after every step and resumed mid-hand if the phone kills the app. The UI drives
// it by looking at `t.phase`:
//
//   'act'      -> waiting for t.turn; call act(t, action)
//   'deal'     -> betting round finished; call dealStreet(t)
//   'showdown' -> call settle(t)
//   'idle'     -> hand over (t.result set) or table fresh; call startHand(t)
//
// Seat 0 is always the human player ("hero").

import { bestHand, cardText, shuffledDeck } from './cards.js';
import { CASH_TIERS, TOURNEY_TIERS } from '../data/tiers.js';
import { AVATAR_KEYS } from '../data/avatars.js';
import { COUNTRIES, HANDLES, PERSONALITIES, VIP_TIERS } from '../data/players.js';

export const HANDS_PER_LEVEL = 6;
export const MAX_TIMEBANK = 3;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (arr, random) => arr[Math.floor(random() * arr.length)];

/* ------------------------------------------------------------------ queries */

export const isCash = t => t.mode === 'quick';
export const tierOf = t => (isCash(t) ? CASH_TIERS : TOURNEY_TIERS)[t.tier];
export const inHand = t => t.players.filter(p => !p.folded && p.hole.length === 2);
export const canPlay = p => !p.busted && !p.sittingOut && p.stack > 0;
const canAct = t => inHand(t).filter(p => !p.allIn);
const needsToAct = (t, p) => !p.folded && !p.allIn && p.hole.length === 2 && (p.actedTo === null || p.bet < t.currentBet);
const money = (t, n) => (isCash(t) ? '$' : '') + Math.round(n).toLocaleString('en-US');

/** What a seat may legally do right now. `minTo`/`maxTo` are total bets for the street. */
export function legal(t, seat) {
  const p = t.players[seat];
  const toCall = Math.max(0, t.currentBet - p.bet);
  const maxTo = p.bet + p.stack;
  const minTo = Math.min(maxTo, t.currentBet === 0 ? t.bb : t.currentBet + t.minRaise);
  // An all-in for less than a full raise does not reopen raising for players who already acted.
  const reopened = p.actedTo === null || t.currentBet - p.actedTo >= t.minRaise;
  const opponentCanRespond = canAct(t).some(o => o.id !== seat);
  return {
    toCall,
    callAmount: Math.min(p.stack, toCall),
    canRaise: p.stack > toCall && reopened && opponentCanRespond,
    minTo,
    maxTo
  };
}

export function pushLog(t, msg) {
  t.log.push(msg);
  if (t.log.length > 120) t.log.shift();
}

/* ------------------------------------------------------------ table creation */

const newTableId = () => globalThis.crypto.randomUUID();
const tableNumber = random => 1000 + Math.floor(random() * 8999);
const emptyRead = () => ({ hands: 0, vpip: 0, pfr: 0, aggActs: 0, callActs: 0, bigBets: 0, bluffsCaught: 0 });

const seatFields = () => ({
  hole: [], bet: 0, totalBet: 0, actedTo: null, folded: true, allIn: false,
  busted: false, sittingOut: false, last: null
});

function pickPersonality(t, random) {
  const regs = new Set(['TAG Shark', 'LAG Crusher', 'GTO Bot-Bro', 'Bluff Catcher', 'Pot-Control Pro', 'Snap-Act Grinder', 'The Trapper']);
  const recs = new Set(['Calling Station', 'Loose Passive', 'River Rat', 'The Maniac', 'Tilt Monster', 'Hero Caller']);
  const weight = p => t.tier >= 2 ? (regs.has(p.name) ? 2.4 : recs.has(p.name) ? 0.55 : 1)
    : t.tier === 0 ? (recs.has(p.name) ? 2.1 : regs.has(p.name) ? 0.65 : 1)
    : 1;
  let r = random() * PERSONALITIES.reduce((s, p) => s + weight(p), 0);
  const base = PERSONALITIES.find(p => (r -= weight(p)) <= 0) || PERSONALITIES[0];
  // Small variance so two bots of one archetype still play differently.
  const jitter = (v, range, lo, hi) => clamp(v + (random() - 0.5) * range, lo, hi);
  return {
    ...base,
    tight: jitter(base.tight, 0.08, 0.16, 0.80),
    agg: jitter(base.agg, 0.10, 0.16, 0.96),
    bluff: jitter(base.bluff, 0.08, 0.03, 0.60),
    call: jitter(base.call, 0.10, 0.18, 0.92),
    size: jitter(base.size, 0.14, 0.32, 1.35),
    tempo: jitter(base.tempo, 0.16, 0.58, 1.65)
  };
}

function createBot(t, id, stack, { midSession = false, random }) {
  const taken = new Set(t.players.filter(Boolean).map(p => p.name.toLowerCase()));
  const pool = HANDLES.filter(h => !taken.has(h.toLowerCase()));
  const trait = pickPersonality(t, random);
  const bot = {
    ...seatFields(),
    id, isHero: false, name: pick(pool, random), country: pick(COUNTRIES, random),
    avatar: pick(AVATAR_KEYS, random), vip: pick(VIP_TIERS, random),
    estYear: 2018 + Math.floor(random() * 8), trait,
    stack, startStack: stack,
    confidence: 42 + Math.floor(random() * 24), tilt: Math.floor(random() * 14),
    hands: 0, vpip: 0, pfr: 0, threeBet: 0, threeBetOpp: 0, sawFlop: 0, wtsd: 0, aggActs: 0, callActs: 0,
    didVpip: false, didPfr: false
  };
  if (midSession) {
    // Seed believable HUD numbers for someone already sitting at a live table.
    bot.hands = 18 + Math.floor(random() * 72);
    bot.vpip = Math.round(bot.hands * clamp(1 - trait.tight + (random() - 0.5) * 0.12, 0.12, 0.68));
    bot.pfr = Math.round(bot.vpip * clamp(trait.agg, 0.25, 0.85));
    bot.threeBetOpp = Math.max(1, Math.round(bot.hands * 0.22));
    bot.threeBet = Math.round(bot.threeBetOpp * clamp(trait.agg * 0.16, 0.03, 0.22));
    bot.sawFlop = Math.max(1, Math.round(bot.vpip * 0.72));
    bot.wtsd = Math.round(bot.sawFlop * clamp(0.22 + trait.call * 0.28, 0.18, 0.55));
    bot.callActs = Math.max(2, Math.round(bot.sawFlop * (0.5 + trait.call * 0.8)));
    bot.aggActs = Math.max(1, Math.round(bot.callActs * (0.4 + trait.agg * 2.2)));
    bot.startStack = Math.max(t.bb * 40, Math.round(stack + (random() - 0.5) * t.bb * 70));
  }
  return bot;
}

const botCashStack = (t, bbs) => Math.max(tierOf(t).min, Math.round((t.bb * bbs) / t.sb) * t.sb);

/** Open a new table. `invested` is what the player has put in from their bankroll so far. */
export function createTable({ mode, tier, size, stack, invested, hero, random = Math.random }) {
  const cash = mode === 'quick';
  const def = (cash ? CASH_TIERS : TOURNEY_TIERS)[tier];
  const [sb, bb] = cash ? [def.sb, def.bb] : def.levels[0];
  const t = {
    v: 1, id: newTableId(), mode, tier, tableNo: tableNumber(random), sb, bb,
    level: 1, handsHere: 0, handNum: cash ? 27 + Math.floor(random() * 120) : 0,
    invested: invested ?? stack, buys: 0, timebank: MAX_TIMEBANK, sitOutNext: false,
    phase: 'idle', street: 0, community: [], deck: [], pot: 0, currentBet: 0, minRaise: bb,
    dealer: Math.floor(random() * size), order: [], sbIdx: -1, bbIdx: -1, turn: -1,
    raises: 0, preflopAgg: -1, lastAgg: -1, runout: false, revealed: [], rabbit: [],
    track: null, read: emptyRead(), result: null, outcome: null, log: [],
    players: [{ ...seatFields(), id: 0, isHero: true, name: hero.name, country: hero.country, stack, startStack: stack }]
  };
  for (let i = 1; i < size; i++) {
    const s = cash ? botCashStack(t, 45 + random() * 185) : stack;
    t.players.push(createBot(t, i, s, { midSession: cash, random }));
  }
  pushLog(t, cash
    ? `Joined $${sb}/$${bb} table #${t.tableNo} with ${money(t, stack)}.`
    : `${def.name} started. ${stack.toLocaleString('en-US')} chips each, blinds ${sb}/${bb}.`);
  return t;
}

/** Same money, new opponents (cash only, between hands). */
export function switchTable(t, random = Math.random) {
  const hero = t.players[0];
  return createTable({
    mode: 'quick', tier: t.tier, size: t.players.length, stack: hero.stack,
    invested: t.invested, hero, random
  });
}

/* ---------------------------------------------------------------- hand flow */

function post(t, p, amount) {
  const paid = Math.min(p.stack, Math.max(0, Math.round(amount)));
  p.stack -= paid;
  p.bet += paid;
  p.totalBet += paid;
  t.pot += paid;
  if (p.stack === 0) p.allIn = true;
  return paid;
}

/** Busted bots rebuy or leave; big winners occasionally cash out. Cash tables only. */
function refreshCashSeats(t, random) {
  const notes = [];
  t.players.forEach((b, i) => {
    if (b.isHero) return;
    if (b.stack <= 0 && random() < 0.35) {
      const amt = botCashStack(t, 75 + random() * 50);
      b.stack = amt;
      b.startStack += amt;
      b.tilt = Math.min(100, b.tilt + 18);
      notes.push(`${b.name} rebought for ${money(t, amt)}`);
    } else if (b.stack <= 0 || (b.stack > t.bb * 260 && random() < 0.07)) {
      const fresh = createBot(t, i, botCashStack(t, 60 + random() * 90), { random });
      notes.push(`${b.name} ${b.stack > 0 ? 'cashed out' : 'left'}, ${fresh.name} sat down`);
      t.players[i] = fresh;
    }
  });
  notes.forEach(n => pushLog(t, n + '.'));
  return notes;
}

/** Deal a new hand. Returns null if fewer than two players can play. */
export function startHand(t, { random = Math.random, deck } = {}) {
  if (t.phase !== 'idle' || t.outcome) throw new Error('hand already running');
  const hero = t.players[0];
  const news = [];
  if (isCash(t)) {
    news.push(...refreshCashSeats(t, random));
    hero.sittingOut = t.sitOutNext;
  }

  // Clear the previous hand even if a new one can't start.
  Object.assign(t, {
    street: 0, community: [], pot: 0, currentBet: 0, turn: -1, order: [], raises: 0,
    preflopAgg: -1, lastAgg: -1, runout: false, revealed: [], rabbit: [], result: null, track: null
  });
  for (const p of t.players) {
    Object.assign(p, { hole: [], bet: 0, totalBet: 0, actedTo: null, folded: !canPlay(p), allIn: false, last: null });
    if (!p.isHero) p.didVpip = p.didPfr = false;
  }
  const n = t.players.length;
  if (t.players.filter(canPlay).length < 2) return null;

  t.handNum++;
  t.handsHere++;
  let levelUp = false;
  if (!isCash(t)) {
    const levels = tierOf(t).levels;
    const lvl = Math.min(levels.length, 1 + Math.floor((t.handsHere - 1) / HANDS_PER_LEVEL));
    if (lvl !== t.level) {
      t.level = lvl;
      [t.sb, t.bb] = levels[lvl - 1];
      levelUp = true;
      pushLog(t, `Blinds up: ${t.sb}/${t.bb} (level ${lvl}).`);
    }
  }
  if (t.handsHere % 10 === 0) t.timebank = Math.min(MAX_TIMEBANK, t.timebank + 1);

  do t.dealer = (t.dealer + 1) % n; while (!canPlay(t.players[t.dealer]));
  for (let k = 0; k < n; k++) {
    const i = (t.dealer + k) % n;
    if (!t.players[i].folded) t.order.push(i);
  }
  const headsUp = t.order.length === 2;
  t.sbIdx = t.order[headsUp ? 0 : 1];
  t.bbIdx = t.order[headsUp ? 1 : 2];

  t.track = {
    dealtIn: !hero.folded, startStack: hero.stack,
    vpip: false, pfr: false, threeBet: false, threeBetOpp: false, wasPFR: false,
    sawFlop: false, cbetOpp: false, cbet: false, facingCbet: false, foldCbetOpp: false, foldCbet: false,
    aggActs: 0, callActs: 0, lateAgg: false
  };
  if (!hero.folded) t.read.hands++;

  pushLog(t, `— Hand #${t.handNum} · blinds ${t.sb}/${t.bb} —`);
  const sbP = t.players[t.sbIdx], bbP = t.players[t.bbIdx];
  sbP.last = { type: 'blind', verb: 'SB', amount: post(t, sbP, t.sb) };
  bbP.last = { type: 'blind', verb: 'BB', amount: post(t, bbP, t.bb) };
  t.currentBet = t.bb; // the price to play is the full big blind even if it was posted short
  t.minRaise = t.bb;

  t.deck = deck ? deck.slice() : shuffledDeck();
  for (const i of t.order) {
    const p = t.players[i];
    p.hole = [t.deck.pop(), t.deck.pop()];
    if (!p.isHero) p.hands++;
  }

  advance(t, headsUp ? 0 : 3 % t.order.length);
  return { news, levelUp };
}

/** Find the next player to act starting at order position `from`, or finish the round. */
function advance(t, from) {
  t.turn = -1;
  const live = inHand(t);
  if (live.length > 1) {
    const able = live.filter(p => !p.allIn);
    // A lone player with chips has nothing left to decide once they've covered every all-in.
    const settled = able.length === 0 ||
      (able.length === 1 && able[0].bet >= Math.max(...live.filter(p => p !== able[0]).map(p => p.bet)));
    if (!settled) {
      for (let k = 0; k < t.order.length; k++) {
        const i = t.order[(from + k) % t.order.length];
        if (needsToAct(t, t.players[i])) {
          t.turn = i;
          t.phase = 'act';
          return;
        }
      }
    }
  }
  finishRound(t);
}

function finishRound(t) {
  // Hand back any part of the top bet nobody matched.
  const byBet = t.players.slice().sort((a, b) => b.bet - a.bet);
  const extra = byBet[0].bet - byBet[1].bet;
  if (extra > 0) {
    const p = byBet[0];
    p.stack += extra;
    p.bet -= extra;
    p.totalBet -= extra;
    t.pot -= extra;
    p.allIn = false;
  }
  if (inHand(t).length < 2 || t.street === 3) {
    t.phase = 'showdown';
    return;
  }
  if (canAct(t).length < 2 && !t.runout) {
    t.runout = true;
    t.revealed = inHand(t).map(p => p.id);
  }
  t.phase = 'deal';
}

/** Apply the current player's action: {type:'fold'|'check'|'call'|'raise', to?}. */
export function act(t, action) {
  if (t.phase !== 'act') throw new Error('no action expected');
  const seat = t.turn, p = t.players[seat], hero = p.isHero, tr = t.track;
  const { toCall, canRaise, minTo, maxTo } = legal(t, seat);
  let { type, to = 0 } = action;
  if (type === 'raise' && !canRaise) type = 'call';
  if (type === 'call' && toCall === 0) type = 'check';
  if (type === 'check' && toCall > 0) type = 'fold';

  if (t.street === 0 && t.raises === 1) { if (hero) tr.threeBetOpp = true; else p.threeBetOpp++; }
  if (hero && t.street === 1 && tr.facingCbet && toCall > 0) tr.foldCbetOpp = true;

  const potBefore = Math.max(1, t.pot);
  let paid = 0;

  if (type === 'fold') {
    p.folded = true;
    p.last = { type, verb: 'Fold', amount: 0 };
    if (hero && t.street === 1 && tr.facingCbet) tr.foldCbet = true;
    pushLog(t, `${p.name} folds.`);
  } else if (type === 'check') {
    p.last = { type, verb: 'Check', amount: 0 };
    pushLog(t, `${p.name} checks.`);
  } else if (type === 'call') {
    paid = post(t, p, toCall);
    p.last = { type: p.allIn ? 'allin' : 'call', verb: p.allIn ? 'All-in' : 'Call', amount: p.allIn ? p.bet : paid };
    if (t.street === 0) markVpip(t, p);
    else if (hero) { tr.callActs++; t.read.callActs++; }
    else p.callActs++;
    pushLog(t, `${p.name} calls ${money(t, paid)}${p.allIn ? ' (all-in)' : ''}.`);
  } else {
    const opening = t.currentBet === 0;
    const target = clamp(Math.round(to) || minTo, minTo, maxTo);
    paid = post(t, p, target - p.bet);
    const size = p.bet - t.currentBet;
    if (size >= t.minRaise) t.minRaise = size;
    t.currentBet = p.bet;
    t.lastAgg = seat;

    if (t.street === 0) {
      t.raises++;
      t.preflopAgg = seat;
      markVpip(t, p);
      if (hero) {
        if (!tr.pfr) t.read.pfr++;
        tr.pfr = true;
        if (t.raises === 2) tr.threeBet = true;
      } else {
        if (!p.didPfr) p.pfr++;
        p.didPfr = true;
        if (t.raises === 2) p.threeBet++;
      }
      tr.wasPFR = hero;
    } else if (hero) {
      tr.aggActs++;
      t.read.aggActs++;
      if (t.street >= 2) tr.lateAgg = true;
      if (paid >= potBefore * 0.65) t.read.bigBets++;
      if (t.street === 1 && tr.cbetOpp && opening) tr.cbet = true;
    } else {
      p.aggActs++;
      if (t.street === 1 && opening && t.preflopAgg === seat) tr.facingCbet = true;
    }
    p.last = { type: p.allIn ? 'allin' : 'raise', verb: p.allIn ? 'All-in' : opening ? 'Bet' : 'Raise', amount: p.bet };
    pushLog(t, `${p.name} ${opening ? 'bets' : 'raises to'} ${money(t, p.bet)}${p.allIn ? ' (all-in)' : ''}.`);
  }

  p.actedTo = t.currentBet;
  const wasRunout = t.runout;
  advance(t, t.order.indexOf(seat) + 1);
  return { seat, type, paid, allIn: p.last.type === 'allin', runout: t.runout && !wasRunout };
}

function markVpip(t, p) {
  if (p.isHero) {
    if (!t.track.vpip) t.read.vpip++;
    t.track.vpip = true;
  } else {
    if (!p.didVpip) p.vpip++;
    p.didVpip = true;
  }
}

/** Deal the next street and work out who acts first. Returns the index of the first new card. */
export function dealStreet(t) {
  if (t.phase !== 'deal') throw new Error('not ready to deal');
  t.street++;
  t.currentBet = 0;
  t.minRaise = t.bb;
  t.lastAgg = -1;
  for (const p of t.players) {
    p.bet = 0;
    p.actedTo = null;
    if (!p.folded && !p.allIn) p.last = null;
  }
  const first = t.community.length;
  for (let k = t.street === 1 ? 3 : 1; k > 0; k--) t.community.push(t.deck.pop());
  if (t.street === 1) {
    for (const p of inHand(t)) {
      if (!p.isHero) p.sawFlop++;
      else { t.track.sawFlop = true; t.track.cbetOpp = t.track.wasPFR; }
    }
  }
  pushLog(t, `${['', 'Flop', 'Turn', 'River'][t.street]}: ${t.community.map(cardText).join(' ')}`);
  advance(t, 1);
  return first;
}

/** Main pot and side pots from what each player has put in. */
export function buildPots(players) {
  const levels = [...new Set(players.map(p => p.totalBet).filter(b => b > 0))].sort((a, b) => a - b);
  const pots = [];
  let prev = 0;
  for (const lvl of levels) {
    const inFor = players.filter(p => p.totalBet >= lvl);
    const amount = (lvl - prev) * inFor.length;
    const eligible = inFor.filter(p => !p.folded).map(p => p.id);
    const last = pots.at(-1);
    // Layers that differ only by folded money belong to the same pot.
    if (last && (!eligible.length || eligible.join() === last.eligible.join())) last.amount += amount;
    else pots.push({ amount, eligible });
    prev = lvl;
  }
  return pots;
}

/** Pay out the pot(s), update reads and moods, and finish the hand. */
export function settle(t, { autoMuck = true, random = Math.random } = {}) {
  if (t.phase !== 'showdown') throw new Error('not at showdown');
  const live = inHand(t);
  const hero = t.players[0];
  const pot = t.pot;
  const won = new Map();
  const evals = new Map();
  const uncontested = live.length === 1;
  let winIds = [], label = '', mucked = false, quip = null;

  if (uncontested) {
    const w = live[0];
    won.set(w.id, pot);
    if (!w.isHero) {
      w.confidence = Math.min(100, w.confidence + 6);
      w.tilt = Math.max(0, w.tilt - 5);
      if (random() < 0.16) { // cocky bots sometimes show what they had
        t.revealed = [w.id];
        quip = { seat: w.id, text: 'just to tilt you 😉' };
      }
    }
  } else {
    for (const p of live) {
      evals.set(p.id, bestHand([...p.hole, ...t.community]));
      if (!p.isHero) p.wtsd++;
    }
    const fromButton = id => (t.order.indexOf(id) + t.order.length - 1) % t.order.length;
    for (const side of buildPots(t.players)) {
      const best = Math.max(...side.eligible.map(id => evals.get(id).score));
      const ws = side.eligible.filter(id => evals.get(id).score === best).sort((a, b) => fromButton(a) - fromButton(b));
      const share = Math.floor(side.amount / ws.length);
      let odd = side.amount - share * ws.length; // odd chips go to the first seats left of the button
      for (const id of ws) won.set(id, (won.get(id) || 0) + share + (odd-- > 0 ? 1 : 0));
    }
    const top = [...won.keys()].map(id => evals.get(id)).sort((a, b) => b.score - a.score)[0];
    winIds = top.ids;
    label = top.label;

    const heroLost = !hero.folded && !won.has(0);
    // You must show if you were called; otherwise a beaten hand can be mucked.
    mucked = heroLost && autoMuck && !t.runout && t.lastAgg !== 0;
    t.revealed = live.map(p => p.id).filter(id => id !== 0 || !mucked);
    if (heroLost && !mucked && evals.get(0).cat === 0 && t.track.lateAgg) t.read.bluffsCaught++;

    for (const p of live) {
      if (p.isHero) continue;
      if (won.has(p.id)) {
        p.confidence = Math.min(100, p.confidence + 10);
        p.tilt = Math.max(0, p.tilt - 10);
        if (random() < 0.25) quip = { seat: p.id, text: pick(p.trait.quips, random) };
      } else {
        const big = p.totalBet >= t.bb * 15;
        p.confidence = Math.max(10, p.confidence - (big ? 14 : 6));
        p.tilt = Math.min(100, p.tilt + Math.round((big ? 22 : 9) * p.trait.tiltSens));
      }
    }
  }

  const winners = [...won].map(([seat, amount]) => {
    t.players[seat].stack += amount;
    return { seat, amount, label: evals.get(seat)?.label || '' };
  });
  t.pot = 0;
  t.turn = -1;
  t.phase = 'idle';
  winners.forEach(w => pushLog(t, `${t.players[w.seat].name} wins ${money(t, w.amount)}${w.label ? ` with ${w.label}` : ''}.`));

  const heroEval = evals.get(0) || (t.track.dealtIn && t.community.length >= 3 ? bestHand([...hero.hole, ...t.community]) : null);
  t.result = {
    uncontested, winners, winIds, label, pot, mucked, quip,
    canRabbit: uncontested && t.community.length < 5,
    record: t.track.dealtIn ? handRecord(t, { won: won.has(0), pot, heroEval, showdown: evals.has(0) }) : null
  };

  if (!isCash(t)) {
    const before = t.players.filter(p => !p.busted).length;
    for (const p of t.players) {
      if (!p.busted && p.stack <= 0) {
        p.busted = true;
        pushLog(t, `${p.name} is out of the tournament.`);
      }
    }
    const left = t.players.filter(p => !p.busted).length;
    if (hero.busted) t.outcome = { won: false, place: Math.min(before, left + 1), prize: 0 };
    else if (left === 1) t.outcome = { won: true, place: 1, prize: tierOf(t).buyin * t.players.length };
  }
  return t.result;
}

/** The hero's stat line for this hand, in the shape the save file stores. */
function handRecord(t, { won, pot, heroEval, showdown }) {
  const hero = t.players[0], tr = t.track;
  const net = hero.stack - tr.startStack;
  return {
    net, bb: t.bb, won, pot: won ? pot : 0,
    vpip: tr.vpip, pfr: tr.pfr, threeBet: tr.threeBet, threeBetOpp: tr.threeBetOpp,
    aggActs: tr.aggActs, callActs: tr.callActs, sawFlop: tr.sawFlop,
    wtsd: showdown, wsd: showdown && won,
    cbet: tr.cbet, cbetOpp: tr.cbetOpp, foldCbet: tr.foldCbet, foldCbetOpp: tr.foldCbetOpp,
    uncontested: won && !showdown,
    dist: heroEval ? heroEval.dist : -1, cat: heroEval ? heroEval.cat : -1,
    label: heroEval ? heroEval.label : won ? 'Won uncontested' : tr.sawFlop ? 'Folded after the flop' : 'Folded preflop',
    hole: hero.hole.map(({ r, s }) => ({ r, s }))
  };
}

/** Stat line for walking away mid-hand: whatever is in the pot is gone. Null between hands. */
export function abandonRecord(t) {
  if (t.phase === 'idle' || !t.track?.dealtIn) return null;
  return handRecord(t, { won: false, pot: 0, heroEval: null, showdown: false });
}

/** After an uncontested hand, peek at the cards that would have come. */
export function rabbitHunt(t) {
  if (!t.result?.canRabbit) return -1;
  t.result.canRabbit = false;
  const first = t.community.length;
  while (t.community.length < 5) {
    const c = t.deck.pop();
    t.community.push(c);
    t.rabbit.push(c.id);
  }
  return first;
}
