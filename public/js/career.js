// Career rules: where you play, what it takes to move up, and what's on this week.
// The numbers live in the save (state.career) and only change through save.js.
//
// A season has ten weeks. Each week you play one tournament or skip it; cash games
// in between don't use up time. The career has its own money, apart from the bankroll.

import { EVENTS } from './data/tiers.js';

export const WEEKS = 10;
export const CAREER_START = 1000;
export const BROKE = 200; // can't even sit down at the smallest table

/** `tier` is the highest cash stake, `stake` what the backer puts in, `need` the way to the next stage. */
export const STAGES = [
  { id: 'back', name: 'Back Room', event: 'owl', tier: 0, stake: 1000, need: { money: 2000, cashes: 1 }, venues: ['Dockside', 'Boiler Room', 'Laundromat', 'Barber Shop', 'Old Garage'] },
  { id: 'club', name: 'City Club', event: 'club', tier: 1, stake: 2000, need: { money: 5000, cashes: 2 }, venues: ['Kings Court', 'River Club', 'Velvet Rope', 'Old Mint', 'Grand Café'] },
  { id: 'national', name: 'National Championship', short: 'National', event: 'national', tier: 1, stake: 4000, need: { money: 12000, cashes: 2 }, venues: ['Praha', 'Brno', 'Ostrava', 'Plzeň', 'Olomouc'] },
  { id: 'tour', name: 'European Tour', event: 'tour', tier: 2, stake: 12000, need: { money: 40000, cashes: 2 }, venues: ['Wien', 'Barcelona', 'Berlin', 'Paris', 'Roma', 'Dublin'] },
  { id: 'high', name: 'High Rollers', event: 'high', tier: 3, stake: 40000, need: { money: 100000, finals: 1 }, venues: ['Monte Carlo', 'London', 'Macau', 'Dubai', 'Las Vegas'] }
];

export const newCareer = () => ({ bank: CAREER_START, debt: 0, stage: 0, season: 1, week: 1, cashes: 0, finals: 0, net: 0, ticket: '', results: [], history: [], recap: false });

export const eventById = id => EVENTS.find(e => e.id === id);
/** Which stage an event belongs to; satellites belong to none. */
export const stageOf = id => STAGES.findIndex(s => id === s.event || id === `${s.event}-final`);

export const venueOf = (c, stage = c.stage) => { const v = STAGES[stage].venues; return v[(c.season * 3 + c.week) % v.length]; };

/** This week's choices: [{event, room, kind: 'main'|'smaller'|'satellite'|'ticket', cost}] */
export function thisWeek(c) {
  const last = c.week === WEEKS, id = s => STAGES[s].event + (last ? '-final' : ''), out = [];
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
/** Everything done at the top stage: ready for the World Series. */
export const qualified = c => c.stage === STAGES.length - 1 && goals(c).every(g => g.ok);

/** What the backer takes out of these winnings. */
export const backerCut = (c, winnings) => Math.min(c.debt, Math.floor(Math.max(0, winnings) / 2));
