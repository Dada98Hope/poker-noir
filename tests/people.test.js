import test from 'node:test';
import assert from 'node:assert/strict';
import { act, createTable, dealStreet, legal, settle, startHand, upgradeTable } from '../public/js/engine/table.js';
import { decide, handPct, thinkTime } from '../public/js/engine/bot.js';
import { setLang } from '../public/js/i18n.js';
import { afterHand, answer, betKind, boardMood, comings, greetings, impatient, isCzech, onBet, onBoard, onMove, onShove, onSweat, smallTalk } from '../public/js/engine/chat.js';
import { onBet as betFaces, onCheer, onIdle, onJoin, onJoke, onPressure, onResult, onWords, throwBack, throwing } from '../public/js/engine/reactions.js';
import { invitation, isLocal, isOnline, onlineNow, roomNews, weekBoard, person, tableOf, tablesAt } from '../public/js/engine/people.js';
import { readFileSync } from 'node:fs';
import { HANDLES, PERSONALITIES, ROSTER, TEMPERS } from '../public/js/data/players.js';
import { applyOp, newState, sanitizeState } from '../public/js/save.js';
import { makeCard } from '../public/js/engine/cards.js';

const hero = { name: 'Hero', country: 'CZ' };
const NOW = Date.UTC(2026, 11, 28, 19);
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Play hands with a fixed strategy in the hero seat. Returns big blinds won per 100 hands. */
function play(policy, { hands, seed, tier = 1, onHand = () => {}, onBot = () => {} }) {
  const r = rng(seed);
  let net = 0, n = 0, t;
  for (let h = 0; h < hands; h++) {
    if (h % 50 === 0) t = createTable({ mode: 'quick', tier, size: 6, stack: 2000, hero, random: r, now: NOW });
    t.players[0].stack = 2000;
    const info = startHand(t, { random: r, now: NOW });
    onHand(t, info, 'start', r);
    while (t.phase !== 'idle') {
      if (t.phase === 'act') {
        const seat = t.turn;
        const move = seat ? decide(t, seat, r, { samples: 60 }) : policy(t, legal(t, 0));
        if (seat) onBot(t, seat, move);
        act(t, move);
        if (seat) onMove(t, seat, move, r);
      } else if (t.phase === 'deal') dealStreet(t);
      else settle(t, { random: r });
    }
    onHand(t, info, 'end', r);
    net += (t.players[0].stack - 2000) / t.bb;
    n++;
  }
  return (net / n) * 100;
}

test('starting hands are ranked sensibly', () => {
  const p = (a, b, suited) => handPct([makeCard(a, 's'), makeCard(b, suited ? 's' : 'h')]);
  assert.ok(p(14, 14) < 0.01 && p(7, 2) > 0.9);
  assert.ok(p(14, 13, true) < p(14, 13) && p(14, 13) < p(14, 9));
  assert.ok(p(9, 8, true) < p(9, 3));
});

test('opponents let go on the turn, and good ones open with a raise', () => {
  const n = { flop: 0, flopFold: 0, turn: 0, turnFold: 0, pro: 0, proLimp: 0, rest: 0, restLimp: 0 };
  for (const tier of [1, 3]) play((t, l) => ({ type: l.toCall ? 'fold' : 'check' }), { hands: 800, seed: 77, tier, onBot: (t, seat, move) => {
    const { toCall } = legal(t, seat), folds = move.type === 'fold';
    if (t.street === 1 && toCall && tier === 1) { n.flop++; n.flopFold += folds; }
    if (t.street === 2 && toCall && tier === 1) { n.turn++; n.turnFold += folds; }
    const first = t.players.every(p => !(p.line || '').includes('c'));
    if (t.street === 0 && t.raises === 0 && first && toCall && !folds && seat !== t.sbIdx) {
      const who = t.players[seat].trait.iq > 0.8 ? 'pro' : 'rest';
      n[who]++;
      n[`${who}Limp`] += move.type === 'call';
    }
  } });
  assert.ok(n.turnFold / n.turn > n.flopFold / n.flop - 0.06 && n.turnFold / n.turn > 0.34, JSON.stringify(n));
  assert.ok(n.pro > 80 && n.proLimp / n.pro < 0.1 && n.restLimp / n.rest > 0.15, JSON.stringify(n));
});

test('a regular is always the same person', () => {
  assert.deepEqual(person('kuba_cz'), person('kuba_cz'));
  assert.equal(person('kuba_cz').country, 'CZ');
  assert.ok(HANDLES.length >= 800 && new Set(HANDLES.map(n => n.toLowerCase())).size === HANDLES.length);
  assert.ok(new Set([...ROSTER.values()].map(r => r.country)).size >= 30);
  for (const n of HANDLES) assert.ok(/^[\w]{2,20}$/.test(n) && Number.isFinite(person(n).utc), n);
});

/** What you'd recognise someone by. */
const identity = n => {
  const p = person(n);
  return [p.country, p.trait.id, p.voice.tone, p.female ? 'f' : '-', p.avatar, p.stake, p.since, p.trait.onTilt, p.hour.toFixed(2)].join(' ');
};

test('nobody ever changes: notes about people stay true', () => {
  const styles = new Set(PERSONALITIES.map(p => p.id)), tempers = new Set(TEMPERS.map(p => p.id));
  const combos = new Set();
  for (const [n, r] of ROSTER) {
    assert.ok(styles.has(r.style) && tempers.has(r.temper), n);
    combos.add(`${r.style} ${r.temper}`);
  }
  assert.equal(combos.size, styles.size * tempers.size);
  // If this fails, a regular became someone else: undo that rather than editing the snapshot. New people are just added to it.
  const frozen = JSON.parse(readFileSync(new URL('./regulars.snapshot.json', import.meta.url)));
  assert.ok(Object.keys(frozen).length >= 800);
  assert.deepEqual(Object.fromEntries(Object.keys(frozen).map(n => [n, ROSTER.has(n) ? identity(n) : 'gone'])), frozen);
});

test('the room is never empty, and nobody sits in two places', () => {
  for (let h = 0; h < 24 * 8; h += 3) {
    const now = NOW + h * 3600e3;
    assert.ok(onlineNow(now).length >= 45);
    const all = [0, 1, 2, 3].flatMap(tier => {
      const tables = tablesAt(tier, now);
      assert.ok(tables.length >= 2);
      for (const t of tables) assert.ok(t.players.length >= 1 && t.players.length < t.size);
      return tables.flatMap(t => t.players);
    });
    assert.equal(new Set(all).size, all.length);
    assert.ok(isOnline(all[0], now) && tableOf(all[0], now).players.includes(all[0]));
  }
});

test('mindless strategies lose to the bots', () => {
  const strategies = {
    'all in every hand': (t, l) => ({ type: 'raise', to: l.maxTo }),
    'call everything': () => ({ type: 'call' }),
    'raise pot every time': t => ({ type: 'raise', to: t.currentBet + t.pot })
  };
  for (const [name, f] of Object.entries(strategies)) {
    const won = play(f, { hands: 500, seed: 11 });
    assert.ok(won < -200, `${name}: ${won.toFixed(0)} bb/100`);
  }
});

test('styles show in how they play', () => {
  const s = {};
  play(() => ({ type: 'check' }), { hands: 2500, seed: 4, onHand(t, _, when) {
    if (when === 'end') for (const p of t.players) if (!p.isHero && !p.gone && p.hole.length) {
      const x = s[p.trait.name] ||= { n: 0, v: 0, r: 0 };
      x.n++; x.v += p.didVpip; x.r += p.didPfr;
    }
  } });
  const vpip = k => s[k].v / s[k].n;
  const of = names => names.filter(k => s[k]?.n > 150).map(vpip);
  const tight = of(['The Nit', 'TAG Shark', 'Pot-Control Pro']), loose = of(['Calling Station', 'Loose Passive', 'The Maniac', 'River Rat']);
  assert.ok(tight.length && loose.length);
  assert.ok(Math.max(...tight) < Math.min(...loose), JSON.stringify(s));
});

test('close decisions take longer than obvious ones', () => {
  const r = rng(3), t = createTable({ mode: 'quick', tier: 1, size: 6, stack: 2000, hero, random: r, now: NOW });
  const avg = hard => Array.from({ length: 300 }, () => thinkTime(t, t.players.find(p => p.trait), { type: 'call', hard }, r)).reduce((a, b) => a + b) / 300;
  assert.ok(avg(1) > avg(0) * 1.5);
});

test('someone thinking too long gets nudged by name, never by themselves', () => {
  const r = rng(12), t = createTable({ mode: 'quick', tier: 1, size: 6, stack: 2000, hero, lineup: HANDLES.slice(0, 5), random: r, now: NOW });
  const slow = t.players[2];
  let named = 0;
  for (let i = 0; i < 3000; i++) for (const m of impatient(t, slow, r)) {
    assert.ok(m.seat !== 0 && m.seat !== slow.id && !/hero/i.test(m.text), m.text);
    named += m.text.toLowerCase().includes(slow.name.toLowerCase());
  }
  assert.ok(named > 5);
  assert.equal(t.players[0].name, 'Hero');
});

test('opponents mostly act fast, sometimes tank, and never outlast clock and time bank', () => {
  const r = rng(21), ms = [];
  play(() => ({ type: 'call' }), { hands: 1500, seed: 21, onBot: (t, seat, move) => ms.push(thinkTime(t, t.players[seat], move, r)) });
  ms.sort((a, b) => a - b);
  const share = s => ms.filter(x => x > s * 1000).length / ms.length;
  assert.ok(ms[ms.length >> 1] < 2000);
  assert.ok(share(10) > 0.001 && share(10) < 0.04, `${share(10)}`);
  assert.ok(ms.at(-1) <= 28000);
});

test('faces and throws come from people who are there, at the right moments', () => {
  const r = rng(31);
  let faces = 0, throws = 0, hands = 0;
  play(() => ({ type: 'call' }), { hands: 400, seed: 31, onHand: (t, info, when) => {
    if (when !== 'end') return;
    hands++;
    const here = seat => { const p = t.players[seat]; assert.ok(p && !p.gone && !p.isHero, `${seat}`); };
    for (const f of onResult(t, new Map(), r)) { here(f.seat); assert.ok(f.emoji && f.delay > 0); faces++; }
    const x = throwing(t, r);
    if (x) { here(x.from); if (x.to) here(x.to); assert.notEqual(x.from, x.to); throws++; }
  } });
  assert.ok(faces > hands * 0.2 && faces < hands * 2, `${faces}`);
  assert.ok(throws > 2 && throws < hands * 0.3, `${throws}`);
});

test('new moments get lines about the right person', () => {
  const r = rng(77), t = createTable({ mode: 'quick', tier: 1, size: 6, stack: 2000, hero, lineup: HANDLES.slice(0, 5), random: r, now: NOW });
  startHand(t, { random: () => 0.5, now: NOW });
  const thief = t.players[t.bbIdx === 3 ? 4 : 3];
  if (!t.bbIdx) t.bbIdx = 5;
  t.result = { uncontested: true, pot: 30, winners: [{ seat: thief.id, amount: 30 }] };
  let named = 0;
  for (let i = 0; i < 2000; i++) for (const m of afterHand(t, new Map(), r)) {
    assert.ok(m.seat === t.bbIdx && !/hero/i.test(m.text), m.text);
    named += m.text.toLowerCase().includes(thief.name.toLowerCase());
  }
  assert.ok(named > 5, `${named}`);
  for (const [emoji, mood] of [['🌹', 1], ['🍅', -1], ['🍺', 1]]) assert.equal(answer(t, emoji, r, 2).mood, mood, emoji);
});

const cards = s => s.split(' ').map(c => makeCard({ A: 14, K: 13, Q: 12, J: 11, T: 10 }[c[0]] || Number(c[0]), c[1]));
const table6 = (seed, o = {}) => createTable({ mode: 'quick', tier: 1, size: 6, stack: 2000, hero, lineup: HANDLES.slice(0, 5), random: rng(seed), now: NOW, ...o });

test('the table notices a remarkable board', () => {
  for (const [b, mood] of [['7s 7h 7d', 'wild'], ['2s 9s Ks', 'wild'], ['2s 9s Kh', ''], ['2s 5h 8d', 'quiet'], ['2s 9s Ks 4d', ''], ['2s 9s Ks 4s', 'wild'], ['5s 6h 7d 8c', 'wild'], ['As 2h 3d 4c', 'wild'], ['As Kh Qd Jc', 'wild'], ['As 5h 9d Kc 2h', '']]) assert.equal(boardMood(cards(b)), mood, b);
  const r = rng(3), t = table6(3);
  startHand(t, { random: r, now: NOW });
  t.community = cards('7s 7h 7d');
  t.players.forEach((p, i) => { p.folded = i > 0 && i < 3; });
  let n = 0;
  for (let i = 0; i < 1500; i++) for (const m of onBoard(t, r)) { n++; assert.ok(m.seat === 1 || m.seat === 2, 'only people out of the hand'); }
  assert.ok(n > 5);
  t.community = cards('7s 7h 7d 2c');
  assert.equal(Array.from({ length: 300 }, () => onBoard(t, r)).flat().length, 0, 'and only once');
});

test('all-ins, big hands and goodbyes are about the right person', () => {
  const r = rng(9), t = table6(9);
  startHand(t, { random: r, now: NOW });
  t.players.forEach((p, i) => { p.folded = i > 2; });
  const said = f => Array.from({ length: 2500 }, f).flat();
  const shoves = said(() => onShove(t, 1, r));
  assert.ok(shoves.length > 5 && shoves.every(m => m.seat > 2 && !/hero/i.test(m.text)));
  assert.ok(shoves.some(m => m.text.toLowerCase().includes(t.players[1].name.toLowerCase())));
  assert.ok(said(() => onSweat(t, r)).every(m => (m.key === 'sweat') === !t.players[m.seat].folded));

  t.community = cards('9s 9h 4d Kc 2s');
  t.boardCat = 1;
  Object.assign(t.players[1], { hole: cards('9d 9c'), folded: false });
  Object.assign(t.players[2], { hole: cards('Kd Ks'), folded: false });
  t.result = { uncontested: false, pot: t.bb * 60, winners: [{ seat: 1, amount: t.bb * 60, label: 'Four Nines' }] };
  const after = said(() => afterHand(t, new Map(), r));
  for (const key of ['monster', 'cooler']) assert.ok(after.some(m => m.key === key), key);
  assert.ok(after.filter(m => m.key === 'cooler').every(m => m.seat === 2) && after.filter(m => m.key === 'monster').every(m => m.seat !== 1));
  t.result.winners = [1, 2].map(seat => ({ seat, amount: t.bb * 30, label: 'Two Pair' }));
  assert.ok(said(() => afterHand(t, new Map(), r)).some(m => m.key === 'chop'));

  const gone = said(() => comings(t, [{ kind: 'leave', seat: 3, name: 'kuba_cz', why: 'done' }], {}, r)).filter(m => m.key === 'farewell');
  assert.ok(gone.length > 5 && gone.some(m => /kuba_cz/i.test(m.text)) && gone.every(m => !/hero/i.test(m.text)));
  assert.equal(said(() => comings(t, [{ kind: 'back', seat: 3, name: 'left_already' }], {}, r)).length, 0);
});

test('big bets, kickers, aces and odd hands get noticed', () => {
  const r = rng(14), said = f => Array.from({ length: 2500 }, f).flat(), t = table6(14);
  startHand(t, { random: r, now: NOW });
  Object.assign(t, { street: 1, lastAgg: 1, pot: t.bb * 40 });
  t.players.forEach((p, i) => { p.folded = i > 2; });
  assert.equal(betKind(t, 1, t.bb * 25), 'overbet');
  assert.equal(betKind(t, 1, t.bb * 12), '');
  assert.equal(betKind(t, 2, t.bb * 25), '', 'a call is not a bet');
  const talk = said(() => onBet(t, 1, t.bb * 25, r));
  assert.ok(talk.length > 5 && [...talk, ...said(() => betFaces(t, 1, t.bb * 25, r))].every(m => m.seat > 2));
  Object.assign(t, { street: 0, raises: 3 });
  assert.equal(betKind(t, 1, t.bb * 12), 'raiseWar');

  const showdown = (board, a, b) => {
    t.community = cards(board);
    t.boardCat = 0;
    Object.assign(t.players[1], { hole: cards(a), folded: false });
    Object.assign(t.players[2], { hole: cards(b), folded: false });
    const label = 'x';
    t.result = { uncontested: false, pot: t.bb * 60, winners: [{ seat: 1, amount: t.bb * 60, label }] };
    const out = said(() => afterHand(t, new Map(), r));
    return key => out.filter(m => m.key === key);
  };
  let got = showdown('Ks 9h 4d 3c 2s', 'Kd Qc', 'Kh Jc');
  assert.ok(got('kicker').length && got('kicker').every(m => m.seat === 2));
  got = showdown('Ks 9h 4d 3c 7s', '9d 9c', 'As Ah');
  assert.ok(got('acesLost').length && got('acesLost').every(m => m.seat === 2) && !got('kicker').length);
  got = showdown('Ks 9s 7d 3c 2h', '7h 2c', 'As Js');
  assert.ok(got('missedDraw').every(m => m.seat === 2) && got('missedDraw').length && got('junkWin').every(m => m.seat !== 1) && got('junkWin').length && got('junkPride').every(m => m.seat === 1));
  assert.ok(got('botStreak').length === 0 || got('botStreak').every(m => m.seat !== 1));
});

test('they wave, feel the pressure and show how your words land', () => {
  const r = rng(15), t = table6(15), many = f => Array.from({ length: 200 }, f).flat();
  t.players[3].stack = 10;
  assert.ok(many(() => onPressure(t, r)).every(f => f.seat === 3));
  for (const out of [many(() => onJoin(t, 2, r)), many(() => onCheer(t, r)), many(() => onWords(t, 2, 1, r)), many(() => onWords(t, 2, -2, r))]) assert.ok(out.length > 20 && out.every(f => f.seat && f.emoji && f.delay > 0));
  assert.equal(many(() => onWords(t, 2, 0, r)).length, 0);
  for (const [text, key] of [['any tips?', 'advice'], ['how old are you', 'age'], ['i love this game', 'love'], ["i'm the best", 'boast'], ['tell me a joke', 'joke'], ['im hungry', 'food'], ['jsem nejlepsi', 'boast'], ['rekni vtip', 'joke'], ['kolik ti je', 'age'], ['mam hlad', 'food'], ['nuda', 'boring']]) assert.ok(many(() => answer(table6(1), text, r).replies).some(m => m.key === key), text);
  assert.ok(many(() => answer(table6(1), 'how are you', r).replies).some(m => m.key === 'how'));
});

test('people answer each other, mention the day and throw things back', () => {
  let pairs = 0;
  const r = rng(12);
  play(() => ({ type: 'call' }), { hands: 500, seed: 12, onHand: (t, info, when) => {
    if (when !== 'end') return;
    for (let k = 0; k < 5; k++) { // the same hand, talked about five ways
      const out = afterHand(structuredClone(t), new Map(), r);
      for (const m of out) assert.ok(m.text && !/[{}]|undefined/.test(m.text), m.text);
      assert.ok(out.length <= 4);
      if (out.length > 1 && ['steam', 'tease', 'sawBluff', 'bigBluffShown'].includes(out.at(-1).key)) { pairs++; assert.ok(out.at(-1).seat !== out.at(-2).seat && out.at(-1).delay > out.at(-2).delay); }
    }
  } });
  assert.ok(pairs > 5, `${pairs}`);
  const keys = date => { const t = table6(4); return new Set(Array.from({ length: 6000 }, () => smallTalk(t, r, date)).flat().map(m => m.key)); };
  for (const [key, date] of [['xmas', [2026, 11, 24, 18]], ['newYear', [2026, 11, 31, 23]], ['friday', [2026, 5, 12, 20]], ['monday', [2026, 5, 15, 20]], ['weekend', [2026, 5, 13, 20]], ['morning', [2026, 5, 16, 8]], ['halloween', [2026, 9, 31, 20]], ['valentine', [2026, 1, 14, 20]], ['sunday', [2026, 5, 14, 20]], ['summer', [2026, 6, 14, 20]], ['lunch', [2026, 5, 16, 12]], ['', [2026, 5, 16, 20]]]) {
    const got = keys(new Date(...date));
    for (const k of ['xmas', 'newYear', 'friday', 'monday', 'weekend', 'morning', 'halloween', 'valentine', 'sunday', 'summer', 'lunch']) assert.equal(got.has(k), k === key, `${k} on ${date}`);
  }
  const back = Array.from({ length: 200 }, () => throwBack('🍅', r));
  assert.ok(back.some(Boolean) && back.some(x => !x) && !throwBack('🌹', () => 0));
  const t = table6(5), joker = HANDLES.find(n => person(n).voice.tone === 'joker');
  assert.ok(Array.from({ length: 50 }, () => onJoke(t, [{ name: joker, seat: 1, delay: 10 }], r)).flat().every(f => f.seat > 1 && f.emoji));
  t.players.forEach(p => { p.foldRow = 20; });
  assert.ok(Array.from({ length: 100 }, () => onIdle(t, r)).flat().length > 5);
  for (const [text, key] of [['are you winning?', 'winning'], ['pls fold', 'plead'], ['too easy', 'taunt'], ['jsi v plusu?', 'winning']]) assert.ok(Array.from({ length: 40 }, () => answer(table6(1), text, r).replies).flat().some(m => m.key === key), text);
});

test('Czechs and Slovaks answer in Czech, others say they only know English', () => {
  assert.ok(['ahoj', 'jak se mas', 'dobrá hra', 'proc jsi to dorovnal'].every(isCzech));
  assert.ok(!['hi all', 'nh', 'gg', 'ty', 'are you a bot?', 'to the moon', 'nice hand'].some(isCzech));
  const at = lineup => createTable({ mode: 'quick', tier: 1, size: 3, stack: 2000, hero, lineup, random: rng(1), now: NOW });
  const said = (lineup, text, seed = 1) => { const r = rng(seed); return Array.from({ length: 60 }, () => answer(at(lineup), text, r).replies).flat(); };
  const cz = said(['kuba_cz', 'mike_tx'], 'ahoj');
  assert.ok(cz.filter(m => m.name === 'kuba_cz').length > 15);
  assert.ok(said(['mike_tx', 'emily_ldn'], 'jak se dneska mas').some(m => /english|czech|translate|no idea/i.test(m.text)));
  setLang('cs');
  try {
    assert.match(answer(at(['kuba_cz', 'honza_94']), 'jsi bot?', rng(4)).replies[0].text, /bot|jo/i);
    const r = rng(6);
    for (let i = 0; i < 400; i++) {
      const t = at(['kuba_cz', 'patrik_sk']);
      for (const m of [...greetings(t, {}, r), ...smallTalk(t, r), ...answer(t, 'co jsi mel?', r).replies]) assert.ok(m.text && !/[{}]|undefined/.test(m.text), m.text);
    }
    const locals = [0, 1, 2].flatMap(tier => tablesAt(tier, NOW).flatMap(t => t.players)).filter(isLocal).length;
    assert.ok(locals >= 20, `${locals} at the tables`);
  } finally { setLang('en'); }
});

test('the room has news, a weekly ranking and invitations', () => {
  const kinds = new Set();
  for (let i = 0; i < 200; i++) {
    const n = roomNews(NOW + i * 12e3);
    if (n) { kinds.add(n.kind); assert.ok(n.name && (n.kind === 'sit' || n.amount > 0)); }
  }
  assert.deepEqual([...kinds].sort(), ['pot', 'sit', 'tourney']);
  const thu = weekBoard(NOW + 3 * 864e5);
  assert.ok(thu.length > 200 && thu[0].net > 0 && thu.at(-1).net < 0);
  assert.ok(thu.every((x, i) => Number.isFinite(x.net) && (!i || x.net <= thu[i - 1].net)));
  const friends = Object.fromEntries(HANDLES.slice(0, 80).map(n => [n, { hands: 40, vibe: 1 }]));
  const got = Array.from({ length: 40 }, (_, i) => invitation(friends, NOW + i * 720e3)).filter(Boolean);
  assert.ok(got.length > 5 && got.every(g => g.table.players.includes(g.name)));
  assert.equal(invitation({ kuba_cz: { hands: 2, vibe: 0 }, sarahK: { hands: 90, vibe: -4 } }, NOW), null);
});

test('people come and go, seats refill, and the chat keeps up', () => {
  const kinds = {};
  let lines = 0;
  play(() => ({ type: 'fold' }), { hands: 1200, seed: 8, onHand(t, info, when, r) {
    if (when === 'start') {
      for (const e of info.events) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
      assert.ok(t.players.filter(p => !p.isHero && p.hole.length).length >= 1);
      lines += comings(t, info.events, {}, r).length;
    } else {
      const said = [...afterHand(t, new Map(), r), ...smallTalk(t, r)];
      for (const m of said) assert.ok(m.text && !/[{}]|undefined/.test(m.text) && m.delay > 0, JSON.stringify(m));
      lines += said.length;
    }
  } });
  for (const k of ['join', 'leave', 'rebuy', 'away', 'back']) assert.ok(kinds[k] > 0, k);
  assert.ok(lines > 100 && lines < 1800, `${lines} lines`);
});

test('a table saved before the regulars were written down gets their real style', () => {
  const t = createTable({ mode: 'quick', tier: 1, size: 6, stack: 2000, hero, lineup: HANDLES.slice(0, 5), random: rng(2), now: NOW });
  t.v = 2;
  t.players[1].trait = { ...t.players[1].trait, name: 'Someone else' };
  upgradeTable(t);
  assert.deepEqual(t.players[1].trait, person(t.players[1].name).trait);
});

test('typed messages get fitting answers', () => {
  const r = rng(5), t = createTable({ mode: 'quick', tier: 1, size: 6, stack: 2000, hero, random: r, now: NOW });
  const bot = t.players.find(p => !p.isHero && !p.gone);
  assert.match(answer(t, 'are you a bot?', r).replies[0].text, /bot|yes/i);
  assert.ok(answer(t, 'you idiot', r).mood < 0);
  assert.ok(answer(t, 'nh sir', r).mood > 0);
  assert.equal(answer(t, `${bot.name} hello`, r).target, bot.id);
  assert.equal(answer({ ...t, players: t.players.map((p, i) => (i === 1 ? { ...p, name: 'FishFood42' } : p)) }, 'nh FishFood42', r).mood, 1);
  assert.ok(Array.isArray(greetings(t, { [bot.name]: { hands: 60, net: 5000 } }, r)));
});

test('regulars and your history with them are saved', () => {
  const s = newState();
  const rec = { net: 100, bb: 20, with: ['kuba_cz', 'sarahK', '__proto__', 5], rival: { name: 'kuba_cz', d: 100 } };
  applyOp(s, { t: 'hand', ts: 9, m: 'quick', rec });
  applyOp(s, { t: 'vibe', name: 'sarahK', d: 99 });
  assert.equal(applyOp(s, { t: 'vibe', name: '__proto__', d: 1 }), false);
  assert.deepEqual(s.people, { kuba_cz: { hands: 1, net: 100, vibe: 0, ts: 9 }, sarahK: { hands: 1, net: 0, vibe: 10, ts: 9 } });
  assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))).people, s.people);
  assert.deepEqual(sanitizeState({ people: 'x' }).people, {});
});

test('a table saved by the previous version still plays', () => {
  const t = createTable({ mode: 'quick', tier: 1, size: 6, stack: 2000, hero, lineup: HANDLES.slice(0, 5), random: rng(2), now: NOW });
  startHand(t, { random: rng(2), now: NOW });
  t.v = 1;
  for (const k of ['room', 'known', 'history', 'chat']) delete t[k];
  for (const p of t.players) for (const k of ['line', 'heat', 'plan', 'handsLeft', 'foldRow', 'grudge', 'met', 'shoves', 'awayFor']) delete p[k];
  upgradeTable(t);
  while (t.phase !== 'idle') {
    if (t.phase === 'act') act(t, t.turn ? decide(t, t.turn, rng(1)) : { type: 'fold' });
    else if (t.phase === 'deal') dealStreet(t);
    else settle(t);
  }
  assert.ok(startHand(t, { now: NOW }));
});
