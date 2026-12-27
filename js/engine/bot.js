// How opponents think.
//
// A bot never sees anyone else's cards. It imagines what the others could hold
// given how they've played, deals that out a few hundred times to see how often
// it wins, and then acts on that through its personality: how much risk it likes,
// how well it reads people, what mood it's in, and what story it has been telling
// this hand. Weak players skip most of the reasoning and make the mistakes people make.

import { fullDeck, score } from './cards.js';
import { inHand, legal } from './table.js';
import { pressure } from './field.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, x) => a + (b - a) * x;

/* -------------------------------------------------------- starting hands */

/** Chen-style value of a starting hand, smoothed so few hands tie. */
function holeValue(a, b) {
  const hi = Math.max(a.r, b.r), lo = Math.min(a.r, b.r);
  const v = r => ({ 14: 10, 13: 8, 12: 7, 11: 6 })[r] || r / 2;
  if (hi === lo) return Math.max(5, v(hi) * 2) + hi / 100 + (hi < 7 ? hi / 10 : 0);
  const gap = hi - lo - 1;
  let s = v(hi) + (a.s === b.s ? 2 : 0) - [0, 1, 2, 4][Math.min(gap, 3)] - (gap > 3 ? 1 : 0);
  if (gap <= 1 && hi < 12) s += 1;
  return s + lo / 12 + hi / 200;
}

/** Share of all starting hands at least this good: aces ≈ 0.005, 7-2 offsuit ≈ 1. */
const PCT = (() => {
  const deck = fullDeck(), seen = new Map();
  let total = 0;
  for (let i = 0; i < 52; i++) for (let j = i + 1; j < 52; j++) {
    const v = holeValue(deck[i], deck[j]);
    seen.set(v, (seen.get(v) || 0) + 1);
    total++;
  }
  let run = 0;
  const out = new Map();
  for (const [v, n] of [...seen].sort((x, y) => y[0] - x[0])) out.set(v, (run += n) / total);
  return out;
})();
export const handPct = hole => PCT.get(holeValue(hole[0], hole[1]));

/* --------------------------------------------------------- reading people */

/**
 * What this bot believes about the human's style: what it saw at this table,
 * plus what it remembers from earlier sessions together (`t.history`).
 */
function heroStats(t, bot) {
  const now = t.read, old = t.history;
  // Regulars you've played a lot with start the session already knowing you.
  const known = old?.hands ? Math.min(40, bot.met || 0) / old.hands : 0;
  const sum = k => (now[k] || 0) + (old?.[k] || 0) * known;
  return { hands: sum('hands'), vpip: sum('vpip'), pfr: sum('pfr'), aggActs: sum('aggActs'), callActs: sum('callActs'), shoves: now.shoves || 0, big: now.bigBets, caught: now.bluffsCaught };
}

const NEUTRAL = { style: 'neutral', conf: 0, call: 0, bluff: 0, steal: 0, trap: 0, thin: 0, size: 1 };

/** Exploits a bot makes against the human. Dull players never adjust. */
export function getAdaptiveRead(t, bot) {
  const read = styleRead(t, bot);
  if (!read.conf) return read;
  const { faced = 0, gaveUp = 0 } = t.read;
  const out = { ...read };
  // Do you give up when someone bets? Better players keep count.
  if (faced >= 6) out.bluff += clamp(gaveUp / faced - 0.45, -0.3, 0.35) * 0.45 * read.conf;
  // People play looser right after losing a big pot, so your bets get less respect.
  if (t.steam && t.handNum - t.steam <= 5) { out.call += 0.05 * read.conf; out.bluff -= 0.05 * read.conf; }
  return out;
}

function styleRead(t, bot) {
  const iq = bot.trait.iq;
  if (iq < 0.25) return { ...NEUTRAL, summary: 'Only looks at their own cards' };
  const s = heroStats(t, bot);
  if (s.hands < 5) return { ...NEUTRAL, summary: 'Still working you out' };
  const conf = Math.min(1, (s.hands - 3) / 14) * iq;
  const vpip = s.vpip / s.hands, pfr = s.pfr / s.hands;
  const af = s.aggActs / Math.max(1, s.callActs);
  if (s.caught >= 1 || s.shoves / s.hands > 0.12 || pfr > 0.38 || (vpip > 0.42 && af > 1.6)) {
    return { style: 'aggro', conf, call: 0.10 * conf, bluff: -0.10 * conf, steal: -0.05 * conf, trap: 0.25 * conf, thin: 0, size: 1,
      summary: s.caught ? 'Caught you bluffing, so calls you lighter' : 'Thinks you push too much. Calls lighter and sets traps' };
  }
  if (vpip < 0.2 && s.hands >= 8) {
    return { style: 'nit', conf, call: -0.08 * conf, bluff: 0.12 * conf, steal: 0.35 * conf, trap: -0.1 * conf, thin: -0.03 * conf, size: 0.9,
      summary: 'Thinks you wait for big hands. Steals from you and folds when you raise' };
  }
  if (vpip > 0.42 && af < 0.9) {
    return { style: 'station', conf, call: -0.05 * conf, bluff: -0.2 * conf, steal: -0.1 * conf, trap: -0.2 * conf, thin: 0.06 * conf, size: 1.2,
      summary: "Thinks you call too much. Bets good hands bigger and won't bluff" };
  }
  return { ...NEUTRAL, conf, summary: 'Sees you as a solid player' };
}

/** How wide a player raises, calls or shoves, from what the table has seen. */
function habits(t, bot, p) {
  const s = p.isHero ? heroStats(t, bot) : { hands: p.hands, vpip: p.vpip, pfr: p.pfr, shoves: p.shoves || 0 };
  const blend = (seen, prior, weight) => (seen + prior * weight) / (s.hands + weight);
  return { raise: clamp(blend(s.pfr, 0.2, 14), 0.05, 0.8), play: clamp(blend(s.vpip, 0.32, 14), 0.1, 0.95), shove: clamp(blend(s.shoves, 0.07, 9), 0.03, 0.8) };
}

/** Starting hands an opponent can have, as a slice of the ranking, given their preflop action. */
function preflopRange(t, bot, p) {
  const h = habits(t, bot, p), line = p.line || '';
  if (line.includes('J')) return [0, h.shove * (line.includes('4') ? 0.7 : 1)]; // moved all in
  if (line.includes('4')) return [0, Math.max(0.03, h.raise * 0.22)];
  if (line.includes('3')) return [0, Math.max(0.05, h.raise * 0.42)];
  if (line.includes('r')) return [0, h.raise];
  if (line.includes('c')) return [line.includes('C') ? 0.03 : 0.05, Math.min(1, h.play * (line.includes('C') ? 0.6 : 1.15))];
  return [0.08, 1]; // checked the big blind
}

/* -------------------------------------------------------- playing it out */

/**
 * Chance of winning at showdown against everyone still in. With probability
 * `aware` an imagined opponent gets cards that fit their betting; otherwise any two.
 */
function winChance(t, bot, foes, { aware, samples, random }) {
  const seen = new Set([...bot.hole, ...t.community].map(c => c.id));
  const deck = fullDeck().filter(c => !seen.has(c.id));
  const need = 5 - t.community.length;
  const info = foes.map(p => ({ range: preflopRange(t, bot, p), heat: p.heat || 0, bluffy: p.isHero ? clamp(0.12 + (t.read.bluffsCaught * 0.12), 0.1, 0.45) : 0.18 }));
  const take = n => { // deal card n of this sample from the undealt part of the deck
    const j = n + Math.floor(random() * (deck.length - n));
    [deck[n], deck[j]] = [deck[j], deck[n]];
    return deck[n];
  };
  let won = 0;
  for (let s = 0; s < samples; s++) {
    let n = 0;
    const hands = [];
    for (const f of info) {
      const picky = random() < aware;
      for (let tries = 0; ; tries++) {
        const hole = [take(n), take(n + 1)];
        if (!picky || tries >= 14) { hands.push(hole); break; }
        const pct = handPct(hole);
        // Range edges are soft: people don't play from a chart.
        const slack = 0.04;
        if (pct > f.range[1] + slack || (pct < f.range[0] && random() < 0.7)) continue;
        if (f.heat > 0 && need < 3) {
          // They've been betting after the flop: usually with something.
          const cat = Math.floor(score([...hole, ...t.community]) / 759375);
          const boardOnly = cat === (t.boardCat ?? 0) && !drawing(hole, t.community);
          if (boardOnly && random() > f.bluffy + 0.35 / (1 + f.heat)) continue;
          if (f.heat >= 1.6 && cat < 2 && random() < 0.35) continue;
        }
        hands.push(hole);
        break;
      }
      n += 2;
    }
    const board = t.community.slice();
    for (let k = 0; k < need; k++) board.push(take(n++));
    const mine = score([...bot.hole, ...board]);
    let ties = 1, lost = false;
    for (const h of hands) {
      const x = score([...h, ...board]);
      if (x > mine) { lost = true; break; }
      if (x === mine) ties++;
    }
    if (!lost) won += 1 / ties;
  }
  return won / samples;
}

/** Outs a hand has beyond what it already made: flush draw 9, open-ended 8, gutshot 4. */
export function drawing(hole, board) {
  if (board.length < 3 || board.length > 4) return 0;
  const all = [...hole, ...board];
  let outs = 0;
  for (const s of 'shdc') {
    if (all.filter(c => c.s === s).length === 4 && hole.some(c => c.s === s)) outs += 9;
  }
  const mask = cs => cs.reduce((m, c) => m | (1 << c.r) | (c.r === 14 ? 2 : 0), 0);
  const m = mask(all), b = mask(board);
  let ends = 0;
  for (let r = 1; r <= 14; r++) {
    if (m & (1 << r)) continue;
    const makes = x => { for (let hi = 5; hi <= 14; hi++) { const w = 0b11111 << (hi - 4); if ((x & w) === w) return true; } return false; };
    if (makes(m | (1 << r)) && !makes(b | (1 << r)) && !makes(m)) ends++;
  }
  // The ace counts at both ends of the ladder, so 1 and 14 are the same card.
  if (ends) outs += ends >= 2 ? 8 : 4;
  return outs;
}

function boardLook(board) {
  if (board.length < 3) return { wet: 0, scare: false, high: 0 };
  const suits = {}, ranks = board.map(c => c.r).sort((a, b) => a - b);
  for (const c of board) suits[c.s] = (suits[c.s] || 0) + 1;
  const flush = Math.max(...Object.values(suits));
  const uniq = [...new Set(ranks)];
  let close = 1;
  for (const lo of uniq) close = Math.max(close, uniq.filter(r => r >= lo && r <= lo + 4).length);
  const last = board.at(-1), before = board.slice(0, -1);
  return {
    wet: clamp((flush >= 3 ? 0.6 : flush === 2 ? 0.25 : 0) + (close >= 4 ? 0.6 : close === 3 ? 0.3 : 0), 0, 1),
    // The last card changes things: an overcard, or a third flush card.
    scare: board.length > 3 && (last.r >= 12 && before.every(c => c.r < last.r) || (flush >= 3 && last.s === Object.keys(suits).find(s => suits[s] === flush))),
    high: Math.max(...ranks)
  };
}

/* ---------------------------------------------------------- state of mind */

/** Temporary changes to a personality: tilt, boredom, momentum. */
function mindset(t, bot, random) {
  const tr = bot.trait;
  const tilt = clamp((bot.tilt - 35) / 65, 0, 1);
  const steaming = tilt > 0 && tr.onTilt;
  const bored = clamp((bot.foldRow || 0) / 14 - tr.patience * 0.7, 0, 0.6);
  const ahead = clamp((bot.stack - bot.startStack) / Math.max(1, bot.startStack), -1, 1.5);
  const m = {
    loose: bored * 0.7 + Math.max(0, ahead) * 0.12, // bored, or playing with house money
    agg: tr.agg, bluff: tr.bluff, call: tr.call, hope: 0
  };
  if (steaming === 'spew') { m.loose += tilt * 0.9; m.agg += tilt * 0.25; m.bluff += tilt * 0.25; m.hope = tilt * 0.06; }
  else if (steaming === 'call') { m.loose += tilt * 0.6; m.call += tilt * 0.35; m.hope = tilt * 0.09; }
  else if (steaming === 'scared') { m.loose -= tilt * 0.35; m.agg -= tilt * 0.25; m.bluff *= 1 - tilt; m.call -= tilt * 0.2; }
  else if (steaming) { m.loose += tilt * 0.4; m.agg += tilt * 0.1; }
  if (tr.quirk === 'front') { // bold when winning, timid when losing
    m.loose += ahead * (ahead > 0 ? 0.35 : 0.45);
    m.agg = clamp(m.agg + ahead * 0.25, 0.2, 1);
    m.bluff = clamp(m.bluff + ahead * 0.25, 0.02, 0.6);
  }
  // A long session wears people down: looser, sloppier.
  const tired = clamp((bot.hands - 110) / 160, 0, 1) * (1.2 - tr.iq * 0.5);
  m.loose += tired * 0.16;
  m.call += tired * 0.05;
  // Nobody plays every hand the same way.
  m.loose += (random() - 0.5) * (0.24 + tired * 0.12);
  return m;
}

/** 0 = first to act after the flop, 1 = last. */
function position(t, bot) {
  const live = t.order.filter(i => !t.players[i].folded);
  const after = i => (t.order.indexOf(i) + t.order.length - 1) % t.order.length;
  const ranked = live.sort((a, b) => after(a) - after(b));
  return ranked.length < 2 ? 1 : ranked.indexOf(bot.id) / (ranked.length - 1);
}

/* ------------------------------------------------------------- decisions */

/**
 * @returns {{type: string, to?: number, reason: string, hard: number}}
 *   `hard` (0–1) is how close the decision was; people take longer over close ones.
 */
export function decide(t, seat, random = Math.random, { samples = 220 } = {}) {
  const bot = t.players[seat];
  const mind = mindset(t, bot, random);
  const ctx = {
    t, bot, tr: bot.trait, mind, random, samples, ...legal(t, seat),
    foes: inHand(t).filter(p => p.id !== seat),
    pos: position(t, bot),
    press: pressure(t, bot) // near the money, going broke hurts more than the chips are worth
  };
  const heroIn = ctx.foes.some(p => p.isHero);
  ctx.read = heroIn ? getAdaptiveRead(t, bot) : NEUTRAL;
  ctx.facingHero = t.lastAgg === 0 && ctx.toCall > 0;
  const move = t.street === 0 ? preflop(ctx) : postflop(ctx);
  move.hard = clamp(move.hard ?? 0, 0, 1);
  return move;
}

/** Turn a wished-for total into an amount a person would actually type or slide to. */
function amount({ t, bot, minTo, maxTo, random }, want) {
  const unit = want >= t.bb * 20 ? t.bb * 5 : want >= t.bb * 8 ? t.bb : t.sb;
  let to = Math.round(want / unit) * unit;
  if (random() < 0.12) to += Math.round((random() - 0.5) * 6) * t.sb; // the odd fiddly number
  to = clamp(to, minTo, maxTo);
  // Leaving yourself a few crumbs behind is silly; most people just shove.
  return to - bot.bet > bot.stack * 0.7 ? maxTo : to;
}

/** How much better than its rank a starting hand looks to someone with a soft spot for its kind. */
function fondness(quirk, [a, b]) {
  if (quirk === 'aces') return a.r === 14 || b.r === 14 ? 0.35 : 1.15;
  if (quirk === 'suited') return a.s === b.s ? 0.4 : 1.2;
  if (quirk === 'pairs') return a.r === b.r ? 0.3 : 1.1;
  return 1;
}

function preflop(ctx) {
  const { t, bot, tr, mind, random, toCall, canRaise, maxTo, read, foes, press } = ctx;
  const n = t.order.length;
  const pct = handPct(bot.hole);
  const smart = tr.iq;
  const heads = n === 2;
  const pro = clamp((smart - 0.45) / 0.35, 0, 1);
  // Favourite hands look better to them than they are.
  const like = pct * fondness(tr.quirk, bot.hole);

  // Share of hands this person likes to play from an average seat, in a full game.
  const style = lerp(0.56, 0.12, clamp((tr.tight - 0.16) / 0.62, 0, 1));
  const short = heads ? 1.9 : 1 + (6 - n) * 0.14;
  const behind = t.order.filter(i => i !== bot.id && !t.players[i].folded && t.players[i].actedTo === null).length;
  const seatMult = heads ? 1 : lerp(1, [1.55, 1.45, 1.2, 0.95, 0.75, 0.65][Math.min(5, behind)], 0.3 + smart * 0.7);
  const width = clamp(style * short * seatMult * (1 + mind.loose), 0.05, 0.96);
  const bbs = (bot.stack + bot.bet) / t.bb;
  const close = (v, edge) => 1 - Math.abs(v - edge) / 0.09;

  // Short stacks play shove-or-fold, the better ones on purpose.
  if (bbs <= 11 && canRaise && t.raises <= 1 && (smart > 0.35 || bbs <= 6)) {
    const jam = clamp((t.raises ? 0.13 : 0.24) * short * (1.5 - bbs / 20) * (0.6 + tr.nerve * 0.7) * (behind <= 2 ? 1.3 : 1), 0.06, 0.75);
    if (pct <= jam) return { type: 'raise', to: maxTo, reason: 'shove', hard: close(pct, jam) * 0.6 };
  }

  if (t.raises === 0) {
    const limpers = foes.filter(p => (p.line || '').includes('c')).length;
    // Good players come in raising or not at all; the rest often just call.
    let raisers = width * clamp(lerp(0.28 + mind.agg * 0.72, 0.95, pro * 0.75), 0.15, 0.97);
    // With more chips than everyone still to act, the others' fear is your chance.
    if (press) raisers *= foes.every(p => p.stack < bot.stack) ? 1 + press * 0.45 : 1 - press * 0.2;
    // Attack blinds they think will give up.
    if (behind <= 2 && foes.some(p => p.isHero && p.actedTo === null)) raisers *= 1 + read.steal;
    if (limpers) raisers *= 0.75;
    if (tr.quirk === 'steal') raisers = behind <= 2 ? Math.min(0.85, raisers * 1.7) : raisers * 0.85;
    if (tr.quirk === 'limptrap' && pct < 0.12 && toCall > 0 && random() < 0.65) return { type: 'call', reason: 'trap', hard: 0.25 };
    if (canRaise && like <= raisers) {
      // Slow-playing aces now and then is a very human habit.
      if (pct < 0.03 && toCall > 0 && random() < tr.slow * 0.25) return { type: 'call', reason: 'trap', hard: 0.3 };
      const open = lerp(2.1, 3.4, clamp(tr.size - 0.3, 0, 1)) + limpers + (smart < 0.35 ? random() * 1.4 : 0);
      // Weaker players tell on themselves by raising bigger with bigger hands.
      const tell = smart < 0.4 && pct < 0.04 ? 1.35 : 1;
      return { type: 'raise', to: amount(ctx, t.bb * open * tell), reason: behind <= 2 ? 'steal' : 'open', hard: close(like, raisers) * 0.35 };
    }
    if (toCall === 0) return { type: 'check', reason: 'check', hard: 0 };
    const limpWidth = width * (bot.id === t.sbIdx ? 1.35 : 1);
    if (like <= limpWidth && (limpers || random() > pro * (bot.id === t.sbIdx ? 0.7 : 1))) return { type: 'call', reason: 'limp', hard: 0.15 };
    return { type: 'fold', reason: 'fold', hard: close(like, limpWidth) * 0.3 };
  }

  // Someone has raised.
  const raiser = t.players[t.preflopAgg];
  const theirs = preflopRange(t, bot, raiser)[1];
  const potOdds = toCall / (t.pot + toCall);
  const risk = Math.min(toCall, bot.stack) / Math.max(1, bot.stack + bot.bet);

  if (risk > 0.28 || raiser.allIn || (t.raises >= 3 && risk > 0.15)) {
    // Big decision: actually think about what they could have.
    const eq = winChance(t, bot, foes, { aware: 0.35 + smart * 0.65, samples: ctx.samples, random })
      + mind.hope + (random() - 0.5) * 0.09 * (1.2 - smart) + (ctx.facingHero ? read.call * 0.6 : 0) + (bot.grudge === t.preflopAgg ? 0.03 : 0);
    const caution = 0.06 + (1 - tr.nerve) * 0.06 - (mind.call - 0.4) * 0.12 + (risk > 0.5 ? 0.02 : 0) + press * risk * 0.11;
    const edge = eq - potOdds - caution;
    const hard = 1 - Math.abs(edge) / 0.12;
    if (canRaise && eq > 0.6 && !raiser.allIn && pct < 0.05) return { type: 'raise', to: maxTo, reason: 'shove', hard: hard * 0.5 };
    if (edge > 0) return { type: 'call', reason: ctx.facingHero && read.style === 'aggro' && eq < 0.5 ? 'suspicious' : 'call', hard };
    return { type: 'fold', reason: ctx.facingHero ? 'fold_hero' : 'fold', hard };
  }

  const inBB = bot.id === t.bbIdx;
  const raises = t.raises;
  const respect = lerp(1, clamp(theirs / 0.22, 0.45, 1.7), smart); // good players adjust to who raised
  const value = clamp((raises === 1 ? 0.055 * (1 + pro * 0.4) : 0.022) * (0.5 + mind.agg) * respect, 0.012, 0.3);
  const light = raises === 1 ? clamp((mind.bluff * 0.22 + mind.agg * 0.05) * (ctx.pos > 0.5 || inBB ? 1.2 : 0.7) + (ctx.facingHero ? read.steal * 0.1 : 0), 0, 0.22) : mind.bluff * 0.05;
  const playable = pct < 0.45 && (bot.hole[0].s === bot.hole[1].s || Math.max(bot.hole[0].r, bot.hole[1].r) === 14);
  if (tr.quirk === 'limptrap' && canRaise && raises === 1 && pct < 0.12 && (bot.line || '').includes('c')) {
    return { type: 'raise', to: amount(ctx, t.currentBet * 3.4), reason: '3bet', hard: 0.2 }; // what the limp was for
  }
  if (canRaise && raises < 4 && (pct <= value || (playable && random() < light))) {
    if (pct <= 0.025 && random() < tr.slow * 0.45 + (ctx.facingHero ? read.trap * 0.4 : 0)) return { type: 'call', reason: 'trap', hard: 0.35 };
    const mult = lerp(2.6, 3.6, clamp(tr.size - 0.3, 0, 1)) + (ctx.pos < 0.5 ? 0.4 : 0);
    return { type: 'raise', to: amount(ctx, t.currentBet * mult), reason: pct <= value ? '3bet' : '3bet_light', hard: 0.4 };
  }
  // Loose callers call much wider; the big blind gets a discount; big raises scare people off.
  const cost = clamp(1.25 - (toCall / t.bb) * 0.075, 0.35, 1.15);
  let callers = width * clamp(0.24 + mind.call * 0.88, 0.25, 1.05) * cost * (raises > 1 ? 0.4 : 1) * lerp(1, respect, 0.6);
  callers *= 1 - press * 0.3;
  if (!inBB && !heads) callers *= 1 - pro * 0.3; // they would rather raise or let it go
  if (inBB) callers += 0.13 * (1.3 - potOdds * 2) * (heads ? 2 : 1);
  if (inBB && tr.quirk === 'defend' && raises === 1) callers += 0.24 * cost;
  if (tr.quirk === 'scared') callers *= 0.85;
  if (bot.grudge === t.preflopAgg) callers *= 1.15;
  if (ctx.facingHero) callers *= 1 + read.call * 2;
  if (like <= callers) return { type: 'call', reason: 'call', hard: close(like, callers) * 0.45 };
  return { type: 'fold', reason: ctx.facingHero ? 'fold_hero' : 'fold', hard: close(like, callers) * 0.4 };
}

function postflop(ctx) {
  const { t, bot, tr, mind, random, toCall, canRaise, maxTo, read, foes, pos, press } = ctx;
  const smart = tr.iq, pot = t.pot, n = foes.length;
  const board = boardLook(t.community);
  const outs = drawing(bot.hole, t.community);
  const river = t.street === 3;
  const plan = bot.plan || (bot.plan = {});

  let eq = winChance(t, bot, foes, { aware: 0.4 + smart * 0.6, samples: ctx.samples, random });
  eq += mind.hope + (random() - 0.5) * 0.10 * (1.15 - smart);
  // Now and then a casual player simply misreads the board.
  if (random() < 0.012 * (1 - smart)) eq += (random() - 0.5) * 0.4;
  eq = clamp(eq, 0, 1);

  const fair = 1 / (n + 1);
  const size = wish => { // wish: fraction of the pot
    const target = t.currentBet + (pot + toCall) * wish;
    return amount(ctx, target);
  };
  const usual = clamp(tr.size * (0.85 + random() * 0.35), 0.28, 1.5);

  const quirk = tr.quirk;
  if (toCall === 0) {
    const raiserBehind = t.preflopAgg !== bot.id && pos < 0.5 && foes.some(p => p.id === t.preflopAgg);
    if (quirk === 'donk' && canRaise && raiserBehind && eq > fair * 0.8 && random() < 0.55) {
      plan.kind = eq > fair + 0.15 ? 'value' : 'bluff';
      return { type: 'raise', to: size(usual * 0.8), reason: 'donk', hard: 0.25 };
    }
    const value = fair + lerp(0.27, 0.13, mind.agg) * (n > 1 ? 0.85 : 1) - (river ? 0 : pos * 0.03) - read.thin;
    if (canRaise && eq >= value) {
      // Leaving the betting to you, to raise it or to bomb the river.
      if (quirk === 'checkraise' && !river && pos < 0.99 && eq < 0.97 && random() < 0.6) { plan.kind = 'trap'; return { type: 'check', reason: 'trap', hard: 0.4 }; }
      if (quirk === 'river' && !river && random() < 0.5) return { type: 'check', reason: 'control', hard: 0.35 };
      const huge = eq > 0.88;
      // Traps need someone behind to do the betting, or an aggressive opponent.
      if (huge && !river && board.wet < 0.6 && random() < tr.slow * 0.7 + read.trap) { plan.kind = 'trap'; return { type: 'check', reason: 'trap', hard: 0.45 }; }
      if (eq < value + 0.1 && random() < 0.35 * (1 - mind.agg)) return { type: 'check', reason: 'control', hard: 0.4 };
      plan.kind = 'value';
      let wish = usual * read.size * (board.wet > 0.4 ? 1.15 : 0.92);
      if (smart < 0.4) wish *= huge ? 1.4 : 0.8; // the classic sizing tell
      else if (river && huge) wish *= 1.2;
      if (quirk === 'river' && river) wish *= 1.6;
      return { type: 'raise', to: size(wish), reason: 'value', hard: (1 - (eq - value) / 0.25) * 0.5 };
    }
    // Bluffing: does the story hold up, and is there anyone who might fold?
    const wasAggressor = t.preflopAgg === bot.id;
    const weakFoes = foes.every(p => (p.heat || 0) === 0) && t.street > 1;
    let urge = mind.bluff * 0.55 + read.bluff * 0.7;
    if (t.street === 1 && wasAggressor) urge += 0.22 + mind.agg * 0.34 - board.wet * 0.15 - (board.high < 10 ? 0.08 : 0);
    else if (plan.kind === 'bluff') urge += mind.agg * 0.38 * smart + tr.nerve * 0.12 + (board.scare ? 0.14 : 0) - 0.05; // keep firing
    else if (weakFoes) urge += 0.12 * smart + pos * 0.14;
    if (outs >= 8 && !river) urge += 0.16 + mind.agg * 0.3;
    else if (outs >= 4 && !river) urge += mind.agg * 0.1;
    if (quirk === 'cbet' && wasAggressor) urge = t.street === 1 ? Math.max(urge, 0.92) : urge * 0.35;
    if (quirk === 'river') urge = river ? urge + 0.14 : urge * 0.4;
    urge *= [1, 1, 0.52, 0.22, 0.1, 0.05][n];
    if (river && eq > fair * 0.75) urge *= 0.3; // could win a showdown for free
    if (bot.stack < pot * 0.4) urge *= 0.4;
    if (canRaise && random() < urge) {
      plan.kind = 'bluff';
      const wish = usual * (t.street === 1 && board.wet < 0.4 ? 0.75 : river ? (quirk === 'river' ? 1.6 : 1.1) : 1);
      return { type: 'raise', to: size(wish), reason: outs >= 8 ? 'semibluff' : 'bluff', hard: 0.35 + (river ? 0.25 : 0) };
    }
    if (plan.kind === 'bluff') plan.kind = 'gaveup';
    return { type: 'check', reason: 'check', hard: clamp(eq - fair, 0, 0.3) };
  }

  // Facing a bet.
  const call = Math.min(toCall, bot.stack);
  const potOdds = call / (pot + call);
  const bet = call / Math.max(1, pot - call); // their bet relative to the pot before it
  const commit = call / Math.max(1, bot.stack);
  const bettor = t.players[t.lastAgg];

  // Raise for value, as a trap springing shut, or as a bluff with outs.
  if (canRaise) {
    const strong = lerp(0.80, 0.68, mind.agg) - (n > 1 ? 0.08 : 0) + (t.minRaise > pot * 0.4 ? 0.05 : 0);
    if (eq >= strong) {
      if (!river && plan.kind !== 'trap' && eq > 0.85 && board.wet < 0.5 && random() < tr.slow * 0.8 + (ctx.facingHero ? read.trap : 0)) {
        plan.kind = 'trap';
        return { type: 'call', reason: 'trap', hard: 0.5 };
      }
      plan.kind = 'value';
      return { type: 'raise', to: size(usual * 0.9), reason: 'raise', hard: 0.45 };
    }
    let urge = outs >= 8 && !river ? 0.05 + mind.agg * mind.bluff * 0.7 : mind.bluff * 0.09 * (board.scare ? 1.7 : 1);
    if (quirk === 'checkraise' && bot.id !== t.lastAgg) urge += outs >= 8 && !river ? 0.2 : 0.05;
    if (ctx.facingHero) urge += read.bluff * 0.25;
    if (n === 1 && commit < 0.35 && random() < urge) {
      plan.kind = 'bluff';
      return { type: 'raise', to: size(usual * 0.85), reason: 'bluffraise', hard: 0.6 };
    }
  }

  // Call or fold. Everyone starts from pot odds and bends them their own way.
  let bar = potOdds + 0.065 + Math.min(0.05, commit * 0.08) + (0.5 - mind.call) * 0.24 + (1 - pos) * 0.02;
  if (!river && outs) bar -= Math.min(0.09, outs * 0.006 * Math.min(2, bot.stack / Math.max(1, pot + call))); // paid off if it comes in
  bar += (1 - tr.nerve) * 0.10 * commit + press * 0.12 * commit; // it's a lot of money
  if (smart < 0.4 && outs >= 4 && !river) bar -= 0.07; // chasing
  if (quirk === 'suited' && outs >= 9 && !river) bar -= 0.08;
  if (quirk === 'scared') bar += clamp(bet - 0.35, 0, 1) * 0.1 + commit * 0.05;
  if (bot.totalBet > bot.stack && smart < 0.5) bar -= 0.05; // "I've already put so much in"
  if (bot.grudge === bettor.id) bar -= 0.03 + (bot.tilt > 40 ? 0.03 : 0);
  if (ctx.facingHero) bar -= read.call;
  // A second bet means more than the first. That's where people let go of hands that never got there.
  const nothing = outs < 4 && Math.floor(score([...bot.hole, ...t.community]) / 759375) === (t.boardCat ?? 0);
  bar += nothing ? [0, 0.03, 0.15, 0.08][t.street] : [0, 0, 0.06, 0.035][t.street];
  if (smart > 0.6 && bet > 1.1 && !bettor.isHero) bar += 0.02;
  const edge = eq - bar;
  const hard = (1 - Math.abs(edge) / 0.16) * (0.4 + Math.min(0.6, commit + bet * 0.25));
  if (edge >= 0) {
    if (potOdds > 0.4 && commit > 0.85 && canRaise && eq > 0.55) return { type: 'raise', to: maxTo, reason: 'raise', hard };
    return { type: 'call', reason: ctx.facingHero && read.style === 'aggro' && eq < 0.55 ? 'suspicious' : outs >= 8 && !river ? 'chase' : 'call', hard };
  }
  return { type: 'fold', reason: ctx.facingHero ? 'fold_hero' : 'fold', hard };
}

/* ---------------------------------------------------------------- timing */

/**
 * How long someone takes, in ms at normal speed: quick on obvious ones, long on
 * close ones, and sometimes just busy on another table. The turn clock is 20 s, and the longest go into the time bank.
 */
export function thinkTime(t, bot, move, random = Math.random) {
  const tr = bot.trait;
  const tempo = tr.tempo * (bot.tilt > 60 ? 0.75 : 1);
  const { toCall } = legal(t, bot.id);
  const at = t.pot / t.bb;
  if (random() < 0.02) return 3800 + random() * (random() < 0.15 ? 11000 : 2600); // looking at something else
  // Decided before it was their turn.
  if (move.type === 'fold' && move.hard < 0.15 && random() < 0.6) return 260 + random() * 320;
  if (move.type === 'check' && move.hard < 0.15 && random() < 0.45) return 320 + random() * 380;
  // Big pots and close calls take thought; weaker players snap-call when they love their hand.
  let ms = 620 + random() * 820 + move.hard * (900 + Math.min(2600, at * 45)) * (0.5 + random());
  if (move.type === 'raise') ms += 260 + random() * 500; // choosing a size
  if (move.type === 'call' && tr.iq < 0.4 && move.hard < 0.3) ms *= 0.6;
  // Timing tells: casual players hesitate over a bluff and rush a hand they love.
  if (tr.iq < 0.6) {
    if (/bluff/.test(move.reason)) ms += 500 + random() * 1300;
    else if (move.reason === 'value' && move.hard < 0.2) ms *= 0.65;
  }
  if (tr.name === 'Hollywood Tanker' && random() < 0.35) ms += 1800;
  if (toCall >= bot.stack * 0.6) ms += 700 + move.hard * 2000;
  // Now and then a big, close decision gets the full treatment, deep into the clock.
  if (move.hard > 0.5 && at >= 12 && random() < 0.10 + move.hard * 0.14) ms += 4500 + random() * 14000;
  return clamp(ms * tempo, 260, 28000);
}
