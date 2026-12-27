// Accounts and background sync. Nothing here ever blocks play.
import { MAX_OPS_PER_SYNC } from './shared/save.js';

const OFFLINE = 'You appear to be offline.';

/** status: 'guest' | 'synced' | 'syncing' | 'offline' | 'expired' */
export function createSync(store, fetchFn = (...a) => fetch(...a)) {
  let status = store.user ? 'syncing' : 'guest';
  let lastSync = 0;
  let timer = null;
  let running = null;
  let retryMs = 5000;
  const listeners = new Set();

  const setStatus = s => {
    status = s;
    listeners.forEach(fn => fn());
  };

  async function post(path, body = {}) {
    let res;
    try {
      res = await fetchFn(`/api/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000)
      });
    } catch {
      throw Object.assign(new Error(OFFLINE), { offline: true });
    }
    const data = await res.json().catch(() => null);
    if (res.ok && data) return data;
    throw Object.assign(new Error(data?.error || 'The server is not responding.'), { status: res.status, offline: !data || res.status >= 500 });
  }

  async function run() {
    const user = store.user;
    if (!user) return false;
    setStatus('syncing');
    try {
      let more = true;
      while (more) {
        const ops = store.nextBatch(MAX_OPS_PER_SYNC);
        const { state } = await post('sync', { user: user.id, ops });
        if (store.user?.id !== user.id) return false; // signed out while waiting
        store.acknowledge(ops.map(o => o.id), state);
        more = ops.length > 0 && store.pending > 0;
      }
      lastSync = Date.now();
      retryMs = 5000;
      setStatus('synced');
      return true;
    } catch (e) {
      if (store.user?.id !== user.id) return false;
      setStatus(e.status === 401 ? 'expired' : 'offline');
      if (e.status !== 401) {
        schedule(retryMs);
        retryMs = Math.min(retryMs * 2, 120000);
      }
      return false;
    }
  }

  function syncNow() {
    clearTimeout(timer);
    timer = null;
    running ??= run().finally(() => {
      running = null;
      if (store.pending && status === 'synced') schedule();
    });
    return running;
  }

  function schedule(ms = 1500) {
    if (!store.user || status === 'expired' || timer) return;
    timer = setTimeout(syncNow, ms);
  }

  // Settle any sync in flight first so its result can't land in the wrong profile.
  async function changeUser(fn) {
    if (running) await running;
    clearTimeout(timer);
    timer = null;
    return fn();
  }

  return {
    get status() { return status; },
    get lastSync() { return lastSync; },
    subscribe(fn) { listeners.add(fn); },
    syncNow,
    /** Call after any change; coalesces bursts into one request. */
    touch() { if (store.pending) schedule(); },

    signUp: (nick, pass) => changeUser(async () => {
      const { user, state } = await post('signup', { nick, pass, state: store.guestState() });
      store.signIn(user, state, { claimGuest: true });
      lastSync = Date.now();
      setStatus('synced');
    }),
    logIn: (nick, pass) => changeUser(async () => {
      const { user, state } = await post('login', { nick, pass });
      store.signIn(user, state);
      setStatus('syncing');
      await syncNow(); // sends anything this device still held for the account
    }),
    async logOut() {
      if (status !== 'expired') await syncNow();
      await changeUser(async () => {
        await post('logout').catch(() => {});
        store.signOut();
        setStatus('guest');
      });
    },
    changePassword: (oldPass, newPass) => post('password', { oldPass, newPass })
  };
}
