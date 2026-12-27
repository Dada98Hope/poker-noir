import { RANK_STR, SUIT_SYM } from '../engine/cards.js';
export { L, badge as badgeText, blinds, cash, dec, fmt, handName, signed } from '../i18n.js';

export const $ = id => document.getElementById(id);
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ENT[c]);

/** Set innerHTML only when it changed, so untouched elements keep their animations. */
export function setHTML(el, html) {
  if (el._html === html) return false;
  el._html = html;
  el.innerHTML = html;
  return true;
}

/** Country code to flag emoji. */
export const flag = cc => String.fromCodePoint(...[...(cc === 'UK' ? 'GB' : cc)].map(c => 0x1F1A5 + c.charCodeAt(0)));
export const trendClass = n => (n > 0 ? 'up' : n < 0 ? 'down' : '');
export const pct = (a, b) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '–');

export const chipCard = c => `<span class="chip-card s-${esc(c.s)}${c.r === 10 ? ' ten' : ''}">${RANK_STR[c.r]}${SUIT_SYM[c.s]}</span>`;

let toastTimer;
export function toast(msg, ms = 2200) {
  const el = $('toast');
  el.textContent = msg;
  if (!el.showPopover) return; // very old browsers go without
  if (el.matches(':popover-open')) el.hidePopover(); // re-show to land above any sheet opened since
  el.showPopover();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.hidePopover(), ms);
}

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  next: svg('<path d="M9 5l7 7-7 7"/>'),
  sound: svg('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'),
  mute: svg('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>'),
  save: svg('<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>'),
  chat: svg('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'),
  people: svg('<circle cx="9" cy="8" r="3.4"/><path d="M3 20c0-4 2.5-6.5 6-6.5s6 2.5 6 6.5M16 5.2a3.2 3.2 0 010 5.8M18 14.2c2 .9 3 2.9 3 5.8"/>'),
  stats: svg('<path d="M5 20v-8M12 20V4M19 20v-11"/>'),
  settings: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'),
  trophy: svg('<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 14v4M8 20h8"/>'),
  skip: svg('<path d="M5 6l7 6-7 6zM13 6l7 6-7 6z"/>'),
  pause: svg('<path d="M9 6v12M15 6v12"/>'),
  play: svg('<path d="M8 5l11 7-11 7z"/>')
};
