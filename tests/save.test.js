import test from 'node:test';
import assert from 'node:assert/strict';
import { applyOp, bankrollOf, newState, sanitizeState } from '../public/js/shared/save.js';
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

test('store survives a restart and counts one-time operations once', () => {
  const disk = memoryStorage();
  let s = createStore(disk);
  s.dispatch('bank', { d: -1000 });
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  s.dispatch('bank', { d: 1500 }, 'out:table-1');
  s = createStore(disk);
  assert.equal(s.bankroll, 5500);
  s.signIn({ id: 'u1', nick: 'ann' }, newState());
  s.dispatch('bank', { d: 100 }, 'out:table-2');
  s.dispatch('bank', { d: 100 }, 'out:table-2');
  assert.equal(createStore(disk).bankroll, 5100);
  s.signOut();
  assert.equal(s.bankroll, 5500, 'guest progress is untouched');
});

test('settings changes collapse into one pending operation', () => {
  const s = createStore(memoryStorage());
  s.signIn({ id: 'u1', nick: 'ann' }, newState());
  const firstId = (s.setCfg({ theme: 'retro' }), s.nextBatch(9)[0].id);
  s.setCfg({ sound: false });
  assert.equal(s.pending, 1);
  assert.deepEqual(s.nextBatch(9)[0].set, { theme: 'retro', sound: false });
  assert.notEqual(s.nextBatch(9)[0].id, firstId);
});

test('backup codes round-trip, and v1 codes and saves import', () => {
  const a = createStore(memoryStorage());
  a.dispatch('bank', { d: 777 });
  a.dispatch('note', { name: 'kuba_cz', tag: 'fish', note: 'zavolá všechno 🐟' });
  const b = createStore(memoryStorage());
  assert.ok(b.importCode(a.exportCode()));
  assert.equal(b.bankroll, 5777);
  assert.equal(b.state.notes.kuba_cz.note, 'zavolá všechno 🐟');
  assert.equal(b.importCode('PN4:garbage'), false);

  const v1 = { v: 3, profile: { bankroll: 12345 }, stats: { tWon: 2 }, playerNotes: { river_icm: { tag: 'shark', note: 'hi' } }, cfg: { theme: 'retro', heroName: 'Dave' } };
  assert.ok(b.importCode('PN3:' + Buffer.from(JSON.stringify(v1)).toString('base64')));
  assert.equal(b.bankroll, 12345);
  assert.equal(b.state.notes.river_icm.tag, 'shark');

  const disk = memoryStorage();
  disk.setItem('pn_prof_v3', '{"bankroll":900}');
  const c = createStore(disk);
  c.importV1();
  assert.equal(c.bankroll, 900);
});
