import { store, sync } from '../app.js';
import { AVATARS } from '../data/avatars.js';
import { CASH_TIERS, TOURNEY_TIERS } from '../data/tiers.js';
import { RELOAD_AMOUNT, RELOAD_BELOW } from '../shared/save.js';
import { $, ICON, cash, esc, fmt, setHTML, signed, toast } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { combined, openStats } from './stats.js';
import { openSettings } from './settings.js';
import { openAccount, syncLine } from './account.js';

let actions; // { start(options), resume(), leave() } supplied by main

export function initLobby(a) {
  actions = a;
  const handlers = {
    account: openAccount,
    reload: () => { store.dispatch('reload'); toast(`${cash(RELOAD_AMOUNT)} added`); },
    cash: () => (store.loadTable() ? toast('Finish or leave your current table first') : openCashSetup()),
    tourney: () => (store.loadTable() ? toast('Finish or leave your current table first') : openTourneySetup()),
    resume: () => actions.resume(),
    leave: () => actions.leave(),
    stats: openStats,
    settings: () => openSettings({ onAccount: openAccount })
  };
  $('lobby').addEventListener('click', e => handlers[e.target.closest('[data-do]')?.dataset.do]?.());
  store.subscribe(renderLobby);
  sync.subscribe(renderLobby);
  renderLobby();
}

export function renderLobby() {
  if ($('lobby').hidden) return;
  const d = combined(store.stats);
  const t = store.loadTable();
  const isCash = t?.mode === 'quick';
  const stack = t && t.players[0].stack;
  setHTML($('lobby'), `
    <header class="lobby-bar">
      <button class="profile" data-do="account">
        <span class="avatar">${AVATARS.hero}</span>
        <span style="min-width:0"><span class="profile-name">${esc(store.user ? store.user.nick : 'Create an account')}</span>
        <span class="profile-sync"><i class="dot ${sync.status}"></i>${syncLine()}</span></span>
      </button>
      <button class="icon-btn" data-do="settings" aria-label="Settings">${ICON.settings}</button>
    </header>
    <div class="lobby-scroll">
      <div class="brand">
        <h1>Poker Noir</h1>
        <div class="brand-bank tabular">${cash(store.bankroll)}</div>
        <div class="brand-line tabular">${d.hands ? `${signed(d.net)} over ${fmt(d.hands)} hands` : 'Play money. Works offline.'}</div>
        ${store.bankroll < RELOAD_BELOW && !t ? `<button class="btn primary" data-do="reload">Add ${cash(RELOAD_AMOUNT)}</button>` : ''}
      </div>
      ${t ? `<div class="resume">
        <div class="resume-title">${isCash ? `${cash(t.sb)}/${cash(t.bb)} cash table` : esc(TOURNEY_TIERS[t.tier].name)}</div>
        <div class="resume-desc tabular">Your seat is saved with ${isCash ? cash(stack) : `${fmt(stack)} chips`}</div>
        <div class="resume-row"><button class="btn" data-do="leave">${isCash ? 'Cash out' : 'Forfeit'}</button><button class="btn primary" data-do="resume">Resume</button></div>
      </div>` : ''}
      <button class="mode ${t ? 'waiting' : ''}" data-do="cash"><span class="mode-icon">♠</span>
        <span><span class="mode-title">Cash game</span><span class="mode-desc">Blinds from $5/$10 to $100/$200. Come and go as you like.</span></span>${ICON.next}</button>
      <button class="mode ${t ? 'waiting' : ''}" data-do="tourney"><span class="mode-icon">${ICON.trophy}</span>
        <span><span class="mode-title">Tournament</span><span class="mode-desc">Rising blinds. Last player standing takes every buy-in.</span></span>${ICON.next}</button>
      <div class="lobby-foot"><button class="btn" data-do="stats">${ICON.stats} Stats</button><button class="btn" data-do="settings">${ICON.settings} Settings</button></div>
    </div>`);
}

const sizeRow = (value, on) => `<div class="group"><h3>Players at the table</h3><div class="seg">${[2, 3, 4, 5, 6].map(n =>
  `<button data-do="${on}" data-v="${n}" aria-pressed="${value === n}">${n}</button>`).join('')}</div></div>`;

function openCashSetup() {
  const limits = () => {
    const tier = CASH_TIERS[store.cfg.qpTierIdx];
    return { tier, max: Math.min(tier.max, store.bankroll), ok: store.bankroll >= tier.min };
  };
  // Start on the best tier the bankroll allows if the last one is out of reach.
  if (!limits().ok) store.setCfg({ qpTierIdx: 0 });
  const buyin = () => {
    const { tier, max } = limits();
    return Math.max(tier.min, Math.min(max, store.cfg.qpBuyin));
  };
  const setBuyin = v => {
    const { tier, max } = limits();
    store.setCfg({ qpBuyin: Math.round(Math.max(tier.min, Math.min(max, v))) });
  };
  openSheet({
    title: 'Cash game',
    render() {
      const { tier, max, ok } = limits();
      return `${sizeRow(store.cfg.qpSize, 'size')}
      <div class="group"><h3>Blinds</h3><div class="choices">${CASH_TIERS.map((t, i) =>
        `<button class="choice" data-do="tier" data-v="${i}" aria-pressed="${store.cfg.qpTierIdx === i}" ${store.bankroll < t.min ? 'disabled' : ''}><b class="tabular">$${t.sb}/$${t.bb}</b><span class="tabular">Minimum ${cash(t.min)}</span></button>`).join('')}</div></div>
      ${ok ? `<div class="group"><h3>Buy-in</h3><div class="amount"><strong class="tabular" id="buyin">${cash(buyin())}</strong><span class="muted tabular" id="left">${cash(store.bankroll - buyin())} left</span></div>
        <input type="range" data-in="buyin" aria-label="Buy-in" min="${tier.min}" max="${max}" step="${tier.bb}" value="${buyin()}">
        <div class="presets" style="grid-template-columns:repeat(4,1fr)">${[[50, '50 BB'], [100, '100 BB'], [200, '200 BB'], ['max', 'Max']].map(([v, n]) => `<button class="btn" data-do="preset" data-v="${v}">${n}</button>`).join('')}</div></div>
        <button class="btn primary" data-do="go">Sit down</button>` : `<p>You need ${cash(tier.min)} to sit down. ${store.bankroll < RELOAD_BELOW ? 'Add chips from the lobby first.' : ''}</p>`}`;
    },
    on: {
      size: v => { store.setCfg({ qpSize: Number(v) }); refreshSheet(); },
      tier: v => { store.setCfg({ qpTierIdx: Number(v) }); setBuyin(CASH_TIERS[v].bb * 100); refreshSheet(); },
      preset: v => { setBuyin(v === 'max' ? Infinity : limits().tier.bb * Number(v)); refreshSheet(); },
      go: () => { closeSheet(); actions.start({ mode: 'quick', tier: store.cfg.qpTierIdx, size: store.cfg.qpSize, stack: buyin() }); }
    },
    input: {
      buyin: v => {
        // The slider moves in whole big blinds; its far end always means "everything allowed".
        setBuyin(Number(v) + limits().tier.bb > limits().max ? limits().max : Number(v));
        $('buyin').textContent = cash(buyin());
        $('left').textContent = `${cash(store.bankroll - buyin())} left`;
      }
    }
  });
}

export function openTourneySetup() {
  openSheet({
    title: 'Tournament',
    render() {
      const tier = TOURNEY_TIERS[store.cfg.trTierIdx], size = store.cfg.trSize;
      const ok = store.bankroll >= tier.buyin;
      return `${sizeRow(size, 'size')}
      <div class="group"><h3>Buy-in</h3><div class="choices">${TOURNEY_TIERS.map((t, i) =>
        `<button class="choice" data-do="tier" data-v="${i}" aria-pressed="${store.cfg.trTierIdx === i}" ${store.bankroll < t.buyin ? 'disabled' : ''}><b class="tabular">${cash(t.buyin)}</b><span>${t.name}</span></button>`).join('')}</div></div>
      <div class="figures">
        <div><b class="tabular">${cash(tier.buyin * size)}</b><span>To the winner</span></div>
        <div><b class="tabular">${fmt(tier.stack)}</b><span>Starting chips</span></div>
        <div><b class="tabular">${tier.levels[0].join('/')}</b><span>Blinds, up every 6 hands</span></div></div>
      <button class="btn primary" data-do="go" ${ok ? '' : 'disabled'}>${ok ? `Enter for ${cash(tier.buyin)}` : `You need ${cash(tier.buyin)}`}</button>`;
    },
    on: {
      size: v => { store.setCfg({ trSize: Number(v) }); refreshSheet(); },
      tier: v => { store.setCfg({ trTierIdx: Number(v) }); refreshSheet(); },
      go: () => {
        closeSheet();
        const tier = store.cfg.trTierIdx;
        actions.start({ mode: 'tourney', tier, size: store.cfg.trSize, stack: TOURNEY_TIERS[tier].stack });
      }
    }
  });
}
