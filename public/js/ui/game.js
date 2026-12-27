// Runs the table on screen: asks the engine what's next, waits for you or the
// bots, plays the sounds and animations, and books results into the save.
import { store } from '../app.js';
import { CASH_TIERS, TOURNEY_TIERS } from '../data/tiers.js';
import { cardText, equities } from '../engine/cards.js';
import { portrait } from '../engine/people.js';
import { decide, getAdaptiveRead, thinkTime } from '../engine/bot.js';
import { afterHand as handTalk, answer as reply, comings, greetings, impatient, onMove, smallTalk } from '../engine/chat.js';
import {
  abandonRecord, act, createTable, dealStreet, inHand, isCash, legal, pushLog, rabbitHunt, settle, startHand, switchTable, tierOf, upgradeTable
} from '../engine/table.js';
import { $, ICON, cash, chipCard, esc, flag, fmt, pct, setHTML, signed, toast, trendClass } from './dom.js';
import { closeSheet, isSheetOpen, openSheet, refreshSheet } from './sheet.js';
import { sfx } from './sfx.js';
import { applyPrefs, pace } from './prefs.js';
import { openSettings } from './settings.js';
import { combined, openStats } from './stats.js';
import { TAGS, chips, flyChips, mountSeats, renderHeroAvatar, renderSeats, renderTable, tossEmoji } from './tableView.js';

const CLOCK = 20, BANK = 15;

let t = null;            // the table (engine state)
let run = 0;             // bumped to cancel whatever the loop is doing
let skip = null;         // resolves the current pause early
let answer = null;       // resolves with the player's action on their turn
let armed = null;        // 'fold' | 'call' chosen ahead of time
let clockTimer = null;
let autoTimer = null;
let auto = null;         // { left, held } countdown to the next hand
let raiseTo = 0;
let unread = 0;           // chat messages since the panel was last open
let exit = () => {};     // back to lobby
let ui;

const freshUi = () => ({ eq: new Map(), peak: new Map(), says: new Map(), think: null, dealing: false, flipFrom: 9, clock: null });
const hero = () => t.players[0];
const pick = a => a[Math.floor(Math.random() * a.length)];
const paused = () => isSheetOpen() || document.hidden;

/* ------------------------------------------------------------- lifecycle */

export function initGame({ onExit }) {
  exit = onExit;
  $('btn-menu').innerHTML = ICON.menu;
  $('btn-chat').innerHTML = ICON.chat;
  $('raise-close').innerHTML = ICON.close;

  $('btn-menu').onclick = openMenu;
  $('btn-speed').onclick = () => store.setCfg({ speed: { 1: 2, 2: 0.7, 0.7: 1 }[store.cfg.speed] });
  $('btn-sound').onclick = () => store.setCfg({ sound: !store.cfg.sound });
  $('btn-chat').onclick = () => {
    closeRaise();
    $('chat-tray').hidden = !$('chat-tray').hidden;
    unread = 0;
    drawChat();
  };
  $('btn-timebank').onclick = useTimebank;
  $('hero-seat').onclick = () => store.setCfg({ showBB: !store.cfg.showBB });
  $('board').onclick = e => { if (e.target.closest('button')) hunt(); };
  $('seats').onclick = e => {
    const seat = e.target.closest('button') && e.target.closest('[data-seat]');
    if (seat && !t.players[seat.dataset.seat].gone) openOpponent(Number(seat.dataset.seat));
  };
  $('dock').onclick = e => {
    const b = e.target.closest('[data-do]');
    if (b) DOCK[b.dataset.do]?.();
  };

  $('chat-quick').innerHTML = ['gl', 'nh', 'gg'].map(s => `<button class="btn" data-say="${s}">${s}</button>`).join('')
    + ['👏', '😂', '💀'].map(s => `<button class="btn emoji" data-say="${s}">${s}</button>`).join('');
  $('chat-form').onsubmit = e => {
    e.preventDefault();
    const text = $('chat-text').value.trim();
    $('chat-text').value = '';
    if (text) say(text);
  };
  $('chat-tray').onclick = e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); };

  setHTML($('raise-presets'), [['min', 'Min'], [0.33, '⅓'], [0.5, '½'], [0.75, '¾'], [1, 'Pot'], ['max', 'All-in']].map(([v, n]) =>
    `<button class="btn" data-v="${v}">${n}</button>`).join(''));
  $('raise-presets').onclick = e => { const b = e.target.closest('[data-v]'); if (b) preset(b.dataset.v); };
  $('raise-slider').oninput = e => setRaise(fromSlider(e.target.value));
  $('raise-minus').onclick = () => setRaise(raiseTo - step());
  $('raise-plus').onclick = () => setRaise(raiseTo + step());
  $('raise-close').onclick = closeRaise;

  // Settings can change mid-hand.
  store.subscribe(() => { if (t && !$('table').hidden) { drawChrome(); draw(); } });
}

/** Put a table on screen and carry on from wherever it was saved. */
export function openTable(table) {
  t = upgradeTable(table);
  Object.assign(hero(), { name: store.playerName, country: store.cfg.heroCountry });
  ui = freshUi();
  armed = null;
  unread = 0;
  $('lobby').hidden = true;
  $('table').hidden = false;
  mountSeats(t);
  $('feed')._html = null;
  drawChrome();
  drawChat();
  if (t.runout && t.phase !== 'idle') updateEquity();
  navigator.storage?.persist?.().catch(() => {});
  loop();
}

/** What regulars remember of you: hands played together, and how you tend to play. */
function reputation() {
  const known = Object.fromEntries(Object.entries(store.state.people).map(([name, p]) => [name, p.hands]));
  const { hands, vpip, pfr, aggActs, callActs } = combined(store.stats);
  return { known, history: { hands, vpip, pfr, aggActs, callActs } };
}

export function newTable({ mode, tier, size, stack, lineup, room, tableNo }) {
  const table = createTable({
    mode, tier, size, stack, lineup, room, tableNo, ...reputation(),
    hero: { name: store.playerName, country: store.cfg.heroCountry }
  });
  if (mode === 'quick') store.dispatch('bank', { d: -stack }, `buy:${table.id}:0`);
  else store.dispatch('entry', { cost: TOURNEY_TIERS[tier].buyin }, `entry:${table.id}`);
  store.saveTable(table);
  sfx.join();
  openTable(table);
  deliver(greetings(t, store.state.people));
}

function stop() {
  run++;
  skip = answer = null;
  stopClock();
  stopAuto();
  closeRaise();
  $('chat-tray').hidden = true;
}

/** Leave the screen but keep the seat; the saved table resumes from the lobby. */
function toLobby() {
  stop();
  closeSheet();
  $('table').hidden = true;
  $('lobby').hidden = false;
  t = null;
  exit();
}

/** Close out a table for good: chips go back to the bankroll, or are forfeited in a tournament. */
export function leaveTable(table) {
  const stack = table.players[0].stack;
  const rec = abandonRecord(table);
  if (isCash(table)) {
    if (rec) bookHand(table, rec);
    if (stack > 0) store.dispatch('bank', { d: stack }, `out:${table.id}`);
  } else if (!table.outcome) {
    const inPot = table.phase === 'idle' ? 0 : table.players[0].totalBet;
    store.dispatch('adjust', { m: table.mode, d: -(stack + inPot) }, `quit:${table.id}`);
  }
  store.clearTable();
  if (t) toLobby(); else exit();
  if (isCash(table)) toast(`${cash(stack)} back in your bankroll`);
}

const bookHand = (table, rec) => store.dispatch('hand', { m: table.mode, rec }, `hand:${table.id}:${table.handNum}`);

/* ------------------------------------------------------------- main loop */

function wait(ms, id) {
  return new Promise(resolve => {
    const done = () => {
      clearTimeout(timer);
      if (skip === done) skip = null;
      resolve(id === run);
    };
    const timer = setTimeout(done, ms * pace());
    skip = done;
  });
}

async function loop() {
  const id = ++run;
  while (id === run) {
    if (t.phase === 'act') {
      const p = t.players[t.turn];
      const action = p.isHero ? await heroTurn(id) : await botTurn(p, id);
      if (id !== run) return;
      ui.think = null;
      show(act(t, action));
      if (!p.isHero) deliver(onMove(t, p.id, action));
      store.saveTable(t);
      draw();
      if (t.runout && !ui.eq.size && t.phase !== 'showdown') {
        updateEquity();
        feed('All in');
        sfx.allin();
        draw();
        if (!await wait(1300, id)) return;
      } else if (!await wait(p.isHero ? 380 : 620, id)) return;
    } else if (t.phase === 'deal') {
      ui.flipFrom = dealStreet(t);
      store.saveTable(t);
      if (t.runout) updateEquity();
      feed('');
      sfx.deal();
      draw();
      ui.flipFrom = 9;
      if (!await wait(t.runout ? 1700 : 760, id)) return;
    } else if (t.phase === 'showdown') {
      finishHand();
      return;
    } else if (t.result || t.outcome) {
      drawResult();
      afterHand(id);
      return;
    } else {
      if (!deal()) return;
      if (!await wait(620, id)) return;
    }
  }
}

const NEWS = {
  join: n => `${n} sat down`, leave: n => `${n} left the table`, rebuy: n => `${n} bought back in`,
  away: n => `${n} is away`, back: n => `${n} is back`
};

function deal() {
  if (t.topUp) {
    t.topUp = false;
    topUp();
  }
  const info = startHand(t);
  store.saveTable(t);
  ui = freshUi();
  armed = null;
  $('feed')._html = null;
  if (!info) {
    feed(hero().sittingOut ? "You're sitting out" : 'Waiting for players');
    draw();
    return false;
  }
  ui.dealing = true;
  sfx.deal();
  draw();
  ui.dealing = false;
  if (info.levelUp) toast(`Blinds up: ${t.sb}/${t.bb}`);
  if (info.events.length) {
    if (store.cfg.showTicker) feed(esc(NEWS[info.events.at(-1).kind](info.events.at(-1).name)));
    deliver(comings(t, info.events, store.state.people));
  }
  return true;
}

/** Sounds and flying chips for an action the engine just applied. */
function show(ev) {
  if (ev.type === 'fold') sfx.fold();
  else if (ev.type === 'check') sfx.check();
  else {
    if (ev.allIn) sfx.allin(); else sfx.chip();
    flyChips(ev.seat, ev.allIn ? 5 : ev.type === 'raise' ? 3 : 2);
  }
}

function updateEquity() {
  const live = inHand(t);
  const eq = equities(live.map(p => p.hole), t.community);
  ui.eq = new Map(live.map((p, i) => [p.id, eq[i]]));
  if (!ui.peak.size) ui.peak = ui.eq; // the odds when the money went in
}

function finishHand() {
  const res = settle(t, { autoMuck: store.cfg.autoMuck });
  ui.eq = new Map();
  if (res.record) bookHand(t, { ...res.record, rival: res.rival });
  if (t.outcome?.won) store.dispatch('prize', { amount: t.outcome.prize }, `prize:${t.id}`);
  // A finished tournament has nothing to come back to.
  if (t.outcome) store.clearTable(); else store.saveTable(t);
  if (res.winners.some(w => w.seat === 0)) sfx.win(); else sfx.chip();
  drawResult();
  for (const w of res.winners) flyChips(w.seat, 4, true);
  const talk = handTalk(t, ui.peak);
  deliver(talk.length ? talk : smallTalk(t));
  if (res.record) needle(res);
  afterHand(run);
}

function drawResult() {
  const r = t.result;
  if (r) {
    const [w] = r.winners;
    const name = seat => (seat === 0 ? 'You' : esc(t.players[seat].name));
    const line = r.winners.length === 1
      ? `${name(w.seat)} ${w.seat === 0 ? 'win' : 'wins'} ${chips(t, w.amount)}`
      : r.winners.map(x => `${name(x.seat)} ${chips(t, x.amount)}`).join(', ');
    feed(`${line}${r.label ? `<span class="sub">${esc(r.label)}</span>` : ''}${r.mucked ? '<span class="muted">You mucked</span>' : ''}`, true);
  }
  draw();
}

/** Between hands: tournament over, rebuy, or count down to the next deal. */
async function afterHand(id) {
  if (t.outcome) {
    if (await wait(1300, id)) openFinish();
  } else if (hero().stack <= 0) {
    if (await wait(1100, id)) openRebuy();
  } else if (store.cfg.autoDeal && !t.sitOutNext) startAuto();
}

function nextHand() {
  if (!t || t.phase !== 'idle' || t.outcome) return;
  if (hero().stack <= 0) return openRebuy();
  stopAuto();
  t.result = null;
  loop();
}

function startAuto() {
  stopAuto();
  auto = { left: store.cfg.speed === 2 ? 5 : 9, held: false };
  drawDock();
  autoTimer = setInterval(() => {
    if (auto.held || paused()) return;
    if (--auto.left <= 0) nextHand(); else drawDock();
  }, 1000);
}

function stopAuto() {
  clearInterval(autoTimer);
  auto = autoTimer = null;
}

/* ------------------------------------------------------------- your turn */

async function heroTurn(id) {
  const { toCall } = legal(t, 0);
  if (armed) {
    const type = armed === 'call' ? 'call' : toCall ? 'fold' : 'check';
    armed = null;
    draw();
    await wait(240, id);
    return { type };
  }
  feed('');
  sfx.turn();
  navigator.vibrate?.(25);
  startClock();
  draw();
  const action = await new Promise(resolve => { answer = resolve; });
  stopClock();
  closeRaise();
  return action;
}

function choose(action) {
  const done = answer;
  answer = null;
  done?.(action);
}

function startClock() {
  if (!store.cfg.shotClock) return;
  ui.clock = { sec: CLOCK, total: CLOCK, banked: false };
  clockTimer = setInterval(() => {
    if (!store.cfg.shotClock) { stopClock(); return draw(); }
    if (paused()) return;
    const c = ui.clock;
    if (--c.sec <= 0) {
      const { toCall } = legal(t, 0);
      toast(toCall ? 'Out of time: folded' : 'Out of time: checked');
      return choose({ type: toCall ? 'fold' : 'check' });
    }
    if (c.sec <= 5) sfx.tick();
    if (c.sec === 9) deliver(impatient(t));
    renderHeroAvatar(t, ui);
    drawTimebank();
  }, 1000);
}

function stopClock() {
  clearInterval(clockTimer);
  clockTimer = null;
  if (ui) ui.clock = null;
  $('btn-timebank').hidden = true;
}

function useTimebank() {
  const c = ui.clock;
  if (!c || c.banked || t.timebank <= 0) return;
  t.timebank--;
  store.saveTable(t);
  Object.assign(c, { sec: c.sec + BANK, banked: true });
  c.total = Math.max(c.total, c.sec);
  renderHeroAvatar(t, ui);
  drawTimebank();
}

function drawTimebank() {
  const c = ui.clock;
  $('btn-timebank').hidden = !c || c.banked || t.timebank <= 0;
  $('btn-timebank').textContent = `+${BANK}s (${t.timebank})`;
}

/* -------------------------------------------------------------- bet sizing */

const step = () => t.sb;
const fromSlider = v => {
  // Exponential scale: small bets are easy to hit, all-in is still at the end.
  const { minTo, maxTo } = legal(t, 0);
  const x = v / 1000;
  return x >= 1 ? maxTo : Math.round((minTo * (maxTo / minTo) ** x) / step()) * step();
};

function setRaise(v, moveSlider = false) {
  const { minTo, maxTo } = legal(t, 0);
  raiseTo = Math.max(minTo, Math.min(maxTo, Math.round(v)));
  if (moveSlider || document.activeElement !== $('raise-slider')) {
    $('raise-slider').value = maxTo > minTo ? (Math.log(raiseTo / minTo) / Math.log(maxTo / minTo)) * 1000 : 1000;
  }
  $('raise-value').textContent = chips(t, raiseTo);
  drawDock();
}

function preset(v) {
  const { toCall, minTo, maxTo } = legal(t, 0);
  sfx.tick();
  if (v === 'min') setRaise(minTo, true);
  else if (v === 'max') setRaise(maxTo, true);
  // A pot-sized raise counts the call first.
  else setRaise(t.currentBet + Math.round(((t.pot + toCall) * Number(v)) / step()) * step(), true);
}

function raisePressed() {
  if (!$('raise-tray').hidden) return choose({ type: 'raise', to: raiseTo });
  const { minTo, maxTo } = legal(t, 0);
  if (minTo >= maxTo) return choose({ type: 'raise', to: maxTo }); // only an all-in is possible
  $('chat-tray').hidden = true;
  setHTML($('raise-hand'), hero().hole.map(chipCard).join('')); // the tray covers your cards
  $('raise-tray').hidden = false;
  setRaise(t.currentBet === 0 ? t.pot * 0.66 : minTo, true);
}

function closeRaise() {
  if ($('raise-tray').hidden) return;
  $('raise-tray').hidden = true;
  if (t) drawDock();
}

/* -------------------------------------------------------------- opponents */

async function botTurn(p, id) {
  const move = decide(t, p.id);
  const ms = thinkTime(t, p, move);
  const quick = Math.min(ms, 3400);
  ui.think = { ms: quick * pace(), bank: false };
  draw();
  if (!await wait(quick, id)) return null;
  if (ms > quick) {
    ui.think = { ms: (ms - quick) * pace(), bank: true };
    draw();
    if (!await wait(ms - quick, id)) return null;
  }
  return move;
}

/* ---------------------------------------------------------------- chat */

function botSay(seat, text) {
  const says = ui.says, table = t;
  says.set(seat, text);
  renderSeats(t, ui);
  setTimeout(() => {
    if (says.get(seat) === text) says.delete(seat);
    if (t === table && ui.says === says) renderSeats(t, ui);
  }, 2800);
}

/** Post messages as their authors finish typing them. */
function deliver(msgs) {
  if (!store.cfg.chatEnabled) return;
  const table = t;
  for (const m of msgs) {
    setTimeout(() => {
      if (t !== table || (!m.gone && t.players[m.seat].name !== m.name)) return;
      botSay(m.seat, m.text);
      post(m.name, m.text);
    }, m.delay);
  }
}

function post(name, text, you = false) {
  t.chat.push(you ? { name, text, you } : { name, text });
  t.chat = t.chat.slice(-60);
  if (!you && $('chat-tray').hidden) unread++;
  drawChat();
}

function drawChat() {
  const dot = $('chat-dot');
  dot.hidden = !unread || !store.cfg.chatEnabled;
  dot.textContent = Math.min(9, unread);
  if ($('chat-tray').hidden) return;
  const log = $('chat-log');
  setHTML(log, t.chat.map(m => `<p class="${m.you ? 'you' : ''}"><b>${esc(m.name)}</b> ${esc(m.text)}</p>`).join('') || '<p class="muted">Quiet so far. Say hi.</p>');
  log.scrollTop = log.scrollHeight;
}

/** Say something, to the table or to one seat. How it lands affects their mood and what they think of you. */
function say(text, to = -1) {
  post(hero().name, text, true);
  const r = reply(t, text, Math.random, to);
  if (r.mood) {
    const p = t.players[r.target];
    p.tilt = Math.max(0, Math.min(100, p.tilt + (r.mood < 0 ? 9 * p.trait.tiltSens : -4)));
    store.dispatch('vibe', { name: p.name, d: r.mood });
  }
  store.saveTable(t);
  deliver(r.replies);
}

/** After a big pot with you, a livelier opponent may throw something at you. */
function needle(res) {
  const p = t.players.find(x => x.name === res.rival?.name);
  if (!p || !store.cfg.chatEnabled || Math.abs(res.rival.d) < t.bb * 35 || Math.random() > 0.22) return;
  const table = t;
  const won = res.rival.d < 0; // they took your chips
  setTimeout(() => { if (t === table) tossEmoji(p.id, 0, pick(won ? ['😎', '🍀', '💸'] : ['👏', '🍅', '🤬'])); }, 1800 + Math.random() * 1500);
}

const THROWS = ['👏', '🔥', '☕', '💀'];

function openOpponent(seat) {
  const name = t.players[seat].name;
  const bot = () => t.players[seat];
  const saved = () => store.state.notes[name] || { tag: '', note: '' };
  openSheet({
    title: name,
    render() {
      const b = bot();
      if (b.name !== name) return `<p>${esc(name)} has left the table.</p>`;
      const us = store.state.people[name];
      const mood = b.tilt >= 55 ? 'On tilt 🔥' : b.confidence >= 70 ? 'Confident' : b.confidence <= 30 ? 'Cautious' : 'Composed';
      const pl = b.stack + (t.phase === 'idle' ? 0 : b.totalBet) - b.startStack;
      const f = (v, l, c = '') => `<div><b class="tabular ${c}">${v}</b><span>${l}</span></div>`;
      return `
      <div class="person"><span class="avatar">${portrait(b.name)}</span><div><b>${mood}, <span class="tabular ${trendClass(pl)}">${isCash(t) ? signed(pl) : `${pl < 0 ? '−' : '+'}${fmt(Math.abs(pl))}`}</span> this session</b><span class="muted">${flag(b.country)} Playing since ${b.estYear}</span></div></div>
      ${us?.hands ? `<div class="panel together"><span>${fmt(us.hands)} ${us.hands === 1 ? 'hand' : 'hands'} together${us.vibe >= 3 ? ', likes you' : us.vibe <= -3 ? ", doesn't like you" : ''}</span><b class="tabular ${trendClass(us.net)}">${signed(us.net)}</b></div>` : ''}
      <div class="figures">
        ${f(fmt(b.hands), 'Hands')}${f(pct(b.vpip, b.hands), 'Plays (VPIP)')}${f(pct(b.pfr, b.hands), 'Raises (PFR)')}
        ${f(pct(b.threeBet, b.threeBetOpp), '3-bet')}${f(b.callActs ? (b.aggActs / b.callActs).toFixed(1) : b.aggActs, 'Aggression')}${f(pct(b.wtsd, b.sawFlop), 'Showdown')}
      </div>
      ${store.cfg.revealTraits ? `<div class="panel"><h3>${esc(b.trait.name)}<span>Adapts ${Math.round(b.trait.iq * 100)}%</span></h3><p>${esc(b.trait.desc)}</p><p class="muted" style="margin-top:6px">On you: ${esc(getAdaptiveRead(t, b).summary)}</p></div>` : ''}
      <div class="group"><h3>Throw something</h3><div class="toss">${THROWS.map(e => `<button class="btn" data-do="toss" data-v="${e}">${e}</button>`).join('')}</div></div>
      <div class="group"><h3>Your tag</h3><div class="tags"><button class="btn" data-do="tag" data-v="" aria-pressed="${!saved().tag}">None</button>${Object.entries(TAGS).map(([k, [n, c]]) =>
        `<button class="btn" data-do="tag" data-v="${k}" aria-pressed="${saved().tag === k}"><i class="tag" style="background:${c}"></i>${n}</button>`).join('')}</div></div>
      <label class="labelled">Your note<textarea class="field" data-in="note" rows="2" maxlength="300" placeholder="Bluffs rivers, calls light…">${esc(saved().note)}</textarea></label>`;
    },
    on: {
      tag: v => { store.dispatch('note', { name, note: saved().note, tag: v }); refreshSheet(); },
      toss: async e => {
        closeSheet();
        const table = t;
        sfx.deal();
        await tossEmoji(0, seat, e);
        if (t === table && t.players[seat].name === name) say(e, seat);
      }
    },
    input: { note: v => store.dispatch('note', { name, tag: saved().tag, note: v }) }
  });
}

/* ------------------------------------------------------------- drawing */

function feed(html, result = false) {
  $('feed').classList.toggle('result', result);
  setHTML($('feed'), html);
}

function draw() {
  renderTable(t, ui);
  drawDock();
}

function drawChrome() {
  applyPrefs();
  $('btn-speed').textContent = `${store.cfg.speed}×`;
  setHTML($('btn-sound'), store.cfg.sound ? ICON.sound : ICON.mute);
  $('chat-wrap').hidden = !store.cfg.chatEnabled;
  if (!store.cfg.chatEnabled) $('chat-tray').hidden = true;
  if (!$('raise-tray').hidden) $('raise-value').textContent = chips(t, raiseTo);
}

const DOCK = {
  fold: () => choose({ type: 'fold' }),
  call: () => choose({ type: 'call' }),
  raise: raisePressed,
  armFold: () => { armed = armed === 'fold' ? null : 'fold'; drawDock(); },
  armCall: () => { armed = armed === 'call' ? null : 'call'; drawDock(); },
  skip: () => skip?.(),
  next: nextHand,
  hold: () => { auto.held = !auto.held; drawDock(); },
  hunt: () => hunt(),
  show: showCards,
  sitIn: () => { t.sitOutNext = false; nextHand(); }
};

function drawDock() {
  const h = hero();
  const btn = (act, label, extra = '', attrs = '') => `<button class="btn ${extra}" data-do="${act}" ${attrs}>${label}</button>`;
  let html;
  if (t.phase === 'act' && t.turn === 0 && !armed) {
    const { toCall, callAmount, canRaise, maxTo } = legal(t, 0);
    const sizing = !$('raise-tray').hidden;
    const verb = t.currentBet === 0 ? 'Bet' : 'Raise';
    const two = (a, b) => `<span>${a}<small class="tabular">${b}</small></span>`;
    html = btn('fold', 'Fold')
      + btn('call', toCall ? two(callAmount >= h.stack ? 'All-in' : 'Call', chips(t, callAmount)) : 'Check')
      + (canRaise ? btn('raise', sizing ? two(raiseTo >= maxTo ? 'All-in' : t.currentBet === 0 ? 'Bet' : 'Raise to', chips(t, raiseTo)) : verb, 'primary raise') : '');
  } else if (t.phase !== 'idle') {
    const waiting = !h.folded && !h.allIn && !t.runout && t.phase !== 'showdown';
    html = (waiting ? btn('armFold', 'Check or fold', 'pre', `aria-pressed="${armed === 'fold'}"`) + btn('armCall', 'Call any', 'pre', `aria-pressed="${armed === 'call'}"`) : '')
      + btn('skip', waiting ? ICON.skip : `${ICON.skip} Skip ahead`, waiting ? 'fit' : '', 'aria-label="Skip ahead"');
  } else if (t.outcome) {
    html = '';
  } else if (h.sittingOut || t.sitOutNext) {
    html = btn('sitIn', 'Sit back in', 'primary') + btn('next', 'Watch a hand');
  } else {
    const wonQuietly = t.result?.uncontested && t.result.winners[0].seat === 0;
    html = (t.result?.canRabbit ? btn('hunt', '🐇', 'fit', 'aria-label="See the cards that would have come"') : '')
      + (wonQuietly && !t.result.shown ? btn('show', 'Show', 'fit') : '')
      + (auto ? btn('hold', auto.held ? ICON.play : ICON.pause, 'fit', `aria-label="${auto.held ? 'Resume' : 'Hold'} automatic dealing"`) : '')
      + btn('next', `<span class="tabular">Next hand${auto && !auto.held ? ` (${auto.left})` : ''}</span>`, 'primary');
  }
  setHTML($('dock'), html);
  drawTimebank();
}

function hunt() {
  const from = rabbitHunt(t);
  if (from < 0) return;
  store.saveTable(t);
  sfx.deal();
  ui.flipFrom = from;
  draw();
  ui.flipFrom = 9;
}

function showCards() {
  t.result.shown = true;
  const txt = hero().hole.map(cardText).join(' ');
  pushLog(t, `${hero().name} shows ${txt}.`);
  store.saveTable(t);
  toast(`You showed ${txt}`);
  drawDock();
}

/* -------------------------------------------------------------- sheets */

const canTopUp = () => Math.min(tierOf(t).max - hero().stack, store.bankroll);

function topUp() {
  const add = canTopUp();
  if (add <= 0) return;
  store.dispatch('bank', { d: -add }, `buy:${t.id}:${++t.buys}`);
  hero().stack += add;
  hero().startStack += add;
  t.invested += add;
  store.saveTable(t);
  sfx.chip();
  toast(`Added ${cash(add)}`);
}

function openMenu() {
  openSheet({
    title: isCash(t) ? t.room || `Table ${t.tableNo}` : tierOf(t).name,
    render() {
      const h = hero();
      const net = h.stack + (t.phase === 'idle' ? 0 : h.totalBet) - t.invested;
      const f = (v, l, c = '') => `<div><b class="tabular ${c}">${v}</b><span>${l}</span></div>`;
      const room = canTopUp() > 0;
      return `<div class="figures">${isCash(t)
        ? f(cash(h.stack), 'Your stack') + f(signed(net), 'This session', trendClass(net)) + f(cash(store.bankroll), 'Bankroll')
        : f(fmt(h.stack), 'Your chips') + f(cash(tierOf(t).buyin * t.players.length), 'First prize') + f(t.players.filter(p => !p.busted).length, 'Players left')}</div>
      ${isCash(t) ? `
        ${room || t.topUp ? `<button class="btn" data-do="topup" aria-pressed="${!!t.topUp}">${t.topUp ? 'Topping up next hand (tap to cancel)' : t.phase === 'idle' ? `Top up ${cash(canTopUp())}` : 'Top up to the maximum next hand'}</button>` : ''}
        <button class="btn" data-do="sitout">${t.sitOutNext ? 'Sit back in' : 'Sit out next hand'}</button>
        <button class="btn" data-do="switch" ${t.phase === 'idle' && h.stack > 0 ? '' : 'disabled'}>Change table${t.phase === 'idle' ? '' : ' (between hands)'}</button>` : ''}
      <button class="btn" data-do="log">Hand log</button>
      <div class="row"><button class="btn" data-do="stats">Stats</button><button class="btn" data-do="settings">Settings</button></div>
      <button class="btn" data-do="lobby">Lobby, keep my seat</button>
      <button class="btn ${isCash(t) ? 'primary' : 'danger'}" data-do="leave">${isCash(t) ? 'Cash out and leave' : 'Forfeit tournament'}</button>`;
    },
    on: {
      topup: () => {
        if (t.topUp) t.topUp = false;
        else if (t.phase === 'idle') { topUp(); draw(); }
        else t.topUp = true;
        store.saveTable(t);
        refreshSheet();
      },
      sitout: () => {
        t.sitOutNext = !t.sitOutNext;
        store.saveTable(t);
        toast(t.sitOutNext ? 'Sitting out from the next hand' : "You're back in");
        if (t.sitOutNext) stopAuto();
        closeSheet();
        drawDock();
      },
      switch: () => {
        const next = switchTable(t);
        next.topUp = t.topUp;
        // The old table is replaced, not cashed out: the same chips move across.
        stop();
        closeSheet();
        store.saveTable(next);
        sfx.join();
        openTable(next);
        deliver(greetings(t, store.state.people));
      },
      log: openLog,
      stats: openStats,
      settings: () => openSettings({ atTable: true }),
      lobby: toLobby,
      leave: () => {
        const h = hero();
        const live = t.phase !== 'idle' && !h.folded && h.totalBet > 0;
        if (isCash(t) && !live) return leaveTable(t);
        openSheet({
          title: isCash(t) ? 'Leave mid-hand?' : 'Forfeit?',
          render: () => `<p>${isCash(t) ? `The ${cash(h.totalBet)} you've put in this pot stays behind. You'll take ${cash(h.stack)} with you.` : `You'll give up your ${fmt(h.stack)} chips and the entry fee.`}</p>
            <button class="btn primary" data-do="stay">Keep playing</button><button class="btn danger" data-do="go">${isCash(t) ? 'Leave now' : 'Forfeit'}</button>`,
          on: { stay: closeSheet, go: () => leaveTable(t) }
        });
      }
    }
  });
}

function openLog() {
  openSheet({
    title: 'Hand log',
    render: () => `<div class="list">${t.log.slice(-80).reverse().map(l => `<div class="${l.startsWith('—') ? 'hand-rule' : ''}">${esc(l)}</div>`).join('')}</div>`
  });
}

function openRebuy() {
  const tier = CASH_TIERS[t.tier];
  const max = Math.min(tier.max, store.bankroll);
  if (max < tier.min) {
    return openSheet({
      title: 'Out of chips', locked: true,
      render: () => `<p>This table needs at least ${cash(tier.min)} and you have ${cash(store.bankroll)} left. You can play lower stakes or add chips from the lobby.</p><button class="btn primary" data-do="go">Back to lobby</button>`,
      on: { go: () => leaveTable(t) }
    });
  }
  let amt = Math.max(tier.min, Math.min(max, tier.bb * 100));
  openSheet({
    title: 'Out of chips', locked: true,
    render: () => `<div class="amount"><strong class="tabular" id="rebuy">${cash(amt)}</strong><span class="muted tabular">Bankroll ${cash(store.bankroll)}</span></div>
      <input type="range" data-in="amt" aria-label="Rebuy amount" min="${tier.min}" max="${max}" step="${tier.bb}" value="${amt}">
      <button class="btn primary" data-do="buy">Buy back in</button><button class="btn" data-do="go">Leave table</button>`,
    on: {
      buy: () => {
        if (hero().stack > 0) return;
        store.dispatch('bank', { d: -amt }, `buy:${t.id}:${++t.buys}`);
        hero().stack = amt;
        t.invested += amt;
        store.saveTable(t);
        closeSheet();
        nextHand();
      },
      go: () => leaveTable(t)
    },
    input: { amt: v => { amt = Number(v) + tier.bb > max ? max : Number(v); $('rebuy').textContent = cash(amt); } }
  });
}

function openFinish() {
  const { won, place, prize } = t.outcome;
  const nth = { 1: '1st', 2: '2nd', 3: '3rd' }[place] || `${place}th`;
  openSheet({
    title: won ? 'You won' : 'Knocked out', locked: true,
    render: () => `<div class="finish"><div class="place">${nth}</div><p class="muted">of ${t.players.length} players, after ${t.handsHere} hands</p></div>
      <div class="figures big" style="--cols:2"><div><b class="tabular ${won ? 'up' : ''}">${won ? '+' : ''}${cash(prize)}</b><span>Prize</span></div><div><b class="tabular">${cash(store.bankroll)}</b><span>Bankroll</span></div></div>
      <button class="btn primary" data-do="again">Play another</button><button class="btn" data-do="lobby">Back to lobby</button>`,
    on: {
      lobby: toLobby,
      again: () => { toLobby(); document.querySelector('#lobby [data-do="tourney"]').click(); }
    }
  });
}
