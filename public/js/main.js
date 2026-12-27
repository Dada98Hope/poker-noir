import { store, sync } from './app.js';
import { $ } from './ui/dom.js';
import { applyPrefs } from './ui/prefs.js';
import { initLobby, renderLobby } from './ui/lobby.js';
import { initGame, leaveTable, newTable, openTable } from './ui/game.js';

store.importV1();
applyPrefs();
store.subscribe(applyPrefs);

initGame({ onExit: renderLobby });
initLobby({
  start: newTable,
  resume: () => { const t = store.loadTable(); if (t) openTable(t); },
  leave: () => { const t = store.loadTable(); if (t) leaveTable(t); }
});

// Sync whenever there's a reason to think it might work.
if (store.user) sync.syncNow();
addEventListener('online', () => { if (store.user) sync.syncNow(); });
document.addEventListener('visibilitychange', () => {
  if (store.user && (!document.hidden || store.pending)) sync.syncNow();
});

// Another tab changed this device's save.
addEventListener('storage', e => {
  if (!e.key?.startsWith('pn2.')) return;
  const who = store.user?.id;
  store.reload();
  if (store.user?.id !== who && $('lobby').hidden) location.reload();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(e => console.warn('Offline mode unavailable:', e));
