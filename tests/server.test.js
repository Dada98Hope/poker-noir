import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createApp } from '../server/app.js';
import { createStore } from '../public/js/store.js';
import { createSync } from '../public/js/sync.js';

let server, base;
before(async () => {
  server = createApp({ dbPath: ':memory:' });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); });

function memoryStorage() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

/** A phone: real store + real sync client, a cookie jar, and a network that can be cut. */
function phone() {
  const net = { online: true, dropReply: false };
  let cookie = '';
  const store = createStore(memoryStorage());
  const sync = createSync(store, async (path, opts) => {
    if (!net.online) throw new TypeError('offline');
    const res = await fetch(base + path, { ...opts, headers: { ...opts.headers, cookie } });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    if (net.dropReply) { net.dropReply = false; throw new TypeError('connection lost'); }
    return res;
  });
  return { store, sync, net, get cookie() { return cookie; } };
}
const post = (path, body, headers = {}) => fetch(`${base}/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const PASS = 'correct horse';

test('sign up carries guest progress; a second phone sees it', async () => {
  const a = phone(), b = phone();
  a.store.dispatch('bank', { d: 2500 });
  await a.sync.signUp('Alice', PASS);
  assert.equal(a.store.bankroll, 7500);
  assert.equal(a.store.guestState().bankroll, 5000, 'guest profile starts over');
  await b.sync.logIn('alice', PASS); // nicknames are case-insensitive
  assert.equal(b.store.user.nick, 'Alice');
  assert.equal(b.store.bankroll, 7500);
});

test('two phones playing offline both keep their results', async () => {
  const a = phone(), b = phone();
  await a.sync.signUp('Bob', PASS);
  await b.sync.logIn('Bob', PASS);
  a.net.online = b.net.online = false;
  a.store.dispatch('bank', { d: 300 });
  a.store.dispatch('hand', { m: 'quick', rec: { net: 300, bb: 10, won: true } });
  b.store.dispatch('bank', { d: -100 });
  b.store.dispatch('hand', { m: 'quick', rec: { net: -100, bb: 10 } });
  await a.sync.syncNow();
  assert.equal(a.sync.status, 'offline');
  assert.equal(a.store.bankroll, 5300, 'offline play is visible immediately');
  a.net.online = b.net.online = true;
  await a.sync.syncNow();
  await b.sync.syncNow();
  await a.sync.syncNow();
  for (const p of [a, b]) {
    assert.equal(p.store.bankroll, 5200);
    assert.equal(p.store.stats.quick.hands, 2);
    assert.equal(p.store.pending, 0);
  }
});

test('a lost reply does not double-count', async () => {
  const a = phone();
  await a.sync.signUp('Carol', PASS);
  a.store.dispatch('bank', { d: 400 });
  a.net.dropReply = true;
  await a.sync.syncNow();
  assert.equal(a.store.pending, 1);
  await a.sync.syncNow();
  assert.equal(a.store.pending, 0);
  assert.equal(a.store.bankroll, 5400);
});

test('long offline sessions sync in batches', async () => {
  const a = phone();
  await a.sync.signUp('Dora', PASS);
  a.net.online = false;
  for (let i = 0; i < 450; i++) a.store.dispatch('hand', { m: 'tourney', rec: { net: 1, bb: 2 } });
  a.net.online = true;
  await a.sync.syncNow();
  assert.equal(a.store.pending, 0);
  assert.equal(a.store.stats.tourney.hands, 450);
});

test('signing out offline keeps unsynced hands for the next sign-in', async () => {
  const a = phone();
  await a.sync.signUp('Erin', PASS);
  a.net.online = false;
  a.store.dispatch('bank', { d: 50 });
  await a.sync.logOut();
  assert.equal(a.store.user, null);
  assert.equal(a.store.bankroll, 5000);
  a.net.online = true;
  await a.sync.logIn('Erin', PASS);
  assert.equal(a.store.pending, 0);
  assert.equal(a.store.bankroll, 5050);
});

test('expired session: progress is kept and syncs after signing in again', async () => {
  const a = phone();
  await a.sync.signUp('Finn', PASS);
  await post('logout', {}, { cookie: a.cookie });
  a.store.dispatch('bank', { d: 70 });
  await a.sync.syncNow();
  assert.equal(a.sync.status, 'expired');
  await a.sync.logIn('Finn', PASS);
  assert.equal(a.sync.status, 'synced');
  assert.equal(a.store.bankroll, 5070);
});

test('credentials: duplicates, weak passwords, wrong passwords, password change', async () => {
  const a = phone(), b = phone();
  await a.sync.signUp('Gwen', PASS);
  await assert.rejects(b.sync.signUp('GWEN', PASS), /taken/);
  await assert.rejects(b.sync.signUp('x', PASS), /3–16/);
  await assert.rejects(b.sync.signUp('Henry', 'short'), /8 characters/);
  await assert.rejects(b.sync.logIn('Gwen', 'wrong password'), /Wrong nickname or password/);
  await assert.rejects(b.sync.logIn('Nobody', PASS), /Wrong nickname or password/);
  await b.sync.logIn('Gwen', PASS);
  await assert.rejects(a.sync.changePassword('nope nope', 'new password'), /Current password/);
  await a.sync.changePassword(PASS, 'new password');
  await a.sync.syncNow();
  assert.equal(a.sync.status, 'synced', 'the phone that changed it stays signed in');
  await b.sync.syncNow();
  assert.equal(b.sync.status, 'expired', 'others are signed out');
  await assert.rejects(b.sync.logIn('Gwen', PASS), /Wrong/);
});

test('requests are refused without a session, for another account, or cross-site', async () => {
  const a = phone(), b = phone();
  await a.sync.signUp('Ivan', PASS);
  await b.sync.signUp('Judy', PASS);
  assert.equal((await post('sync', { user: a.store.user.id, ops: [] })).status, 401);
  assert.equal((await post('sync', { user: a.store.user.id, ops: [] }, { cookie: b.cookie })).status, 401);
  assert.equal((await post('sync', { user: a.store.user.id, ops: [] }, { cookie: a.cookie, origin: 'https://evil.example' })).status, 403);
  assert.equal((await post('sync', { user: a.store.user.id, ops: 'x' }, { cookie: a.cookie })).status, 400);
  assert.equal((await fetch(`${base}/api/sync`, { method: 'POST', body: '{}' })).status, 415);
  assert.equal((await post('signup', { pad: 'x'.repeat(1.1e6) })).status, 413);
});

test('session cookie is not readable by scripts', async () => {
  const res = await post('login', { nick: 'Alice', pass: PASS });
  assert.match(res.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
});

test('repeated wrong passwords are throttled', async () => {
  const codes = [];
  for (let i = 0; i < 12; i++) codes.push((await post('login', { nick: 'victim', pass: 'guess' + i })).status);
  assert.deepEqual(codes.slice(-2), [429, 429]);
});

test('static files: no traversal, and the offline cache lists every file', async () => {
  const status = await new Promise(r => request(`${base}/`, { path: '/../package.json' }, res => { res.resume(); r(res.statusCode); }).end());
  assert.equal(status, 404);
  assert.equal((await fetch(`${base}/server/app.js`)).status, 404);
  const sw = await (await fetch(`${base}/sw.js`)).text();
  const assets = JSON.parse(sw.match(/ASSETS = (\[.*?\]);/)[1]);
  assert.ok(assets.includes('/') && assets.includes('/js/engine/table.js'));
  for (const a of assets) assert.equal((await fetch(base + a)).status, 200, a);
});
