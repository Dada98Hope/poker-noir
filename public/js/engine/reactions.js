// Faces people pull and things they throw. Unlike chat, even quiet players do
// this. It only ever uses what everyone at the table can see.

import { bestHand } from './cards.js';
import { handPct } from './bot.js';
import { inHand } from './table.js';
import { person } from './people.js';
import { betKind, boardMood } from './chat.js';

const FACES = {
  glad: ['😎', '😁', '😏', '🤑'], relief: ['😅', '😮‍💨', '🙏'], hurt: ['😩', '😤', '🤦', '😬'], robbed: ['😱', '🤬', '💀', '😵'],
  watch: ['👀', '😮', '🍿'], hope: ['🤞', '🙏', '😬'], fear: ['😨', '😰', '🫣'], cheer: ['😍', '🔥', '🥳'],
  think: ['🤔', '😬', '🧐'], bored: ['🥱', '😴', '😑'], steam: ['😤', '🤬', '😡'], laugh: ['😂', '😄', '🤣'], stunned: ['🤯', '😱', '😮'],
  wave: ['👋', '🙋', '🙂'], pleased: ['😊', '👍', '🤝', '😄'], offended: ['😒', '😠', '🙄', '🤨'], idle: ['🎧', '☕', '🥨', '🍿', '📱', '🥤'], split: ['🤝', '😅', '🙃'], onfire: ['🔥', '😎', '🚀'], doubt: ['🤨', '😳', '🫢'], tense: ['😬', '⏳', '😰']
};
/* Some temperaments have their own way of showing it. */
const OWN = {
  chill: { idle: ['🎧', '🍵', '🧘'], wave: ['✌️'], offended: ['🤷'], glad: ['😌', '✌️'], hurt: ['🤷', '😌'], robbed: ['🤷', '😅'], fear: ['😶'] },
  joker: { idle: ['🎵', '🧃', '🦆'], wave: ['🥳', '🤠'], doubt: ['🤣', '🗑️'], split: ['💔', '🤝'], onfire: ['🕺', '🚀'], glad: ['🤡', '😜', '🕺'], hurt: ['🤡', '🫠'], robbed: ['🪦', '🤡'], watch: ['🍿'] },
  grumpy: { wave: ['😐'], pleased: ['😐', '👍'], doubt: ['🙄', '😡'], split: ['😒'], glad: ['😒', '😐'], hurt: ['😒', '🙄'], robbed: ['🤬', '😡'], cheer: ['😐'], watch: ['🙄'], laugh: ['🙄', '😐'] },
  dry: { glad: ['😐', '🧐'], hurt: ['😐', '🫠'], robbed: ['🙃', '😑'], cheer: ['🧐'], fear: ['😐'], stunned: ['🧐'], laugh: ['😐', '😏'] },
  cocky: { wave: ['😎'], pleased: ['😎', '😏'], offended: ['😏', '🥱'], onfire: ['👑', '💪'], tense: ['😎'], glad: ['😎', '💪', '🤑'], hurt: ['🙄', '😤'], relief: ['😎'], fear: ['😏'] },
  nervous: { tense: ['😰', '😵‍💫'], doubt: ['😳'], pleased: ['😳', '☺️'], offended: ['😢', '😟'], glad: ['😅', '😮‍💨'], hope: ['🫣', '😰'], watch: ['😰'], hurt: ['😖', '😭'] },
  superstitious: { idle: ['🧿', '🍀'], onfire: ['🧿', '🍀'], tense: ['🤞', '🧿'], hope: ['🤞', '🍀'], glad: ['🍀', '🧦'], robbed: ['🐈‍⬛', '😱'] },
  polite: { glad: ['🙂', '🙏'], hurt: ['👏', '🙂'], robbed: ['😔', '👏'], watch: ['👏'] },
  dramatic: { offended: ['💔', '😭'], doubt: ['😱', '🫨'], pleased: ['😍', '🥹'], onfire: ['👑', '🎆'], glad: ['🥳', '👑', '🎉'], hurt: ['😭', '💔'], robbed: ['😭', '⚰️', '😱'], fear: ['😱'], cheer: ['🥳', '😭'] },
  friendly: { hurt: ['😅', '👏'], glad: ['😄', '☺️'], watch: ['😮', '👏'] }
};
const pick = (arr, random) => arr[Math.floor(random() * arr.length)];
const around = t => t.players.filter(p => !p.isHero && !p.gone && !p.busted && !(p.awayFor > 0));

function face(p, mood, random, delay = 0) {
  const own = OWN[person(p.name).voice.tone]?.[mood];
  return { seat: p.id, emoji: pick(own && random() < 0.65 ? own : FACES[mood], random), delay: delay + 250 + random() * 1100 };
}

/** Someone just moved all-in: the others look up. */
export function onAllIn(t, seat, random = Math.random) {
  const others = around(t).filter(p => p.id !== seat && p.folded);
  return others.length && random() < 0.55 ? [face(pick(others, random), 'watch', random)] : [];
}

/** A bet that makes people look up, by someone who isn't all-in. */
export function onBet(t, seat, paid, random = Math.random) {
  const p = betKind(t, seat, paid) && pick(around(t).filter(x => x.id !== seat && x.folded), random);
  return p && random() < 0.4 ? [face(p, random() < 0.5 ? 'watch' : 'doubt', random)] : [];
}

/** Someone sat down: they nod, or someone nods back. */
export function onJoin(t, seat, random = Math.random) {
  const [me, other] = [t.players[seat], pick(around(t).filter(p => p.id !== seat), random)];
  const out = around(t).includes(me) && random() < 0.45 ? [face(me, 'wave', random, 400)] : [];
  if (other && random() < (out.length ? 0.5 : 0.15)) out.push(face(other, 'wave', random, 1700));
  return out;
}

/** Blinds went up, or the bubble is here: the shortest stack feels it most. */
export function onPressure(t, random = Math.random) {
  const p = around(t).sort((a, b) => a.stack - b.stack)[0];
  return p && random() < 0.5 ? [face(p, 'tense', random, 600)] : [];
}

/** In the money, or at the final table. */
export const onCheer = (t, random = Math.random) => around(t).filter(() => random() < 0.45).slice(0, 3).map((p, i) => face(p, 'cheer', random, i * 500));

/** You wrote to them: how it landed, on their face. */
export function onWords(t, seat, mood, random = Math.random) {
  const p = around(t).find(x => x.id === seat);
  return p && mood && random() < 0.5 ? [face(p, mood > 0 ? 'pleased' : 'offended', random, 500)] : [];
}

/** The new cards on the table made someone look twice. */
export function onBoard(t, random = Math.random) {
  const p = boardMood(t.community) === 'wild' && pick(around(t).filter(x => x.folded), random);
  return p && random() < 0.3 ? [face(p, 'watch', random)] : [];
}

/** They've been thinking for a while. */
export const onThink = (t, seat, random = Math.random) => (random() < 0.45 ? [face(t.players[seat], 'think', random, 1500)] : []);

/** Between hands: some are bored, some still angry. */
export function onIdle(t, random = Math.random) {
  const p = pick(around(t), random);
  if (!p) return [];
  if (p.tilt > 65 && random() < 0.3) return [face(p, 'steam', random, 1500)];
  if (p.foldRow >= 10 && random() < 0.2) return [face(p, 'bored', random, 1500)];
  return random() < 0.05 ? [face(p, 'idle', random, 1500)] : [];
}

/** A joker said something: somebody laughs. */
export function onJoke(t, msgs, random = Math.random) {
  const joke = msgs.find(m => person(m.name).voice.tone === 'joker' && !m.gone);
  const p = joke && random() < 0.4 && pick(around(t).filter(x => x.id !== joke.seat), random);
  return p ? [face(p, 'laugh', random, joke.delay + 900)] : [];
}

/** Everyone is all-in and another card fell. `before` and `now` map seats to their chances. */
export function onRunout(t, before, now, random = Math.random) {
  const out = [];
  for (const p of inHand(t)) {
    if (p.isHero || !now.has(p.id)) continue;
    const change = now.get(p.id) - (before.get(p.id) ?? now.get(p.id));
    if (change >= 25 && random() < 0.85) out.push(face(p, 'cheer', random));
    else if (change <= -25 && random() < 0.85) out.push(face(p, now.get(p.id) === 0 ? 'robbed' : 'fear', random));
    else if (!before.size && random() < 0.4) out.push(face(p, 'hope', random));
  }
  return out;
}

/** The pot has been pushed. `peak` is everyone's chances when the money went in. */
export function onResult(t, peak = new Map(), random = Math.random) {
  const r = t.result, out = [];
  if (!r) return out;
  const hot = t.players[r.winners[0].seat];
  if (t.hot?.n >= 3 && t.hot.name === hot.name && around(t).includes(hot) && random() < 0.6) return [face(hot, 'onfire', random, 500)];
  if (r.uncontested || r.pot < t.bb * 8) return out;
  const junk = t.boardCat < bestHand([...hot.hole, ...t.community]).cat && handPct(hot.hole) > 0.72 && pick(around(t).filter(p => p !== hot), random);
  if (junk && random() < 0.6) out.push(face(junk, 'doubt', random, 900));
  if (r.pot < t.bb * 18) return out;
  if (r.winners.length > 1 && r.winners.every(w => w.label === r.winners[0].label)) return r.winners.map(w => t.players[w.seat]).filter(p => around(t).includes(p) && random() < 0.6).map(p => face(p, 'split', random, 400));
  const size = Math.min(1, r.pot / (t.bb * 60)), won = new Set(r.winners.map(w => w.seat));
  for (const p of around(t)) {
    if (!p.hole.length || p.folded || p === junk) continue;
    const odds = peak.get(p.id);
    if (won.has(p.id)) { if (random() < 0.45 + size * 0.4) out.push(face(p, odds < 35 ? 'relief' : 'glad', random, 300)); }
    else if (odds >= 70) out.push(face(p, 'robbed', random));
    else if (random() < 0.4 + size * 0.4) out.push(face(p, 'hurt', random));
  }
  const crowd = around(t).filter(p => p.folded && p !== junk).sort(() => random() - 0.5);
  const top = t.players[r.winners[0].seat], monster = t.community.length === 5 && t.boardCat < 7 && bestHand([...top.hole, ...t.community]).cat >= 7;
  // The bigger the pot, the more heads turn.
  crowd.slice(0, monster || size === 1 ? 3 : 1).forEach((p, i) => { if (monster || random() < size * 0.7) out.push(face(p, monster ? 'stunned' : 'watch', random, 600 + i * 400)); });
  return out;
}

const RUDE = ['🍅', '🧦', '🥚', '💀'];
/** Hit by something nasty? Some throw one back. Returns what, or ''. */
export const throwBack = (emoji, random = Math.random) => (RUDE.includes(emoji) && random() < 0.45 ? pick(['🍅', '🧦', '🥚'], random) : '');

/** After a big pot between two opponents, the loser or a friend may throw something. */
export function throwing(t, random = Math.random) {
  const r = t.result;
  if (!r || r.uncontested || r.pot < t.bb * 45 || random() > 0.3) return null;
  const win = t.players[r.winners[0].seat];
  const from = pick(around(t).filter(p => p !== win), random);
  if (!from) return null;
  const lost = !from.folded && from.hole.length;
  if (win.isHero && lost) return null; // your rival has their own way with you, see needle() in ui/game.js
  return { from: from.id, to: win.id, emoji: pick(lost ? ['🍅', '🧦', '🥚', '👏', '🧻', '🐟'] : ['👏', '🍺', '🌹', '🔥', '🥂', '🍀', '💐'], random), delay: 1600 + random() * 1600 };
}
