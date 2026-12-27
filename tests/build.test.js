import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/index.js';

test('the build works from any folder on a host, with everything cached offline', () => {
  const out = mkdtempSync(join(tmpdir(), 'pn-'));
  try {
    execFileSync(process.execPath, [fileURLToPath(new URL('../server/build.js', import.meta.url)), out]);
    const sw = readFileSync(join(out, 'sw.js'), 'utf8');
    assert.ok(!sw.includes('__'));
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
