// On-device storage. Everything the game shows comes from here, so it works the
// same with or without a connection.
//
// Each profile (the guest, or a signed-in account) has its own namespace holding:
//   base    last save confirmed by the server (or the guest's save)
//   outbox  operations made since then, waiting to be synced
//   table   the table in progress, saved after every action
//
// Current state = base + outbox.

import { applyOp, bankrollOf, sanitizeState } from './shared/save.js';

const PREFIX = 'pn2.';
const GUEST = 'guest';

/** @param {Storage} storage */
export function createStore(storage) {
  const listeners = new Set();
  let state;

  const read = (key, fallback = null) => {
    try { return JSON.parse(storage.getItem(PREFIX + key)) ?? fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try {
      if (value === null) storage.removeItem(PREFIX + key);
      else storage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Could not save to this device', e);
      return false;
    }
  };

  let user = read('user');
  const ns = () => (user ? `u.${user.id}` : GUEST);
  const key = name => `${ns()}.${name}`;
  const outbox = () => read(key('outbox'), []);
  const notify = () => listeners.forEach(fn => fn());

  function recompute() {
    state = sanitizeState(read(key('base')));
    for (const op of outbox()) applyOp(state, op);
  }

  const setUser = u => {
    user = u;
    write('user', u);
  };

  recompute();

  return {
    get user() { return user; },
    get state() { return state; },
    get cfg() { return state.cfg; },
    get stats() { return state.stats; },
    get bankroll() { return bankrollOf(state); },
    get playerName() { return user ? user.nick : state.cfg.heroName; },
    get pending() { return user ? outbox().length : 0; },

    subscribe(fn) { listeners.add(fn); },

    /**
     * Record a change. Pass an id when the change must only ever count once
     * (cashing out a table), so a repeat after a crash is ignored.
     */
    dispatch(t, data = {}, id = crypto.randomUUID()) {
      const op = { id, t, ts: Date.now(), ...data };
      if (!user) {
        const seen = read(`${GUEST}.once`, []);
        if (seen.includes(id)) return;
        applyOp(state, op);
        write(key('base'), state);
        if (id.includes(':')) write(`${GUEST}.once`, [...seen, id].slice(-50));
      } else {
        let ops = outbox(); // always re-read: another tab may have added to it
        if (ops.some(o => o.id === id)) return;
        // Only the latest settings and notes matter. The replacement gets a new id because
        // the one it supersedes might already be on its way to the server.
        const prev = ops.find(o => o.t === t && ((t === 'cfg') || (t === 'note' && o.name === op.name)));
        if (prev) {
          ops = ops.filter(o => o !== prev);
          if (t === 'cfg') op.set = { ...prev.set, ...op.set };
        }
        ops.push(op);
        write(key('outbox'), ops);
        applyOp(state, op);
      }
      notify();
    },

    setCfg(patch) { this.dispatch('cfg', { set: patch }); },

    /* table in progress */
    loadTable: () => read(key('table')),
    saveTable: t => write(key('table'), t),
    clearTable: () => write(key('table'), null),

    /* sync */
    nextBatch: max => outbox().slice(0, max),
    /** The server has applied these ops and returned the merged save. */
    acknowledge(ids, base) {
      const done = new Set(ids);
      write(key('base'), base);
      write(key('outbox'), outbox().filter(o => !done.has(o.id)));
      recompute();
      notify();
    },

    /* accounts */
    guestState: () => sanitizeState(read(`${GUEST}.base`)),
    /** Sign in. After signing up, the guest's save and table belong to the new account. */
    signIn(u, base, { claimGuest = false } = {}) {
      const guestTable = read(`${GUEST}.table`);
      setUser(u);
      write(key('base'), base);
      if (claimGuest) {
        if (guestTable) write(key('table'), guestTable);
        for (const k of ['base', 'table', 'once']) write(`${GUEST}.${k}`, null);
      }
      recompute();
      notify();
    },
    /** Sign out. Unsynced progress stays on the device and syncs at the next sign-in. */
    signOut() {
      if (user && !outbox().length && !read(key('table'))) for (const k of ['base', 'outbox']) write(key(k), null);
      setUser(null);
      recompute();
      notify();
    },

    /** Another tab changed something. */
    reload() {
      user = read('user');
      recompute();
      notify();
    },

    /** First run on a device that has a v1 save: bring it along. */
    importV1() {
      if (user || read(`${GUEST}.base`)) return;
      const old = k => { try { return JSON.parse(storage.getItem(`pn_${k}_v3`)); } catch { return null; } };
      const profile = old('prof');
      if (!profile) return;
      state = sanitizeState({ profile, stats: old('stats'), cfg: old('cfg'), playerNotes: old('notes') });
      write(key('base'), state);
    },

    /* backup codes */
    exportCode() {
      const bytes = new TextEncoder().encode(JSON.stringify(state));
      return 'PN4:' + btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    },
    /** Accepts v2 codes and v1 "PN3:" codes. Returns false if the code is unreadable. */
    importCode(code) {
      const m = /^PN[34]:([A-Za-z0-9+/=\s]+)$/.exec(code.trim());
      if (!m) return false;
      try {
        const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))));
        if (!Number.isFinite(raw?.bankroll ?? raw?.profile?.bankroll)) return false;
        this.dispatch('import', { state: sanitizeState(raw) });
        return true;
      } catch { return false; }
    }
  };
}

