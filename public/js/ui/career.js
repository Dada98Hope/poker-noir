// The career screen: where you are, what's on this week, and what it takes to move up.
import { store } from '../app.js';
import { BROKE, STAGES, WEEKS, canMoveUp, eventById, goals, qualified, thisWeek } from '../career.js';
import { CASH_TIERS } from '../data/tiers.js';
import { payouts } from '../engine/field.js';
import { L, blinds, cash, signed, toast, trendClass } from './dom.js';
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

function eventCard(o, i, c, busy) {
  const { event: e, room, kind, cost } = o;
  const about = e.seats ? L('{n} players · the last {m} win entry to {event}', { n: e.field, m: e.seats, event: eventById(e.win).name })
    : L('{n} players · {x} to the winner', { n: e.field, x: cash(payouts(e.field, e.buyin)[0]) });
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
      ${seat ? `<div class="message">${seat.career ? L('You have a career table waiting. Finish it first.') : L('Finish or leave your current table first')}</div><button class="btn primary" data-do="resume">${L('Resume')}</button>` : ''}
      ${canMoveUp(c) ? `<button class="btn primary" data-do="up" ${busy ? 'disabled' : ''}>${L('Move up to {stage}', { stage: STAGES[c.stage + 1].name })}</button>` : ''}
      ${qualified(c) ? `<div class="message ok">${L("You're ready for the World Series of Noir. It opens in the next update.")}</div>` : `<div class="group"><h3>${c.stage < STAGES.length - 1 ? L('To reach {stage}', { stage: STAGES[c.stage + 1].name }) : L('To reach {stage}', { stage: 'World Series of Noir' })}</h3><div class="goals">${goals(c).map(goalRow).join('')}</div></div>`}
      ${broke ? `<div class="panel"><h3>${L('Out of money')}</h3><p>${L('A backer offers you {x}. They keep half of what you win until you have paid it back.', { x: cash(stage.stake) })}</p><button class="btn primary" data-do="backer">${L('Take the {x}', { x: cash(stage.stake) })}</button></div>` : ''}
      <div class="group"><h3>${L('This week')}</h3><div class="stack">${thisWeek(c).map((o, i) => eventCard(o, i, c, busy)).join('')}
        <button class="choice table-row" data-do="cash" ${busy || c.bank < CASH_TIERS[0].min ? 'disabled' : ''}><span class="table-top"><b>${L('Cash game')}</b></span><span class="table-sub">${L('Blinds up to {x}. Play as long as you like, it takes no time.', { x: blinds(CASH_TIERS[stage.tier].sb, CASH_TIERS[stage.tier].bb) })}</span></button></div></div>
      <button class="btn" data-do="skip" ${busy ? 'disabled' : ''}>${L('Skip this week')}</button>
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
        a.start({ mode: 'tourney', event: o.event.id, room: o.room, career: true, ticket: o.kind === 'ticket' });
      },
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
        <div>${L('Good results and enough money move you up a stage.')}</div>
        <div>${L("There are no free chips. If you go broke, a backer pays and keeps half of your winnings until you're even.")}</div></div>
      <button class="btn primary" data-do="go">${L('Start career')}</button>`,
    on: { go: () => { store.dispatch('carStart'); openCareer(a); } }
  });
}

function openRecap(a) {
  const c = store.state.career, h = c.history.at(-1);
  openSheet({
    title: L('Season {n} is over', { n: h.season }), locked: true,
    render: () => `<div class="figures">${fig(signed(h.net), L('Won or lost'), trendClass(h.net))}${fig(h.played, L('Tournaments'))}${fig(h.cashes, L('In the money'))}</div>
      <p>${h.best ? L('Best result: {place} of {n} in {event}.', { place: nth(h.best.place), n: h.best.field, event: eventById(h.best.ev).name }) : L('You sat this season out.')}</p>
      <button class="btn primary" data-do="go">${L('Start season {n}', { n: c.season })}</button>`,
    on: { go: () => { store.dispatch('carSeen'); openCareer(a); } }
  });
}

/** One line for the main menu. */
export function careerLine() {
  const c = store.state.career;
  return c ? `${STAGES[c.stage].name} · ${L('Season {n}', { n: c.season })}, ${L('Week {n}', { n: c.week })} · ${cash(c.bank)}` : L('Start with {x} and work your way up.', { x: cash(1000) });
}
