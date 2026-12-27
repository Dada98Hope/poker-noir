import { store } from '../app.js';
import { ICON, esc, toast } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { THEMES } from './prefs.js';

const TOGGLES = [
  ['sound', 'Sound effects', ''],
  ['autoDeal', 'Deal the next hand automatically', 'After a short pause you can skip or hold'],
  ['shotClock', 'Turn clock', '20 seconds, plus time bank'],
  ['autoMuck', 'Muck losing hands', 'Opponents only learn from what you show'],
  ['showBB', 'Show stacks in big blinds', 'Or tap your own stack at the table'],
  ['revealTraits', 'Reveal opponent styles', 'See who is a nit, a maniac or a shark'],
  ['chatEnabled', 'Table chat', ''],
  ['showTicker', 'Table news', 'Rebuys, arrivals and other small events']
];

const DECKS = [
  ['2color', '2-colour', ['#111318', '#D11F2E', '#111318', '#D11F2E']],
  ['mono', 'Mono', ['#0B0B0D', '#585C66', '#0B0B0D', '#585C66']],
  ['4color', '4-colour', ['#111318', '#D92638', '#158A43', '#1D6FE2']]
];
const suits = colors => `<span class="suits">${['♠', '♥', '♣', '♦'].map((s, i) => `<span style="color:${colors[i]}">${s}</span>`).join('')}</span>`;

/** @param {{atTable?: boolean, onAccount?: () => void}} opts */
export function openSettings({ atTable = false, onAccount } = {}) {
  const set = patch => { store.setCfg(patch); refreshSheet(); };
  let confirming = false;
  openSheet({
    title: 'Settings',
    render() {
      const c = store.cfg;
      return `
      <div class="group"><h3>Theme</h3><div class="choices">${THEMES.map(t => `
        <button class="choice" data-do="theme" data-v="${t.id}" aria-pressed="${c.theme === t.id}">
          <div class="swatches">${t.dots.map(d => `<i style="background:${d}"></i>`).join('')}</div><b>${t.name}</b></button>`).join('')}</div></div>
      <div class="group"><h3>Cards</h3><div class="seg">${DECKS.map(([id, name, col]) =>
        `<button data-do="deck" data-v="${id}" aria-pressed="${c.deckStyle === id}">${suits(col)}${name}</button>`).join('')}</div></div>
      <div class="group"><h3>Speed</h3><div class="seg">${[[0.7, 'Slow'], [1, 'Normal'], [2, 'Fast']].map(([v, name]) =>
        `<button data-do="speed" data-v="${v}" aria-pressed="${c.speed === v}">${name}</button>`).join('')}</div></div>
      <div>${TOGGLES.map(([k, name, sub]) =>
        `<button class="toggle" role="switch" data-do="flip" data-v="${k}" aria-checked="${c[k]}"><span><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`).join('')}</div>
      <div class="group"><h3>You</h3><div class="row">
        ${store.user ? '' : `<label class="labelled" style="flex:1">Name at the table<input class="field" data-in="name" maxlength="16" autocomplete="off" value="${esc(c.heroName)}"></label>`}
        <label class="labelled" style="${store.user ? 'flex:1' : 'width:96px'}">Country<input class="field" data-in="country" maxlength="2" autocomplete="off" autocapitalize="characters" value="${esc(c.heroCountry)}"></label></div>
      </div>
      <p class="muted">Everyone you meet at the tables is a computer player.</p>
      ${atTable ? '' : `<button class="btn" data-do="account">Account and backup ${ICON.next}</button>
        ${confirming ? `<div class="panel"><p style="margin-bottom:12px">Go back to $5,000 and erase all stats? This can't be undone.</p>
          <div class="row"><button class="btn" data-do="ask">Keep them</button><button class="btn danger" data-do="reset">Erase</button></div></div>`
        : '<button class="btn danger" data-do="ask">Reset bankroll and stats</button>'}`}`;
    },
    on: {
      theme: v => set({ theme: v }),
      deck: v => set({ deckStyle: v }),
      speed: v => set({ speed: Number(v) }),
      flip: k => set({ [k]: !store.cfg[k] }),
      account: () => onAccount?.(),
      ask: () => { confirming = !confirming; refreshSheet(); },
      reset: () => { store.dispatch('reset'); closeSheet(); toast('Fresh start: $5,000'); }
    },
    input: {
      name: v => store.setCfg({ heroName: v.trim() || 'You' }),
      country: (v, el) => {
        el.value = v = v.replace(/[^a-z]/gi, '').toUpperCase();
        if (v.length === 2) store.setCfg({ heroCountry: v });
      }
    }
  });
}
