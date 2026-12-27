// Screens for big tournaments: who's leading, what it pays, and the final table.
import { store } from '../app.js';
import { eventById } from '../career.js';
import { onBubble, prizeFor, standings, toMoney } from '../engine/field.js';
import { levelLength, tierOf } from '../engine/table.js';
import { portrait } from '../engine/people.js';
import { AVATARS } from '../data/avatars.js';
import { L, cash, esc, flag, fmt } from './dom.js';
import { lang } from '../i18n.js';
import { openSheet } from './sheet.js';

/** "3rd", or "3." in Czech. */
export function nth(n) {
  if (lang() === 'cs') return `${n}.`;
  const teen = n % 100 > 10 && n % 100 < 14;
  return `${n}${(!teen && { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10]) || 'th'}`;
}

const row = (place, name, value, extra = '') => `<div class="rank-row ${name === null ? 'you' : ''} ${extra}"><b class="tabular">${place}</b><span class="avatar">${name === null ? AVATARS.hero : portrait(name)}</span><span class="rank-name">${name === null ? L('You') : esc(name)}</span><span class="tabular">${value}</span></div>`;

/** The prize list, with places that pay the same on one line. */
function prizeRows(f) {
  const rows = [];
  f.pays.forEach((x, i) => {
    const last = rows.at(-1);
    if (last?.x === x) last.to = i + 1; else rows.push({ from: i + 1, to: i + 1, x });
  });
  return rows.map(r => `<div class="split"><span>${r.from === r.to ? nth(r.from) : `${nth(r.from)} – ${nth(r.to)}`}</span><b class="tabular">${cash(r.x)}</b></div>`).join('');
}

const prizeText = (t, place) => (!prizeFor(t.field, place) ? '' : tierOf(t).seats ? L('Entry') : cash(prizeFor(t.field, place)));

/** What you're playing for right now, in a sentence. */
export function moneyLine(t) {
  const f = t.field, away = toMoney(f), { seats, win } = tierOf(t);
  if (seats) return L('{n} more out and the last {m} win entry to {event}', { n: away, m: seats, event: eventById(win).name });
  if (away) return onBubble(f) ? L('On the bubble: {n} more out and everyone gets paid', { n: away }) : L('{n} more out until the prizes start at {x}', { n: away, x: cash(f.pays.at(-1)) });
  const now = prizeFor(f, f.left), next = f.pays.slice(0, f.left - 1).findLastIndex(x => x > now);
  return next < 0 ? L('You have at least {x}', { x: cash(now) }) : L('You have at least {x}. {place} pays {y}', { x: cash(now), place: nth(next + 1), y: cash(f.pays[next]) });
}

export function openStandings(t) {
  openSheet({
    title: tierOf(t).name,
    render() {
      const f = t.field, all = standings(t), me = all.findIndex(p => p.you);
      const len = levelLength(t), toLevel = len - ((Math.max(1, t.handsHere) - 1) % len);
      const known = all.map((p, i) => ({ ...p, place: i + 1 })).filter(p => !p.you && p.place > 8 && (store.state.notes[p.name]?.tag || store.state.people[p.name]?.hands >= 8)).slice(0, 6);
      const fig = (v, l) => `<div><b class="tabular">${v}</b><span>${l}</span></div>`;
      const line = (p, i) => row(i + 1, p.you ? null : p.name, fmt(p.stack));
      return `<div class="figures">${fig(`${me + 1}/${f.left}`, L('Your place'))}${fig(fmt(all[me]?.stack || 0), L('Your chips'))}${fig(fmt(Math.round((f.total * tierOf(t).stack) / f.left)), L('Average stack'))}
        ${fig(`${f.left}/${f.total}`, L('Players left'))}${fig(`${t.sb}/${t.bb}`, L('Blinds'))}${fig(toLevel, L('Hands to next level'))}</div>
      <div class="message ${toMoney(f) ? '' : 'ok'}">${moneyLine(t)}</div>
      <div class="group"><h3>${L('Biggest stacks')}</h3><div class="ranks">${all.slice(0, 8).map(line).join('')}${me > 7 ? `<div class="rank-gap">···</div>${line(all[me], me)}` : ''}</div></div>
      ${known.length ? `<div class="group"><h3>${L('People you know')}</h3><div class="ranks">${known.map(p => row(p.place, p.name, fmt(p.stack))).join('')}</div></div>` : ''}
      ${f.news.length ? `<div class="group"><h3>${L('Just knocked out')}</h3><div class="ranks">${f.news.slice(0, 5).map(p => row(p.place, p.name, prizeText(t, p.place))).join('')}</div></div>` : ''}
      ${tierOf(t).seats ? '' : `<div class="group"><h3>${L('Prizes')}</h3><div class="list">${prizeRows(f)}</div></div>`}`;
    }
  });
}

/** Everyone at the final table, introduced before the first hand. */
export function openFinalTable(t, go) {
  openSheet({
    title: L('Final table'), locked: true,
    render: () => `<p>${L('{n} players left of {total}. First place pays {x}.', { n: t.field.left, total: t.field.total, x: cash(t.field.pays[0]) })}</p>
      <div class="ranks">${standings(t).map((p, i) => {
        const who = !p.you && t.players.find(x => x.name === p.name);
        const us = !p.you && store.state.people[p.name];
        return `<div class="rank-row final ${p.you ? 'you' : ''}"><b class="tabular">${i + 1}</b><span class="avatar">${p.you ? AVATARS.hero : portrait(p.name)}</span><span class="rank-name">${p.you ? L('You') : esc(p.name)}<small>${flag(p.you ? store.cfg.heroCountry : who.country)} ${p.you ? '' : us?.hands ? L('{n} {n:hand|hands} together', { n: us.hands }) : L('First time you meet')}</small></span><span class="tabular">${fmt(p.stack)}</span></div>`;
      }).join('')}</div>
      <button class="btn primary" data-do="go">${L('Shuffle up and deal')}</button>`,
    on: { go }
  });
}

/** The Main Event lasts several days. Chips stay on the table overnight. */
export function openDayEnd(t, day, on) {
  openSheet({
    title: L('End of day {n}', { n: day }), locked: true,
    render() {
      const f = t.field, all = standings(t), me = all.findIndex(p => p.you);
      const fig = (v, l) => `<div><b class="tabular">${v}</b><span>${l}</span></div>`;
      const line = (p, i) => row(i + 1, p.you ? null : p.name, fmt(p.stack));
      return `<div class="figures">${fig(`${f.left}/${f.total}`, L('Players left'))}${fig(`${me + 1}/${f.left}`, L('Your place'))}${fig(fmt(all[me].stack), L('Your chips'))}</div>
      <div class="message ${toMoney(f) ? '' : 'ok'}">${moneyLine(t)}</div>
      <div class="group"><h3>${L('Biggest stacks')}</h3><div class="ranks">${all.slice(0, 5).map(line).join('')}${me > 4 ? `<div class="rank-gap">···</div>${line(all[me], me)}` : ''}</div></div>
      ${t.rivals?.length ? `<div class="group"><h3>${L('Your rivals')}</h3><div class="ranks">${t.rivals.map(name => { const i = all.findIndex(p => p.name === name); return i < 0 ? row('–', name, L('Out')) : row(i + 1, name, fmt(all[i].stack)); }).join('')}</div></div>` : ''}
      <button class="btn primary" data-do="go">${L('Start day {n}', { n: day + 1 })}</button><button class="btn" data-do="lobby">${L('Lobby, keep my seat')}</button>`;
    },
    on
  });
}

/** Final places for the closing screen: the top six, and you. */
export function resultRows(t) {
  const { finals } = t.field, { place } = t.outcome;
  return `<div class="ranks">${finals.slice(0, 6).map(p => row(p.place, p.name, prizeText(t, p.place))).join('')}${place > 6 ? `<div class="rank-gap">···</div>${row(place, null, prizeText(t, place))}` : ''}</div>`;
}
