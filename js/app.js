// The one save the whole UI shares.
import { createStore } from './store.js';
import { setLang } from './i18n.js';

export const store = createStore(localStorage, { lang: /^(cs|sk)/i.test(navigator.language) ? 'cs' : 'en' });
setLang(store.cfg.lang);
store.subscribe(() => setLang(store.cfg.lang)); // first in line, so everything after draws in the right language
