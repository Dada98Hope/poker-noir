import { store } from '../app.js';
import { HAND_NAMES } from '../engine/cards.js';
import { topHands } from '../save.js';
import { L, cash, chipCard, dec, esc, fmt, handName, pct, signed, trendClass } from './dom.js';
import { openSheet, refreshSheet } from './sheet.js';

/** Cash and tournament buckets added together. */
export function combined(stats) {
  const { quick: q, tourney: t } = stats;
  const out = {};
  for (const k of Object.keys(q)) if (typeof q[k] === 'number') out[k] = q[k] + t[k];
  const best = q.bestCat >= t.bestCat ? q : t;
  return {
    ...out,
    bigPot: Math.max(q.bigPot, t.bigPot), bestCat: best.bestCat, bestLabel: best.bestLabel,
    dist: q.dist.map((v, i) => v + t.dist[i]),
    trend: stats.allTrend,
    recent: [...q.recent, ...t.recent].sort((a, b) => b.ts - a.ts).slice(0, 25),
    top: topHands([...q.top, ...t.top])
  };
}

export function archetype(d) {
  if (d.hands < 5) return 'Still learning you';
  const vpip = (d.vpip / d.hands) * 100, pfr = (d.pfr / d.hands) * 100;
  const af = d.callActs > 0 ? d.aggActs / d.callActs : d.aggActs;
  if (vpip < 20 && af >= 1.5) return 'Aggressive nit';
  if (vpip < 22) return 'The Rock';
  if (vpip <= 34 && pfr >= 14 && af >= 1.6) return 'TAG Shark';
  if (vpip > 34 && af >= 2) return 'LAG Crusher';
  if (vpip > 42 && af < 1.1) return 'Calling Station';
  if (vpip > 34) return 'Loose Action';
  return 'Balanced Reg';
}

function trendSvg(points) {
  const pts = points.length > 1 ? points : [0, points[0] || 0];
  const W = 340, H = 110, pad = 8;
  const lo = Math.min(0, ...pts), hi = Math.max(0, ...pts), span = hi - lo || 1;
  const x = i => pad + (i / (pts.length - 1)) * (W - pad * 2);
  const y = v => H - pad - ((v - lo) / span) * (H - pad * 2);
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const last = pts.at(-1);
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Profit trend')}: ${signed(last)}">
    <line x1="${pad}" x2="${W - pad}" y1="${y(0)}" y2="${y(0)}" stroke="var(--border-strong)" stroke-dasharray="3 4"/>
    <path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(pts.length - 1)}" cy="${y(last)}" r="4" fill="var(--accent)"/></svg>`;
}

const amount = h => `<b class="tabular ${trendClass(h.net)}">${h.chips ? `${h.net < 0 ? '−' : '+'}${fmt(Math.abs(h.net))}` : h.net ? signed(h.net) : cash(0)}</b>`;

/** Your two cards, then the board. Your cards are faded if you folded; without a board, a few words say what happened. */
const cardsOf = h => `<span class="played${h.folded ? ' folded' : ''}"${h.folded ? ` title="${L('Folded')}"` : ''}><span>${h.hole.map(chipCard).join('')}</span>${h.board.length
  ? `<i></i><span>${h.board.map(chipCard).join('')}</span>` : `<span class="muted">${esc(handName(h.label))}</span>`}</span>`;

const fig = (v, label, cls = '') => `<div><b class="tabular ${cls}">${v}</b><span>${L(label)}</span></div>`;

export function openStats() {
  let filter = 'all';
  openSheet({
    title: L('Your stats'), full: true,
    render() {
      const s = store.stats;
      const d = filter === 'all' ? combined(s) : s[filter];
      const paid = d.hands - d.since, bb100 = paid ? (d.bbWon / paid) * 100 : 0;
      const maxDist = Math.max(1, ...d.dist);
      return `
      <div class="seg">${[['all', 'All'], ['quick', 'Cash'], ['tourney', 'Tournaments']].map(([v, n]) =>
        `<button data-do="filter" data-v="${v}" aria-pressed="${filter === v}">${L(n)}</button>`).join('')}</div>
      <div class="figures big" style="--cols:2">
        ${fig(signed(d.net), 'Net profit', trendClass(d.net))}${fig(fmt(d.hands), 'Hands played')}
        ${fig((bb100 >= 0 ? '+' : '−') + dec(Math.abs(bb100).toFixed(1)), 'Big blinds per 100 hands')}${fig(pct(d.handsWon, d.hands), 'Hands won')}
        ${fig(cash(d.bigPot), 'Biggest pot won')}${fig(esc(handName(d.bestLabel)), 'Best hand')}
      </div>
      <div class="panel"><h3>${L('Profit trend')}<span class="tabular">${L('Last {n} {n:result|results}', { n: Math.max(0, d.trend.length - 1) })}</span></h3>${trendSvg(d.trend)}</div>
      ${filter === 'quick' ? '' : `<div class="panel"><h3>${L('Tournaments')}</h3><div class="figures">
        ${fig(fmt(s.tPlayed), 'Entered')}${fig(fmt(s.tCash), 'In the money')}${fig(fmt(s.tWon), 'Won')}</div></div>`}
      <div class="panel"><h3>${L('Playing style')}<span class="pill">${L(archetype(d))}</span></h3><div class="figures">
        ${fig(pct(d.vpip, d.hands), 'Hands played by choice (VPIP)')}${fig(pct(d.pfr, d.hands), 'Raised preflop (PFR)')}${fig(pct(d.threeBet, d.threeBetOpp), 'Re-raised preflop (3-bet)')}
        ${fig(d.callActs ? dec((d.aggActs / d.callActs).toFixed(1)) : fmt(d.aggActs), 'Bets per call (AF)')}${fig(pct(d.wtsd, d.sawFlop), 'Went to showdown')}${fig(pct(d.wsd, d.wtsd), 'Won at showdown')}
        ${fig(pct(d.cbet, d.cbetOpp), 'Continuation bet')}${fig(pct(d.foldCbet, d.foldCbetOpp), 'Fold to c-bet')}${fig(fmt(d.uncontested), 'Won without showdown')}</div></div>
      <div class="panel"><h3>${L('Hands made')}</h3>${HAND_NAMES.map((n, i) =>
        `<div class="bar" style="--pct:${(d.dist[i] / maxDist) * 100}%"><span>${L(n)}</span><i></i><b class="tabular">${fmt(d.dist[i])}</b></div>`).join('')}</div>
      <div class="panel"><h3>${L('Top 10 hands')}</h3><div class="list">${d.top.length ? d.top.map((h, i) =>
        `<div class="split hands"><span><span class="place"><b class="tabular">${i + 1}.</b> ${esc(handName(h.label))}</span>${cardsOf(h)}</span>${amount(h)}</div>`).join('')
        : `<p class="muted">${L('Your best hands will be kept here. Folded hands don’t count.')}</p>`}</div></div>
      <div class="panel"><h3>${L('Recent hands')}</h3><div class="list">${d.recent.length ? d.recent.map(h =>
        `<div class="split hands">${cardsOf(h)}${amount(h)}</div>`).join('')
        : `<p class="muted">${L('Play a hand and it will show up here.')}</p>`}</div></div>`;
    },
    on: { filter: v => { filter = v; refreshSheet(); } }
  });
}
