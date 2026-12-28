import { store } from '../app.js';

export const THEMES = [
  { id: 'noir', name: 'Noir', group: 'simple', dots: ['#07080A', '#23262D', '#F7F7F8'] },
  { id: 'realistic', name: 'Casino', dots: ['#09110D', '#1D6E48', '#E6C167'] },
  { id: 'light-pastel', name: 'Light Pastel', light: true, dots: ['#F6F2EB', '#BDD6C8', '#E5A4B4'] },
  { id: 'dark-pastel', name: 'Dark Pastel', dots: ['#16141F', '#2B4249', '#D7C4F8'] },
  { id: 'contrast', name: 'High Contrast', dots: ['#000000', '#00F0FF', '#FFE600'] },
  { id: 'retro', name: 'Retro CRT', dots: ['#08120E', '#0E5C45', '#FFCC33'] },
  { id: 'velvet', name: 'Velvet Room', dots: ['#12060A', '#7A1E33', '#E2B26A'] },
  { id: 'ocean', name: 'Ocean', dots: ['#030E17', '#16759A', '#6FE3E1'] },
  { id: 'neon', name: 'Neon City', dots: ['#0A0318', '#33127A', '#FF4FD8'] },
  { id: 'cabin', name: 'Log Cabin', dots: ['#120B06', '#4C5B35', '#FFB05C'] },
  { id: 'winter', name: 'Winter', light: true, dots: ['#E6EEF6', '#C3DBEE', '#1F5C99'] },
  { id: 'monaco', name: 'Monaco', light: true, dots: ['#F4EEE2', '#F0E3C6', '#14284F'] },
  { id: 'sakura', name: 'Cherry Garden', light: true, dots: ['#FBF0F2', '#C3D6B4', '#A83A62'] },
  { id: 'halloween', name: 'Halloween', group: 'holiday', dots: ['#0E0713', '#321649', '#FF8A24'] },
  { id: 'space', name: 'Deep Space', dots: ['#04050F', '#1A1A48', '#9DB4FF'] },
  { id: 'jungle', name: 'Jungle', dots: ['#04110B', '#104B34', '#C3E86B'] },
  { id: 'saloon', name: 'Wild West', dots: ['#170D07', '#692C20', '#F0A957'] },
  { id: 'royal', name: 'Royal Palace', dots: ['#0D0718', '#3D1C70', '#ECC86E'] },
  { id: 'candy', name: 'Candy Shop', light: true, dots: ['#FFF1F7', '#A9E2D5', '#7A3FB5'] },
  { id: 'aurora', name: 'Northern Lights', dots: ['#03101A', '#0C3D4C', '#7CF5BE'] },
  { id: 'prague', name: 'Old Prague', dots: ['#101215', '#2A4E45', '#FFC468'] },
  { id: 'paper', name: 'Morning Paper', light: true, dots: ['#EFEBE1', '#D3CCB9', '#1C1B19'] },
  { id: 'black', name: 'Pure Black', group: 'simple', dots: ['#000000', '#0B0B0D', '#F2F2F4'] },
  { id: 'graphite', name: 'Graphite', group: 'simple', dots: ['#161719', '#282B30', '#FF9F43'] },
  { id: 'navy', name: 'Midnight Blue', group: 'simple', dots: ['#070B16', '#142140', '#8FB8FF'] },
  { id: 'espresso', name: 'Espresso', group: 'simple', dots: ['#110C09', '#33241B', '#E8C9A0'] },
  { id: 'pine', name: 'Pine', group: 'simple', dots: ['#080E0B', '#182A21', '#A8D5B0'] },
  { id: 'christmas', name: 'Christmas', group: 'holiday', dots: ['#08120D', '#155036', '#F2C14E'] },
  { id: 'newyear', name: "New Year's Eve", group: 'holiday', dots: ['#06060E', '#20214E', '#FFD76A'] },
  { id: 'lunar', name: 'Chinese New Year', group: 'holiday', dots: ['#170305', '#8A1119', '#FFD066'] },
  { id: 'valentine', name: "Valentine's Day", group: 'holiday', dots: ['#17060E', '#75193F', '#FF9DB8'] },
  { id: 'stpatrick', name: "St Patrick's Day", group: 'holiday', dots: ['#05110A', '#17643A', '#FFC94D'] },
  { id: 'easter', name: 'Easter', group: 'holiday', light: true, dots: ['#F7F4E6', '#CFE8C2', '#6F45A6'] },
  { id: 'muertos', name: 'Day of the Dead', group: 'holiday', dots: ['#0F0718', '#43205F', '#FF9A2E'] }
];

/** Multiplier on every pause and animation. */
export const pace = () => ({ 0.3: 3.2, 0.5: 2.2, 0.7: 1.55, 1: 1.15, 2: 0.52 })[store.cfg.speed];
/** The same for things that move. At the slowest speeds the pauses grow, but cards and chips shouldn't crawl. */
export const swing = () => Math.min(pace(), 1.8);

export function applyPrefs() {
  const root = document.documentElement;
  root.dataset.theme = store.cfg.theme;
  root.dataset.tone = THEMES.find(t => t.id === store.cfg.theme).light ? 'light' : 'dark';
  root.dataset.deck = store.cfg.deckStyle;
  root.style.setProperty('--anim-scale', swing());
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
}
