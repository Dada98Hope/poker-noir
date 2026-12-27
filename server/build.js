// Writes the finished game to dist/: the files in public/, with the offline
// cache list filled in. Upload that folder to any static host.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStatic } from './static.js';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const asset = createStatic(at('../public'));
const out = process.argv[2] || at('../dist');
rmSync(out, { recursive: true, force: true });
const files = asset.paths();
for (const url of files) {
  const to = join(out, url);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, asset(url).body);
}
console.log(`${files.length} files in ${out}`);
