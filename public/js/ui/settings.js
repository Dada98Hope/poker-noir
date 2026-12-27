import { store } from '../app.js';
import { START_BANKROLL } from '../save.js';
import { ICON, L, cash, esc, toast } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { THEMES } from './prefs.js';

const TOGGLES = [
  ['sound', 'Sound effects', ''],
  ['autoDeal', 'Deal the next hand automatically', 'After a short pause you can skip or hold'],
  ['shotClock', 'Turn clock', '20 seconds, plus time bank'],
  ['autoMuck', 'Muck losing hands', 'Opponents only learn from what you show'],
  ['showBB', 'Show stacks in big blinds', 'Or tap your own stack at the table'],
  ['handBar', 'Hand strength bar', 'From high card on the left to royal flush on the right'],
  ['revealTraits', 'Reveal opponent styles', 'See who is a nit, a maniac or a shark'],
  ['chatEnabled', 'Table chat', ''],
  ['showTicker', 'Table news', 'Rebuys, arrivals and other small events']
];

const DECKS = [
  ['2color', '2 colours', ['#111318', '#D11F2E', '#111318', '#D11F2E']],
  ['mono', 'Mono', ['#0B0B0D', '#585C66', '#0B0B0D', '#585C66']],
  ['4color', '4 colours', ['#111318', '#D92638', '#158A43', '#1D6FE2']]
];
const suits = colors => `<span class="suits">${['♠', '♥', '♣', '♦'].map((s, i) => `<span style="color:${colors[i]}">${s}</span>`).join('')}</span>`;

/** @param {{atTable?: boolean, onSave?: () => void}} opts */
export function openSettings({ atTable = false, onSave } = {}) {
  const set = patch => { store.setCfg(patch); refreshSheet(); };
  let confirming = false;
  openSheet({
    title: () => L('Settings'),
    render() {
      const c = store.cfg;
      return `
      <div class="group"><h3>${L('Language')}</h3><div class="seg">${[['en', 'English'], ['cs', 'Čeština']].map(([v, name]) =>
        `<button data-do="lang" data-v="${v}" aria-pressed="${c.lang === v}">${name}</button>`).join('')}</div></div>
      <div class="group"><h3>${L('Theme')}</h3><div class="choices">${THEMES.map(t => `
        <button class="choice" data-do="theme" data-v="${t.id}" aria-pressed="${c.theme === t.id}">
          <div class="swatches">${t.dots.map(d => `<i style="background:${d}"></i>`).join('')}</div><b>${L(t.name)}</b></button>`).join('')}</div></div>
      <div class="group"><h3>${L('Cards')}</h3><div class="seg">${DECKS.map(([id, name, col]) =>
        `<button data-do="deck" data-v="${id}" aria-pressed="${c.deckStyle === id}">${suits(col)}${L(name)}</button>`).join('')}</div></div>
      <div class="group"><h3>${L('Speed')}</h3><div class="seg">${[[0.7, 'Slow'], [1, 'Normal'], [2, 'Fast']].map(([v, name]) =>
        `<button data-do="speed" data-v="${v}" aria-pressed="${c.speed === v}">${L(name)}</button>`).join('')}</div></div>
      <div>${TOGGLES.map(([k, name, sub]) =>
        `<button class="toggle" role="switch" data-do="flip" data-v="${k}" aria-checked="${c[k]}"><span><b>${L(name)}</b>${sub ? `<small>${L(sub)}</small>` : ''}</span><i></i></button>`).join('')}</div>
      <div class="group"><h3>${L('You')}</h3><div class="row">
        <label class="labelled" style="flex:1">${L('Your nickname')}<input class="field" data-in="name" maxlength="16" autocomplete="off" placeholder="${L('You')}" value="${esc(c.heroName === 'You' ? '' : c.heroName)}"></label>
        <label class="labelled" style="width:96px">${L('Country')}<input class="field" data-in="country" maxlength="2" autocomplete="off" autocapitalize="characters" value="${esc(c.heroCountry)}"></label></div>
      </div>
      <p class="muted">${L('Everyone you meet at the tables is a computer player.')}</p>
      ${atTable ? '' : `<button class="btn" data-do="save">${L('Saved game')} ${ICON.next}</button>
        ${confirming ? `<div class="panel"><p style="margin-bottom:12px">${L("Go back to {x} and erase all stats? This can't be undone.", { x: cash(START_BANKROLL) })}</p>
          <div class="row"><button class="btn" data-do="ask">${L('Keep them')}</button><button class="btn danger" data-do="reset">${L('Erase')}</button></div></div>`
        : `<button class="btn danger" data-do="ask">${L('Reset bankroll and stats')}</button>`}`}`;
    },
    on: {
      lang: v => set({ lang: v }),
      theme: v => set({ theme: v }),
      deck: v => set({ deckStyle: v }),
      speed: v => set({ speed: Number(v) }),
      flip: k => set({ [k]: !store.cfg[k] }),
      save: () => onSave?.(),
      ask: () => { confirming = !confirming; refreshSheet(); },
      reset: () => { store.dispatch('reset'); closeSheet(); toast(L('Fresh start: {x}', { x: cash(START_BANKROLL) })); }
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
