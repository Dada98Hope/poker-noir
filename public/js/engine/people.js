// The regulars. Every nickname is always the same person. Country, playing style and
// temperament are fixed in data/regulars.js; the finer details follow from the name.
// Who is online and which table they sit at follows from the clock, so the card
// room keeps living while you're away and looks the same on all your devices.

import { paysOf } from './field.js';
import { AVATARS, AVATAR_KEYS } from '../data/avatars.js';
import { HANDLES, PERSONALITIES, ROSTER, TEMPERS } from '../data/players.js';
import { CASH_TIERS, EVENTS } from '../data/tiers.js';
import { lang } from '../i18n.js';
import { weekOf } from '../save.js';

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

/* Hours from UTC, in winter time. */
const UTC = {
  CZ: 1, SK: 1, DE: 1, UK: 0, PL: 1, AT: 1, HU: 1, SE: 1, NL: 1, FR: 1, FI: 2, NO: 1, DK: 1, ES: 1, IT: 1, PT: 0, IE: 0,
  BE: 1, CH: 1, GR: 2, RO: 2, UA: 2, US: -5, CA: -5, BR: -3, AR: -3, MX: -6, AU: 10, JP: 9, KR: 9
};
/** Czechs and Slovaks, who chat in Czech with you when the game is in Czech. */
export const isLocal = name => ['CZ', 'SK'].includes(person(name).country);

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

  // Country, style and temperament are written down in data/regulars.js. The fallback is for unknown names in old saves.
  const { country, style, temper, female } = ROSTER.get(name) || { country: 'UK', style: PERSONALITIES[Math.floor(h('style') * PERSONALITIES.length)].id, temper: 'friendly', female: false };
  const base = PERSONALITIES.find(x => x.id === style), mood = TEMPERS.find(x => x.id === temper);
  const skill = clamp(base.iq + (h('skill') - 0.5) * 0.24, 0.04, 1);

  const trait = {
    ...base, iq: skill,
    tight: around(base.tight, 0.10, 'tight', 0.16, 0.80), agg: around(base.agg, 0.12, 'agg', 0.16, 0.96),
    bluff: around(base.bluff, 0.10, 'bluff', 0.03, 0.60), call: around(base.call, 0.12, 'call', 0.18, 0.92),
    slow: around(base.slow, 0.12, 'slow', 0.03, 0.80), size: around(base.size, 0.18, 'size', 0.30, 1.35),
    tempo: around(base.tempo, 0.24, 'tempo', 0.58, 1.65), tiltSens: clamp(around(base.tiltSens, 0.5, 'tilt', 0.1, 2) * (mood.tilt ?? 1), 0.1, 2.2),
    // What happens when they lose their cool, get bored, or can't afford the pot.
    onTilt: mood.onTilt && h('mood') < 0.6 ? mood.onTilt : weighted([['spew', 4], ['call', 3], ['quit', 2], ['scared', 2]], h('ontilt')),
    patience: clamp(0.25 + base.tight * 0.6 + (h('patience') - 0.5) * 0.5, 0.05, 1),
    nerve: clamp(0.35 + (mood.nerve ?? 0) + base.agg * 0.5 + (h('nerve') - 0.5) * 0.5, 0.05, 1)
  };

  // Good players drift up in stakes, with exceptions both ways.
  const stake = clamp(Math.floor(skill * 2.6 + h('stake') * 1.9 - 0.35), 0, CASH_TIERS.length - 1);
  const age = h('age');
  const voice = {
    // Most people hardly ever type; a few never stop.
    talk: Math.min(1, (mood.talk ?? 0) + (h('talk') < 0.45 ? h('talk2') * 0.18 : h('talk') < 0.85 ? 0.25 + h('talk2') * 0.35 : 0.7 + h('talk2') * 0.3)),
    tone: temper,
    caps: h('caps') < 0.13, dots: h('dots') < 0.2, typo: h('typo') < 0.3 ? 0.10 : 0.02, emoji: h('emoji') < 0.4 ? 0.35 : 0.04,
    laugh: { ES: 'jaja', MX: 'jaja', AR: 'jajaja', BR: 'kkkk', KR: 'kkk', FR: 'mdr', SE: 'haha' }[country] || ['lol', 'haha', 'lmao', 'hehe', 'xd'][Math.floor(h('laugh') * 5)],
    wpm: 26 + h('wpm') * 50
  };

  p = {
    name, country, trait, voice, stake, female,
    avatar: AVATAR_KEYS[Math.floor(h('avatar') * AVATAR_KEYS.length)],
    since: 2017 + Math.floor((1 - age * age) * 9),
    // Local hour they usually sit down. Mostly evenings, some night owls and lunch-breakers.
    hour: weighted([[19.5, 5], [21.5, 5], [23.5, 2], [13, 2], [16, 2], [9, 1]], h('hour')) + h('hour2') * 1.5 - 0.75,
    habit: 0.45 + h('habit') * 0.5, // chance of playing on a given day
    hours: 2.5 + h('length') * 5,
    utc: UTC[country]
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

/** When someone plays on a given local day, in local time. */
function session(p, day) {
  const weekend = [5, 6, 0].includes(new Date(day * DAY).getUTCDay());
  return {
    plays: hash(`plays:${p.name}:${day}`) < p.habit + (weekend ? 0.15 : 0),
    start: day * DAY + (p.hour + (hash(`start:${p.name}:${day}`) - 0.5) * 3) * HOUR,
    len: p.hours * (0.6 + hash(`len:${p.name}:${day}`) * 0.9) * HOUR
  };
}

/** How "in session" someone is right now: above 0 means online, below is hours away from it. */
function presence(p, now) {
  let best = -99;
  const local = now + p.utc * HOUR, today = Math.floor(local / DAY);
  for (const day of [today - 1, today]) {
    const { plays, start, len } = session(p, day);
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
  return Math.round(118 + busy * 92 + drift * 22 + ([5, 6, 0].includes(new Date(now).getUTCDay()) ? 16 : 0));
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
  [['Side Street', 6], ['Corner Booth', 6], ['Neon', 6], ['Night Bus', 6], ['Payphone', 6], ['Last Train', 4], ['Two Stools', 2]],
  [['Blue Hour', 6], ['Back Room', 6], ['Velvet', 6], ['Jukebox', 6], ['Rain Check', 6], ['Matchbook', 4], ['Face to Face', 2]],
  [['Midnight', 6], ['Smoke', 6], ['Alibi', 6], ['Trench Coat', 6], ['Silver Screen', 6], ['Fedora', 4], ['The Duel', 2]],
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
  const here = onlineNow(now).filter(n => person(n).stake === tier);
  // Playing in Czech you see the tables where Czechs and Slovaks gather.
  if (lang() === 'cs') {
    const order = n => hash(`order:${n}:${evening}`) + (isLocal(n) ? 0.35 : 0);
    here.sort((a, b) => order(b) - order(a));
  }
  for (const who of here) {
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
  const locals = lang() === 'cs' && random() < 0.55 ? pool.filter(isLocal) : [];
  const from = locals.length ? locals : pool;
  return from[Math.floor(random() * from.length)];
}

/* ------------------------------------------------------- around the room */

/** Something that just happened at another table; changes every 12 seconds. */
export function roomNews(now = Date.now()) {
  const slot = Math.floor(now / 12e3), h = salt => hash(`news:${salt}:${slot}`);
  const tier = weighted([[0, 3], [1, 4], [2, 3], [3, 2]], h('tier'));
  if (h('kind') < 0.16) {
    const names = onlineNow(now).filter(n => !tableOf(n, now));
    const events = EVENTS.filter(e => e.stake === tier && !e.seats && e.id !== 'wson'), def = events[Math.floor(h('size') * events.length)];
    if (names.length) return { kind: 'tourney', name: names[Math.floor(h('who') * names.length)], event: def.name, amount: paysOf(def)[0] };
  }
  const tables = tablesAt(tier, now).filter(t => t.players.length > 1);
  const t = tables[Math.floor(h('table') * tables.length)];
  if (!t) return null;
  const name = t.players[Math.floor(h('who') * t.players.length)], { sb, bb } = CASH_TIERS[tier];
  if (h('kind') < 0.36) return { kind: 'sit', name, room: t.name };
  const amount = Math.round((bb * (30 + h('size') ** 3 * 260)) / sb) * sb;
  return { kind: 'pot', name, room: t.name, amount };
}

let boardCache = { key: '', rows: [] };

/** Cash results of every regular since Monday, best first: [{name, net}]. Grows as they play. */
export function weekBoard(now = Date.now()) {
  const key = Math.floor(now / 300e3);
  if (boardCache.key === key) return boardCache.rows;
  const from = (weekOf(now) * 7 - 3) * DAY;
  const rows = [];
  for (const name of HANDLES) {
    const p = person(name), local = now + p.utc * HOUR;
    let net = 0, hands = 0;
    for (let day = from / DAY; day <= Math.floor(local / DAY); day++) {
      const { plays, start, len } = session(p, day);
      const played = clamp((local - start) / len, 0, 1);
      if (!plays || !played) continue;
      const n = (len / HOUR) * 60 * played;
      const luck = hash(`luck:${name}:${day}`) + hash(`luck2:${name}:${day}`) + hash(`luck3:${name}:${day}`) - 1.5; // roughly bell-shaped
      hands += n;
      net += (n / 100) * (p.trait.iq - 0.55) * 9 + luck * 2 * 62 * Math.sqrt(n / 100) * Math.sqrt(played);
    }
    const { sb, bb } = CASH_TIERS[p.stake];
    if (hands >= 1) rows.push({ name, net: Math.round((net * bb) / sb) * sb });
  }
  rows.sort((a, b) => b.net - a.net);
  boardCache = { key, rows };
  return rows;
}

/** Someone you get on with asks you over to their table, now and then. `people` is your history with them. */
export function invitation(people, now = Date.now()) {
  const slot = Math.floor(now / (12 * 60e3));
  for (const [name, p] of Object.entries(people)) {
    if (p.hands < 10 || p.vibe < 0 || hash(`invite:${name}:${slot}`) > 0.12) continue;
    const table = ROSTER.has(name) && tableOf(name, now);
    if (table) return { name, table };
  }
  return null;
}
