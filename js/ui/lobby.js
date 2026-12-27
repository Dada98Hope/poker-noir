import { store } from '../app.js';
import { AVATARS } from '../data/avatars.js';
import { VERSION } from '../data/changelog.js';
import { CASH_TIERS, EVENTS, TOURNEY_TIERS } from '../data/tiers.js';
import { paysOf } from '../engine/field.js';
import { tierOf } from '../engine/table.js';
import { RELOAD_AMOUNT, RELOAD_BELOW } from '../save.js';
import { $, ICON, L, blinds, cash, esc, fmt, setHTML, signed, toast } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { combined, openStats } from './stats.js';
import { openSettings } from './settings.js';
import { openSave, saveLine } from './saves.js';
import { openChangelog } from './changelog.js';
import { invitation, onlineNow, portrait, roomNews, tablesAt } from '../engine/people.js';
import { inviteText } from '../engine/chat.js';
import { lang } from '../i18n.js';
import { openPlayers } from './players.js';
import { careerLine, openCareer } from './career.js';
import { STAGES } from '../career.js';

let actions; // { start(options), resume(), leave() } supplied by main

export function initLobby(a) {
  actions = a;
  const handlers = {
    save: openSave,
    lang: () => store.setCfg({ lang: lang() === 'cs' ? 'en' : 'cs' }),
    reload: () => { store.dispatch('reload'); toast(L('{x} added', { x: cash(RELOAD_AMOUNT) })); },
    cash: () => (store.loadTable() ? toast(L('Finish or leave your current table first')) : openCashSetup()),
    tourney: () => (store.loadTable() ? toast(L('Finish or leave your current table first')) : openTourneySetup()),
    career: showCareer,
    resume: () => actions.resume(),
    leave: () => actions.leave(),
    stats: openStats,
    players: () => openPlayers({ join: (name, table) => joinTable(table) }),
    invite: () => { const i = invitation(store.state.people); if (i) joinTable(i.table); },
    changelog: openChangelog,
    settings: () => openSettings({ onSave: openSave })
  };
  $('lobby').addEventListener('click', e => handlers[e.target.closest('[data-do]')?.dataset.do]?.());
  setInterval(renderLobby, 60e3); // people come and go
  setInterval(() => { if (!document.hidden) drawNews(); }, 4e3);
  store.subscribe(renderLobby);
  renderLobby();
}

export function showCareer() {
  renderLobby();
  openCareer({ start: actions.start, resume: actions.resume, cash: () => openCashSetup('', true) });
}

/** What's happening at the other tables right now. */
function newsLine() {
  const n = roomNews();
  if (!n) return '';
  const who = `<b>${esc(n.name)}</b>`;
  return n.kind === 'pot' ? L('{who} won {x} at {room}', { who, x: cash(n.amount), room: n.room })
    : n.kind === 'sit' ? L('{who} sat down at {room}', { who, room: n.room })
    : L('{who} won {event} and {x}', { who, event: n.event, x: cash(n.amount) });
}
function drawNews() {
  const el = $('news');
  if (el && !$('lobby').hidden) setHTML(el, newsLine());
}

function inviteCard() {
  const i = invitation(store.state.people);
  if (!i || store.bankroll < CASH_TIERS[i.table.tier].min) return '';
  const { sb, bb } = CASH_TIERS[i.table.tier];
  return `<div class="invite"><span class="avatar">${portrait(i.name)}</span><div><b>${esc(i.name)}</b><span>${esc(inviteText(i.name, i.table.id))}</span><small class="tabular">${i.table.name}, ${blinds(sb, bb)}</small></div><button class="btn" data-do="invite">${L('Join')}</button></div>`;
}

export function renderLobby() {
  if ($('lobby').hidden) return;
  const d = combined(store.stats);
  const t = store.loadTable();
  const isCash = t?.mode === 'quick';
  const stack = t && t.players[0].stack;
  setHTML($('lobby'), `
    <header class="lobby-bar">
      <button class="profile" data-do="save">
        <span class="avatar">${AVATARS.hero}</span>
        <span style="min-width:0"><span class="profile-name">${store.cfg.heroName === 'You' ? L('Choose a nickname') : esc(store.cfg.heroName)}</span>
        <span class="profile-sync"><i class="dot ${store.broken ? 'expired' : 'synced'}"></i>${saveLine()}</span></span>
      </button>
      <span class="lobby-tools"><button class="icon-btn" data-do="lang" aria-label="${lang() === 'cs' ? 'Switch to English' : 'Přepnout do češtiny'}">${lang() === 'cs' ? 'EN' : 'CZ'}</button>
      <button class="icon-btn" data-do="settings" aria-label="${L('Settings')}">${ICON.settings}</button></span>
    </header>
    <div class="lobby-scroll">
      <div class="brand">
        <h1>Poker Noir</h1>
        <div class="brand-bank tabular">${cash(store.bankroll)}</div>
        <div class="brand-line tabular">${d.hands ? L('{x} over {n} {n:hand|hands}', { x: signed(d.net), n: d.hands }) : L('Play money. Works offline.')}</div>
        ${store.bankroll < RELOAD_BELOW && !t ? `<button class="btn primary" data-do="reload">${L('Add {x}', { x: cash(RELOAD_AMOUNT) })}</button>` : ''}
      </div>
      ${t ? `<div class="resume">
        <div class="resume-title">${t.career ? `${L('Career')} · ` : ''}${isCash ? `${t.room ? `${t.room}, ` : ''}${blinds(t.sb, t.bb)}` : esc(tierOf(t).name)}</div>
        <div class="resume-desc tabular">${isCash ? L('Your seat is saved with {x}', { x: cash(stack) }) : t.field ? L('{left} of {total} left. You have {n} {n:chip|chips}', { left: t.field.left, total: t.field.total, n: stack }) : L('Your seat is saved with {n} {n:chip|chips}', { n: stack })}</div>
        <div class="resume-row"><button class="btn" data-do="leave">${isCash ? L('Cash out') : L('Forfeit')}</button><button class="btn primary" data-do="resume">${L('Resume')}</button></div>
      </div>` : inviteCard()}
      <button class="mode" data-do="career"><span class="mode-icon">♛</span>
        <span><span class="mode-title">${L('Career')}</span><span class="mode-desc tabular">${careerLine()}</span></span>${ICON.next}</button>
      <button class="mode ${t ? 'waiting' : ''}" data-do="cash"><span class="mode-icon">♠</span>
        <span><span class="mode-title">${L('Cash game')}</span><span class="mode-desc">${L('Blinds from {a} to {b}. Pick a table and sit down.', { a: blinds(5, 10), b: blinds(100, 200) })}</span></span>${ICON.next}</button>
      <button class="mode ${t ? 'waiting' : ''}" data-do="tourney"><span class="mode-icon">${ICON.trophy}</span>
        <span><span class="mode-title">${L('Tournament')}</span><span class="mode-desc">${L('From one table to 180 players, with prizes for the best.')}</span></span>${ICON.next}</button>
      <div class="lobby-foot"><button class="btn" data-do="players">${ICON.people} ${L('Players')} <span class="online tabular" aria-label="${L('{n} online', { n: onlineNow().length })}"><i class="dot synced"></i>${onlineNow().length}</span></button><button class="btn" data-do="stats">${ICON.stats} ${L('Stats')}</button></div>
      <button class="news" data-do="players"><i class="dot synced"></i><span id="news"></span></button>
      <button class="version tabular" data-do="changelog">${L('Version')} ${VERSION} · ${L("What's new")}</button>
    </div>`);
  drawNews();
}

const sizeRow = (value, on) => `<div class="group"><h3>${L('Players at the table')}</h3><div class="seg">${[2, 3, 4, 5, 6].map(n =>
  `<button data-do="${on}" data-v="${n}" aria-pressed="${value === n}">${n}</button>`).join('')}</div></div>`;

const friendly = name => store.state.people[name]?.hands >= 8;
const mood = loose => (loose > 0.6 ? L('Wild') : loose > 0.53 ? L('Loose') : loose > 0.47 ? L('Mixed') : L('Tight'));

function joinTable(table) {
  if (store.loadTable()) return toast(L('Finish or leave your current table first'));
  if (store.bankroll < CASH_TIERS[table.tier].min) return toast(L('You need {x} for that table', { x: cash(CASH_TIERS[table.tier].min) }));
  store.setCfg({ qpTierIdx: table.tier });
  openCashSetup(table.id);
}

/** @param {boolean} [career] play with career money, at the stakes your stage allows */
function openCashSetup(tableId, career = false) {
  const money = () => (career ? store.state.career.bank : store.bankroll);
  const tiers = career ? CASH_TIERS.slice(0, STAGES[store.state.career.stage].tier + 1) : CASH_TIERS;
  // The career starts on its best affordable stake and leaves your usual one alone.
  let own = Math.max(0, tiers.findLastIndex(x => money() >= x.bb * 50));
  let ownBuyin = Math.min(tiers[own].bb * 100, Math.floor(money() / 4 / tiers[own].bb) * tiers[own].bb);
  const tierIdx = () => (career ? own : store.cfg.qpTierIdx);
  const setTier = v => { if (career) own = v; else store.setCfg({ qpTierIdx: v }); };
  const limits = () => {
    const tier = CASH_TIERS[tierIdx()];
    return { tier, max: Math.min(tier.max, money()), ok: money() >= tier.min };
  };
  // Start on the best tier the bankroll allows if the last one is out of reach.
  if (!limits().ok) setTier(0);
  const buyin = () => {
    const { tier, max } = limits();
    return Math.max(tier.min, Math.min(max, career ? ownBuyin : store.cfg.qpBuyin));
  };
  const setBuyin = v => {
    const { tier, max } = limits();
    v = Math.round(Math.max(tier.min, Math.min(max, v)));
    if (career) ownBuyin = v; else store.setCfg({ qpBuyin: v });
  };
  const tables = () => tablesAt(tierIdx());
  const chosen = () => tables().find(x => x.id === tableId) || tables().slice().sort((a, b) => b.players.length - a.players.length)[0];
  openSheet({
    title: career ? L('Career cash game') : L('Cash game'), locked: career, // from the career, the way out is back to it
    render() {
      const { tier, max, ok } = limits();
      const mine = chosen();
      return `<div class="group"><h3>${L('Blinds')}</h3><div class="choices">${tiers.map((t, i) =>
        `<button class="choice" data-do="tier" data-v="${i}" aria-pressed="${tierIdx() === i}" ${money() < t.min ? 'disabled' : ''}><b class="tabular">${blinds(t.sb, t.bb)}</b><span class="tabular">${L('Minimum {x}', { x: cash(t.min) })}</span></button>`).join('')}</div></div>
      <div class="group"><h3>${L('Tables')}</h3><div class="stack">${tables().map(x => {
        const pals = x.players.filter(friendly);
        return `<button class="choice table-row" data-do="table" data-v="${x.id}" aria-pressed="${x === mine || x.id === mine.id}">
          <span class="table-top"><b>${x.name}</b><span class="tabular">${L('{n}/{m} seated', { n: x.players.length, m: x.size })}</span></span>
          <span class="table-sub tabular">${mood(x.loose)} · ${L('average pot {x}', { x: cash(x.avgPot) })}</span>
          ${pals.length ? `<span class="table-pals">${L('You know {names}', { names: pals.map(esc).join(', ') })}</span>` : ''}</button>`;
      }).join('')}</div></div>
      ${ok ? `<div class="group"><h3>${L('Buy-in')}</h3><div class="amount"><strong class="tabular" id="buyin">${cash(buyin())}</strong><span class="muted tabular" id="left">${L('{x} left', { x: cash(money() - buyin()) })}</span></div>
        <input type="range" data-in="buyin" aria-label="${L('Buy-in')}" min="${tier.min}" max="${max}" step="${tier.bb}" value="${buyin()}">
        <div class="presets" style="grid-template-columns:repeat(4,1fr)">${[[50, '50 BB'], [100, '100 BB'], [200, '200 BB'], ['max', L('Max')]].map(([v, n]) => `<button class="btn" data-do="preset" data-v="${v}">${n}</button>`).join('')}</div></div>
        ${career ? `<div class="row pinned"><button class="btn" data-do="back">${L('Back to your career')}</button><button class="btn primary" data-do="go">${L('Sit down')}</button></div>` : `<button class="btn primary pinned" data-do="go">${L('Sit down at {room}', { room: mine.name })}</button>`}` : `<p>${L('You need {x} to sit down.', { x: cash(tier.min) })} ${!career && store.bankroll < RELOAD_BELOW ? L('Add chips from the lobby first.') : ''}</p>${career ? `<button class="btn" data-do="back">${L('Back to your career')}</button>` : ''}`}`;
    },
    on: {
      back: showCareer,
      table: v => { tableId = v; refreshSheet(); },
      tier: v => { setTier(Number(v)); setBuyin(CASH_TIERS[v].bb * 100); refreshSheet(); },
      preset: v => { setBuyin(v === 'max' ? Infinity : limits().tier.bb * Number(v)); refreshSheet(); },
      go: () => {
        const x = chosen();
        closeSheet();
        actions.start({ mode: 'quick', tier: x.tier, size: x.size, lineup: x.players, room: x.name, tableNo: x.no, stack: buyin(), career });
      }
    },
    input: {
      buyin: v => {
        // The slider moves in whole big blinds; its far end always means "everything allowed".
        setBuyin(Number(v) + limits().tier.bb > limits().max ? limits().max : Number(v));
        $('buyin').textContent = cash(buyin());
        $('left').textContent = L('{x} left', { x: cash(money() - buyin()) });
      }
    }
  });
}

export function openTourneySetup() {
  const event = () => EVENTS.find(e => e.id === store.cfg.trEvent);
  const enter = (cost) => `<button class="btn primary" data-do="go" ${store.bankroll >= cost ? '' : 'disabled'}>${store.bankroll >= cost ? L('Enter for {x}', { x: cash(cost) }) : L('You need {x}', { x: cash(cost) })}</button>`;
  const fig = (v, l) => `<div><b class="tabular">${v}</b><span>${l}</span></div>`;

  function big() {
    const e = event(), pays = paysOf(e);
    return `<div class="stack">${EVENTS.filter(x => !x.career).map(x =>
      `<button class="choice table-row" data-do="event" data-v="${x.id}" aria-pressed="${x === e}" ${store.bankroll < x.buyin ? 'disabled' : ''}><span class="table-top"><b>${x.name}</b><b class="tabular">${cash(x.buyin)}</b></span><span class="table-sub tabular">${L('{n} players · {x} to the winner', { n: x.field, x: cash(paysOf(x)[0]) })}</span></button>`).join('')}</div>
      <div class="figures">${fig(pays.length, L('Places paid'))}${fig(cash(pays.at(-1)), L('Smallest prize'))}${fig(L('{n} hands', { n: e.hands }), L('Each blind level'))}</div>
      <p class="muted">${L('You play your table while the others play theirs. Leave any time and come back: your seat waits for you.')}</p>
      ${enter(e.buyin)}`;
  }
  function small() {
    const tier = TOURNEY_TIERS[store.cfg.trTierIdx], size = store.cfg.trSize;
    return `${sizeRow(size, 'size')}
      <div class="group"><h3>${L('Buy-in')}</h3><div class="choices">${TOURNEY_TIERS.map((t, i) =>
        `<button class="choice" data-do="tier" data-v="${i}" aria-pressed="${store.cfg.trTierIdx === i}" ${store.bankroll < t.buyin ? 'disabled' : ''}><b class="tabular">${cash(t.buyin)}</b><span>${t.name}</span></button>`).join('')}</div></div>
      <div class="figures">${fig(cash(tier.buyin * size), L('To the winner'))}${fig(fmt(tier.stack), L('Starting chips'))}${fig(tier.levels[0].join('/'), L('Blinds, up every 6 hands'))}</div>
      ${enter(tier.buyin)}`;
  }
  const set = patch => { store.setCfg(patch); refreshSheet(); };
  openSheet({
    title: L('Tournament'),
    render: () => `<div class="seg"><button data-do="kind" data-v="big" aria-pressed="${store.cfg.trBig}">${L('Many tables')}</button><button data-do="kind" data-v="" aria-pressed="${!store.cfg.trBig}">${L('One table')}</button></div>${store.cfg.trBig ? big() : small()}`,
    on: {
      kind: v => set({ trBig: v === 'big' }),
      event: v => set({ trEvent: v }),
      size: v => set({ trSize: Number(v) }),
      tier: v => set({ trTierIdx: Number(v) }),
      go: () => {
        closeSheet();
        if (store.cfg.trBig) return actions.start({ mode: 'tourney', event: store.cfg.trEvent });
        const tier = store.cfg.trTierIdx;
        actions.start({ mode: 'tourney', tier, size: store.cfg.trSize, stack: TOURNEY_TIERS[tier].stack });
      }
    }
  });
}
