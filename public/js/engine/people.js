// The regulars. Every nickname is always the same person: same country, avatar,
// playing style, temper, way of typing and daily habits, all derived from the name.
// Who is online and which table they sit at follows from the clock, so the card
// room keeps living while you're away and looks the same on all your devices.

import { AVATARS, AVATAR_KEYS } from '../data/avatars.js';
import { HANDLES, PERSONALITIES } from '../data/players.js';
import { CASH_TIERS } from '../data/tiers.js';

const HOUR = 3600e3, DAY = 24 * HOUR;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Stable pseudo-random number in [0,1) for a string. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* Hours from UTC (winter time) and how common each country is in the room. */
const COUNTRY = {
  CZ: [1, 9], SK: [1, 5], DE: [1, 7], UK: [0, 7], PL: [1, 5], AT: [1, 3], HU: [1, 3], SE: [1, 3], NL: [1, 3], FR: [1, 3],
  FI: [2, 3], NO: [1, 2], DK: [1, 2], ES: [1, 3], IT: [1, 3], PT: [0, 2], IE: [0, 2], BE: [1, 1], CH: [1, 1], GR: [2, 1],
  RO: [2, 2], UA: [2, 3], US: [-5, 7], CA: [-5, 4], BR: [-3, 4], AR: [-3, 2], MX: [-6, 2], AU: [10, 2], JP: [9, 2], KR: [9, 1]
};
// Nicknames that give away where someone is from.
const HOME = {
  CZ: /marek|kuba|petr$|honza|lukas_prg|tomas|brno|katka|petra_cz|karel|radim|pivo|prague|bohemia|ostrava|plzen|_cz$/i,
  SK: /patrik|bratislava|_sk$/i, DE: /schnitzel|bavaria|berlin|_de$/i, UK: /_uk$|_ldn$|^london|dave1989|harbor/i,
  AT: /_vie$|_at$|vienna/i, PL: /_pl$|pierogi|krakow/i, SE: /sven|fika|henrik/i, NO: /_no$|fjord|oslo/i, FI: /_fi$|sauna/i,
  DK: /_dk$/i, NL: /_nl$|tulip/i, BE: /_be$/i, FR: /_fr$|croissant|paris/i, IT: /_it$|espresso|matteo/i, ES: /_bcn$|carlos|paella/i,
  PT: /_pt$|lisbon/i, IE: /_ie$|dublin/i, CH: /_ch$|zurich/i, GR: /_gr$/i, HU: /_hu$/i, RO: /_ro$/i, UA: /_ua$|v1ktor/i,
  US: /_nyc$|_tx$|steven|gambler_joe|limpinglarry|hero99/i, CA: /_ca$|maple|poutine/i, BR: /_br$|samba/i, AR: /_ar$/i,
  MX: /_mx$|taco/i, AU: /_au$|outback|kiwi/i, JP: /_jp$|tokyo|ramen/i, KR: /_kr$|seoul/i
};
// Nicknames that match how someone plays.
const NAME_STYLE = [
  [/nit|foldpre/i, 'The Nit'], [/callingstation|snapcall/i, 'Calling Station'], [/herocall/i, 'Hero Caller'],
  [/tiltm|tiltcity/i, 'Tilt Monster'], [/river_?rat|gutshot|flushdraw|twoouter|suckout/i, 'River Rat'],
  [/overbet/i, 'Overbet Bully'], [/minclick/i, 'Min-Clicker'], [/slowroll/i, 'The Trapper'], [/shortstack|allinor|ostrava_allin/i, 'Short-Stack Ninja'],
  [/solver|gto|pio_|node_lock/i, 'GTO Bot-Bro'], [/limp|fishfood|donk/i, 'Loose Passive'], [/tank/i, 'Hollywood Tanker'],
  [/bluffcatcher|float/i, 'Bluff Catcher'], [/multi_tablr/i, 'Snap-Act Grinder'], [/no_mercy|n0_mercy|vandal|samba_shove/i, 'The Maniac'], [/_lag$/i, 'LAG Crusher']
];

const weighted = (entries, r) => {
  let left = r * entries.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of entries) if ((left -= w) <= 0) return v;
  return entries[0][0];
};

const cache = new Map();

/** Everything that never changes about a nickname. */
export function person(name) {
  let p = cache.get(name);
  if (p) return p;
  const h = salt => hash(`${salt}:${name}`);
  const around = (v, range, salt, lo, hi) => clamp(v + (h(salt) - 0.5) * range, lo, hi);

  const country = Object.keys(HOME).find(c => HOME[c].test(name)) || weighted(Object.entries(COUNTRY).map(([c, [, w]]) => [c, w]), h('country'));
  const styleName = NAME_STYLE.find(([re]) => re.test(name))?.[1];
  const base = PERSONALITIES.find(x => x.name === styleName) || PERSONALITIES[Math.floor(h('style') * PERSONALITIES.length)];
  const skill = clamp(base.iq + (h('skill') - 0.5) * 0.24, 0.04, 1);

  const trait = {
    ...base, iq: skill,
    tight: around(base.tight, 0.10, 'tight', 0.16, 0.80), agg: around(base.agg, 0.12, 'agg', 0.16, 0.96),
    bluff: around(base.bluff, 0.10, 'bluff', 0.03, 0.60), call: around(base.call, 0.12, 'call', 0.18, 0.92),
    slow: around(base.slow, 0.12, 'slow', 0.03, 0.80), size: around(base.size, 0.18, 'size', 0.30, 1.35),
    tempo: around(base.tempo, 0.24, 'tempo', 0.58, 1.65), tiltSens: around(base.tiltSens, 0.5, 'tilt', 0.1, 2),
    // What happens when they lose their cool, get bored, or can't afford the pot.
    onTilt: weighted([['spew', 4], ['call', 3], ['quit', 2], ['scared', 2]], h('ontilt')),
    patience: clamp(0.25 + base.tight * 0.6 + (h('patience') - 0.5) * 0.5, 0.05, 1),
    nerve: clamp(0.35 + base.agg * 0.5 + (h('nerve') - 0.5) * 0.5, 0.05, 1)
  };

  // Good players drift up in stakes, with exceptions both ways.
  const stake = clamp(Math.floor(skill * 2.6 + h('stake') * 1.9 - 0.35), 0, CASH_TIERS.length - 1);
  const age = h('age');
  const voice = {
    // Most people hardly ever type; a few never stop.
    talk: h('talk') < 0.45 ? h('talk2') * 0.18 : h('talk') < 0.85 ? 0.25 + h('talk2') * 0.35 : 0.7 + h('talk2') * 0.3,
    tone: weighted([['friendly', 5], ['dry', 4], ['cocky', skill > 0.5 || base.agg > 0.7 ? 3 : 1], ['grumpy', base.tiltSens > 0.7 ? 4 : 1.5]], h('tone')),
    caps: h('caps') < 0.13, dots: h('dots') < 0.2, typo: h('typo') < 0.3 ? 0.10 : 0.02, emoji: h('emoji') < 0.4 ? 0.35 : 0.04,
    laugh: { ES: 'jaja', MX: 'jaja', AR: 'jajaja', BR: 'kkkk', KR: 'kkk', FR: 'mdr', SE: 'haha' }[country] || ['lol', 'haha', 'lmao', 'hehe', 'xd'][Math.floor(h('laugh') * 5)],
    wpm: 26 + h('wpm') * 50
  };

  p = {
    name, country, trait, voice, stake,
    avatar: AVATAR_KEYS[Math.floor(h('avatar') * AVATAR_KEYS.length)],
    since: 2017 + Math.floor((1 - age * age) * 9),
    // Local hour they usually sit down. Mostly evenings, some night owls and lunch-breakers.
    hour: weighted([[19.5, 5], [21.5, 5], [23.5, 2], [13, 2], [16, 2], [9, 1]], h('hour')) + h('hour2') * 1.5 - 0.75,
    habit: 0.45 + h('habit') * 0.5, // chance of playing on a given day
    hours: 2.5 + h('length') * 5,
    utc: COUNTRY[country][0]
  };
  cache.set(name, p);
  return p;
}

const SKIN = ['#E8D5C6', '#D9B99F', '#C99B78', '#A87450', '#7C5238', '#E2C7B2'];
const portraits = new Map();

/** Someone's profile picture: a base drawing with their own colours, so no two regulars look alike. */
export function portrait(name) {
  let svg = portraits.get(name);
  if (svg) return svg;
  const h = salt => hash(`${salt}:${name}`);
  const back = Math.floor(h('hue') * 360), cloth = Math.floor(h('cloth') * 360);
  const skin = SKIN[Math.floor(h('skin') * SKIN.length)];
  svg = AVATARS[person(name).avatar]
    .replace('fill="#16181E"', `fill="hsl(${back} ${18 + Math.floor(h('sat') * 22)}% ${20 + Math.floor(h('light') * 16)}%)"`)
    .replace(/(<path d="M1[1-6] 64[^>]*fill=")#[0-9A-F]{6}/, `$1hsl(${cloth} 26% ${26 + Math.floor(h('cloth2') * 22)}%)`)
    .replace(/(<ellipse [^>]*fill=")#[CD][0-9A-F]{5}/, `$1${skin}`);
  portraits.set(name, svg);
  return svg;
}

/** How "in session" someone is right now: above 0 means online, below is hours away from it. */
function presence(p, now) {
  let best = -99;
  const local = now + p.utc * HOUR;
  for (const day of [Math.floor(local / DAY) - 1, Math.floor(local / DAY)]) {
    const weekend = [5, 6, 0].includes(new Date(day * DAY).getUTCDay());
    const plays = hash(`plays:${p.name}:${day}`) < p.habit + (weekend ? 0.15 : 0);
    const start = day * DAY + (p.hour + (hash(`start:${p.name}:${day}`) - 0.5) * 3) * HOUR;
    const len = p.hours * (0.6 + hash(`len:${p.name}:${day}`) * 0.9) * HOUR;
    const inside = Math.min(local - start, start + len - local) / HOUR;
    best = Math.max(best, plays ? inside : Math.min(inside, 0) - 3);
  }
  return best;
}

export const isOnline = (name, now = Date.now()) => onlineNow(now).includes(name);

/** How many people are on: quiet in the early hours, busiest on European evenings and at weekends. */
function crowd(now) {
  const h = ((now % DAY) / HOUR + 24) % 24;
  const busy = (1 + Math.cos(((h - 20) / 24) * 2 * Math.PI)) / 2;
  const at = now / (15 * 60e3), slot = Math.floor(at);
  const drift = lerp(hash(`crowd:${slot}`), hash(`crowd:${slot + 1}`), at - slot);
  return Math.round(50 + busy * 30 + drift * 12 + ([5, 6, 0].includes(new Date(now).getUTCDay()) ? 6 : 0));
}
const lerp = (a, b, x) => a + (b - a) * x;

let onlineCache = { slot: -1, names: [] };

/** Nicknames online now. Changes gradually; recomputed every two minutes. */
export function onlineNow(now = Date.now()) {
  const slot = Math.floor(now / 120e3);
  if (slot !== onlineCache.slot) {
    const all = HANDLES.map(n => [n, presence(person(n), slot * 120e3)]).sort((a, b) => b[1] - a[1]);
    onlineCache = { slot, names: all.slice(0, crowd(slot * 120e3)).map(([n]) => n) };
  }
  return onlineCache.names;
}

const ROOMS = [
  [['Side Street', 6], ['Corner Booth', 6], ['Neon', 6], ['Last Train', 4], ['Two Stools', 2]],
  [['Blue Hour', 6], ['Back Room', 6], ['Velvet', 6], ['Matchbook', 4], ['Face to Face', 2]],
  [['Midnight', 6], ['Smoke', 6], ['Alibi', 6], ['Fedora', 4], ['The Duel', 2]],
  [['Black Tie', 6], ['Penthouse', 6], ['Long Shadow', 6], ['Inner Circle', 4], ['Final Word', 2]]
];

/**
 * Cash tables open at a stake, each with at least one free seat for you.
 * People keep their table for the whole evening, so a table you saw is still
 * there when you come back.
 */
export function tablesAt(tier, now = Date.now()) {
  const tables = ROOMS[tier].map(([name, size], i) => ({ id: `${tier}:${i}`, no: 1000 + Math.floor(hash(`${name}:${tier}`) * 8999), name, tier, size, players: [] }));
  const evening = Math.floor((now - 9 * HOUR) / DAY);
  for (const who of onlineNow(now).filter(n => person(n).stake === tier)) {
    const start = Math.floor(hash(`seat:${who}:${evening}`) * tables.length);
    for (let k = 0; k < tables.length; k++) {
      const t = tables[(start + k) % tables.length];
      if (t.players.length < t.size - 1) { t.players.push(who); break; }
    }
  }
  for (const t of tables) {
    const loose = t.players.reduce((s, n) => s + 1 - person(n).trait.tight, 0) / Math.max(1, t.players.length);
    const wobble = 0.8 + hash(`${t.id}:${Math.floor(now / 600e3)}`) * 0.4;
    t.loose = loose;
    t.avgPot = Math.round((CASH_TIERS[tier].bb * (6 + loose * 26 + t.players.length) * wobble) / 5) * 5;
  }
  return tables.filter(t => t.players.length);
}

/** The table someone is sitting at, or null. */
export const tableOf = (name, now = Date.now()) =>
  (isOnline(name, now) && tablesAt(person(name).stake, now).find(t => t.players.includes(name))) || null;

/** Someone online to take an empty seat, preferring people who play these stakes. */
export function newcomer(tier, taken, random = Math.random, now = Date.now()) {
  const free = onlineNow(now).filter(n => !taken.has(n));
  const near = free.filter(n => Math.abs(person(n).stake - tier) <= 0);
  const pool = near.length > 2 ? near : free.length ? free : HANDLES.filter(n => !taken.has(n));
  return pool[Math.floor(random() * pool.length)];
}
