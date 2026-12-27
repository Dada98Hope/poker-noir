// Faces people pull and things they throw. Unlike chat, even quiet players do
// this. It only ever uses what everyone at the table can see.

import { inHand } from './table.js';
import { person } from './people.js';

const FACES = {
  glad: ['😎', '😁', '😏', '🤑'], relief: ['😅', '😮‍💨', '🙏'], hurt: ['😩', '😤', '🤦', '😬'], robbed: ['😱', '🤬', '💀', '😵'],
  watch: ['👀', '😮', '🍿'], hope: ['🤞', '🙏', '😬'], fear: ['😨', '😰', '🫣'], cheer: ['😍', '🔥', '🥳']
};
/* Some temperaments have their own way of showing it. */
const OWN = {
  chill: { glad: ['😌', '✌️'], hurt: ['🤷', '😌'], robbed: ['🤷', '😅'], fear: ['😶'] },
  joker: { glad: ['🤡', '😜', '🕺'], hurt: ['🤡', '🫠'], robbed: ['🪦', '🤡'], watch: ['🍿'] },
  grumpy: { glad: ['😒', '😐'], hurt: ['😒', '🙄'], robbed: ['🤬', '😡'], cheer: ['😐'], watch: ['🙄'] },
  dry: { glad: ['😐', '🧐'], hurt: ['😐', '🫠'], robbed: ['🙃', '😑'], cheer: ['🧐'], fear: ['😐'] },
  cocky: { glad: ['😎', '💪', '🤑'], hurt: ['🙄', '😤'], relief: ['😎'], fear: ['😏'] },
  nervous: { glad: ['😅', '😮‍💨'], hope: ['🫣', '😰'], watch: ['😰'], hurt: ['😖', '😭'] },
  superstitious: { hope: ['🤞', '🍀'], glad: ['🍀', '🧦'], robbed: ['🐈‍⬛', '😱'] },
  polite: { glad: ['🙂', '🙏'], hurt: ['👏', '🙂'], robbed: ['😔', '👏'], watch: ['👏'] },
  dramatic: { glad: ['🥳', '👑', '🎉'], hurt: ['😭', '💔'], robbed: ['😭', '⚰️', '😱'], fear: ['😱'], cheer: ['🥳', '😭'] },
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
  if (!r || r.uncontested || r.pot < t.bb * 18) return out;
  const size = Math.min(1, r.pot / (t.bb * 60)), won = new Set(r.winners.map(w => w.seat));
  for (const p of around(t)) {
    if (!p.hole.length || p.folded) continue;
    const odds = peak.get(p.id);
    if (won.has(p.id)) { if (random() < 0.45 + size * 0.4) out.push(face(p, odds < 35 ? 'relief' : 'glad', random, 300)); }
    else if (odds >= 70) out.push(face(p, 'robbed', random));
    else if (random() < 0.4 + size * 0.4) out.push(face(p, 'hurt', random));
  }
  const crowd = around(t).filter(p => p.folded);
  if (crowd.length && random() < size * 0.7) out.push(face(pick(crowd, random), 'watch', random, 600));
  return out;
}

/** After a big pot between two opponents, the loser or a friend may throw something. */
export function throwing(t, random = Math.random) {
  const r = t.result;
  if (!r || r.uncontested || r.pot < t.bb * 45 || random() > 0.3) return null;
  const win = t.players[r.winners[0].seat];
  const from = pick(around(t).filter(p => p !== win), random);
  if (win.isHero || !from) return null;
  const lost = !from.folded && from.hole.length;
  return { from: from.id, to: win.id, emoji: pick(lost ? ['🍅', '🧦', '🥚', '👏'] : ['👏', '🍺', '🌹', '🔥'], random), delay: 1600 + random() * 1600 };
}
