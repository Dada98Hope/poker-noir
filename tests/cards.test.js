import test from 'node:test';
import assert from 'node:assert/strict';
import { bestHand, equities, fullDeck, HAND_NAMES, handRank, makeCard, score, shuffledDeck } from '../public/js/engine/cards.js';

const cards = str => str.split(' ').map(x => {
  const r = x.slice(0, -1);
  return makeCard({ T: 10, J: 11, Q: 12, K: 13, A: 14 }[r] || Number(r), x.at(-1));
});

test('every 5-card hand lands in the right category (all 2,598,960)', () => {
  const d = fullDeck(), n = Array(9).fill(0);
  for (let a = 0; a < 48; a++) for (let b = a + 1; b < 49; b++) for (let c = b + 1; c < 50; c++)
    for (let e = c + 1; e < 51; e++) for (let f = e + 1; f < 52; f++) n[Math.floor(score([d[a], d[b], d[c], d[e], d[f]]) / 759375)]++;
  assert.deepEqual(n, [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
});

test('7-card score equals the best of its 21 five-card hands', () => {
  for (let i = 0; i < 4000; i++) {
    const c = shuffledDeck().slice(0, 7);
    let best = 0;
    for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) best = Math.max(best, score(c.filter((_, k) => k !== a && k !== b)));
    assert.equal(score(c), best);
    assert.equal(bestHand(c).ids.length, 5);
  }
});

test('ranking details', () => {
  const beats = (a, b) => assert.ok(score(cards(a)) > score(cards(b)), `${a} > ${b}`);
  beats('6s 5d 4c 3h 2s', '5d 4c 3h 2s As');          // wheel is the lowest straight
  beats('As Ad 9c 8h 7s', 'Ah Ac 9d 8s 6s');          // kickers
  beats('3s 3d 3c 2h 2s', 'As Ks Qs Js 9s');          // full house over flush
  assert.equal(score(cards('As Kd Qc Jh Ts 2d 3c')), score(cards('Ad Kc Qh Js Td 2s 3h')));
  assert.equal(score(cards('As Ad Ac Kh Ks Kd 2c')), score(cards('As Ad Ac Kh Ks'))); // two sets of trips
  assert.equal(HAND_NAMES[bestHand(cards('As Ks Qs Js Ts 2d 3c')).dist], 'Royal Flush');
  assert.equal(bestHand(cards('5s 4s 3s 2s As')).label, 'Straight Flush, Five High');
});

test('equities are exact after the flop and sensible before it', () => {
  // On the turn AA vs KK: only the two remaining kings win for KK (2/44).
  assert.deepEqual(equities([cards('As Ad'), cards('Ks Kd')], cards('2c 7h 9s 3d')), [95, 5]);
  const [aa] = equities([cards('As Ad'), cards('Ks Kd')], [], 6000);
  assert.ok(aa > 78 && aa < 86, `AA ${aa}%`);
});

test('the strength bar lights one segment per hand, high card to royal flush', () => {
  const rank = (hole, board = '') => handRank(cards(hole), board ? cards(board) : []);
  assert.deepEqual([rank('9d 8d'), rank('4s 4h')], [1, 2]);
  const boards = [['As 9d', 'Kh 7c 2s'], ['9d 8d', '9s Kc 2h'], ['9d 8d', '9s 8c 2h'], ['9d 9s', '9h Kc 2h'], ['9d 8s', '7h 6c 5h'],
    ['9d 8d', '2d Kd 5d'], ['9d 9s', '9h Kc Kh'], ['9d 9s', '9h 9c Kh'], ['9d 8d', '7d 6d 5d'], ['Ad Kd', 'Qd Jd Td 2s 2h']];
  assert.deepEqual(boards.map(b => rank(...b)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
