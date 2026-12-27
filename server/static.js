// Reads /public. The file list is read from disk, so the service worker's
// offline cache can never fall out of step with what is actually deployed.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png'
};

export function createStatic(root) {
  const cache = new Map();

  function paths() {
    return readdirSync(root, { recursive: true, withFileTypes: true })
      .filter(e => e.isFile() && TYPES[extname(e.name)])
      .map(e => '/' + relative(root, join(e.parentPath, e.name)).split(sep).join('/'))
      .sort();
  }

  function load(url) {
    const file = join(root, url);
    const { mtimeMs } = statSync(file);
    const hit = cache.get(url);
    if (hit?.mtimeMs === mtimeMs) return hit;
    const body = readFileSync(file);
    const entry = { mtimeMs, body, type: TYPES[extname(url)], etag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 20)}"` };
    cache.set(url, entry);
    return entry;
  }

  /** Fill in the asset list and a version derived from file contents. */
  function serviceWorker() {
    const assets = paths().filter(p => p !== '/sw.js' && p !== '/index.html');
    const src = load('/sw.js').body.toString();
    const version = createHash('sha256').update(src);
    for (const a of ['/index.html', ...assets]) version.update(a + load(a).etag);
    const v = version.digest('base64url').slice(0, 12);
    const body = Buffer.from(src.replace("'__VERSION__'", JSON.stringify(v)).replace("['__ASSETS__']", JSON.stringify(['./', ...assets.map(a => a.slice(1))])));
    return { body, type: TYPES['.js'], etag: `"sw-${v}"` };
  }

  const get = url => {
    if (url === '/') url = '/index.html';
    if (!paths().includes(url)) return null; // exact match against real files: no traversal possible
    return url === '/sw.js' ? serviceWorker() : load(url);
  };
  return Object.assign(get, { paths });
}
