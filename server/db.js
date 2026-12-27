// SQLite storage (built into Node, nothing to install).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { applyOp, opIdOk, sanitizeState } from '../public/js/shared/save.js';

export function openDb(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      nick TEXT NOT NULL UNIQUE COLLATE NOCASE,
      pass_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS saves (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    ) STRICT;
    -- Which operations have been applied, so a retried sync never counts a hand twice.
    CREATE TABLE IF NOT EXISTS applied_ops (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      op_id TEXT NOT NULL,
      PRIMARY KEY (user_id, op_id)
    ) STRICT, WITHOUT ROWID;
  `);

  const q = {
    userByNick: db.prepare('SELECT * FROM users WHERE nick = ?'),
    userById: db.prepare('SELECT * FROM users WHERE id = ?'),
    addUser: db.prepare('INSERT INTO users (id, nick, pass_hash, created_at) VALUES (?, ?, ?, ?)'),
    setPass: db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?'),
    addSession: db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    session: db.prepare(`SELECT s.token_hash, s.expires_at, u.id, u.nick FROM sessions s
      JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`),
    extendSession: db.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?'),
    dropSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    dropUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    dropExpired: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    getSave: db.prepare('SELECT state FROM saves WHERE user_id = ?'),
    putSave: db.prepare(`INSERT INTO saves (user_id, state, updated_at) VALUES (?, ?, ?)
      ON CONFLICT (user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`),
    markOp: db.prepare('INSERT OR IGNORE INTO applied_ops (user_id, op_id) VALUES (?, ?)')
  };

  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const out = fn();
      db.exec('COMMIT');
      return out;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }

  const loadState = userId => sanitizeState(JSON.parse(q.getSave.get(userId)?.state ?? 'null'));

  return {
    q,
    transaction,
    loadState,
    createUser({ id, nick, passHash, state }) {
      transaction(() => {
        q.addUser.run(id, nick, passHash, Date.now());
        q.putSave.run(id, JSON.stringify(sanitizeState(state)), Date.now());
      });
    },
    /** Apply a batch of client operations exactly once each and return the merged save. */
    sync(userId, ops) {
      return transaction(() => {
        const state = loadState(userId);
        const now = Date.now();
        let changed = false;
        for (const op of ops) {
          if (!opIdOk(op?.id) || !q.markOp.run(userId, op.id).changes) continue;
          // A phone with a fast clock must not win every future settings conflict.
          changed = applyOp(state, { ...op, ts: Math.min(now, Number(op.ts) || 0) }) || changed;
        }
        if (changed) q.putSave.run(userId, JSON.stringify(state), now);
        return state;
      });
    },
    close: () => db.close()
  };
}
