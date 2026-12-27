import { store } from './app.js';
import { $, L } from './ui/dom.js';
import { lang } from './i18n.js';
import { applyPrefs } from './ui/prefs.js';
import { initLobby, renderLobby, showCareer } from './ui/lobby.js';
import { initGame, leaveTable, newTable, openTable } from './ui/game.js';

/** Translate the fixed parts of the page. The English in index.html is the source. */
let drawn = '';
function translatePage() {
  if (drawn === lang()) return;
  drawn = lang();
  document.documentElement.lang = drawn;
  for (const el of document.querySelectorAll('[data-l]')) {
    const src = el._src ||= { aria: el.getAttribute('aria-label'), hint: el.getAttribute('placeholder'), text: el.textContent };
    if (src.aria) el.setAttribute('aria-label', L(src.aria));
    else el.textContent = L(src.text);
    if (src.hint) el.setAttribute('placeholder', L(src.hint));
  }
}

translatePage();
applyPrefs();
store.subscribe(translatePage);
store.subscribe(applyPrefs);

initGame({ onExit: to => (to === 'career' ? showCareer() : renderLobby()) });
initLobby({
  start: newTable,
  resume: () => { const t = store.loadTable(); if (t) openTable(t); },
  leave: () => { const t = store.loadTable(); if (t) leaveTable(t); }
});

// Another tab wrote the save. There is only one slot, so follow it.
addEventListener('storage', e => {
  if (e.key !== 'pn3.save') return;
  if ($('lobby').hidden) location.reload(); else store.reload();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline mode unavailable:', e));
