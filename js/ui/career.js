// The career screen: where you are, what's on this week, and what it takes to move up.
import { store } from '../app.js';
import { BROKE, STAGES, WEEKS, canMoveUp, eventById, goals, qualified, race, thisWeek } from '../career.js';
import { person, portrait } from '../engine/people.js';
import { AVATARS } from '../data/avatars.js';
import { CASH_TIERS } from '../data/tiers.js';
import { paysOf } from '../engine/field.js';
import { L, blinds, cash, esc, flag, fmt, signed, toast, trendClass } from './dom.js';
import { nth } from './field.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { sfx } from './sfx.js';
import { confetti } from './tableView.js';

const fig = (v, l, c = '') => `<div><b class="tabular ${c}">${v}</b><span>${l}</span></div>`;

const goalText = g => ({
  money: () => L('Have {x}', { x: cash(g.need) }),
  cashes: () => L('Win prizes in {n} {n:tournament|tournaments} here', { n: g.need }),
  finals: () => L('Reach the last six here'),
  debt: () => L('Pay your backer back')
})[g.kind]();
const goalHave = g => (g.kind === 'money' ? cash(g.have) : g.kind === 'debt' ? L('{x} to go', { x: cash(g.have) }) : `${Math.min(g.have, g.need)}/${g.need}`);
const goalRow = g => `<div class="goal ${g.ok ? 'ok' : ''}"><span>${g.ok ? '✓ ' : ''}${goalText(g)}</span><b class="tabular">${goalHave(g)}</b>${g.kind === 'debt' ? '' : `<i style="--at:${Math.min(1, g.have / g.need)}"></i>`}</div>`;

const path = stage => `<ol class="path">${STAGES.map((s, i) => `<li class="${i < stage ? 'done' : i === stage ? 'now' : ''}" ${i === stage ? 'aria-current="step"' : ''}><span>${s.short || s.name}</span></li>`).join('')}<li><span>World Series of Noir</span></li></ol>`;

/** The one that matters: once a season, in the last week. */
function crownCard(o, i, c, busy) {
  const poor = !o.locked && o.cost > c.bank;
  return `<button class="choice table-row crown" data-do="play" data-v="${i}" ${busy || o.locked || poor ? 'disabled' : ''}><span class="table-top"><b>♛ ${o.event.name}</b><b class="tabular">${o.kind === 'seat' ? L('Your seat is won') : cash(o.event.buyin)}</b></span><span class="table-sub tabular">${L('{n} players · {x} and the world title to the winner', { n: o.event.field, x: cash(paysOf(o.event)[0]) })}</span>${o.locked ? `<span class="table-pals">${L('By invitation: reach the last six at High Rollers, or win a seat in week {n}', { n: WEEKS - 1 })}</span>` : poor ? `<span class="table-pals">${L("You're invited, but short of the entry")}</span>` : ''}</button>`;
}

const who = name => (name === '' ? L('You') : `${esc(name)} ${flag(person(name).country)}`);
const face = name => `<span class="avatar">${name === '' ? AVATARS.hero : portrait(name)}</span>`;

const raceRows = c => `<div class="ranks">${race(c).map((r, i) => `<div class="rank-row ${r.name === '' ? 'you' : ''}"><b class="tabular">${i + 1}</b>${face(r.name)}<span class="rank-name">${who(r.name)}${r.ev ? `<small class="tabular">${L('Last week {place} of {n}', { place: nth(r.place), n: eventById(r.ev).field })}</small>` : ''}</span><span class="tabular">${fmt(r.pts)}</span></div>`).join('')}</div>`;

function eventCard(o, i, c, busy) {
  const { event: e, room, kind, cost } = o;
  const about = e.seats ? L('{n} players · the last {m} win entry to {event}', { n: e.field, m: e.seats, event: eventById(e.win).name })
    : L('{n} players · {x} to the winner', { n: e.field, x: cash(paysOf(e)[0]) });
  if (e.id === 'wson') return crownCard(o, i, c, busy);
  const note = kind === 'ticket' ? L('Your entry is already won') : kind === 'smaller' ? L("Smaller stage: doesn't count towards moving up") : c.week === WEEKS && kind === 'main' ? L('Season final') : '';
  return `<button class="choice table-row" data-do="play" data-v="${i}" ${busy || cost > c.bank ? 'disabled' : ''}><span class="table-top"><b>${e.name}</b><b class="tabular">${kind === 'ticket' ? L('Free entry') : cash(cost)}</b></span><span class="table-sub tabular">${room} · ${about}</span>${note ? `<span class="table-pals">${note}</span>` : ''}</button>`;
}

const resultText = r => (r.ticket ? L('Entry won') : r.prize ? cash(r.prize) : '');
const resultRow = r => `<div class="split"><span>${eventById(r.ev).name}<small class="tabular">${L('Week {n}', { n: r.week })} · ${r.room} · ${L('{place} of {n}', { place: nth(r.place), n: r.field })}</small></span><b class="tabular">${resultText(r)}</b></div>`;
const seasonRow = h => `<div class="split"><span>${L('Season {n}', { n: h.season })}<small class="tabular">${STAGES[h.stage].name}${h.best ? ` · ${L('best: {place} in {event}', { place: nth(h.best.place), event: eventById(h.best.ev).name })}` : ''}</small></span><b class="tabular ${trendClass(h.net)}">${signed(h.net)}</b></div>`;

/**
 * @param {object} a
 * @param {(o: object) => void} a.start  open a new table
 * @param {() => void} a.cash            choose a cash table with career money
 * @param {() => void} a.resume
 */
export function openCareer(a) {
  const c = store.state.career;
  if (!c) return openIntro(a);
  if (c.recap) return openRecap(a);
  let ending = false;
  openSheet({
    title: L('Career'),
    render() {
      const c = store.state.career, seat = store.loadTable(), busy = !!seat;
      const stage = STAGES[c.stage], broke = !busy && c.bank < BROKE;
      return `<div class="figures">${fig(cash(c.bank), L('Career money'))}${fig(L('{n} of {m}', { n: c.week, m: WEEKS }), L('Week, season {n}', { n: c.season }))}${c.debt ? fig(cash(c.debt), L('Owed to backer')) : fig(signed(c.net), L('This season'), trendClass(c.net))}</div>
      ${path(c.stage)}
      <div class="champ">${face(c.champ)}<span><small>♛ ${L('World champion')}</small><b>${who(c.champ)}</b></span><button class="btn" data-do="trophies">${L('Trophy room')}</button></div>
      ${seat ? `<div class="message">${seat.career ? L('You have a career table waiting. Finish it first.') : L('Finish or leave your current table first')}</div><button class="btn primary" data-do="resume">${L('Resume')}</button>` : ''}
      ${canMoveUp(c) ? `<button class="btn primary" data-do="up" ${busy ? 'disabled' : ''}>${L('Move up to {stage}', { stage: STAGES[c.stage + 1].name })}</button>` : ''}
      ${qualified(c) ? `<div class="message ok">${c.week === WEEKS ? L("You're invited to the World Series of Noir, and it's this week.") : L("You're invited to the World Series of Noir. It's played in week {n}.", { n: WEEKS })}</div>` : `<div class="group"><h3>${c.stage < STAGES.length - 1 ? L('To reach {stage}', { stage: STAGES[c.stage + 1].name }) : L('To reach {stage}', { stage: 'World Series of Noir' })}</h3><div class="goals">${goals(c).map(goalRow).join('')}</div></div>`}
      ${broke ? `<div class="panel"><h3>${L('Out of money')}</h3><p>${L('A backer offers you {x}. They keep half of what you win until you have paid it back.', { x: cash(stage.stake) })}</p><button class="btn primary" data-do="backer">${L('Take the {x}', { x: cash(stage.stake) })}</button></div>` : ''}
      <div class="group"><h3>${L('This week')}</h3><div class="stack">${thisWeek(c).map((o, i) => eventCard(o, i, c, busy)).join('')}
        <button class="choice table-row" data-do="cash" ${busy || c.bank < CASH_TIERS[0].min ? 'disabled' : ''}><span class="table-top"><b>${L('Cash game')}</b></span><span class="table-sub">${L('Blinds up to {x}. Play as long as you like, it takes no time.', { x: blinds(CASH_TIERS[stage.tier].sb, CASH_TIERS[stage.tier].bb) })}</span></button></div></div>
      <button class="btn" data-do="skip" ${busy ? 'disabled' : ''}>${L('Skip this week')}</button>
      <div class="group"><h3>${L('Player of the Year')}</h3>${raceRows(c)}<p class="muted">${L('Points for finishing in the money, more for higher places and bigger tournaments. Your three rivals play along all season.')}</p></div>
      ${c.results.length ? `<div class="group"><h3>${L('This season')}</h3><div class="list">${c.results.slice().reverse().map(resultRow).join('')}</div></div>` : ''}
      ${c.history.length ? `<div class="group"><h3>${L('Past seasons')}</h3><div class="list">${c.history.slice().reverse().map(seasonRow).join('')}</div></div>` : ''}
      ${ending ? `<div class="panel"><p>${L("End this career for good? Your money, stage and seasons are erased. This can't be undone.")}</p><div class="row"><button class="btn" data-do="ask">${L('Keep them')}</button><button class="btn danger" data-do="end">${L('End career')}</button></div></div>`
        : `<button class="btn danger" data-do="ask" ${busy ? 'disabled' : ''}>${L('End career')}</button>`}`;
    },
    on: {
      resume: () => { closeSheet(); a.resume(); },
      up: () => {
        store.dispatch('carUp');
        sfx.bigWin();
        confetti();
        refreshSheet();
        toast(L('Welcome to {stage}', { stage: STAGES[store.state.career.stage].name }));
      },
      backer: () => {
        store.dispatch('carBacker');
        sfx.chip();
        refreshSheet();
      },
      play: v => {
        const o = thisWeek(store.state.career)[v];
        closeSheet();
        a.start({ mode: 'tourney', event: o.event.id, room: o.room, career: true, ticket: o.kind === 'ticket' || o.kind === 'seat' });
      },
      trophies: () => openTrophies(a),
      cash: () => a.cash(),
      skip: () => {
        const c = store.state.career;
        store.dispatch('carSkip', {}, `skip:${c.season}:${c.week}`);
        if (store.state.career.recap) openRecap(a); else refreshSheet();
      },
      ask: () => { ending = !ending; refreshSheet(); },
      end: () => { store.dispatch('carEnd'); closeSheet(); toast(L('Career ended')); }
    }
  });
}

function openIntro(a) {
  openSheet({
    title: L('Career'),
    render: () => `<p>${L('Start in a back room with {x} and work your way up to the World Series of Noir.', { x: cash(1000) })}</p>
      ${path(-1)}
      <div class="list"><div>${L('Career money is separate. Your normal bankroll stays as it is.')}</div>
        <div>${L('A season has {n} weeks. Each week you play one tournament or skip it, and cash games in between take no time.', { n: WEEKS })}</div>
        <div>${L('The last week is the World Series of Noir. Whoever wins it is world champion for a whole season.')}</div>
        <div>${L('Good results and enough money move you up a stage.')}</div>
        <div>${L("There are no free chips. If you go broke, a backer pays and keeps half of your winnings until you're even.")}</div></div>
      <button class="btn primary" data-do="go">${L('Start career')}</button>`,
    on: { go: () => { store.dispatch('carStart', { seed: 1 + Math.floor(Math.random() * 1e9) }); openCareer(a); } }
  });
}

function openRecap(a) {
  const c = store.state.career, h = c.history.at(-1);
  openSheet({
    title: L('Season {n} is over', { n: h.season }), locked: true,
    render: () => `<div class="figures">${fig(signed(h.net), L('Won or lost'), trendClass(h.net))}${fig(h.played, L('Tournaments'))}${fig(h.cashes, L('In the money'))}</div>
      <p>${h.best ? L('Best result: {place} of {n} in {event}.', { place: nth(h.best.place), n: h.best.field, event: eventById(h.best.ev).name }) : L('You sat this season out.')}</p>
      <div class="champ">${face(h.champ)}<span><small>♛ ${L('World champion')}</small><b>${who(h.champ)}</b></span></div>
      ${h.poy === null ? '' : `<div class="champ">${face(h.poy)}<span><small>★ ${L('Player of the Year')}</small><b>${who(h.poy)}</b></span></div>`}
      <button class="btn primary" data-do="go">${L('Start season {n}', { n: c.season })}</button>`,
    on: { go: () => { store.dispatch('carSeen'); openCareer(a); } }
  });
}

function openTrophies(a) {
  openSheet({
    title: L('Trophy room'), locked: true, // the only way out is back to the career, not the main menu
    render() {
      const c = store.state.career, titles = c.trophies.filter(x => x.ev === 'wson');
      const cups = new Map();
      for (const x of c.trophies) if (x.ev !== 'wson') cups.set(x.ev, [...(cups.get(x.ev) || []), x.season]);
      const past = c.history.filter(h => h.champ !== null).slice().reverse();
      return `<div class="figures">${fig(titles.length, L('World titles'))}${fig(c.trophies.length - titles.length, L('Tournaments won'))}${fig(c.poy, L('Player of the Year'))}</div>
      ${titles.map(x => `<div class="bracelet"><i>♛</i><b>${L('World champion')}</b><span>${L('Season {n}', { n: x.season })}</span></div>`).join('')}
      ${cups.size ? `<div class="group"><h3>${L('Trophies')}</h3><div class="cups">${[...cups].map(([ev, seasons]) => `<div><i>🏆${seasons.length > 1 ? `<b class="tabular">×${seasons.length}</b>` : ''}</i><b>${eventById(ev).name}</b><span>${L('Season {n}', { n: seasons.at(-1) })}</span></div>`).join('')}</div></div>` : titles.length ? '' : `<p>${L('Nothing here yet. Win a career tournament and its trophy stays with you for good.')}</p>`}
      ${past.length ? `<div class="group"><h3>${L('World champions')}</h3><div class="ranks">${past.map(h => `<div class="rank-row ${h.champ === '' ? 'you' : ''}"><b class="tabular">${h.season}</b>${face(h.champ)}<span class="rank-name">${who(h.champ)}</span><span></span></div>`).join('')}</div></div>` : ''}
      <button class="btn primary pinned" data-do="back">${L('Back to your career')}</button>`;
    },
    on: { back: () => openCareer(a) }
  });
}

/** You won the Main Event. */
export function openCoronation(t, next) {
  openSheet({
    title: 'World Series of Noir', locked: true,
    render: () => `<div class="crowning"><div class="crown-face"><i>♛</i><span class="avatar">${AVATARS.hero}</span></div><h3>${L('World champion')}</h3><p>${L('You beat {n} of the best players in the world and won {x}.', { n: t.field.total - 1, x: cash(t.outcome.prize) })}</p><p class="muted">${L('The crown is yours until next season, and everyone at the table will see it.')}</p></div>
      <button class="btn primary" data-do="go">${L('Take the crown')}</button>`,
    on: { go: next }
  });
}

/** One line for the main menu. */
export function careerLine() {
  const c = store.state.career;
  return c ? `${c.champ === '' ? '♛ ' : ''}${STAGES[c.stage].name} · ${L('Season {n}', { n: c.season })}, ${L('Week {n}', { n: c.week })} · ${cash(c.bank)}` : L('Start with {x} and work your way up.', { x: cash(1000) });
}
