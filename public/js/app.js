// The one store and sync client the whole UI shares.
import { createStore } from './store.js';
import { createSync } from './sync.js';

export const store = createStore(localStorage);
export const sync = createSync(store);
store.subscribe(() => sync.touch());
