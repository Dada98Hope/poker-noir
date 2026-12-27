import test from 'node:test';
import assert from 'node:assert/strict';
import { applyOp, newState, sanitizeState, weekOf } from '../public/js/save.js';
import { createStore } from '../public/js/store.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

test('hands update the stats', () => {
  const s = newState();
  applyOp(s, { t: 'hand', ts: 5, m: 'quick', rec: { net: 120, bb: 20, won: true, pot: 240, vpip: true, dist: 9, cat: 8, label: 'Royal Flush', hole: [{ r: 14, s: 's' }, { r: 13, s: 's' }] } });
  assert.equal(s.stats.quick.net, 120);
  assert.equal(s.stats.quick.bbWon, 6);
  assert.equal(s.stats.quick.bestLabel, 'Royal Flush');
  assert.deepEqual(s.stats.allTrend, [0, 120]);
});

test('the ten best hands are kept, without folded ones', () => {
  const s = newState(), c = x => ({ r: +x.slice(0, -1), s: x.at(-1) });
  const play = (ts, hole, board, more) => applyOp(s, { t: 'hand', ts, m: 'quick', rec: { net: -5, bb: 20, label: 'x', hole: hole.split(' ').map(c), board: board.split(' ').filter(Boolean).map(c), ...more } });
  const top = () => s.stats.quick.top.map(h => h.ts);
  play(1, '2s 7d', '9h 11c 13s 4d 5h');
  play(2, '14s 13s', '12s 11s 10s 2d 2h');
  play(3, '14h 13h', '12h 11h 10h 2d 2c', { folded: true });
  play(4, '9s 9d', '9h 4c 4s');
  play(5, '14d 14c', '');
  play(6, '14d 13d', '12d 11d 10d 2s 2h');
  play(7, '9s 9s', '9h 9c 9d');
  assert.deepEqual(top(), [2, 6, 4, 1]);
  for (let ts = 10; ts < 20; ts++) play(ts, '8s 8d', '8h 3c 3s');
  assert.deepEqual(top(), [2, 6, 4, 10, 11, 12, 13, 14, 15, 16]);
  assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))), s);
  assert.deepEqual(s.stats.quick.recent.at(-3), { ts: 3, hole: [c('14h'), c('13h')], board: ['12h', '11h', '10h', '2d', '2c'].map(c), label: 'x', net: -5, folded: true });
});

test('real clock timestamps keep their order', () => {
  const s = newState(), now = Date.now();
  const hand = (ts, net) => applyOp(s, { t: 'hand', ts, m: 'quick', rec: { net, bb: 20 } });
  hand(now, 1);
  hand(now - 5000, 2);
  assert.deepEqual(s.stats.quick.recent.map(h => h.ts), [now, now - 5000]);
  applyOp(s, { t: 'cfg', ts: now, set: { theme: 'retro' } });
  applyOp(s, { t: 'cfg', ts: now - 1, set: { theme: 'contrast' } });
  assert.equal(s.cfg.theme, 'retro');
  applyOp(s, { t: 'note', ts: now, name: 'river_icm', note: 'new' });
  applyOp(s, { t: 'note', ts: now - 1, name: 'river_icm', note: 'old' });
  assert.equal(sanitizeState(s).notes.river_icm.note, 'new');
});

test('invalid operations and hostile input are refused', () => {
  const s = newState();
  const before = JSON.stringify(s);
  for (const op of [null, {}, { t: 'toString' }, { t: '__proto__' }, { t: 'bank', d: 'lots' }, { t: 'bank', d: NaN }, { t: 'reload' },
    { t: 'hand', m: 'nope', rec: { net: 1 } }, { t: 'note', name: '__proto__', note: 'x' }, { t: 'note', name: 'constructor', note: 'x' }]) {
    assert.equal(applyOp(s, op), false, JSON.stringify(op));
  }
  applyOp(s, { t: 'cfg', ts: 1, set: { theme: 'javascript:alert(1)', heroCountry: '<b', evil: 1 } });
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(sanitizeState({ bankroll: Infinity, stats: { quick: { hands: -5, recent: 'x', dist: null } }, notes: [] }), newState());
});

test('settings: the latest change wins regardless of arrival order', () => {
  const s = newState();
  applyOp(s, { t: 'cfg', ts: 200, set: { theme: 'retro' } });
  applyOp(s, { t: 'cfg', ts: 100, set: { theme: 'contrast', sound: false } });
  assert.equal(s.cfg.theme, 'retro');
  assert.equal(s.cfg.sound, false);
});

test('a save from before 5.0 keeps how you play, and its money figures start from zero once', () => {
  const played = { hands: 50, handsWon: 12, vpip: 20, pfr: 9, net: 800, bbWon: 40, bigPot: 900, bestCat: 5, bestLabel: 'Flush', trend: [0, 800], recent: [{ ts: 1, hole: [], label: '', net: 5 }] };
  const old = { bankroll: 4803, stats: { quick: played, tourney: {}, allTrend: [0, 800], tPlayed: 4, tCash: 2, tWon: 1 }, people: { kuba_cz: { hands: 30, net: 99, vibe: 2, ts: 5 } }, notes: { kuba_cz: { tag: 'fish', note: 'hm', ts: 1 } }, week: { id: 3, net: 5, hands: 2 }, career: null };
  const s = sanitizeState(old), q = s.stats.quick;
  assert.deepEqual([q.hands, q.since, q.handsWon, q.vpip, q.pfr, q.bestLabel], [50, 50, 12, 20, 9, 'Flush']);
  assert.deepEqual([q.net, q.bbWon, q.bigPot, q.trend, q.recent, s.stats.allTrend], [0, 0, 0, [0], [], [0]]);
  assert.deepEqual([s.stats.tPlayed, s.stats.tCash, s.stats.tWon, s.week.hands], [0, 0, 0, 0]);
  assert.deepEqual([s.people.kuba_cz.net, s.notes.kuba_cz.note, s.career.bank, s.career.welcome], [99, 'hm', 1000, true]);
  applyOp(s, { t: 'hand', ts: 9, m: 'quick', rec: { net: 70, bb: 10 } });
  const again = sanitizeState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(again, s, 'only once');
  assert.equal(again.stats.quick.net, 70);

  const disk = memoryStorage();
  disk.setItem('pn3.save', JSON.stringify({ v: 3, id: 'a', rev: 9, state: { ...old, career: { seed: 5, bank: 2345, stage: 1, week: 4 } }, table: { id: 'quick', players: [] } }));
  const kept = createStore(disk);
  assert.deepEqual([kept.career.bank, kept.career.stage, kept.career.week, kept.career.welcome], [2345, 1, 4, false], 'a started career goes on');
  assert.equal(kept.loadTable(), null, 'a table played with the old bankroll is gone');
});

const hand = net => ({ m: 'quick', rec: { net, bb: 10 } });

test('there is one slot, written at once, and one-time changes count once', () => {
  const disk = memoryStorage();
  let s = createStore(disk);
  s.dispatch('bank', { d: -900 });
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  s.saveTable({ id: 'x', career: true, players: [] });
  s = createStore(disk);
  assert.equal(s.career.bank, 1600);
  assert.equal(s.loadTable().id, 'x');
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  assert.equal(s.career.bank, 1600);
  s.clearTable();
  assert.equal(createStore(disk).loadTable(), null);
});

test('a save moves to another device and back, but never backwards', async () => {
  const a = createStore(memoryStorage()), b = createStore(memoryStorage());
  a.dispatch('hand', hand(700));
  a.dispatch('bank', { d: 700 });
  a.dispatch('note', { name: 'kuba_cz', tag: 'fish', note: 'zavolá všechno 🐟' });
  a.saveTable({ id: 'mine', career: true, players: [{ stack: 900 }] });
  const code = await a.exportCode();
  assert.equal((await a.inspect(code)).error, 'same');

  const got = await b.inspect(` ${code.slice(0, 50)}\n${code.slice(50)} `); // mail apps wrap long lines
  assert.equal(b.career.bank, 1000, 'looking changes nothing');
  b.replace(got.save);
  assert.equal(b.career.bank, 1700);
  assert.equal(b.state.notes.kuba_cz.note, 'zavolá všechno 🐟');
  assert.equal(b.loadTable().id, 'mine');

  a.dispatch('bank', { d: -1500 }); // lose here, then try to undo it
  assert.equal((await a.inspect(code)).error, 'older');
  b.dispatch('bank', { d: 50 });
  b.dispatch('bank', { d: 50 });
  a.replace((await a.inspect(await b.exportCode())).save); // carry on from the other device
  assert.equal(a.career.bank, 1800);
  assert.equal((await a.inspect(code)).error, 'older');
});

test('a device remembers saves it has replaced', async () => {
  const a = createStore(memoryStorage()), b = createStore(memoryStorage());
  const old = await a.exportCode();
  a.dispatch('bank', { d: -500 });
  a.replace((await a.inspect(await b.exportCode())).save);
  assert.equal((await a.inspect(old)).error, 'older');
});

test('damaged, edited and foreign codes are refused', async () => {
  const s = createStore(memoryStorage()), other = createStore(memoryStorage());
  const code = await other.exportCode();
  const flip = code.slice(0, 40) + (code[40] === 'A' ? 'B' : 'A') + code.slice(41);
  for (const bad of ['', 'hello', 'PN5:', 'PN5:abcd.efgh', 'PN4:garbage', code.slice(0, -3), flip]) assert.equal((await s.inspect(bad)).error, 'unreadable', bad.slice(0, 20));
});

test('older backups can start a fresh game once', async () => {
  const v1 = { v: 3, profile: { bankroll: 12345 }, stats: { tWon: 2 }, playerNotes: { river_icm: { tag: 'shark', note: 'hi' } }, cfg: { theme: 'retro', heroName: 'Dave' } };
  const code = 'PN3:' + Buffer.from(JSON.stringify(v1)).toString('base64');
  const s = createStore(memoryStorage());
  s.replace((await s.inspect(code)).save);
  assert.deepEqual([s.career.bank, s.stats.tWon, s.cfg.theme], [1000, 0, 'retro']);
  assert.equal(s.state.notes.river_icm.tag, 'shark');
  assert.equal((await s.inspect(code)).error, 'legacy');
  const played = createStore(memoryStorage());
  played.dispatch('hand', hand(-10));
  assert.equal((await played.inspect(code)).error, 'legacy');
});

test('progress from versions 1 and 2 carries over', () => {
  const v1 = memoryStorage();
  v1.setItem('pn_prof_v3', '{"bankroll":900}');
  v1.setItem('pn_cfg_v3', '{"theme":"retro"}');
  assert.deepEqual([createStore(v1).cfg.theme, createStore(v1).career.bank], ['retro', 1000]);

  const v2 = memoryStorage(), base = newState(), mine = newState();
  applyOp(mine, { t: 'hand', ts: 1, ...hand(5) });
  applyOp(mine, { t: 'note', ts: 1, name: 'kuba_cz', note: 'hi' });
  v2.setItem('pn2.guest.base', JSON.stringify(base));
  v2.setItem('pn2.user', '{"id":"u1","nick":"Dave"}');
  v2.setItem('pn2.u.u1.base', JSON.stringify(mine));
  v2.setItem('pn2.u.u1.outbox', JSON.stringify([{ t: 'bank', d: 250, ts: 2 }]));
  v2.setItem('pn2.u.u1.table', '{"id":"t9","players":[]}');
  const s = createStore(v2);
  assert.deepEqual([s.stats.quick.hands, s.stats.quick.net, s.career.bank, s.state.notes.kuba_cz.note], [1, 0, 1000, 'hi']);
  assert.equal(s.playerName, 'Dave');
  assert.equal(s.loadTable(), null);
  assert.equal(createStore(v2).career.seed, s.career.seed, 'the same career next time');
});

test('a browser that refuses to store is noticed, and a new game picks the language', () => {
  const full = { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} };
  const err = console.error;
  console.error = () => {};
  try { assert.equal(createStore(full).broken, true); } finally { console.error = err; }
  assert.equal(createStore(memoryStorage(), { lang: 'cs' }).cfg.lang, 'cs');
});

test('the weekly result starts again on Monday', () => {
  const s = newState(), mon = Date.UTC(2026, 11, 28);
  applyOp(s, { t: 'hand', ts: mon - 1, ...hand(500) });
  applyOp(s, { t: 'hand', ts: mon, ...hand(-20) });
  assert.deepEqual(s.week, { id: weekOf(mon), net: -20, hands: 1 });
});

test('amounts start in big blinds, also for saves from when that was a switch', () => {
  assert.equal(newState().cfg.amounts, 'bb');
  const old = sanitizeState({ cfg: { showBB: false }, cfgTs: { showBB: 5 } });
  assert.equal(old.cfg.amounts, 'bb');
  assert.ok(!('showBB' in old.cfg));
  assert.equal(sanitizeState({ cfg: { amounts: 'cash' } }).cfg.amounts, 'cash');
});
