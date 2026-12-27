import { store } from '../app.js';

export const THEMES = [
  { id: 'noir', name: 'Noir', dots: ['#07080A', '#23262D', '#F7F7F8'] },
  { id: 'realistic', name: 'Casino', dots: ['#09110D', '#1D6E48', '#E6C167'] },
  { id: 'light-pastel', name: 'Light Pastel', dots: ['#F6F2EB', '#BDD6C8', '#E5A4B4'] },
  { id: 'dark-pastel', name: 'Dark Pastel', dots: ['#16141F', '#2B4249', '#D7C4F8'] },
  { id: 'contrast', name: 'High Contrast', dots: ['#000000', '#00F0FF', '#FFE600'] },
  { id: 'retro', name: 'Retro CRT', dots: ['#08120E', '#0E5C45', '#FFCC33'] }
];

/** Multiplier on every pause and animation. */
export const pace = () => ({ 0.7: 1.55, 1: 1.15, 2: 0.52 })[store.cfg.speed];

export function applyPrefs() {
  const root = document.documentElement;
  root.dataset.theme = store.cfg.theme;
  root.dataset.deck = store.cfg.deckStyle;
  root.style.setProperty('--anim-scale', pace());
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
}
