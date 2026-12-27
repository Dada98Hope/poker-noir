import test from 'node:test';
import assert from 'node:assert/strict';
import { abandonRecord, act, buildPots, createTable, dealStreet, inHand, legal, rabbitHunt, settle, startHand as deal } from '../public/js/engine/table.js';
import { decide } from '../public/js/engine/bot.js';
import { fullDeck, makeCard } from '../public/js/engine/cards.js';

const hero = { name: 'Hero', country: 'CZ' };
const total = t => t.pot + t.players.reduce((s, p) => s + p.stack, 0);

/** Small seeded RNG so failures reproduce. */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nobody wanders off by chance unless a test wants it. */
const startHand = (t, o) => deal(t, { random: () => 0.5, ...o });

/** Table with fixed stacks; seat 0 is the hero, `dealer` is who gets the button next. */
function setup(stacks, { mode = 'quick', dealer = 0, tier = 0 } = {}) {
  const t = createTable({ mode, tier, size: stacks.length, stack: 1000, hero, random: rng(1) });
  t.players.forEach((p, i) => { p.stack = p.startStack = stacks[i]; });
  t.dealer = (dealer + stacks.length - 1) % stacks.length;
  return t;
}

/** Deck that deals the given cards first. holes are in dealing order (button first). */
function rig(holes, board) {
  const c = s => makeCard({ T: 10, J: 11, Q: 12, K: 13, A: 14 }[s.slice(0, -1)] || Number(s.slice(0, -1)), s.at(-1));
  const want = [...holes.flat(), ...board].map(c);
  const ids = new Set(want.map(x => x.id));
  return [...fullDeck().filter(x => !ids.has(x.id)), ...want.reverse()];
}

const finish = t => { while (t.phase === 'deal') dealStreet(t); return settle(t, { random: rng(9) }); };

test('fuzz: chips are conserved and every hand finishes', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const r = rng(seed);
    const size = 2 + (seed % 5);
    const mode = seed % 2 ? 'quick' : 'tourney';
    let t = createTable({ mode, tier: seed % 4, size, stack: mode === 'quick' ? 1000 : 500, hero, random: r });
    for (let h = 0; h < 40; h++) {
      if (t.outcome) break;
      if (mode === 'quick' && t.players[0].stack === 0) t.players[0].stack = 1000;
      const dealt = startHand(t, { random: r });
      if (!dealt) break;
      const start = total(t);
      let steps = 0;
      while (t.phase !== 'idle') {
        assert.ok(++steps < 300, `seed ${seed} never ends`);
        if (r() < 0.2) t = JSON.parse(JSON.stringify(t)); // must survive a save/resume at any point
        if (t.phase === 'act') {
          const before = legal(t, t.turn);
          const p = t.players[t.turn];
          assert.ok(!p.folded && !p.allIn && p.stack > 0);
          assert.ok(before.minTo <= before.maxTo);
          const a = p.isHero
            ? { type: ['fold', 'check', 'call', 'raise'][Math.floor(r() * 4)], to: Math.floor(r() * 2 * before.maxTo) }
            : decide(t, t.turn, r, { samples: 16 });
          act(t, a);
        } else if (t.phase === 'deal') dealStreet(t);
        else settle(t, { random: r });
        assert.equal(total(t), start, `seed ${seed} chips leaked`);
        assert.ok(t.players.every(p => p.stack >= 0 && Number.isInteger(p.stack)));
      }
      const { result } = t;
      assert.equal(result.winners.reduce((s, w) => s + w.amount, 0), result.pot);
      if (result.record) {
        assert.equal(result.record.net, t.players[0].stack - t.track.startStack);
        assert.equal(result.record.folded, t.players[0].folded);
        assert.equal(result.record.board.length, t.community.length);
      }
    }
    if (mode === 'tourney' && t.outcome) assert.equal(t.outcome.won, !t.players[0].busted);
  }
});

test('heads-up: button posts the small blind and acts first preflop, last after', () => {
  const t = setup([1000, 1000]);
  startHand(t);
  assert.equal(t.dealer, 0);
  assert.deepEqual([t.sbIdx, t.bbIdx, t.turn], [0, 1, 0]);
  act(t, { type: 'call' });
  assert.equal(t.turn, 1, 'big blind keeps the option');
  act(t, { type: 'check' });
  dealStreet(t);
  assert.equal(t.turn, 1);
});

test('six-handed: UTG opens preflop, small blind opens the flop', () => {
  const t = setup(Array(6).fill(1000));
  startHand(t);
  assert.equal(t.turn, 3);
  while (t.phase === 'act') act(t, { type: 'call' });
  dealStreet(t);
  assert.equal(t.turn, 1);
});

test('uncalled bets come back and are not counted as winnings', () => {
  const t = setup([1000, 1000]);
  startHand(t);
  act(t, { type: 'raise', to: 500 });
  act(t, { type: 'fold' });
  const res = settle(t, { random: () => 1 });
  assert.equal(res.pot, 20);
  assert.equal(t.players[0].stack, 1010);
});

test('side pots: short stack wins the main pot only', () => {
  const t = setup([100, 300, 1000]);
  // Deal order: button (0), small blind (1), big blind (2).
  startHand(t, { deck: rig([['As', 'Ad'], ['Ks', 'Kd'], ['Qs', 'Qd']], ['2c', '7h', '9s', '3d', '4c']) });
  act(t, { type: 'raise', to: 100 });
  act(t, { type: 'raise', to: 300 });
  act(t, { type: 'raise', to: 1000 });
  assert.ok(t.runout);
  finish(t);
  assert.deepEqual(t.players.map(p => p.stack), [300, 400, 700]);
});

test('folded money joins the pot it was bet into', () => {
  const p = (id, totalBet, folded = false) => ({ id, totalBet, folded });
  assert.deepEqual(buildPots([p(0, 50, true), p(1, 100), p(2, 100)]), [{ amount: 250, eligible: [1, 2] }]);
  assert.deepEqual(buildPots([p(0, 150, true), p(1, 100), p(2, 200), p(3, 200)]),
    [{ amount: 400, eligible: [1, 2, 3] }, { amount: 250, eligible: [2, 3] }]);
});

test('split pot: the odd chip goes to the first seat left of the button', () => {
  const t = setup([1000, 1000, 1000]);
  t.sb = 5; t.bb = 11;
  startHand(t, { deck: rig([['2s', '3d'], ['As', 'Kd'], ['Ad', 'Ks']], ['Qc', 'Jh', 'Ts', '4d', '4c']) });
  act(t, { type: 'raise', to: 33 });
  act(t, { type: 'call' });
  act(t, { type: 'call' });
  while (t.phase !== 'showdown') {
    if (t.phase === 'deal') dealStreet(t);
    else act(t, { type: t.turn === 0 ? 'fold' : 'check' }); // hero folds when it gets there
  }
  const { winners } = settle(t, { random: () => 1 });
  assert.deepEqual(winners.map(w => [w.seat, w.amount]), [[1, 50], [2, 49]]);
});

test('a short all-in does not reopen raising; a full raise does', () => {
  const t = setup([1000, 1000, 130]);
  startHand(t);
  act(t, { type: 'raise', to: 100 });      // button raises to 100 (raise of 90)
  act(t, { type: 'call' });
  act(t, { type: 'raise', to: 130 });      // all-in, only 30 more
  assert.equal(t.turn, 0);
  assert.equal(legal(t, 0).canRaise, false);
  assert.equal(legal(t, 0).toCall, 30);

  const u = setup([1000, 1000, 400]);
  startHand(u);
  act(u, { type: 'raise', to: 100 });
  act(u, { type: 'call' });
  act(u, { type: 'raise', to: 400 });
  assert.equal(legal(u, 0).canRaise, true);
});

test('minimum raise follows the size of the last raise', () => {
  const t = setup([1000, 1000, 1000]);
  startHand(t);
  assert.equal(legal(t, 0).minTo, 20);
  act(t, { type: 'raise', to: 50 });
  assert.equal(legal(t, 1).minTo, 90);
});

test('a big blind posted short still costs a full blind to call', () => {
  const t = setup([1000, 1000, 4]);
  startHand(t);
  assert.equal(legal(t, 0).toCall, 10);
});

test('blind that is all-in runs the board out without more betting', () => {
  const t = setup([1000, 4]);
  startHand(t); // hero small blind 5 already covers the 4-chip big blind
  assert.equal(t.phase, 'deal');
  assert.ok(t.runout);
  finish(t);
  assert.equal(t.players[0].stack + t.players[1].stack, 1004);
});

test('tournament: blinds rise every six hands, winner takes every buy-in', () => {
  const t = setup([500, 500], { mode: 'tourney', tier: 1 });
  for (let i = 0; i < 7; i++) {
    startHand(t);
    while (t.phase !== 'idle') {
      if (t.phase === 'act') act(t, { type: 'fold' }); else settle(t, { random: () => 1 });
    }
  }
  assert.equal(t.level, 2);
  assert.deepEqual([t.sb, t.bb], [10, 20]);

  const u = setup([900, 100], { mode: 'tourney', tier: 1 });
  startHand(u, { deck: rig([['As', 'Ad'], ['Ks', 'Kd']], ['2c', '7h', '9s', '3d', '4c']) });
  act(u, { type: 'raise', to: 900 });
  act(u, { type: 'call' });
  finish(u);
  assert.deepEqual(u.outcome, { won: true, place: 1, prize: 1000 });
});

test('walking away mid-hand records the chips left behind', () => {
  const t = setup([1000, 1000]);
  assert.equal(abandonRecord(t), null);
  startHand(t);
  act(t, { type: 'raise', to: 60 });
  assert.equal(abandonRecord(t).net, -60);
});

test('rabbit hunt completes the board once', () => {
  const t = setup([1000, 1000]);
  startHand(t);
  act(t, { type: 'fold' });
  settle(t, { random: () => 1 });
  assert.equal(rabbitHunt(t), 0);
  assert.equal(t.community.length, 5);
  assert.equal(rabbitHunt(t), -1);
});

test('sitting out leaves the bots playing and records nothing for the hero', () => {
  const t = setup([1000, 1000, 1000]);
  t.sitOutNext = true;
  startHand(t);
  assert.ok(!inHand(t).some(p => p.isHero));
  while (t.phase !== 'idle') {
    if (t.phase === 'act') act(t, { type: 'fold' }); else settle(t, { random: () => 1 });
  }
  assert.equal(t.result.record, null);
  assert.equal(t.players[0].stack, 1000);
});
