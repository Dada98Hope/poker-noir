import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BACKS, FACES, TINTS } from '../public/js/data/decks.js';
import { sanitizeState } from '../public/js/save.js';
import { createApp } from '../server/index.js';

test('the build works from any folder on a host, with everything cached offline', () => {
  const out = mkdtempSync(join(tmpdir(), 'pn-'));
  try {
    execFileSync(process.execPath, [fileURLToPath(new URL('../server/build.js', import.meta.url)), out]);
    const sw = readFileSync(join(out, 'sw.js'), 'utf8');
    assert.ok(!/__(VERSION|ASSETS)__/.test(sw));
    const assets = JSON.parse(/ASSETS = (\[.*\])/.exec(sw)[1]);
    assert.ok(assets.length > 30);
    for (const a of assets) assert.ok(!a.startsWith('/') && (a === './' || existsSync(join(out, a))), a);
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    assert.ok(!/(href|src)="\//.test(html));
    for (const [, f] of html.matchAll(/(?:href|src)="([^"]+)"/g)) assert.ok(existsSync(join(out, f)), f);
  } finally { rmSync(out, { recursive: true }); }
});

test('the local server sends only the game', async () => {
  const server = createApp();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const get = p => fetch(`http://127.0.0.1:${server.address().port}${p}`);
  try {
    assert.equal((await get('/')).status, 200);
    assert.match(await (await get('/sw.js')).text(), /js\/main\.js/);
    for (const p of ['/package.json', '/..%2fpackage.json', '/%2e%2e/package.json', '/api/login']) assert.equal((await get(p)).status, 404, p);
  } finally { server.closeAllConnections(); server.close(); }
});

test('every theme is drawn and can be saved', () => {
  const css = readFileSync(new URL('../public/css/themes.css', import.meta.url), 'utf8');
  const ids = [...readFileSync(new URL('../public/js/ui/prefs.js', import.meta.url), 'utf8').matchAll(/\{ id: '([\w-]+)', name:/g)].map(m => m[1]);
  assert.ok(ids.length >= 22);
  const blank = css.slice(css.indexOf('--bg:'), css.indexOf('}')).match(/--[\w-]+(?=:)/g);
  for (const id of ids) {
    const rules = css.split(`[data-theme="${id}"] {`)[1];
    assert.ok(rules, id);
    if (id !== 'noir') for (const v of ['--bg', '--surface', '--text-1', '--accent', '--felt-bg', '--rank-hi', '--card-back-bg']) assert.ok(blank.includes(v) && rules.slice(0, rules.indexOf('}')).includes(`${v}:`), `${id} ${v}`);
    assert.equal(sanitizeState({ cfg: { theme: id } }).cfg.theme, id);
  }
});

test('every card face and back is drawn', () => {
  const css = readFileSync(new URL('../public/css/cards.css', import.meta.url), 'utf8');
  for (const { id } of FACES.slice(1)) assert.ok(css.includes(`.f-${id} `), id);
  for (const { id } of TINTS.slice(1)) assert.ok(css.includes(`.tint-${id} { --tint: #`), id);
  for (const { id } of BACKS.filter(b => b.pattern)) assert.match(css, new RegExp(`\\.b-${id} \\{[^}]*--tint: #`), id);
  for (const { id } of BACKS.slice(1)) {
    assert.ok(css.includes(`.b-${id} { --art: url("../cards/${id}.svg")`), id);
    assert.ok(existsSync(new URL(`../public/cards/${id}.svg`, import.meta.url)), id);
  }
});
