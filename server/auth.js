import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const PARAMS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(pass) {
  const salt = randomBytes(16);
  const key = await scryptAsync(pass.normalize('NFKC'), salt, 32, PARAMS);
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

const dummyHash = hashPassword(randomBytes(12).toString('hex'));

/** Checks a password. With no stored hash it still does the work, so timing doesn't reveal which nicknames exist. */
export async function verifyPassword(pass, stored) {
  const [, N, r, p, salt, key] = (stored ?? await dummyHash).split('$');
  const want = Buffer.from(key, 'base64');
  const got = await scryptAsync(pass.normalize('NFKC'), Buffer.from(salt, 'base64'), want.length,
    { N: +N, r: +r, p: +p, maxmem: PARAMS.maxmem });
  return timingSafeEqual(got, want) && !!stored;
}

export const newToken = () => randomBytes(32).toString('base64url');
/** Only the hash is stored: a leaked database can't be used to sign in. */
export const hashToken = token => createHash('sha256').update(token).digest('hex');

/** Fixed-window counter kept in memory. */
export class RateLimiter {
  #hits = new Map();
  constructor(max, windowMs) {
    this.max = max;
    this.windowMs = windowMs;
  }
  #entry(key) {
    const now = Date.now();
    if (this.#hits.size > 20000) for (const [k, e] of this.#hits) if (e.until <= now) this.#hits.delete(k);
    let e = this.#hits.get(key);
    if (!e || e.until <= now) this.#hits.set(key, e = { n: 0, until: now + this.windowMs });
    return e;
  }
  blocked(key) { return this.#entry(key).n >= this.max; }
  hit(key) { this.#entry(key).n++; }
  clear(key) { this.#hits.delete(key); }
}
