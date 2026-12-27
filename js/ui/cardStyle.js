// The sheet for choosing what the cards look like.
import { store } from '../app.js';
import { BACKS, FACES, TINTS } from '../data/decks.js';
import { cardBack, cardFace } from './cardView.js';
import { ICON, L } from './dom.js';
import { openSheet, refreshSheet } from './sheet.js';

const SAMPLE = [{ r: 14, s: 's' }, { r: 13, s: 'h' }, { r: 10, s: 'c' }, { r: 7, s: 'd' }];
const COLOURS = [['2color', '2 colours'], ['mono', 'Mono'], ['4color', '4 colours']];
const nameOf = (list, id) => L(list.find(x => x.id === id).name);

/** The row in Settings that opens the sheet. */
export const cardRow = () => `<button class="card-row" data-do="cards">
  <span class="looks" aria-hidden="true">${cardFace(SAMPLE[0])}${cardFace(SAMPLE[1])}${cardBack()}</span>
  <span><b>${nameOf(FACES, store.cfg.cardFace)}</b><small>${L('Card back')}: ${nameOf(BACKS, store.cfg.cardBack)}</small></span>${ICON.next}</button>`;

/** @param {() => void} onDone back to where the player came from */
export function openCardStyle(onDone) {
  const set = patch => { store.setCfg(patch); refreshSheet(); };
  openSheet({
    title: () => L('Cards'),
    render() {
      const c = store.cfg;
      return `
      <div class="felt-sample" aria-hidden="true">${SAMPLE.map(x => cardFace(x)).join('')}<span class="pair">${cardBack()}${cardBack()}</span></div>
      <div class="group"><h3>${L('Colours')}</h3><div class="seg">${COLOURS.map(([id, name]) =>
        `<button data-do="deck" data-v="${id}" aria-pressed="${c.deckStyle === id}">${L(name)}</button>`).join('')}</div></div>
      <div class="group"><h3>${L('Card face')}</h3><div class="picks" style="--cols:3">${FACES.map(f =>
        `<button class="pick" data-do="face" data-v="${f.id}" aria-pressed="${c.cardFace === f.id}"><span class="looks" aria-hidden="true">${cardFace(SAMPLE[1], '', f.id)}${cardFace(SAMPLE[3], '', f.id)}</span>${L(f.name)}</button>`).join('')}</div></div>
      ${[[L('Card back'), true], [L('Card back, pictures'), false]].map(([title, basic]) => `<div class="group"><h3>${title}</h3><div class="picks backs" style="--cols:4">${BACKS.filter(b => !!b.basic === basic).map(b =>
        `<button class="pick" data-do="back" data-v="${b.id}" aria-pressed="${c.cardBack === b.id}"><span aria-hidden="true">${cardBack('div', b.id)}</span>${L(b.name)}</button>`).join('')}</div></div>${basic ? `<div class="group"><h3>${L('Pattern colour')}: ${nameOf(TINTS, c.backTint)}</h3><div class="tints">${TINTS.map(x =>
        `<button class="${x.id} tint-${x.id}" data-do="tint" data-v="${x.id}" aria-label="${L(x.name)}" aria-pressed="${c.backTint === x.id}"><i></i></button>`).join('')}</div></div>` : ''}`).join('')}
      <button class="btn primary" data-do="done">${L('Done')}</button>`;
    },
    on: {
      deck: v => set({ deckStyle: v }),
      face: v => set({ cardFace: v }),
      back: v => set({ cardBack: v }),
      tint: v => set({ backTint: v }),
      done: onDone
    }
  });
}
