import test from 'node:test';
import assert from 'node:assert/strict';
import { applyOp, bankrollOf, newState, sanitizeState, weekOf } from '../public/js/save.js';
import { createStore } from '../public/js/store.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

test('hands update bankroll-independent stats', () => {
  const s = newState();
  applyOp(s, { t: 'hand', ts: 5, m: 'quick', rec: { net: 120, bb: 20, won: true, pot: 240, vpip: true, dist: 9, cat: 8, label: 'Royal Flush', hole: [{ r: 14, s: 's' }, { r: 13, s: 's' }] } });
  assert.equal(s.stats.quick.net, 120);
  assert.equal(s.stats.quick.bbWon, 6);
  assert.equal(s.stats.quick.bestLabel, 'Royal Flush');
  assert.deepEqual(s.stats.allTrend, [0, 120]);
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

test('bankroll never shows negative, and a reload always lifts it', () => {
  const s = newState();
  applyOp(s, { t: 'bank', d: -7000 });
  assert.equal(bankrollOf(s), 0);
  applyOp(s, { t: 'reload' });
  assert.equal(bankrollOf(s), 1000);
});

const hand = net => ({ m: 'quick', rec: { net, bb: 10 } });

test('there is one slot, written at once, and one-time changes count once', () => {
  const disk = memoryStorage();
  let s = createStore(disk);
  s.dispatch('bank', { d: -1000 });
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  s.saveTable({ id: 'x', players: [] });
  s = createStore(disk);
  assert.equal(s.bankroll, 5500);
  assert.equal(s.loadTable().id, 'x');
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  assert.equal(s.bankroll, 5500);
  s.clearTable();
  assert.equal(createStore(disk).loadTable(), null);
});

test('a save moves to another device and back, but never backwards', async () => {
  const a = createStore(memoryStorage()), b = createStore(memoryStorage());
  a.dispatch('hand', hand(700));
  a.dispatch('bank', { d: 700 });
  a.dispatch('note', { name: 'kuba_cz', tag: 'fish', note: 'zavolá všechno 🐟' });
  a.saveTable({ id: 'mine', players: [{ stack: 900 }] });
  const code = await a.exportCode();
  assert.equal((await a.inspect(code)).error, 'same');

  const got = await b.inspect(` ${code.slice(0, 50)}\n${code.slice(50)} `); // mail apps wrap long lines
  assert.equal(b.bankroll, 5000, 'looking changes nothing');
  b.replace(got.save);
  assert.equal(b.bankroll, 5700);
  assert.equal(b.state.notes.kuba_cz.note, 'zavolá všechno 🐟');
  assert.equal(b.loadTable().id, 'mine');

  a.dispatch('bank', { d: -2000 }); // lose here, then try to undo it
  assert.equal((await a.inspect(code)).error, 'older');
  b.dispatch('bank', { d: 50 });
  b.dispatch('bank', { d: 50 });
  a.replace((await a.inspect(await b.exportCode())).save); // carry on from the other device
  assert.equal(a.bankroll, 5800);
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
  assert.equal(s.bankroll, 12345);
  assert.equal(s.state.notes.river_icm.tag, 'shark');
  assert.equal((await s.inspect(code)).error, 'legacy');
  const played = createStore(memoryStorage());
  played.dispatch('hand', hand(-10));
  assert.equal((await played.inspect(code)).error, 'legacy');
});

test('progress from versions 1 and 2 carries over', () => {
  const v1 = memoryStorage();
  v1.setItem('pn_prof_v3', '{"bankroll":900}');
  assert.equal(createStore(v1).bankroll, 900);

  const v2 = memoryStorage(), base = newState(), mine = newState();
  applyOp(mine, { t: 'hand', ts: 1, ...hand(5) });
  mine.bankroll = 8000;
  v2.setItem('pn2.guest.base', JSON.stringify(base));
  v2.setItem('pn2.user', '{"id":"u1","nick":"Dave"}');
  v2.setItem('pn2.u.u1.base', JSON.stringify(mine));
  v2.setItem('pn2.u.u1.outbox', JSON.stringify([{ t: 'bank', d: 250, ts: 2 }]));
  v2.setItem('pn2.u.u1.table', '{"id":"t9","players":[]}');
  const s = createStore(v2);
  assert.equal(s.bankroll, 8250);
  assert.equal(s.playerName, 'Dave');
  assert.equal(s.loadTable().id, 't9');
  assert.equal(createStore(v2).bankroll, 8250);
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
