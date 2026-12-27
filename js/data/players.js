// Playing styles and temperaments. Who has which is written down in regulars.js.
import { REGULARS } from './regulars.js';

/** Everyone who plays here: nickname → {country, style, temper, female}. */
export const ROSTER = new Map(Object.entries(REGULARS).flatMap(([country, list]) => list.trim().split(/\s+/).map(entry => {
  const [name, style, temper, f] = entry.split(':');
  return [name, { country, style, temper, female: f === 'f' }];
})));
export const HANDLES = [...ROSTER.keys()];

/**
 * 30 playing styles. Numbers run from 0 to 1 or so; iq is how well they read and
 * adapt to people. A quirk is a habit of its own, handled in engine/bot.js.
 */
export const PERSONALITIES = [
  { id: 'nit', name: 'The Nit',           desc: 'Ultra-tight. Only enters pots with premium holdings and hates gambling.',           tight: 0.72, agg: 0.40, bluff: 0.05, call: 0.22, slow: 0.15, size: 0.60, tempo: 1.15, tiltSens: 0.4, iq: 0.55 },
  { id: 'tag', name: 'TAG Shark',         desc: 'Tight-aggressive grinder. Disciplined preflop, relentless pressure postflop.',      tight: 0.56, agg: 0.76, bluff: 0.20, call: 0.36, slow: 0.25, size: 0.72, tempo: 1.00, tiltSens: 0.3, iq: 0.98 },
  { id: 'lag', name: 'LAG Crusher',       desc: 'Loose-aggressive specialist who barrels draws and punishes weakness.',              tight: 0.36, agg: 0.85, bluff: 0.36, call: 0.44, slow: 0.20, size: 0.85, tempo: 0.90, tiltSens: 0.6, iq: 0.90 },
  { id: 'station', name: 'Calling Station',   desc: 'Hates folding any pair or draw. Rarely raises unless holding the nuts.',            tight: 0.28, agg: 0.22, bluff: 0.06, call: 0.88, slow: 0.10, size: 0.50, tempo: 0.95, tiltSens: 0.5, iq: 0.08 },
  { id: 'maniac', name: 'The Maniac',        desc: 'Chaotic hyper-aggressive action player. 3-bets light and overbets rivers.',         tight: 0.20, agg: 0.94, bluff: 0.52, call: 0.52, slow: 0.05, size: 1.15, tempo: 0.72, tiltSens: 1.2, iq: 0.12 },
  { id: 'trapper', name: 'The Trapper',       desc: 'Loves slow-playing monsters and check-raising overconfident bettors.',              tight: 0.52, agg: 0.58, bluff: 0.14, call: 0.48, slow: 0.72, size: 0.75, tempo: 1.25, tiltSens: 0.4, iq: 0.86 },
  { id: 'tilt', name: 'Tilt Monster',      desc: 'Starts solid, but one bad beat sends them into reckless revenge shoves.',           tight: 0.48, agg: 0.66, bluff: 0.24, call: 0.46, slow: 0.15, size: 0.80, tempo: 0.85, tiltSens: 1.8, iq: 0.22 },
  { id: 'rat', name: 'River Rat',         desc: 'Chases gutshots and backdoor flushes far too often, praying for miracles.',         tight: 0.32, agg: 0.42, bluff: 0.18, call: 0.76, slow: 0.15, size: 0.65, tempo: 1.05, tiltSens: 0.7, iq: 0.15 },
  { id: 'gto', name: 'GTO Bot-Bro',       desc: 'Balanced bet sizes and deliberate tanking on tough spots like a solver.',           tight: 0.50, agg: 0.68, bluff: 0.24, call: 0.45, slow: 0.30, size: 0.66, tempo: 1.35, tiltSens: 0.2, iq: 1.00 },
  { id: 'short', name: 'Short-Stack Ninja', desc: 'Patiently waits for push-or-fold spots and jams ruthlessly over limpers.',          tight: 0.60, agg: 0.78, bluff: 0.16, call: 0.30, slow: 0.10, size: 1.05, tempo: 0.88, tiltSens: 0.5, iq: 0.68 },
  { id: 'click', name: 'Min-Clicker',       desc: 'Infuriating small raises and blocker bets that keep pots weirdly priced.',          tight: 0.44, agg: 0.55, bluff: 0.22, call: 0.58, slow: 0.25, size: 0.35, tempo: 1.00, tiltSens: 0.6, iq: 0.48 },
  { id: 'hero', name: 'Hero Caller',       desc: 'Convinced everyone is bluffing. Snaps off big river bets with middle pair.',        tight: 0.42, agg: 0.46, bluff: 0.12, call: 0.84, slow: 0.20, size: 0.60, tempo: 1.20, tiltSens: 0.8, iq: 0.62 },
  { id: 'control', name: 'Pot-Control Pro',   desc: 'Checks back medium strength hands to keep pots small and avoid big mistakes.',      tight: 0.54, agg: 0.48, bluff: 0.12, call: 0.42, slow: 0.45, size: 0.52, tempo: 1.12, tiltSens: 0.3, iq: 0.84 },
  { id: 'catcher', name: 'Bluff Catcher',     desc: 'Calm, observant player who floats flops and picks off multi-street bluffs.',        tight: 0.46, agg: 0.52, bluff: 0.18, call: 0.70, slow: 0.35, size: 0.65, tempo: 1.18, tiltSens: 0.4, iq: 0.94 },
  { id: 'overbet', name: 'Overbet Bully',     desc: 'Uses massive pot and overbet sizings to put opponents in miserable spots.',         tight: 0.45, agg: 0.86, bluff: 0.34, call: 0.35, slow: 0.15, size: 1.25, tempo: 0.92, tiltSens: 0.9, iq: 0.60 },
  { id: 'passive', name: 'Loose Passive',     desc: 'Enters tons of pots by limping and calling, hoping to flop two pair or trips.',     tight: 0.24, agg: 0.26, bluff: 0.08, call: 0.78, slow: 0.20, size: 0.48, tempo: 1.05, tiltSens: 0.6, iq: 0.10 },
  { id: 'snap', name: 'Snap-Act Grinder',  desc: 'Multi-tabling speed demon who makes fast, crisp decisions every street.',           tight: 0.52, agg: 0.70, bluff: 0.22, call: 0.40, slow: 0.18, size: 0.68, tempo: 0.68, tiltSens: 0.4, iq: 0.88 },
  { id: 'tank', name: 'Hollywood Tanker',  desc: 'Takes dramatic pauses even with trivial decisions to throw off opponents.',         tight: 0.48, agg: 0.62, bluff: 0.26, call: 0.50, slow: 0.42, size: 0.74, tempo: 1.48, tiltSens: 0.5, iq: 0.58 },
  { id: 'limper', name: 'Limp-Reraiser', quirk: 'limptrap', desc: 'Limps in with big pairs and waits for someone to raise, then comes over the top.', tight: 0.50, agg: 0.56, bluff: 0.12, call: 0.46, slow: 0.60, size: 0.80, tempo: 1.10, tiltSens: 0.5, iq: 0.55 },
  { id: 'cbet', name: 'C-Bet Machine', quirk: 'cbet', desc: 'Bets every flop after raising, whatever the cards. Often gives up when called.', tight: 0.46, agg: 0.74, bluff: 0.24, call: 0.36, slow: 0.08, size: 0.55, tempo: 0.82, tiltSens: 0.5, iq: 0.56 },
  { id: 'donk', name: 'Donk Bettor', quirk: 'donk', desc: 'Loves to bet straight into whoever raised, with anything from a weak pair to a monster.', tight: 0.34, agg: 0.52, bluff: 0.20, call: 0.60, slow: 0.08, size: 0.45, tempo: 0.95, tiltSens: 0.7, iq: 0.26 },
  { id: 'thief', name: 'Blind Thief', quirk: 'steal', desc: 'Raises almost any two cards from late position. Backs off when you fight back.', tight: 0.52, agg: 0.80, bluff: 0.26, call: 0.30, slow: 0.12, size: 0.58, tempo: 0.86, tiltSens: 0.4, iq: 0.80 },
  { id: 'defender', name: 'Blind Defender', quirk: 'defend', desc: 'Takes every raise on their big blind personally and hardly ever gives it up.', tight: 0.50, agg: 0.58, bluff: 0.20, call: 0.58, slow: 0.25, size: 0.62, tempo: 1.02, tiltSens: 0.7, iq: 0.66 },
  { id: 'aces', name: 'Ace Chaser', quirk: 'aces', desc: 'Never saw an ace they did not like, however small the other card.', tight: 0.46, agg: 0.46, bluff: 0.12, call: 0.66, slow: 0.12, size: 0.62, tempo: 0.94, tiltSens: 0.7, iq: 0.18 },
  { id: 'suited', name: 'Suited Dreamer', quirk: 'suited', desc: 'Plays any two cards of the same suit and stays to the end for the flush.', tight: 0.44, agg: 0.44, bluff: 0.16, call: 0.66, slow: 0.14, size: 0.66, tempo: 1.00, tiltSens: 0.6, iq: 0.20 },
  { id: 'sets', name: 'Set Miner', quirk: 'pairs', desc: 'Calls with every pocket pair, folds when the set does not come, and stacks you when it does.', tight: 0.60, agg: 0.52, bluff: 0.08, call: 0.34, slow: 0.30, size: 0.78, tempo: 1.05, tiltSens: 0.3, iq: 0.70 },
  { id: 'scared', name: 'Scared Money', quirk: 'scared', desc: 'Plays like the rent is on the table. Small bets, and big ones scare them away.', tight: 0.54, agg: 0.34, bluff: 0.06, call: 0.36, slow: 0.10, size: 0.42, tempo: 1.28, tiltSens: 0.8, iq: 0.34 },
  { id: 'checkraise', name: 'Check-Raiser', quirk: 'checkraise', desc: 'Checks good hands and draws, lets you bet, then raises.', tight: 0.48, agg: 0.68, bluff: 0.24, call: 0.44, slow: 0.35, size: 0.80, tempo: 1.12, tiltSens: 0.4, iq: 0.82 },
  { id: 'bomber', name: 'River Bomber', quirk: 'river', desc: 'Quiet on the flop and turn, then fires a huge bet on the river. Not always with a hand.', tight: 0.42, agg: 0.60, bluff: 0.28, call: 0.54, slow: 0.40, size: 0.85, tempo: 1.15, tiltSens: 0.6, iq: 0.52 },
  { id: 'front', name: 'Front-Runner', quirk: 'front', desc: 'Fearless while winning. Goes quiet and careful as soon as they fall behind.', tight: 0.44, agg: 0.64, bluff: 0.22, call: 0.46, slow: 0.15, size: 0.74, tempo: 0.92, tiltSens: 0.8, iq: 0.42 }
];

/**
 * 10 temperaments. They decide how someone chats, and a little of how they cope:
 * tilt multiplies how hard losses hit, nerve is courage in big pots, talk is chattiness.
 */
export const TEMPERS = [
  { id: 'friendly', name: 'Friendly' }, { id: 'dry', name: 'Dry' }, { id: 'cocky', name: 'Cocky' }, { id: 'grumpy', name: 'Grumpy' },
  { id: 'chill', name: 'Chill', tilt: 0.5, nerve: 0.08, onTilt: 'call' },
  { id: 'joker', name: 'Joker', talk: 0.2 },
  { id: 'nervous', name: 'Nervous', tilt: 1.15, nerve: -0.2, onTilt: 'scared' },
  { id: 'superstitious', name: 'Superstitious', tilt: 1.25 },
  { id: 'polite', name: 'Polite', tilt: 0.7 },
  { id: 'dramatic', name: 'Dramatic', tilt: 1.4, talk: 0.2 }
];
