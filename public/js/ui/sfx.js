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
  return {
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
