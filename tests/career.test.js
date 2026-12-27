import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, WEEKS, canMoveUp, crownOther, eventById, goals, newCareer, pointsFor, qualified, race, thisWeek } from '../public/js/career.js';
import { HANDLES } from '../public/js/data/players.js';
import { paysOf } from '../public/js/engine/field.js';
import { EVENTS } from '../public/js/data/tiers.js';
import { shuffledDeck } from '../public/js/engine/cards.js';
import { decide } from '../public/js/engine/bot.js';
import { act, createTable, dealStreet, quitField, regroup, settle, startHand, switchTable } from '../public/js/engine/table.js';
import { applyOp, newState, sanitizeState } from '../public/js/save.js';

// Who's online depends on the clock, so pin it: the same seeds then give the same tournaments.
Date.now = () => Date.UTC(2026, 11, 1, 20);

const setup = (over = {}) => {
  const s = newState(), op = (t, d) => applyOp(s, { t, ts: 1, ...d });
  Object.assign(s.career, over);
  return { s, c: s.career, op };
};

test('money won and lost in the career is what the stats show', () => {
  const { s, c, op } = setup();
  op('entry', { ev: 'owl', cost: 50 });
  op('hand', { m: 'tourney', chips: true, rec: { net: 9000, bb: 100, won: true, pot: 18000, hole: [], with: [] } });
  op('result', { ev: 'owl', place: 1, field: 18, prize: 450 });
  op('bank', { d: -400, gain: 0 });
  op('hand', { m: 'quick', rec: { net: 300, bb: 10, won: true, pot: 600, hole: [], with: ['kuba_cz'], rival: { name: 'kuba_cz', d: 300 } } });
  op('bank', { d: 700, gain: 300 });
  assert.equal(c.bank, 1000 - 50 + 450 - 400 + 700);
  assert.equal(c.net, 700);
  const { quick, tourney, allTrend, tPlayed, tCash, tWon } = s.stats;
  assert.deepEqual([quick.net, quick.bigPot, tourney.net, tourney.bigPot], [300, 600, 400, 0]);
  assert.deepEqual([allTrend, tPlayed, tCash, tWon], [[0, -50, 400, 700], 1, 1, 1]);
  assert.equal(s.people.kuba_cz.net, 300);
});

test('starting over erases the career and stats, but not settings and notes', () => {
  const { s, op } = setup({ bank: 90000, stage: 4 });
  op('entry', { ev: 'high', cost: 500 });
  op('note', { name: 'kuba_cz', note: 'hi' });
  op('cfg', { set: { theme: 'retro' } });
  op('reset', { seed: 7 });
  assert.deepEqual(s.career, { ...newCareer(7), welcome: false });
  assert.deepEqual([s.stats.tPlayed, s.stats.tourney.net, s.notes.kuba_cz.note, s.cfg.theme], [0, 0, 'hi', 'retro']);
});

test('you cannot spend what you do not have', () => {
  const { c, op } = setup({ bank: 40 });
  assert.equal(op('entry', { cost: 50 }), false);
  assert.equal(op('bank', { d: -41, gain: 0 }), false);
  assert.equal(c.bank, 40);
});

test('the backer helps only when broke, and keeps half until paid', () => {
  const { c, op } = setup();
  assert.equal(op('backer'), false);
  c.bank = 100;
  op('backer');
  assert.deepEqual([c.bank, c.debt], [1100, 1000]);
  op('result', { ev: 'owl', place: 2, field: 18, prize: 270 });
  assert.deepEqual([c.bank, c.debt], [1235, 865]);
  op('bank', { d: 200, gain: -300 }); // a losing session costs the backer nothing
  assert.deepEqual([c.bank, c.debt], [1435, 865]);
  op('result', { ev: 'owl', place: 1, field: 18, prize: 9000 }); // never more than what's owed
  assert.deepEqual([c.bank, c.debt], [1435 + 9000 - 865, 0]);
});

test('moving up needs money and results, and no debt', () => {
  const { c, op } = setup({ bank: 5000 });
  assert.equal(op('up'), false);
  op('result', { ev: 'sat-club', place: 3, field: 30, prize: 0, ticket: 'club' });
  assert.equal(c.ticket, 'club');
  assert.equal(op('up'), false, 'satellites are not results');
  op('result', { ev: 'owl', place: 3, field: 18, prize: 180 });
  c.debt = 1;
  assert.equal(op('up'), false);
  c.debt = 0;
  assert.ok(canMoveUp(c));
  op('up');
  assert.deepEqual([c.stage, c.cashes, c.finals], [1, 0, 0]);
  op('result', { ev: 'owl', place: 1, field: 18, prize: 450 });
  assert.equal(c.cashes, 0, 'smaller stages do not count');
  op('result', { ev: 'club-final', place: 1, field: 60, prize: 9000 });
  assert.deepEqual([c.cashes, c.finals], [1, 1]);
  Object.assign(c, { stage: STAGES.length - 1, bank: 1e6, finals: 1 });
  assert.ok(qualified(c) && !canMoveUp(c));
  c.bank = 0;
  assert.ok(qualified(c), 'an invitation is not lost with the money');
});

test('every week has something to play, and ten weeks make a season', () => {
  for (let stage = 0; stage < STAGES.length; stage++) {
    const { c, op } = setup({ stage, ticket: 'national' });
    for (let w = 1; w <= WEEKS; w++) {
      const week = thisWeek(c);
      assert.ok(week.every(o => o.event && o.room && o.cost >= 0));
      assert.equal(week.find(o => o.kind === 'main').event.id.endsWith('-final'), w === WEEKS);
      op(w % 2 ? 'skip' : 'result', { ev: week.find(o => o.kind === 'main').event.id, place: 4, field: 45, prize: 100 });
    }
    assert.deepEqual([c.season, c.week, c.results.length, c.recap, c.net], [2, 1, 0, true, 0]);
    assert.deepEqual([c.history[0].played, c.history[0].net, c.history[0].best.place], [5, 500, 4]);
  }
});

test('a career survives saving, and broken ones are repaired', () => {
  const { s, c, op } = setup({ stage: 1, debt: 500 });
  for (let i = 0; i < 13; i++) op('result', { ev: 'club', room: 'Old Mint', place: i + 1, field: 45, prize: 700, ...(i === 12 && { ticket: 'national' }) });
  assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))), s);
  assert.deepEqual(sanitizeState({}).career, newCareer(), 'without one, a career starts');
  const bad = sanitizeState({ career: { bank: 'x', stage: 99, week: 50, ticket: '<b>', results: [{ ev: 'nope' }, 3], history: [null, { best: { ev: 'x' } }] } }).career;
  assert.deepEqual([bad.bank, bad.stage, bad.week, bad.ticket, bad.results.length, bad.history.length], [0, STAGES.length - 1, WEEKS, '', 0, 1]);
  assert.ok(goals(bad).length && thisWeek(bad).length && c);
});

test('satellites stop at the last six and hand each of them an entry', () => {
  let seed = 11;
  const r = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  let won = 0, lost = 0;
  for (const ev of EVENTS.filter(e => e.seats)) {
    assert.equal(eventById(ev.win).buyin, (ev.field * ev.buyin) / ev.seats, `${ev.id} pays exactly one entry each`);
    for (let k = 0; k < 6; k++) {
      const t = createTable({ mode: 'tourney', event: ev.id, career: true, hero: { name: 'You', country: 'CZ' }, random: r });
      assert.ok(t.career);
      for (let h = 0; !t.outcome; h++) {
        assert.ok(h < 400);
        regroup(t, r);
        startHand(t, { random: r, deck: shuffledDeck(r) });
        while (t.phase !== 'idle') {
          if (t.phase === 'act') act(t, t.turn ? decide(t, t.turn, r, { samples: 10 }) : k % 2 ? { type: 'raise', to: 1e9 } : { type: 'check' });
          else if (t.phase === 'deal') dealStreet(t); else settle(t, { random: r });
        }
      }
      const { place, ticket, prize } = t.outcome;
      assert.equal(ticket, place <= 6 ? ev.win : '');
      assert.equal(prize, 0);
      assert.deepEqual(t.field.finals.map(p => p.place), [1, 2, 3, 4, 5, 6]);
      assert.equal(new Set(t.field.finals.map(p => p.name)).size, 6);
      if (ticket) won++; else lost++;
    }
  }
  assert.ok(won && lost, `${won} ${lost}`);
  const t = createTable({ mode: 'tourney', event: 'sat-club', career: true, hero: { name: 'You', country: 'CZ' }, random: r });
  quitField(t, r);
  assert.deepEqual([t.outcome.place, t.outcome.prize, t.outcome.ticket], [30, 0, undefined]);
});

test('changing tables keeps career money in the career', () => {
  const t = createTable({ mode: 'quick', tier: 0, size: 4, stack: 500, career: true, hero: { name: 'You', country: 'CZ' } });
  assert.equal(switchTable(t).career, true);
});

const wson = c => thisWeek(c).find(o => o.event.id === 'wson');

test('the World Series is once a season, last week, by invitation or a won seat', () => {
  const { c, op } = setup({ stage: 2 });
  for (let w = 1; w <= WEEKS; w++) {
    assert.equal(!!wson(c), w === WEEKS, `week ${w}`);
    assert.equal(thisWeek(c).some(o => o.event.id === 'sat-wson'), w === WEEKS - 1);
    if (w < WEEKS) op('skip');
  }
  assert.ok(wson(c).locked);
  c.seat = true;
  assert.deepEqual([wson(c).locked, wson(c).cost, wson(c).kind], [false, 0, 'seat']);
  op('skip');
  assert.equal(c.seat, false, 'a seat is only good for this season');
  Object.assign(c, { stage: STAGES.length - 1, finals: 1, week: WEEKS });
  assert.deepEqual([wson(c).locked, wson(c).cost], [false, 100000]);
  c.week = WEEKS - 1;
  op('result', { ev: 'sat-wson', place: 5, field: 120, prize: 0, ticket: 'wson' });
  assert.deepEqual([c.seat, c.ticket], [true, '']);
  op('entry', { ev: 'wson', cost: 0, ticket: true });
  assert.equal(c.seat, false);
});

test('every season crowns exactly one world champion', () => {
  const { s, c, op } = setup({ week: WEEKS });
  assert.ok(HANDLES.includes(c.champ), 'someone holds the title when you start');
  op('result', { ev: 'wson', place: 1, field: 120, prize: 5e6, champ: null });
  assert.deepEqual([c.champ, c.history[0].champ, c.trophies], ['', '', [{ season: 1, ev: 'wson' }]]);
  assert.deepEqual([c.history[0].poy, c.poy], ['', 1]);
  assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))), s);
  c.week = WEEKS;
  op('result', { ev: 'wson', place: 30, field: 120, prize: 0, champ: 'GTO_Marek' });
  assert.equal(c.champ, 'GTO_Marek');
  c.week = WEEKS;
  op('skip');
  assert.ok(HANDLES.includes(c.champ));
  const won = new Set(Array.from({ length: 40 }, (_, i) => crownOther(7, i, c.rivals.map(r => r.name))));
  assert.ok(won.size > 15, `${won.size} different champions in 40 seasons`);
});

test('rivals: three different regulars who score by the same rules', () => {
  const { c, op } = setup({ seed: 5 });
  assert.equal(new Set(newCareer(77).rivals.map(r => r.name)).size, 3);
  assert.notDeepEqual(newCareer(77).rivals, newCareer(78).rivals);
  const [a, b, d] = c.rivals.map(r => r.name);
  op('result', { ev: 'owl', place: 2, field: 18, prize: 100, rivals: { [a]: 1, [b]: 18, [d]: 3 } });
  const owl = eventById('owl');
  assert.deepEqual([c.pts, ...c.rivals.map(r => r.pts)], [pointsFor(owl, 2), pointsFor(owl, 1), 0, pointsFor(owl, 3)]);
  assert.equal(race(c)[0].name, a);
  let pts = 0;
  for (let i = 0; i < 40; i++) { op('skip'); pts = Math.max(pts, ...c.rivals.map(r => r.pts)); }
  assert.ok(pts > 50 && c.poy === 0 && c.season === 5, 'they score without you, and you never win the year by sitting it out');
});

test('careers from 3.9 get rivals, a champion and the trophies they earned', () => {
  const old = { career: { bank: 4200, stage: 1, season: 2, week: 3, results: [{ week: 1, ev: 'owl', place: 1, field: 18, prize: 450 }], history: [{ season: 1, stage: 0, played: 3, cashes: 1, wins: 1, net: 900, best: { ev: 'owl-final', place: 1, field: 30 } }] } };
  const a = sanitizeState(old).career;
  assert.deepEqual(a, sanitizeState(old).career);
  assert.deepEqual([a.bank, a.rivals.length, a.history[0].champ], [4200, 3, null]);
  assert.ok(HANDLES.includes(a.champ));
  assert.deepEqual(a.trophies, [{ season: 1, ev: 'owl-final' }, { season: 2, ev: 'owl' }]);
});

test('the Main Event pays five million to the winner and every dollar out', () => {
  const p = paysOf(eventById('wson'));
  assert.equal(p[0], 5000000);
  assert.equal(p.reduce((a, b) => a + b), 12000000);
  assert.ok(p.every((x, i) => x > 100000 && (!i || x <= p[i - 1])));
});

test('rivals sit in the same tournament, and where they finish is known', () => {
  let seed = 3;
  const r = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const rivals = newCareer(9).rivals.map(x => x.name);
  const t = createTable({ mode: 'tourney', event: 'club', career: true, rivals, champ: rivals[0], hero: { name: 'You', country: 'CZ' }, random: r });
  const names = [...t.players.map(p => p.name), ...t.field.tables.flat().map(([n]) => n)];
  assert.ok(rivals.every(n => names.includes(n)));
  quitField(t, r);
  const places = rivals.map(n => t.field.gone[n] || t.field.finals.find(p => p.name === n)?.place);
  assert.ok(places.every(p => p >= 1 && p <= 45) && new Set(places).size === 3, `${places}`);
});
