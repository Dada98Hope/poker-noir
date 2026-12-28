import { store } from '../app.js';
import { CAREER_START } from '../career.js';
import { SPEEDS } from '../save.js';
import { newSeed } from '../store.js';
import { cardRow, openCardStyle } from './cardStyle.js';
import { ICON, L, cash, dec, esc, toast } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { THEMES } from './prefs.js';

const themeGroups = () => {
  const plain = THEMES.filter(t => !t.group);
  return [[L('Theme'), plain.filter(t => !t.light)], [L('Theme, dark and simple'), THEMES.filter(t => t.group === 'simple')], [L('Theme, light'), plain.filter(t => t.light)], [L('Theme, holidays'), THEMES.filter(t => t.group === 'holiday')]];
};

const TOGGLES = [
  ['sound', 'Sound effects', ''],
  ['ambience', 'Room sounds', 'Quiet background that changes with the theme'],
  ['autoDeal', 'Deal the next hand automatically', 'After a short pause you can skip or hold'],
  ['shotClock', 'Turn clock', '20 seconds, plus time bank'],
  ['autoMuck', 'Muck losing hands', 'Opponents only learn from what you show'],
  ['handBar', 'Hand strength bar', 'From high card on the left to royal flush on the right'],
  ['revealTraits', 'Reveal opponent styles', 'See who is a nit, a maniac or a shark'],
  ['chatEnabled', 'Table chat', ''],
  ['reactions', 'Reactions', 'Opponents pull faces and throw things'],
  ['showTicker', 'Table news', 'Rebuys, arrivals and other small events']
];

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
      ${themeGroups().map(([title, themes]) => `<div class="group"><h3>${title}</h3><div class="choices themes">${themes.map(t => `
        <button class="choice" data-do="theme" data-v="${t.id}" aria-pressed="${c.theme === t.id}">
          <div class="swatches">${t.dots.map(d => `<i style="background:${d}"></i>`).join('')}</div><b>${L(t.name)}</b></button>`).join('')}</div></div>`).join('')}
      <div class="group"><h3>${L('Cards')}</h3>${cardRow()}</div>
      <div class="group"><h3>${L('Speed')}</h3><div class="seg">${SPEEDS.map(v =>
        `<button data-do="speed" data-v="${v}" aria-pressed="${c.speed === v}">${dec(v)}×</button>`).join('')}</div></div>
      <div class="group"><h3>${L('Amounts')}</h3><div class="seg">${[['bb', L('Big blinds')], ['cash', L('Cash')]].map(([v, name]) =>
        `<button data-do="amounts" data-v="${v}" aria-pressed="${c.amounts === v}">${name}</button>`).join('')}</div><p class="muted" style="margin-top:6px">${L('Or tap your own stack at the table. In tournaments, cash means chips.')}</p></div>
      <div>${TOGGLES.map(([k, name, sub]) =>
        `<button class="toggle" role="switch" data-do="flip" data-v="${k}" aria-checked="${c[k]}"><span><b>${L(name)}</b>${sub ? `<small>${L(sub)}</small>` : ''}</span><i></i></button>`).join('')}</div>
      <div class="group"><h3>${L('You')}</h3><div class="row">
        <label class="labelled" style="flex:1">${L('Your nickname')}<input class="field" data-in="name" maxlength="16" autocomplete="off" placeholder="${L('You')}" value="${esc(c.heroName === 'You' ? '' : c.heroName)}"></label>
        <label class="labelled" style="width:96px">${L('Country')}<input class="field" data-in="country" maxlength="2" autocomplete="off" autocapitalize="characters" value="${esc(c.heroCountry)}"></label></div>
      </div>
      <p class="muted">${L('Everyone you meet at the tables is a computer player.')}</p>
      ${atTable ? '' : `<button class="btn" data-do="save">${L('Saved game')} ${ICON.next}</button>
        ${confirming ? `<div class="panel"><p style="margin-bottom:12px">${L("Start a new career with {x}? Your money, stage, trophies and stats are erased. This can't be undone.", { x: cash(CAREER_START) })}</p>
          <div class="row"><button class="btn" data-do="ask">${L('Keep them')}</button><button class="btn danger" data-do="reset">${L('Erase')}</button></div></div>`
        : `<button class="btn danger" data-do="ask">${L('Start a new career')}</button>`}`}`;
    },
    on: {
      lang: v => set({ lang: v }),
      theme: v => set({ theme: v }),
      cards: () => openCardStyle(() => openSettings({ atTable, onSave })),
      speed: v => set({ speed: Number(v) }),
      amounts: v => set({ amounts: v }),
      flip: k => set({ [k]: !store.cfg[k] }),
      save: () => onSave?.(),
      ask: () => { confirming = !confirming; refreshSheet(); },
      reset: () => { store.clearTable(); store.dispatch('reset', { seed: newSeed() }); closeSheet(); toast(L('Fresh start: {x}', { x: cash(CAREER_START) })); }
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
