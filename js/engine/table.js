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

import { bestHand, cardText, score, shuffledDeck } from './cards.js';
import { CASH_TIERS, EVENTS, TOURNEY_TIERS } from '../data/tiers.js';
import { createField, eliminate, onBubble, playOthers, playOut, prizeFor, regroupTables, standings } from './field.js';
import { newcomer, person, tablesAt } from './people.js';
import { L, blinds, cash as dollars, fmt, handName } from '../i18n.js';

export const HANDS_PER_LEVEL = 6;
export const MAX_TIMEBANK = 3;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ------------------------------------------------------------------ queries */

export const isCash = t => t.mode === 'quick';
export const tierOf = t => (t.event ? EVENTS.find(e => e.id === t.event) : (isCash(t) ? CASH_TIERS : TOURNEY_TIERS)[t.tier]);
export const levelLength = t => tierOf(t).hands || HANDS_PER_LEVEL;
export const inHand = t => t.players.filter(p => !p.folded && p.hole.length === 2);
export const canPlay = p => !p.busted && !p.sittingOut && p.stack > 0;
const canAct = t => inHand(t).filter(p => !p.allIn);
const needsToAct = (t, p) => !p.folded && !p.allIn && p.hole.length === 2 && (p.actedTo === null || p.bet < t.currentBet);
const money = (t, n) => (isCash(t) ? dollars(n) : fmt(n));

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
const emptyRead = () => ({ hands: 0, vpip: 0, pfr: 0, shoves: 0, aggActs: 0, callActs: 0, bigBets: 0, bluffsCaught: 0, faced: 0, gaveUp: 0 });

const seatFields = () => ({
  hole: [], bet: 0, totalBet: 0, actedTo: null, folded: true, allIn: false,
  busted: false, sittingOut: false, last: null, line: '', heat: 0, plan: null
});

/** Seat a regular. `met` is how many hands you've played with them before. */
function createBot(t, id, stack, { name, midSession = false, random }) {
  const who = person(name);
  const { trait } = who;
  const bot = {
    ...seatFields(),
    id, isHero: false, name, country: who.country, avatar: who.avatar, estYear: who.since, trait,
    stack, startStack: stack,
    confidence: 42 + Math.floor(random() * 24), tilt: Math.floor(random() * 22 * trait.tiltSens),
    hands: 0, vpip: 0, pfr: 0, threeBet: 0, threeBetOpp: 0, sawFlop: 0, wtsd: 0, aggActs: 0, callActs: 0, shoves: 0,
    didVpip: false, didPfr: false,
    met: t.known?.[name] || 0,           // hands played with you before, so how well they know you
    handsLeft: 14 + Math.floor(random() * random() * 160), // when they plan to get up
    awayFor: 0, foldRow: 0, grudge: -1
  };
  if (midSession) {
    // They've been here a while, so the table has already seen how they play.
    const vpip = clamp(0.62 - trait.tight * 0.62 + (random() - 0.5) * 0.08, 0.1, 0.66);
    bot.hands = 18 + Math.floor(random() * 72);
    bot.vpip = Math.round(bot.hands * vpip);
    bot.pfr = Math.round(bot.vpip * clamp(trait.agg * 0.85, 0.15, 0.85));
    bot.threeBetOpp = Math.max(1, Math.round(bot.hands * 0.22));
    bot.threeBet = Math.round(bot.threeBetOpp * clamp(trait.agg * 0.13, 0.02, 0.2));
    bot.sawFlop = Math.max(1, Math.round(bot.vpip * 0.72));
    bot.wtsd = Math.round(bot.sawFlop * clamp(0.22 + trait.call * 0.28, 0.18, 0.55));
    bot.callActs = Math.max(2, Math.round(bot.sawFlop * (0.5 + trait.call * 0.8)));
    bot.aggActs = Math.max(1, Math.round(bot.callActs * (0.3 + trait.agg * 1.9)));
    bot.startStack = Math.max(t.bb * 40, Math.round(stack + (random() - 0.5) * t.bb * 70));
  }
  return bot;
}

/** An empty chair, waiting for someone to take it. */
const openSeat = (id, random) => ({ ...seatFields(), id, isHero: false, gone: true, name: '', stack: 0, sittingOut: true, wait: 1 + Math.floor(random() * 6) });

// Whoever just left doesn't walk straight back in.
const seated = t => new Set([...(t.left || []), ...t.players.filter(p => p && !p.isHero && !p.gone).map(p => p.name)]);

const botCashStack = (t, bbs) => Math.max(tierOf(t).min, Math.round((t.bb * bbs) / t.sb) * t.sb);

/**
 * Open a new table.
 * @param {string[]} [o.lineup] who is already sitting there; otherwise whoever is around
 * @param {string} [o.event] a big tournament with many tables; decides size, stack and line-up
 * @param {boolean} [o.career] played with career money
 * @param {number} [o.invested] what the player has put in from their bankroll so far
 * @param {Record<string, number>} [o.known] hands played with each regular before
 * @param {string[]} [o.rivals] career rivals, who enter the same tournaments
 * @param {string | null} [o.champ] the reigning world champion, '' for you
 * @param {object} [o.history] the player's long-run tendencies, which regulars remember
 */
export function createTable({ mode, tier = 0, event = '', career = false, size, stack, invested, hero, lineup, room = '', tableNo, known = {}, rivals = [], champ = null, history = null, random = Math.random, now = Date.now() }) {
  const cash = mode === 'quick';
  const def = tierOf({ mode, tier, event });
  let field = null;
  if (event) {
    ({ field, lineup } = createField(def, { known, rivals, random, now }));
    [size, stack] = [6, def.stack];
  }
  const [sb, bb] = cash ? [def.sb, def.bb] : def.levels[0];
  const t = {
    v: 3, id: newTableId(), mode, tier, event, field, career, room, tableNo: tableNo ?? tableNumber(random), sb, bb, known, rivals, champ, history, chat: [],
    level: 1, handsHere: 0, handNum: cash ? 27 + Math.floor(random() * 120) : 0,
    invested: invested ?? stack, buys: 0, timebank: MAX_TIMEBANK, sitOutNext: false,
    phase: 'idle', street: 0, community: [], deck: [], pot: 0, currentBet: 0, minRaise: bb,
    dealer: Math.floor(random() * size), order: [], sbIdx: -1, bbIdx: -1, turn: -1,
    raises: 0, preflopAgg: -1, lastAgg: -1, runout: false, revealed: [], rabbit: [],
    track: null, read: emptyRead(), result: null, outcome: null, log: [],
    players: [{ ...seatFields(), id: 0, isHero: true, name: hero.name, country: hero.country, stack, startStack: stack }]
  };
  for (let i = 1; i < size; i++) {
    const name = lineup ? lineup[i - 1] : newcomer(tier, seated(t), random, now);
    t.players.push(name
      ? createBot(t, i, cash ? botCashStack(t, 45 + random() * 185) : stack, { name, midSession: cash, random })
      : openSeat(i, random));
  }
  pushLog(t, cash
    ? L('Joined {room} at {stakes} with {x}.', { room: room || `#${t.tableNo}`, stakes: blinds(sb, bb), x: money(t, stack) })
    : L('{name} started. {stack} chips each, blinds {blinds}.', { name: def.name, stack, blinds: `${sb}/${bb}` }));
  return t;
}

/** Same money, another table at these stakes (cash only, between hands). */
export function switchTable(t, random = Math.random, now = Date.now()) {
  const hero = t.players[0];
  const others = tablesAt(t.tier, now).filter(x => x.name !== t.room && x.players.length > 1);
  const next = others[Math.floor(random() * others.length)];
  return createTable({
    mode: 'quick', tier: t.tier, career: t.career, size: next?.size ?? t.players.length, lineup: next?.players, room: next?.name, tableNo: next?.no,
    stack: hero.stack, invested: t.invested, hero, known: t.known, rivals: t.rivals, champ: t.champ, history: t.history, random, now
  });
}

/** Tables saved by earlier versions: 2.0 lacks some fields, and before 3.1 people weren't written down in data/regulars.js. */
export function upgradeTable(t) {
  if (t.v >= 3) return t;
  if (t.v >= 2) {
    for (const p of t.players) if (!p.isHero) p.trait = person(p.name).trait;
    t.v = 3;
    return t;
  }
  Object.assign(t, { v: 3, room: '', known: {}, history: null, chat: [] });
  t.read.shoves = 0;
  for (const p of t.players) {
    Object.assign(p, { line: '', heat: 0, plan: null });
    if (p.isHero) continue;
    const who = person(p.name);
    Object.assign(p, { country: who.country, avatar: who.avatar, estYear: who.since, trait: who.trait, shoves: 0, met: 0, handsLeft: 40, awayFor: 0, foldRow: 0, grudge: -1 });
  }
  return t;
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

/**
 * People come and go between hands. Cash tables only. Returns what happened, as
 * {kind: 'rebuy'|'leave'|'join'|'away'|'back', seat, name, why?, met?}.
 */
function refreshCashSeats(t, random, now) {
  const events = [];
  const active = () => t.players.filter(p => !p.isHero && canPlay(p)).length;
  const sit = i => {
    const name = newcomer(t.tier, seated(t), random, now);
    const b = t.players[i] = createBot(t, i, botCashStack(t, 60 + random() * 90), { name, random });
    events.push({ kind: 'join', seat: i, name, met: b.met });
    pushLog(t, L('{name} sits down with {x}.', { name, x: money(t, b.stack) }));
  };
  t.players.forEach((b, i) => {
    if (b.isHero) return;
    if (b.gone) {
      if (--b.wait <= 0) sit(i);
      return;
    }
    if (b.awayFor > 0) {
      if (--b.awayFor > 0) return;
      b.sittingOut = false;
      events.push({ kind: 'back', seat: i, name: b.name });
    }
    b.handsLeft--;
    let why = '';
    if (b.stack <= 0) {
      const angry = b.tilt > 55 && b.trait.onTilt === 'quit';
      if (!angry && random() < 0.3 + (1 - b.trait.tight) * 0.4) {
        const amt = botCashStack(t, 60 + random() * 60);
        b.stack = amt;
        b.startStack += amt;
        events.push({ kind: 'rebuy', seat: i, name: b.name });
        pushLog(t, L('{name} buys back in for {x}.', { name: b.name, x: money(t, amt) }));
        return;
      }
      why = angry ? 'angry' : 'broke';
    } else if (b.tilt > 82 && b.trait.onTilt === 'quit' && random() < 0.4) why = 'angry';
    else if (b.stack > t.bb * 260 && random() < 0.05) why = 'ahead';
    else if (b.handsLeft <= 0) why = 'done';
    if (why) {
      events.push({ kind: 'leave', seat: i, name: b.name, why });
      pushLog(t, b.stack > 0 ? L('{name} leaves with {x}.', { name: b.name, x: money(t, b.stack) }) : L('{name} leaves.', { name: b.name }));
      t.players[i] = openSeat(i, random);
      t.left = [...(t.left || []), b.name].slice(-8);
      return;
    }
    // Phone rings, food's ready, someone at the door.
    if (active() > 2 && random() < 0.006) {
      b.sittingOut = true;
      b.awayFor = 2 + Math.floor(random() * 5);
      events.push({ kind: 'away', seat: i, name: b.name });
    }
  });
  // Never leave you without anyone to play against.
  for (const p of t.players) {
    if (active()) break;
    if (p.gone) sit(p.id);
    else if (!p.isHero && p.sittingOut) Object.assign(p, { sittingOut: false, awayFor: 0 });
  }
  return events;
}

/** Who came over from another table, and with how much. */
export function joinLine(t, name, back) {
  const x = `${Math.round(t.players.find(p => p.name === name).stack / t.bb)} BB`;
  return back ? L('{name} is back at your table with {x}', { name, x }) : L('{name} came from another table with {x}', { name, x });
}

/**
 * Big tournaments, between hands: close and balance tables, which may move you.
 * Returns what changed: {moved, joined: [names], back: [names], left: [names], stage: ''|'bubble'|'money'|'final'}.
 * `back` are those of the joined who sat with you before. Until someone takes it, an empty chair says who left it and why.
 */
export function regroup(t, random = Math.random) {
  const f = t.field, news = { moved: false, joined: [], back: [], left: [], stage: '' };
  if (!f || t.phase !== 'idle' || t.outcome || f.ready) return news;
  f.ready = true;
  const hero = t.players[0];
  const here = [hero, ...t.players.filter(p => !p.isHero && !p.gone && !p.busted).map(p => [p.name, p.stack])];
  const mates = new Set(here.slice(1).map(m => m[0]));
  const groups = regroupTables([here, ...f.tables], random, m => m === hero);
  const mine = groups.find(g => g.includes(hero));
  f.tables = groups.filter(g => g !== mine);
  const stay = new Map(mine.filter(m => m !== hero));
  news.moved = mine !== here;
  if (!news.moved) news.left = [...mates].filter(n => !stay.has(n));
  f.met = [...new Set([...(f.met || []), ...[...mates].filter(n => !stay.has(n))])];
  // Anyone still here keeps their chair; the rest of the seats are cleared and filled again.
  t.players = t.players.map(p => {
    if (p.isHero) return p;
    p.fresh = '';
    if (stay.delete(p.name)) return p;
    if (p.busted && !f.tables.length) return p; // at the final table empty chairs keep their name
    const chair = openSeat(p.id, random);
    if (!news.moved) chair.was = p.gone ? p.was : { name: p.name, place: p.busted ? p.place : 0 };
    return chair;
  });
  for (const [name, stack] of stay) {
    const i = t.players.findIndex(p => p.gone || (p.busted && !p.isHero));
    t.players[i] = Object.assign(createBot(t, i, stack, { name, midSession: true, random }), { startStack: tierOf(t).stack });
    if (mates.has(name)) continue;
    news.joined.push(name);
    if (f.met.includes(name)) news.back.push(name);
    t.players[i].fresh = f.met.includes(name) ? 'Back again' : 'New here';
  }
  for (const name of news.left) pushLog(t, L('{name} was moved to another table', { name }));
  if (!news.moved) for (const name of news.joined) pushLog(t, joinLine(t, name, news.back.includes(name)));
  if (news.moved) {
    t.tableNo = tableNumber(random);
    pushLog(t, L("You've been moved to table {n}.", { n: String(t.tableNo) }));
  }
  if (!f.tables.length && !f.final) { f.final = f.money = true; news.stage = 'final'; }
  else if (f.left <= f.paid && !f.money) { f.money = true; news.stage = 'money'; }
  else if (onBubble(f) && !f.bubble) { f.bubble = true; news.stage = 'bubble'; }
  return news;
}

/** After a hand in a big tournament: everyone else plays theirs, and those out of chips get their place. */
function settleField(t, random) {
  const f = t.field, hero = t.players[0];
  const here = t.players.filter(p => !p.busted && !p.gone && p.stack <= 0);
  for (const p of here) p.busted = true;
  const busts = eliminate(f, [...here.map(p => ({ name: p.isHero ? null : p.name, had: p.totalBet })), ...playOthers(f, t.bb, random)]);
  f.ready = false;
  for (const p of here) {
    p.place = busts.find(b => b.name === (p.isHero ? null : p.name)).place;
    pushLog(t, L('{name} is out in place {n}.', { name: p.name, n: p.place }));
  }
  const { seats = 0, win } = tierOf(t); // a satellite stops as soon as everyone left has a seat
  if (!hero.busted && f.left > Math.max(1, seats)) return;
  let place;
  if (hero.busted) {
    ({ place } = busts.find(b => b.name === null));
    playOut(t, tierOf(t), random);
  } else {
    const rest = standings(t);
    place = rest.findIndex(p => p.you) + 1;
    f.finals = [...rest.map((p, i) => ({ place: i + 1, name: p.you ? null : p.name })), ...f.finals];
  }
  t.outcome = seats ? { won: false, place, prize: 0, ticket: place <= seats ? win : '' } : { won: place === 1, place, prize: prizeFor(f, place) };
}

/** Get up and leave a big tournament: you finish as the next one out. */
export function quitField(t, random = Math.random) {
  const f = t.field, place = f.left;
  eliminate(f, [{ name: null, had: 0 }]);
  Object.assign(t.players[0], { busted: true, stack: 0 });
  playOut(t, tierOf(t), random);
  t.outcome = { won: false, place, prize: tierOf(t).seats ? 0 : prizeFor(f, place) };
}

/** Deal a new hand. Returns null if fewer than two players can play. */
export function startHand(t, { random = Math.random, deck, now = Date.now() } = {}) {
  if (t.phase !== 'idle' || t.outcome) throw new Error('hand already running');
  const hero = t.players[0];
  const events = [];
  if (isCash(t)) {
    events.push(...refreshCashSeats(t, random, now));
    hero.sittingOut = t.sitOutNext;
  }
  regroup(t, random);

  // Clear the previous hand even if a new one can't start.
  Object.assign(t, {
    street: 0, community: [], pot: 0, currentBet: 0, turn: -1, order: [], raises: 0,
    preflopAgg: -1, lastAgg: -1, runout: false, revealed: [], rabbit: [], result: null, track: null
  });
  for (const p of t.players) {
    Object.assign(p, { hole: [], bet: 0, totalBet: 0, actedTo: null, folded: !canPlay(p), allIn: false, last: null, line: '', heat: 0, plan: null });
    if (!p.isHero) p.didVpip = p.didPfr = false;
  }
  const n = t.players.length;
  if (t.players.filter(canPlay).length < 2) return null;

  t.handNum++;
  t.handsHere++;
  let levelUp = false;
  if (!isCash(t)) {
    const levels = tierOf(t).levels;
    const lvl = Math.min(levels.length, 1 + Math.floor((t.handsHere - 1) / levelLength(t)));
    if (lvl !== t.level) {
      t.level = lvl;
      [t.sb, t.bb] = levels[lvl - 1];
      levelUp = true;
      pushLog(t, L('Blinds up: {blinds} (level {n}).', { blinds: `${t.sb}/${t.bb}`, n: lvl }));
    }
  }
  if (t.handsHere % 10 === 0) {
    t.timebank = Math.min(MAX_TIMEBANK, t.timebank + 1);
    for (const p of t.players) if (p.timebank < MAX_TIMEBANK) p.timebank++;
  }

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

  pushLog(t, `— ${L('Hand #{n} · blinds {blinds}', { n: String(t.handNum), blinds: `${t.sb}/${t.bb}` })} —`);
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
  return { events, levelUp };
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
  if (hero && t.street > 0 && toCall > 0) {
    t.read.faced = (t.read.faced || 0) + 1;
    if (type === 'fold') t.read.gaveUp = (t.read.gaveUp || 0) + 1;
  }

  const potBefore = Math.max(1, t.pot);
  const raisesBefore = t.raises;
  let paid = 0;

  if (type === 'fold') {
    p.folded = true;
    p.last = { type, verb: 'Fold', amount: 0 };
    if (hero && t.street === 1 && tr.facingCbet) tr.foldCbet = true;
    pushLog(t, L('{name} folds.', { name: p.name }));
  } else if (type === 'check') {
    p.last = { type, verb: 'Check', amount: 0 };
    pushLog(t, L('{name} checks.', { name: p.name }));
  } else if (type === 'call') {
    paid = post(t, p, toCall);
    p.last = { type: p.allIn ? 'allin' : 'call', verb: p.allIn ? 'All-in' : 'Call', amount: p.allIn ? p.bet : paid };
    if (t.street === 0) markVpip(t, p);
    else if (hero) { tr.callActs++; t.read.callActs++; }
    else p.callActs++;
    pushLog(t, L(p.allIn ? '{name} calls {x} (all-in).' : '{name} calls {x}.', { name: p.name, x: money(t, paid) }));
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
    pushLog(t, L(opening ? (p.allIn ? '{name} bets {x} (all-in).' : '{name} bets {x}.') : p.allIn ? '{name} raises to {x} (all-in).' : '{name} raises to {x}.', { name: p.name, x: money(t, p.bet) }));
  }

  remember(t, p, type, paid / potBefore, raisesBefore);
  p.actedTo = t.currentBet;
  const wasRunout = t.runout;
  advance(t, t.order.indexOf(seat) + 1);
  return { seat, type, paid, allIn: p.last.type === 'allin', runout: t.runout && !wasRunout };
}

/** What everyone at the table saw this player do, in the shorthand the bots reason with. */
function remember(t, p, type, size, raisesBefore) {
  if (t.street === 0) {
    if (type === 'call') p.line += raisesBefore ? 'cC' : 'c';
    if (type === 'raise') {
      p.line += ['r', '3'][raisesBefore] || '4';
      if (p.allIn) {
        p.line += 'J';
        if (p.isHero) t.read.shoves++; else p.shoves++;
      }
    }
  } else if (type === 'raise') p.heat += 0.55 + Math.min(0.75, size * 0.6);
  else if (type === 'call') p.heat += 0.25;
  else if (type === 'check') p.heat *= 0.5;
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
  t.boardCat = Math.floor(score(t.community) / 759375); // what the board makes by itself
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
  let winIds = [], label = '', mucked = false;

  if (uncontested) {
    const w = live[0];
    won.set(w.id, pot);
    if (!w.isHero) {
      w.confidence = Math.min(100, w.confidence + 6);
      w.tilt = Math.max(0, w.tilt - 5);
      if (random() < 0.16) { // cocky bots sometimes show what they had
        t.revealed = [w.id];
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
      } else {
        const big = p.totalBet >= t.bb * 15;
        p.confidence = Math.max(10, p.confidence - (big ? 14 : 6));
        p.tilt = Math.min(100, p.tilt + Math.round((big ? 24 : 5) * p.trait.tiltSens));
        if (big) p.grudge = [...won.keys()][0]; // they remember who did it
      }
    }
  }

  if (!won.has(0) && hero.totalBet >= t.bb * 40) t.steam = t.handNum; // the table noticed that hurt

  const winners = [...won].map(([seat, amount]) => {
    t.players[seat].stack += amount;
    return { seat, amount, label: evals.get(seat)?.label || '' };
  });
  t.pot = 0;
  t.turn = -1;
  t.phase = 'idle';
  winners.forEach(w => pushLog(t, L(w.label ? '{name} wins {x}: {hand}.' : '{name} wins {x}.', { name: t.players[w.seat].name, x: money(t, w.amount), hand: handName(w.label) })));

  for (const p of t.players) {
    if (p.isHero || p.gone || !p.hole.length) continue;
    p.tilt = Math.max(0, p.tilt - 1.5); // it wears off
    p.foldRow = p.didVpip ? 0 : p.foldRow + 1;
  }

  const heroEval = evals.get(0) || (t.track.dealtIn && t.community.length >= 3 ? bestHand([...hero.hole, ...t.community]) : null);
  t.result = {
    uncontested, winners, winIds, label, pot, mucked,
    canRabbit: uncontested && t.community.length < 5,
    rival: rivalOf(t, won),
    record: t.track.dealtIn ? handRecord(t, { won: won.has(0), pot, heroEval, showdown: evals.has(0) }) : null
  };

  if (t.field) settleField(t, random);
  else if (!isCash(t)) {
    const before = t.players.filter(p => !p.busted).length;
    for (const p of t.players) {
      if (!p.busted && p.stack <= 0) {
        p.busted = true;
        pushLog(t, L('{name} is out of the tournament.', { name: p.name }));
      }
    }
    const left = t.players.filter(p => !p.busted).length;
    if (hero.busted) t.outcome = { won: false, place: Math.min(before, left + 1), prize: 0 };
    else if (left === 1) t.outcome = { won: true, place: 1, prize: tierOf(t).buyin * t.players.length };
  }
  return t.result;
}

/** Who the player won chips from, or lost them to, this hand. */
function rivalOf(t, won) {
  const hero = t.players[0];
  const others = t.players.filter(p => !p.isHero && p.totalBet > 0);
  if (!hero.totalBet || !others.length) return null;
  if (won.has(0)) {
    const loser = others.filter(p => !won.has(p.id)).sort((a, b) => b.totalBet - a.totalBet)[0];
    return loser ? { name: loser.name, d: Math.min(loser.totalBet, won.get(0) - hero.totalBet) } : null;
  }
  const winner = others.find(p => won.has(p.id));
  return winner ? { name: winner.name, d: -hero.totalBet } : null;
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
    hole: hero.hole.map(({ r, s }) => ({ r, s })), board: t.community.map(({ r, s }) => ({ r, s })), folded: hero.folded,
    with: t.players.filter(p => !p.isHero && !p.gone).map(p => p.name)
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
