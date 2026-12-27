// The people you've played with: who's online, where they are, and how you're doing against them.
import { store } from '../app.js';
import { CASH_TIERS } from '../data/tiers.js';
import { isOnline, onlineNow, person, portrait, tableOf } from '../engine/people.js';
import { esc, flag, fmt, signed, trendClass } from './dom.js';
import { closeSheet, openSheet } from './sheet.js';
import { TAGS } from './tableView.js';

/** @param {{join: (name: string, table: object) => void}} o */
export function openPlayers({ join }) {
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
        <span>${p.table ? `${p.table.name}, $${sb}/$${bb}` : here.has(p.name) ? 'At your table' : p.online ? 'Online' : 'Offline'}</span>
        <span class="tabular">${fmt(p.hands)} ${p.hands === 1 ? 'hand' : 'hands'}, <span class="${trendClass(p.net)}">${signed(p.net)}</span></span></div>
      ${p.table ? `<button class="btn" data-do="join" data-v="${esc(p.name)}">Join</button>` : ''}</div>`;
  };
  openSheet({
    title: 'Players',
    render: () => `<p class="muted tabular">${onlineNow().length} online now. The figures are what you've won from or lost to each player.</p>
      ${list.length ? `<div class="players">${list.map(row).join('')}</div>` : "<p>Nobody yet. Sit down at a table, and the people you play with will show up here. They'll remember you too.</p>"}`,
    on: {
      join: name => {
        closeSheet();
        join(name, list.find(p => p.name === name).table);
      }
    }
  });
}
