// Career rules: where you play, what it takes to move up, and what's on this week.
// The numbers live in the save (state.career) and only change through save.js.
//
// The last week is the World Series of Noir: one Main Event a season, and whoever wins it is
// world champion until the next. Three rivals play the same season as you.
//
// A season has ten weeks. Each week you play one tournament or skip it; cash games
// in between don't use up time. The career has its own money, apart from the bankroll.

import { EVENTS } from './data/tiers.js';
import { HANDLES } from './data/players.js';
import { paysOf } from './engine/field.js';
import { hash, person } from './engine/people.js';

export const WEEKS = 10;
export const CAREER_START = 1000;
export const BROKE = 200; // can't even sit down at the smallest table

/** `tier` is the highest cash stake, `stake` what the backer puts in, `need` the way to the next stage. */
export const STAGES = [
  { id: 'back', name: 'Back Room', event: 'owl', tier: 0, stake: 1000, need: { money: 2000, cashes: 1 }, venues: ['Dockside', 'Boiler Room', 'Laundromat', 'Barber Shop', 'Old Garage'] },
  { id: 'club', name: 'City Club', event: 'club', tier: 1, stake: 2000, need: { money: 5000, cashes: 2 }, venues: ['Kings Court', 'River Club', 'Velvet Rope', 'Old Mint', 'Grand Café'] },
  { id: 'national', name: 'National Championship', short: 'National', event: 'national', tier: 1, stake: 4000, need: { money: 12000, cashes: 2 }, venues: ['Praha', 'Brno', 'Ostrava', 'Plzeň', 'Olomouc'] },
  { id: 'tour', name: 'European Tour', event: 'tour', tier: 2, stake: 12000, need: { money: 40000, cashes: 2 }, venues: ['Wien', 'Barcelona', 'Berlin', 'Paris', 'Roma', 'Dublin'] },
  { id: 'high', name: 'High Rollers', event: 'high', tier: 3, stake: 40000, need: { finals: 1 }, venues: ['Monte Carlo', 'London', 'Macau', 'Dubai', 'Las Vegas'] }
];

/** `champ` is the reigning world champion, '' for you. `seat` means you've won entry to the next Main Event. */
export const newCareer = (seed = 1) => ({
  seed, bank: CAREER_START, debt: 0, stage: 0, season: 1, week: 1, cashes: 0, finals: 0, net: 0, pts: 0, poy: 0, ticket: '', seat: false,
  champ: crownOther(seed, 0, []), rivals: pickRivals(seed), trophies: [], results: [], history: [], recap: false
});

/* ------------------------------------------------- champions and rivals */

/** Three good regulars who don't play alike. */
function pickRivals(seed) {
  const out = [], styles = new Set();
  const order = HANDLES.filter(n => person(n).trait.iq > 0.6).map(n => [n, hash(`rival:${seed}:${n}`)]).sort((a, b) => a[1] - b[1]);
  for (const [name] of order) {
    if (styles.has(person(name).trait.id)) continue;
    styles.add(person(name).trait.id);
    out.push({ name, pts: 0, ev: '', place: 0 });
    if (out.length === 3) break;
  }
  return out;
}

/** Who wins the Main Event when you aren't in it. Better players more often, and your rivals are always in the hunt. */
export function crownOther(seed, season, rivals) {
  let best = '', top = -1;
  for (const n of HANDLES) {
    const s = hash(`champ:${seed}:${season}:${n}`) ** (1 / ((0.1 + person(n).trait.iq ** 2) * (rivals.includes(n) ? 25 : 1)));
    if (s > top) [best, top] = [n, s];
  }
  return best;
}

/** Player of the Year points: only for finishing in the money, more for higher places and bigger fields. */
export const pointsFor = (ev, place) => (ev && !ev.seats && place > 0 && place <= paysOf(ev).length ? Math.round(10 * Math.sqrt(ev.field / place)) : 0);

/** The rivals' week. `actual` has their places from the tournament you just played, if they were in it. */
export function rivalsPlay(c, id, actual) {
  const ev = eventById(id);
  for (const r of c.rivals) {
    const known = actual && Object.hasOwn(actual, r.name) ? actual[r.name] : null;
    r.place = known ?? 1 + Math.floor(ev.field * hash(`week:${c.seed}:${c.season}:${c.week}:${r.name}`) ** (1 + person(r.name).trait.iq * 0.5));
    r.ev = id;
    r.pts += pointsFor(ev, r.place);
  }
}

/** The season's race, best first: [{name, pts}], name '' for you. */
export const race = c => [{ name: '', pts: c.pts }, ...c.rivals].sort((a, b) => b.pts - a.pts);

export const eventById = id => EVENTS.find(e => e.id === id);
/** Which stage an event belongs to; satellites belong to none. */
export const stageOf = id => STAGES.findIndex(s => id === s.event || id === `${s.event}-final`);

export const venueOf = (c, stage = c.stage) => { const v = STAGES[stage].venues; return v[(c.season * 3 + c.week) % v.length]; };

/** The tournament this stage plays this week, which is also where your rivals are. */
export const mainEvent = c => STAGES[c.stage].event + (c.week === WEEKS ? '-final' : '');

/** This week's choices: [{event, room, kind: 'crown'|'seat'|'main'|'smaller'|'satellite'|'ticket', cost, locked?}] */
export function thisWeek(c) {
  const last = c.week === WEEKS, id = s => STAGES[s].event + (last ? '-final' : ''), out = [];
  if (last) out.push({ kind: c.seat ? 'seat' : 'crown', event: eventById('wson'), room: 'Las Vegas', locked: !c.seat && !qualified(c), ...(c.seat && { cost: 0 }) });
  if (c.week === WEEKS - 1 && !c.seat) out.push({ kind: 'satellite', event: eventById('sat-wson'), room: 'Las Vegas' });
  if (c.ticket) out.push({ kind: 'ticket', event: eventById(c.ticket), room: venueOf(c, stageOf(c.ticket)), cost: 0 });
  out.push({ kind: 'main', event: eventById(id(c.stage)), room: venueOf(c) });
  const next = STAGES[c.stage + 1];
  if (next && c.week % 3 === 0 && !c.ticket) out.push({ kind: 'satellite', event: eventById(`sat-${next.event}`), room: venueOf(c) });
  if (c.stage) out.push({ kind: 'smaller', event: eventById(id(c.stage - 1)), room: venueOf(c, c.stage - 1) });
  return out.map(o => ({ cost: o.event.buyin, ...o }));
}

/** What's still missing for the next stage: [{kind, have, need, ok}] */
export function goals(c) {
  const have = { money: c.bank, cashes: c.cashes, finals: c.finals, debt: c.debt };
  const out = Object.entries(STAGES[c.stage].need).map(([kind, need]) => ({ kind, have: have[kind], need, ok: have[kind] >= need }));
  if (c.debt) out.push({ kind: 'debt', have: c.debt, need: 0, ok: false });
  return out;
}
export const canMoveUp = c => c.stage < STAGES.length - 1 && goals(c).every(g => g.ok);
/** Proved yourself at the top stage: from now on you may buy into the World Series. */
export const qualified = c => c.stage === STAGES.length - 1 && c.finals >= STAGES[c.stage].need.finals;

/** What the backer takes out of these winnings. */
export const backerCut = (c, winnings) => Math.min(c.debt, Math.floor(Math.max(0, winnings) / 2));
