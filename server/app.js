import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { hashPassword, hashToken, newToken, RateLimiter, verifyPassword } from './auth.js';
import { createStatic } from './static.js';
import { credentialError, MAX_OPS_PER_SYNC } from '../public/js/shared/save.js';

const SESSION_MS = 180 * 24 * 3600e3;
const MAX_BODY = 1024 * 1024;
const COOKIE = 'pn_session';

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createApp({ dbPath, trustProxy = false }) {
  const db = openDb(dbPath);
  const asset = createStatic(fileURLToPath(new URL('../public', import.meta.url)));
  const minutes = 60e3;
  const loginPair = new RateLimiter(10, 15 * minutes);
  const loginIp = new RateLimiter(60, 15 * minutes);
  const signupIp = new RateLimiter(10, 60 * minutes);

  // Behind a proxy only the last X-Forwarded-For entry was written by the proxy itself.
  const clientIp = req => (trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
  const isHttps = req => trustProxy && req.headers['x-forwarded-proto']?.split(',')[0].trim() === 'https';

  function setCookie(req, res, token, maxAgeMs) {
    res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(maxAgeMs / 1000)}${isHttps(req) ? '; Secure' : ''}`);
  }

  function startSession(req, res, userId) {
    const token = newToken();
    db.q.dropExpired.run(Date.now());
    db.q.addSession.run(hashToken(token), userId, Date.now() + SESSION_MS);
    setCookie(req, res, token, SESSION_MS);
  }

  const cookieToken = req => req.headers.cookie?.match(/(?:^|;\s*)pn_session=([\w-]+)/)?.[1];

  function requireUser(req, res) {
    const token = cookieToken(req);
    const row = token && db.q.session.get(hashToken(token), Date.now());
    if (!row) throw new HttpError(401, 'Please sign in again.');
    if (row.expires_at < Date.now() + SESSION_MS / 2) {
      db.q.extendSession.run(Date.now() + SESSION_MS, row.token_hash);
      setCookie(req, res, token, SESSION_MS);
    }
    return { id: row.id, nick: row.nick };
  }

  async function readJson(req) {
    if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Expected JSON.');
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX_BODY) throw new HttpError(413, 'Request too large.');
      chunks.push(c);
    }
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (body && typeof body === 'object') return body;
    } catch { /* fall through */ }
    throw new HttpError(400, 'Malformed request.');
  }

  const tooMany = () => new HttpError(429, 'Too many attempts. Please wait a few minutes.');

  const routes = {
    'POST /api/signup': async (req, res, body) => {
      const { nick, pass } = body;
      const bad = credentialError(nick, pass);
      if (bad) throw new HttpError(400, bad);
      const ip = clientIp(req);
      if (signupIp.blocked(ip)) throw tooMany();
      const taken = () => new HttpError(409, 'That nickname is taken.');
      if (db.q.userByNick.get(nick)) throw taken();
      signupIp.hit(ip);
      const user = { id: randomUUID(), nick };
      const passHash = await hashPassword(pass);
      if (db.q.userByNick.get(nick)) throw taken(); // someone may have claimed it while we hashed
      db.createUser({ ...user, passHash, state: body.state });
      startSession(req, res, user.id);
      return { user, state: db.loadState(user.id) };
    },

    'POST /api/login': async (req, res, { nick, pass }) => {
      if (typeof nick !== 'string' || typeof pass !== 'string' || pass.length > 128 || nick.length > 16) {
        throw new HttpError(401, 'Wrong nickname or password.');
      }
      const ip = clientIp(req), pair = `${ip}|${nick.toLowerCase()}`;
      if (loginPair.blocked(pair) || loginIp.blocked(ip)) throw tooMany();
      loginPair.hit(pair);
      loginIp.hit(ip);
      const row = db.q.userByNick.get(nick);
      if (!await verifyPassword(pass, row?.pass_hash)) throw new HttpError(401, 'Wrong nickname or password.');
      loginPair.clear(pair);
      startSession(req, res, row.id);
      return { user: { id: row.id, nick: row.nick }, state: db.loadState(row.id) };
    },

    'POST /api/logout': (req, res) => {
      const token = cookieToken(req);
      if (token) db.q.dropSession.run(hashToken(token));
      setCookie(req, res, '', 0);
      return { ok: true };
    },

    'POST /api/password': async (req, res, { oldPass, newPass }) => {
      const user = requireUser(req, res);
      const bad = credentialError(user.nick, newPass);
      if (bad) throw new HttpError(400, bad);
      const pair = `pw|${user.id}`;
      if (loginPair.blocked(pair)) throw tooMany();
      loginPair.hit(pair);
      if (typeof oldPass !== 'string' || oldPass.length > 128 || !await verifyPassword(oldPass, db.q.userById.get(user.id).pass_hash)) {
        throw new HttpError(403, 'Current password is wrong.');
      }
      loginPair.clear(pair);
      const hash = await hashPassword(newPass);
      db.q.setPass.run(hash, user.id);
      db.q.dropUserSessions.run(user.id); // signs out every other device
      startSession(req, res, user.id);
      return { ok: true };
    },

    'POST /api/sync': (req, res, { user: claimed, ops }) => {
      const user = requireUser(req, res);
      // Another tab may have switched accounts; never file one player's hands under another.
      if (claimed !== user.id) throw new HttpError(401, 'Please sign in again.');
      if (!Array.isArray(ops) || ops.length > MAX_OPS_PER_SYNC) throw new HttpError(400, 'Malformed request.');
      return { user, state: db.sync(user.id, ops) };
    }
  };

  function sendJson(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  }

  const server = createServer(async (req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    try {
      const { pathname } = new URL(req.url, 'http://localhost');
      if (pathname.startsWith('/api/')) {
        const route = routes[`${req.method} ${pathname}`];
        if (!route) throw new HttpError(404, 'Not found.');
        const { origin, host } = req.headers;
        if (origin && URL.parse(origin)?.host !== host) throw new HttpError(403, 'Cross-site request refused.');
        return sendJson(res, 200, await route(req, res, await readJson(req)));
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
      const file = asset(pathname);
      if (!file) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('Not found');
      }
      res.setHeader('ETag', file.etag);
      res.setHeader('Cache-Control', 'no-cache');
      if (req.headers['if-none-match'] === file.etag) return res.writeHead(304).end();
      res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': file.body.length });
      res.end(req.method === 'HEAD' ? undefined : file.body);
    } catch (e) {
      if (!e.status) console.error(e);
      if (res.headersSent) return res.destroy();
      if (e.status === 413) res.setHeader('Connection', 'close');
      sendJson(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong on the server.' });
    }
  });
  server.on('close', () => db.close());
  return server;
}
