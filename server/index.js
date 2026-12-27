// A small static server for playing and developing locally. The game itself is
// just files: `npm run build` puts them in dist/ for any static host.
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createStatic } from './static.js';

const PORT = Number(process.env.PORT) || 3000;

export function createApp() {
  const asset = createStatic(fileURLToPath(new URL('../public', import.meta.url)));
  return createServer((req, res) => {
    let file = null;
    try { file = asset(new URL(req.url, 'http://localhost').pathname); } catch { /* malformed address */ }
    if (!file || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('ETag', file.etag);
    res.setHeader('Cache-Control', 'no-cache');
    if (req.headers['if-none-match'] === file.etag) return res.writeHead(304).end();
    res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': file.body.length });
    res.end(req.method === 'HEAD' ? undefined : file.body);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createApp().listen(PORT, () => console.log(`Poker Noir on http://localhost:${PORT}`));
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      server.close(() => process.exit(0));
      server.closeAllConnections();
    });
  }
}
