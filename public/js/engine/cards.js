// Cards, shuffling, hand evaluation and equity. No DOM, no game state.

export const SUITS = ['s', 'h', 'd', 'c'];
export const SUIT_SYM = { s: '♠', h: '♥', d: '♦', c: '♣' };
export const RANK_STR = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const RANK_NAME = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
export const RANK_PLURAL = { ...Object.fromEntries(Object.entries(RANK_NAME).map(([r, n]) => [r, `${n}s`])), 6: 'Sixes' };
export const HAND_NAMES = ['High Card', 'One Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush', 'Royal Flush'];

const SUIT_IDX = { s: 0, h: 1, d: 2, c: 3 };
export const makeCard = (r, s) => ({ r, s, id: `${r}${s}` });
export const cardText = c => `${RANK_STR[c.r]}${SUIT_SYM[c.s]}`;

/** Uniform random float in [0, 1) from the platform's crypto RNG. */
export function secureRandom() {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
}

export function fullDeck() {
  const deck = [];
  for (const s of SUITS) for (let r = 2; r <= 14; r++) deck.push(makeCard(r, s));
  return deck;
}

export function shuffledDeck(random = secureRandom) {
  const d = fullDeck();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/** Highest card of a straight inside a rank bitmask (bit r set = rank r present), or 0. */
function straightHigh(mask) {
  if (mask & (1 << 14)) mask |= 2; // ace also plays low
  for (let hi = 14; hi >= 5; hi--) {
    const need = 0b11111 << (hi - 4);
    if ((mask & need) === need) return hi;
  }
  return 0;
}

const encode = (cat, a = 0, b = 0, c = 0, d = 0, e = 0) =>
  ((((cat * 15 + a) * 15 + b) * 15 + c) * 15 + d) * 15 + e;

function encodeTop(cat, mask, n, lead = []) {
  const t = lead.slice();
  for (let r = 14; r >= 2 && t.length < lead.length + n; r--) if (mask & (1 << r)) t.push(r);
  return encode(cat, ...t);
}

/** Score 5–7 cards directly. A higher score wins; equal scores tie. */
export function score(cards) {
  const count = new Uint8Array(15);
  const suitMask = [0, 0, 0, 0];
  const suitCount = [0, 0, 0, 0];
  let mask = 0;
  for (const c of cards) {
    const s = SUIT_IDX[c.s];
    count[c.r]++;
    suitMask[s] |= 1 << c.r;
    suitCount[s]++;
    mask |= 1 << c.r;
  }

  const fs = suitCount.findIndex(n => n >= 5);
  if (fs >= 0) {
    const sf = straightHigh(suitMask[fs]);
    if (sf) return encode(8, sf);
  }

  let quad = 0, trip = 0, pair1 = 0, pair2 = 0;
  for (let r = 14; r >= 2; r--) {
    if (count[r] === 4) quad = quad || r;
    else if (count[r] === 3 && !trip) trip = r;
    else if (count[r] >= 2) { if (!pair1) pair1 = r; else if (!pair2) pair2 = r; }
  }
  const without = (...rs) => rs.reduce((m, r) => m & ~(1 << r), mask);

  if (quad) return encodeTop(7, without(quad), 1, [quad]);
  if (trip && pair1) return encode(6, trip, pair1);
  if (fs >= 0) return encodeTop(5, suitMask[fs], 5);
  const st = straightHigh(mask);
  if (st) return encode(4, st);
  if (trip) return encodeTop(3, without(trip), 2, [trip]);
  if (pair2) return encodeTop(2, without(pair1, pair2), 1, [pair1, pair2]);
  if (pair1) return encodeTop(1, without(pair1), 3, [pair1]);
  return encodeTop(0, mask, 5);
}

function describe(sc) {
  const t = [];
  for (let i = 0, n = sc; i < 6; i++) { t.unshift(n % 15); n = Math.floor(n / 15); }
  const [cat, a, b] = t;
  const dist = cat === 8 && a === 14 ? 9 : cat;
  const label = [
    () => `${RANK_NAME[a]} High`,
    () => `Pair of ${RANK_PLURAL[a]}`,
    () => `Two Pair, ${RANK_PLURAL[a]} & ${RANK_PLURAL[b]}`,
    () => `Three ${RANK_PLURAL[a]}`,
    () => `Straight, ${RANK_NAME[a]} High`,
    () => `Flush, ${RANK_NAME[a]} High`,
    () => `Full House, ${RANK_PLURAL[a]} over ${RANK_PLURAL[b]}`,
    () => `Four ${RANK_PLURAL[a]}`,
    () => `Straight Flush, ${RANK_NAME[a]} High`,
    () => 'Royal Flush'
  ][dist]();
  return { cat, dist, label };
}

/** Best five-card hand from 5–7 cards, with a label and the ids of the cards used. */
export function bestHand(cards) {
  const sc = score(cards);
  let ids = [];
  const n = cards.length;
  for (let m = 0; m < 1 << n && !ids.length; m++) {
    const pick = cards.filter((_, i) => m & (1 << i));
    if (pick.length === 5 && score(pick) === sc) ids = pick.map(c => c.id);
  }
  return { score: sc, ...describe(sc), ids };
}

/** Rank of the best hand so far, 1 (high card) to 10 (royal flush). Works before the flop too. */
export const handRank = (hole, board) =>
  1 + (board.length < 3 ? Number(hole[0].r === hole[1].r) : bestHand([...hole, ...board]).dist);

/**
 * All-in equity (0–100) for each hole-card pair. Exact once the flop is out,
 * sampled before it.
 */
export function equities(holes, board, samples = 1500, random = Math.random) {
  const used = new Set([...board, ...holes.flat()].map(c => c.id));
  const rem = fullDeck().filter(c => !used.has(c.id));
  const wins = holes.map(() => 0);
  let total = 0;
  const tally = b => {
    const sc = holes.map(h => score([...h, ...b]));
    const best = Math.max(...sc);
    const ties = sc.filter(x => x === best).length;
    sc.forEach((x, i) => { if (x === best) wins[i] += 1 / ties; });
    total++;
  };
  const need = 5 - board.length;
  if (need === 0) tally(board);
  else if (need === 1) for (const c of rem) tally([...board, c]);
  else if (need === 2) {
    for (let i = 0; i < rem.length; i++) for (let j = i + 1; j < rem.length; j++) tally([...board, rem[i], rem[j]]);
  } else {
    for (let n = 0; n < samples; n++) {
      for (let k = 0; k < need; k++) {
        const j = k + Math.floor(random() * (rem.length - k));
        [rem[k], rem[j]] = [rem[j], rem[k]];
      }
      tally([...board, ...rem.slice(0, need)]);
    }
  }
  return wins.map(w => Math.round((w / total) * 100));
}
