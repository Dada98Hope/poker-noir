import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHANGELOG, VERSION } from '../public/js/data/changelog.js';

test('the version log is newest first and matches package.json', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(VERSION, pkg.version);
  const key = v => v.split('.').reduce((n, x) => n * 1000 + Number(x), 0);
  const keys = CHANGELOG.map(r => key(r.version));
  assert.deepEqual(keys, [...new Set(keys)].sort((a, b) => b - a));
  for (const r of CHANGELOG) assert.ok(r.title && r.changes.length);
});
