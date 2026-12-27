// The people you've played with, and this week's ranking of everyone.
import { store } from '../app.js';
import { CASH_TIERS } from '../data/tiers.js';
import { isOnline, onlineNow, person, portrait, tableOf, weekBoard } from '../engine/people.js';
import { weekOf } from '../save.js';
import { AVATARS } from '../data/avatars.js';
import { L, blinds, esc, flag, fmt, signed, trendClass } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { TAGS } from './tableView.js';

/** @param {{join: (table: object) => void, allowed: (table: object) => boolean}} o */
export function openPlayers({ join, allowed }) {
  let tab = 'known';
  const { people, notes } = store.state;
  const here = new Set(store.loadTable()?.players.map(p => p.name)); // still sitting with you
  const list = Object.entries(people).filter(([, p]) => p.hands > 0)
    .map(([name, p]) => ({ name, ...p, online: here.has(name) || isOnline(name), table: here.has(name) ? null : tableOf(name) }))
    .sort((a, b) => b.online - a.online || b.hands - a.hands).slice(0, 60);
  const row = p => {
    const tag = notes[p.name]?.tag;
    const { sb, bb } = p.table ? CASH_TIERS[p.table.tier] : {};
    return `<div class="player ${p.online ? '' : 'off'}"><span class="avatar">${portrait(p.name)}<i class="dot ${p.online ? 'synced' : ''}"></i></span>
      <div><b>${tag ? `<i class="tag" style="background:${TAGS[tag][1]}"></i>` : ''}${esc(p.name)} ${flag(person(p.name).country)}</b>
        <span>${p.table ? `${p.table.name}, ${blinds(sb, bb)}` : here.has(p.name) ? L('At your table') : p.online ? L('Online') : L('Offline')}</span>
        <span class="tabular">${L('{n} {n:hand|hands}', { n: p.hands })}, <span class="${trendClass(p.net)}">${signed(p.net)}</span></span></div>
      ${p.table && allowed(p.table) ? `<button class="btn" data-do="join" data-v="${esc(p.name)}">${L('Join')}</button>` : ''}</div>`;
  };
  const known = () => `<p class="muted tabular">${L("{n} online now. The figures are what you've won from or lost to each player.", { n: onlineNow().length })}</p>
    ${list.length ? `<div class="players">${list.map(row).join('')}</div>` : `<p>${L("Nobody yet. Sit down at a table, and the people you play with will show up here. They'll remember you too.")}</p>`}`;

  const rank = (r, i) => `<div class="rank-row ${r.you ? 'you' : ''}"><b class="tabular">${fmt(i + 1)}</b><span class="avatar">${r.you ? AVATARS.hero : portrait(r.name)}</span>
    <span class="rank-name">${esc(r.name)} ${r.you ? '' : flag(person(r.name).country)}</span><b class="tabular ${trendClass(r.net)}">${signed(r.net)}</b></div>`;
  function week() {
    const mine = store.state.week;
    const playing = mine.id === weekOf(Date.now()) && mine.hands > 0;
    const all = weekBoard().slice();
    if (playing) {
      const at = all.findIndex(r => r.net < mine.net);
      all.splice(at < 0 ? all.length : at, 0, { name: store.playerName, net: mine.net, you: true });
    }
    const me = all.findIndex(r => r.you);
    const top = all.slice(0, 15).map((r, i) => rank(r, i)).join('');
    const near = me >= 15 ? `<div class="rank-gap">···</div>${all.slice(Math.max(15, me - 2), me + 3).map((r, i) => rank(r, Math.max(15, me - 2) + i)).join('')}` : '';
    return `<p class="muted">${L('Cash game results since Monday.')} ${playing ? '' : L('Play a cash hand to join the ranking.')}</p>
      ${all.length ? `<div class="ranks">${top}${near}</div>` : `<p>${L('A new week has just started.')}</p>`}`;
  }

  openSheet({
    title: () => L('Players'),
    render: () => `<div class="seg">${[['known', L('You know')], ['week', L('This week')]].map(([v, n]) => `<button data-do="tab" data-v="${v}" aria-pressed="${tab === v}">${n}</button>`).join('')}</div>${tab === 'known' ? known() : week()}`,
    on: {
      tab: v => { tab = v; refreshSheet(); },
      join: name => {
        closeSheet();
        join(list.find(p => p.name === name).table);
      }
    }
  });
}
