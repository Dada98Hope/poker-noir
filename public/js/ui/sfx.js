// Synthesised sound effects, ported from v1 (chiptune in the Retro theme).
import { store } from '../app.js';

export const sfx = (() => {
  let ctx = null;
  function getCtx() {
    try {
      if (!store.cfg.sound) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (e) { return null; }
  }
  const isRetro = () => store.cfg.theme === 'retro';
  function tone(freq, dur, type = 'sine', vol = 0.05, delay = 0, slideTo = null) {
    try {
      const c = getCtx(); if (!c) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = isRetro() ? 'square' : type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(isRetro() ? vol * 0.65 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.01);
    } catch (e) {}
  }
  /* ---- the sound of the room: soft noise shaped per theme, with small events now and then ---- */
  const ROOM = { freq: 380, q: 0.7, vol: 0.038, sway: 0.13, event: 'chips' }; // people talking somewhere behind you
  const ROOMS = {
    ocean: { freq: 420, q: 0.4, vol: 0.045, sway: 0.09, depth: 0.85 },
    winter: { freq: 520, q: 2.2, vol: 0.06, sway: 0.07, depth: 0.7 },
    cabin: { freq: 300, q: 0.5, vol: 0.034, sway: 0.2, event: 'fire' },
    neon: { freq: 200, q: 2, vol: 0.05, sway: 0.05, event: 'chips' },
    aurora: { freq: 460, q: 1.8, vol: 0.05, sway: 0.06, depth: 0.75 },
    halloween: { freq: 340, q: 2.6, vol: 0.06, sway: 0.08, depth: 0.8 },
    space: { freq: 110, q: 1.4, vol: 0.06, sway: 0.04, depth: 0.5 },
    jungle: { freq: 700, q: 0.4, vol: 0.026, sway: 0.11, depth: 0.6, event: 'birds' },
    sakura: { freq: 480, q: 0.6, vol: 0.026, sway: 0.09, depth: 0.7, event: 'birds' },
    saloon: { freq: 360, q: 0.7, vol: 0.036, sway: 0.15, event: 'fire' },
    christmas: { freq: 300, q: 0.5, vol: 0.034, sway: 0.2, event: 'fire' },
    pine: { freq: 700, q: 0.4, vol: 0.024, sway: 0.1, depth: 0.6, event: 'birds' },
    easter: { freq: 480, q: 0.6, vol: 0.026, sway: 0.09, depth: 0.7, event: 'birds' },
    muertos: { freq: 320, q: 0.6, vol: 0.036, sway: 0.16, event: 'fire' },
    retro: null
  };
  let room = null, wanted = false;
  function stopRoom() {
    if (!room) return;
    clearTimeout(room.timer);
    const { gain, nodes } = room;
    room = null;
    try {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      nodes.forEach(n => n.stop(ctx.currentTime + 1));
    } catch (e) {}
  }
  function roomEvent(kind) {
    if (kind === 'fire') for (let i = 0; i < 1 + Math.random() * 4; i++) tone(900 + Math.random() * 2600, 0.012, 'square', 0.004 + Math.random() * 0.008, Math.random() * 0.5);
    else if (kind === 'birds') { const f = 1900 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 3; i++) tone(f, 0.09, 'sine', 0.007, i * 0.16, f * (1.15 + Math.random() * 0.25)); }
    else if (kind === 'chips') for (let i = 0; i < 2 + Math.random() * 5; i++) tone(2700 + Math.random() * 900, 0.03, 'sine', 0.006, i * 0.055);
  }
  function startRoom() {
    const c = getCtx(), theme = store.cfg.theme, r = theme in ROOMS ? ROOMS[theme] : ROOM;
    if (!c || !r) return;
    const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) d[i] = (b = (b + 0.04 * (Math.random() * 2 - 1)) / 1.02) * 3.2;
    for (let i = 0; i < 4000; i++) d[len - 4000 + i] = d[len - 4000 + i] * (1 - i / 4000) + d[0] * (i / 4000); // no click where it loops
    const src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain(), sway = c.createOscillator(), depth = c.createGain();
    Object.assign(src, { buffer: buf, loop: true });
    filter.type = 'bandpass';
    filter.frequency.value = r.freq;
    filter.Q.value = r.q;
    sway.frequency.value = r.sway;
    depth.gain.value = r.vol * (r.depth ?? 0.35);
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(r.vol, c.currentTime + 1.5);
    sway.connect(depth).connect(gain.gain);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
    sway.start(c.currentTime + 1.5);
    room = { theme, gain, nodes: [src, sway], timer: 0 };
    const next = () => { if (room) room.timer = setTimeout(() => { roomEvent(r.event); next(); }, 2500 + Math.random() * (r.event === 'fire' ? 2500 : 11000)); };
    if (r.event) next();
  }
  function ambience(on = wanted) {
    wanted = on;
    const play = on && !document.hidden && store.cfg.sound && store.cfg.ambience;
    if (room && (!play || room.theme !== store.cfg.theme)) stopRoom();
    if (play && !room) startRoom();
  }
  document.addEventListener('visibilitychange', () => ambience());

  return {
    ambience,
    heartbeat: beats => { for (let i = 0; i < beats; i++) { tone(62, 0.16, 'sine', 0.16, i, 42); tone(56, 0.2, 'sine', 0.12, i + 0.24, 38); } },
    bigWin: () => { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.35, 'triangle', 0.05, i * 0.08)); for (let i = 0; i < 9; i++) tone(2600 + (i % 3) * 500, 0.045, 'sine', 0.03, 0.35 + i * 0.06); },
    deal:  () => isRetro() ? tone(680, 0.045, 'square', 0.04, 0, 320) : tone(900, 0.04, 'triangle', 0.04, 0, 340),
    chip:  () => { tone(2600, 0.045, 'sine', 0.045, 0); tone(3800, 0.045, 'sine', 0.035, 0.025); },
    check: () => { tone(210, 0.04, 'triangle', 0.07, 0, 95); tone(210, 0.04, 'triangle', 0.07, 0.085, 95); },
    fold:  () => tone(220, 0.08, 'sine', 0.04, 0, 105),
    turn:  () => tone(640, 0.12, 'sine', 0.045, 0),
    tick:  () => tone(980, 0.035, 'square', 0.035, 0),
    allin: () => { tone(320, 0.14, 'sawtooth', 0.045, 0, 660); tone(660, 0.16, 'triangle', 0.045, 0.1); },
    join:  () => { tone(520, 0.09, 'sine', 0.035, 0); tone(740, 0.1, 'sine', 0.035, 0.06); },
    win:   () => { [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, i * 0.06)); }
  };
})();
