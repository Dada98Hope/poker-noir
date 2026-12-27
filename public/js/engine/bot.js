// Bot decision making, ported from v1 with its tuning intact: position, board
// texture, pot odds, mood, and a running read on how the human player plays.
// Bots only ever look at their own hole cards. (One fix over v1: ace-kicker middle
// pair is no longer mistaken for top pair.)

import { SUITS, bestHand } from './cards.js';
import { inHand, legal } from './table.js';

function getSeatPosition(t, seatIdx) {
  const order = t.order;
  const n = order.length;
  const pos = order.indexOf(seatIdx);
  const isBTN = seatIdx === t.dealer;
  const isSB = seatIdx === t.sbIdx;
  const isBB = seatIdx === t.bbIdx;

  let role = 'MP';
  if (n === 2) {
    role = isBTN ? 'BTN' : 'BB';
  } else if (isBTN) {
    role = 'BTN';
  } else if (isSB) {
    role = 'SB';
  } else if (isBB) {
    role = 'BB';
  } else if (pos === n - 1) {
    role = 'CO';
  } else if (pos === 3) {
    role = 'UTG';
  }

  const isLate = role === 'BTN' || role === 'CO';
  const isEarly = role === 'UTG';
  const isBlind = isSB || isBB;

  // Postflop IP/OOP: postflop order runs clockwise starting left of BTN (SB -> BB -> ... -> BTN last)
  let isIP = isBTN;
  if (n >= 2 && pos !== -1) {
    const postRank = idx => {
      const i = order.indexOf(idx);
      return i === -1 ? -1 : (i === 0 ? n : i);
    };
    const myRank = postRank(seatIdx);
    const others = inHand(t).filter(p => p.id !== seatIdx);
    const actingAfterMe = others.filter(p => postRank(p.id) > myRank).length;
    isIP = actingAfterMe === 0;
  }

  return { role, isBTN, isSB, isBB, isLate, isEarly, isBlind, isIP };
}

function analyzeBoardTexture(comm, hole) {
  if (!comm || comm.length < 3) {
    return {
      boardMaxSuit: 0, scarySuit: null, boardPaired: false, boardTrips: false,
      board4Flush: false, board3Flush: false, board4Straight: false, board3Straight: false,
      wet: false, dry: true, hasAceOnBoard: false,
      hasFlushDraw: false, hasStraightDraw: false, hasComboDraw: false, hasScaryBlocker: false
    };
  }

  // 1. Suit Texture on Board
  const bSuits = { s: 0, h: 0, d: 0, c: 0 };
  comm.forEach(c => bSuits[c.s]++);
  let boardMaxSuit = 0, scarySuit = null;
  for (const s of SUITS) {
    if (bSuits[s] > boardMaxSuit) { boardMaxSuit = bSuits[s]; scarySuit = s; }
  }
  const board4Flush = boardMaxSuit >= 4;
  const board3Flush = boardMaxSuit === 3;

  // 2. Paired / Trips Board
  const bRanks = new Map();
  comm.forEach(c => bRanks.set(c.r, (bRanks.get(c.r) || 0) + 1));
  const maxRankCount = Math.max(...bRanks.values());
  const boardPaired = maxRankCount >= 2;
  const boardTrips = maxRankCount >= 3;

  // 3. Connectedness / Straight Danger on Board (including Ace-low wheel)
  const uniqR = [...new Set(comm.map(c => c.r))];
  if (uniqR.includes(14)) uniqR.push(1);
  uniqR.sort((a, b) => a - b);
  let maxInWindow5 = 1;
  for (let i = 0; i < uniqR.length; i++) {
    let cnt = 0;
    for (let j = i; j < uniqR.length; j++) {
      if (uniqR[j] - uniqR[i] <= 4) cnt++;
    }
    if (cnt > maxInWindow5) maxInWindow5 = cnt;
  }
  const board4Straight = maxInWindow5 >= 4;
  const board3Straight = maxInWindow5 === 3;

  const hasAceOnBoard = comm.some(c => c.r === 14);
  const wet = boardMaxSuit >= 2 || board3Straight || board4Straight;
  const dry = boardMaxSuit <= 1 && !board3Straight && !board4Straight && !boardPaired;

  // 4. Bot's Draws & Scary Blockers
  let hasFlushDraw = false, hasStraightDraw = false, hasScaryBlocker = false;
  if (hole && hole.length === 2) {
    const all = [...hole, ...comm];
    if (comm.length < 5) {
      const allSuits = { s: 0, h: 0, d: 0, c: 0 };
      all.forEach(c => allSuits[c.s]++);
      hasFlushDraw = Object.values(allSuits).some(n => n === 4);

      const allU = [...new Set(all.map(c => c.r))];
      if (allU.includes(14)) allU.push(1);
      allU.sort((a, b) => a - b);
      for (let i = 0; i <= allU.length - 4; i++) {
        if (allU[i + 3] - allU[i] <= 4) { hasStraightDraw = true; break; }
      }
    }
    // Blocker check: holding Ace or King of a 3/4-flush suit, or high card on a 4-straight board
    if ((board3Flush || board4Flush) && scarySuit) {
      hasScaryBlocker = hole.some(c => c.s === scarySuit && c.r >= 13);
    }
    if (!hasScaryBlocker && board4Straight) {
      const topB = Math.max(...comm.map(c => c.r));
      hasScaryBlocker = hole.some(c => Math.abs(c.r - topB) <= 2 && c.r >= 11);
    }
  }

  return {
    boardMaxSuit, scarySuit, boardPaired, boardTrips,
    board4Flush, board3Flush, board4Straight, board3Straight,
    wet, dry, hasAceOnBoard,
    hasFlushDraw, hasStraightDraw, hasComboDraw: hasFlushDraw && hasStraightDraw,
    hasScaryBlocker
  };
}

export function getAdaptiveRead(t, bot) {
  const iq = typeof bot.trait.iq === 'number' ? bot.trait.iq : 0.5;
  const hr = t.read;
  const neutral = {
    style: 'neutral', conf: 0, callAdj: 0, bluffAdj: 0,
    stealAdj: 0, slowAdj: 0, valueBetAdj: 0, sizeMult: 1,
    summary: iq < 0.25 ? 'Plays own cards (low adaptation)' : 'Gathering table reads…'
  };

  if (iq < 0.25) return neutral;
  if (!hr || hr.hands < 4) return neutral;

  const conf = Math.min(1, (hr.hands - 3) / 9) * iq;
  const vpip = hr.vpip / Math.max(1, hr.hands);
  const pfr = hr.pfr / Math.max(1, hr.hands);
  const af = hr.callActs > 0 ? hr.aggActs / hr.callActs : hr.aggActs;
  const bluffy = hr.bluffsCaught >= 1 || hr.bigBets >= 3;

  // 1. Hero is Loose-Aggressive / Maniac / Caught Bluffing
  if ((vpip > 0.42 && af >= 1.5) || af > 2.4 || (pfr > 0.34 && hr.hands >= 5) || bluffy) {
    return {
      style: 'aggro', conf,
      callAdj: -0.12 * conf,      // Call Hero down significantly lighter
      bluffAdj: -0.07 * conf,     // Bluff less into an aggro player
      stealAdj: -0.04 * conf,
      slowAdj: 0.18 * conf,       // Trap / check-raise strong hands more
      valueBetAdj: -0.03 * conf,
      sizeMult: 1.05,
      summary: hr.bluffsCaught > 0 ? 'Caught your bluff — calling down light' : 'Calling lighter & trapping your aggression'
    };
  }

  // 2. Hero is Super Tight / Nit
  if (vpip < 0.23 && hr.hands >= 6) {
    return {
      style: 'nit', conf,
      callAdj: 0.11 * conf,       // Respect Hero's bets/raises, fold medium hands
      bluffAdj: 0.09 * conf,      // Barrel more when Hero checks/shows weakness
      stealAdj: 0.15 * conf,      // Steal Hero's blinds aggressively
      slowAdj: -0.08 * conf,
      valueBetAdj: 0.04 * conf,
      sizeMult: 0.92,
      summary: 'Stealing your blinds & respecting your raises'
    };
  }

  // 3. Hero is Loose-Passive / Calling Station
  if (vpip > 0.44 && af < 1.15 && hr.hands >= 5) {
    return {
      style: 'station', conf,
      callAdj: 0.04 * conf,       // Respect rare raises from passive player
      bluffAdj: -0.16 * conf,     // Stop bluffing a calling station
      stealAdj: -0.05 * conf,
      slowAdj: -0.10 * conf,      // Fast-play value hands
      valueBetAdj: -0.07 * conf,  // Value-bet thinner
      sizeMult: 1.16,             // Size up value bets
      summary: 'Value-betting thin, minimal bluffs'
    };
  }

  return {
    ...neutral,
    conf,
    summary: 'Balanced read — playing solid'
  };
}

function preflopStrength(hole) {
  if (!hole || hole.length < 2) return 0.2;
  const r1 = Math.max(hole[0].r, hole[1].r);
  const r2 = Math.min(hole[0].r, hole[1].r);
  const suited = hole[0].s === hole[1].s;
  const gap = r1 - r2;
  if (r1 === r2) return Math.min(0.99, 0.56 + (r1 - 2) * 0.036);
  let score = (r1 + r2) / 28 * 0.62;
  if (r1 === 14) score += 0.14;
  else if (r1 === 13) score += 0.08;
  if (suited) score += 0.06;
  if (gap === 1) score += 0.05;
  else if (gap === 2) score += 0.02;
  else if (gap >= 4) score -= 0.06;
  return Math.max(0.08, Math.min(0.94, score));
}

function postflopStrength(hole, comm) {
  const all = [...hole, ...comm];
  const ev = bestHand(all);
  const tex = analyzeBoardTexture(comm, hole);
  let base = 0.22;

  if (ev.cat >= 6) base = 0.96;
  else if (ev.cat === 5) base = 0.89;
  else if (ev.cat === 4) base = 0.84;
  else if (ev.cat === 3) base = 0.79;
  else if (ev.cat === 2) base = 0.72;
  else if (ev.cat === 1) {
    const topBoard = Math.max(...comm.map(c => c.r));
    const holePaired = hole[0].r === hole[1].r || comm.some(c => c.r === hole[0].r || c.r === hole[1].r);
    if (!holePaired) base = 0.30; // Board pair only
    else if (hole[0].r === hole[1].r && hole[0].r > topBoard) base = 0.69; // Overpair
    else if (hole.some(c => c.r === topBoard)) base = 0.61; // Top pair
    else base = 0.45; // Mid/low pair
  } else {
    base = Math.max(hole[0].r, hole[1].r) >= 13 ? 0.27 : 0.16;
  }

  // Add draw equity before the river
  if (comm.length < 5 && ev.cat < 4) {
    if (tex.hasComboDraw) base += 0.24;
    else if (tex.hasFlushDraw) base += 0.16;
    else if (tex.hasStraightDraw) base += 0.11;
  }

  // Discount vulnerable one-pair / two-pair hands on very scary textures
  if (ev.cat <= 2) {
    if (tex.board4Flush) base -= 0.17;
    else if (tex.board3Flush && comm.length >= 4) base -= 0.07;
    if (tex.board4Straight) base -= 0.14;
    if (tex.boardTrips && ev.cat < 3) base -= 0.12;
  }

  return Math.max(0.06, Math.min(0.99, base));
}

export function decide(t, seat, random = Math.random) {
  const bot = t.players[seat];
  const tr = bot.trait;
  const iq = typeof tr.iq === 'number' ? tr.iq : 0.5;
  const toCall = Math.max(0, t.currentBet - bot.bet);
  const potOdds = toCall > 0 ? toCall / Math.max(1, t.pot + toCall) : 0;
  const pos = getSeatPosition(t, bot.id);
  const rawStr = t.street === 0 ? preflopStrength(bot.hole) : postflopStrength(bot.hole, t.community);
  const ev = t.street > 0 && t.community.length >= 3 ? bestHand([...bot.hole, ...t.community]) : null;
  const tex = t.street > 0 ? analyzeBoardTexture(t.community, bot.hole) : null;

  // Adaptive read on Hero when Hero is in the pot
  const hero = t.players[0];
  const heroInPot = !!(hero && !hero.folded && !hero.sittingOut && hero.hole.length === 2);
  const facingHero = heroInPot && t.lastAgg === 0 && toCall > 0;
  const read = heroInPot ? getAdaptiveRead(t, bot) : { style: 'neutral', conf: 0, callAdj: 0, bluffAdj: 0, stealAdj: 0, slowAdj: 0, valueBetAdj: 0, sizeMult: 1 };

  const tiltBoost = (bot.tilt / 100) * 0.18;
  const confBoost = ((bot.confidence - 50) / 100) * 0.08;
  const noise = (random() - 0.5) * 0.09;
  const effStr = Math.max(0.05, Math.min(0.99, rawStr + tiltBoost + confBoost + noise));

  const { canRaise, minTo: minRaiseTo } = legal(t, seat);
  const step = t.bb >= 20 ? t.sb : 1;

  // Dynamic sizing: adjust by board texture & adaptive read
  let sizeFactor = tr.size * read.sizeMult;
  if (tex) {
    if (tex.wet && ev && ev.cat >= 1) sizeFactor *= 1.14; // Charge draws on wet boards
    else if (tex.dry && t.street === 1 && t.preflopAgg === bot.id) sizeFactor *= 0.72; // Small dry-board C-bet
    else if ((tex.board4Flush || tex.board4Straight) && tex.hasScaryBlocker) sizeFactor *= 1.18; // Polarized blocker bluff
  }

  const pickSize = (mult = 1) => {
    const rawTarget = t.currentBet + t.pot * sizeFactor * mult;
    let target = Math.max(minRaiseTo, Math.round(rawTarget / step) * step);
    if (target >= bot.bet + bot.stack * 0.78) target = bot.bet + bot.stack;
    return Math.min(bot.bet + bot.stack, target);
  };

  // --- 1. PREFLOP POSITION-AWARE LOGIC ---
  if (t.street === 0) {
    const unopened = t.raises === 0 && t.currentBet <= t.bb;
    const heroInBlinds = heroInPot && (t.sbIdx === 0 || t.bbIdx === 0);

    // Position tightness shift (scaled by AI IQ so sharks care most about position)
    const posScale = 0.45 + iq * 0.55;
    let posAdj = 0;
    if (pos.isEarly) posAdj = 0.08 * posScale;           // Tighter UTG
    else if (pos.role === 'CO') posAdj = -0.07 * posScale; // Wider CO
    else if (pos.isBTN) posAdj = -0.11 * posScale;         // Widest BTN steal
    else if (pos.isSB && unopened) posAdj = -0.08 * posScale;

    // Extra blind-stealing vs Nit Hero
    if (unopened && (pos.isLate || pos.isSB) && heroInBlinds) {
      posAdj -= read.stealAdj;
    }

    // Short-stack push/fold awareness (tighter EP, wider BTN/SB)
    if (bot.stack <= t.bb * 10 && canRaise) {
      const pushThresh = Math.max(0.36, 0.58 + posAdj);
      if (effStr >= pushThresh) return { type: 'raise', to: bot.bet + bot.stack, reason: 'shove' };
    }

    // Facing no raise (Unopened pot, or limped pot, or BB check option)
    if (toCall === 0) {
      const openThresh = Math.max(0.24, tr.tight + posAdj);
      if (canRaise && (effStr >= openThresh || random() < (tr.bluff + tiltBoost) * 0.5)) {
        const openBB = pos.isBTN ? 2.2 : pos.isSB ? 3.0 : 2.5;
        const openAmt = Math.round((t.bb * (openBB + tr.size * 0.45)) / step) * step;
        return { type: 'raise', to: Math.max(minRaiseTo, openAmt), reason: pos.isLate ? 'steal' : 'open' };
      }
      return { type: 'check' };
    }

    // Big Blind Defense vs single open raise
    let bbDefBonus = 0;
    if (pos.isBB && t.raises === 1 && toCall <= t.bb * 3.8) {
      const suited = bot.hole[0].s === bot.hole[1].s;
      const connected = Math.abs(bot.hole[0].r - bot.hole[1].r) <= 2;
      bbDefBonus = (0.09 + (suited ? 0.04 : 0) + (connected ? 0.03 : 0)) * posScale;
    }

    const callAdj = facingHero ? read.callAdj : 0;
    const callThresh = Math.max(0.16, potOdds + (tr.tight * 0.34) + posAdj - bbDefBonus - (tr.call * 0.22) - tiltBoost + callAdj);
    const raiseThresh = Math.max(0.50, 0.80 + posAdj - (tr.agg * 0.22) - tiltBoost);

    // 3-bet / Open-raise over limpers
    if (canRaise && t.raises < 2) {
      const light3b = pos.isBB && t.raises === 1 && iq > 0.7 && random() < (0.09 + tr.bluff * 0.22);
      const openOverLimp = unopened && effStr >= Math.max(0.24, tr.tight + posAdj);
      if (openOverLimp || effStr >= raiseThresh || light3b || random() < (tr.bluff + tiltBoost) * 0.22) {
        if (!openOverLimp && effStr > 0.86 && random() < (tr.slow + (facingHero ? read.slowAdj : 0))) {
          return { type: 'call' };
        }
        const mult = unopened ? (pos.isBTN ? 2.3 : 2.7) : (pos.isIP ? 2.9 : 3.4);
        const target = unopened
          ? Math.round((t.bb * mult) / step) * step
          : Math.round((t.currentBet * mult) / step) * step;
        return { type: 'raise', to: Math.max(minRaiseTo, Math.min(bot.bet + bot.stack, target)), reason: light3b ? '3bet_light' : 'raise' };
      }
    }

    if (effStr >= callThresh || (toCall <= t.bb && effStr > 0.24)) return { type: 'call' };
    return { type: 'fold', reason: facingHero && read.style === 'nit' ? 'respect_nit' : 'fold' };
  }

  // --- 2. POSTFLOP POSITION, BOARD TEXTURE & ADAPTIVE LOGIC ---
  const isPFR = t.preflopAgg === bot.id;
  const isScaryBoard = tex && (tex.board4Flush || tex.board4Straight || tex.boardTrips);
  const hasMonster = ev && ev.cat >= 4;
  const hasVulnerableMade = ev && (ev.cat === 1 || ev.cat === 2);

  // Effective bluff & slowplay rates adjusted for texture, position & Hero read
  let effBluff = Math.max(0.02, tr.bluff + tiltBoost + (pos.isIP ? 0.06 : -0.03) + read.bluffAdj);
  let effSlow = Math.max(0.02, tr.slow + (facingHero ? read.slowAdj : 0));
  if (tex && tex.wet && ev && ev.cat >= 1 && ev.cat <= 3) effSlow *= 0.40; // Don't slowplay vulnerable hands on wet boards
  if (tex && tex.boardPaired && hasMonster) effSlow = Math.min(0.82, effSlow + 0.14);

  // Facing NO bet (Check or Bet)
  if (toCall === 0) {
    // Slow-play trap with monsters (especially against aggressive Hero)
    if (effStr > 0.78 && random() < effSlow) return { type: 'check', reason: 'trap' };

    // Scary board caution: check back medium/vulnerable hands instead of bloating pot
    if (isScaryBoard && hasVulnerableMade && !tex.hasScaryBlocker && random() < (0.55 + iq * 0.25)) {
      return { type: 'check', reason: 'scary_potcontrol' };
    }

    // Dry-board Continuation Bet for Preflop Aggressor
    if (t.street === 1 && isPFR && tex && (tex.dry || tex.hasAceOnBoard)) {
      const cbetProb = Math.min(0.88, 0.42 + tr.agg * 0.42 + (pos.isIP ? 0.12 : 0) + read.bluffAdj);
      if (canRaise && (effStr >= 0.44 || random() < cbetProb)) {
        return { type: 'raise', to: pickSize(0.85), reason: 'cbet' };
      }
    }

    // Represent scary board with a blocker bluff (smart/aggressive bots)
    if (tex && (tex.board4Flush || tex.board3Flush || tex.board4Straight) && tex.hasScaryBlocker && ev && ev.cat <= 1) {
      if (canRaise && random() < Math.max(0.06, (0.14 + effBluff * 0.65) * (0.4 + iq * 0.6))) {
        return { type: 'raise', to: pickSize(1.15), reason: 'blocker_bluff' };
      }
    }

    // Semi-bluff strong draws (especially IP)
    if (tex && (tex.hasComboDraw || (tex.hasFlushDraw && pos.isIP)) && canRaise) {
      if (random() < (0.35 + tr.agg * 0.45)) {
        return { type: 'raise', to: pickSize(1.0), reason: 'semibluff' };
      }
    }

    // Standard value bet or stab bluff
    const betThresh = Math.max(0.32, 0.56 - tr.agg * 0.20 - (pos.isIP ? 0.04 : 0) + read.valueBetAdj);
    if (canRaise && (effStr >= betThresh || random() < effBluff * 0.58)) {
      return { type: 'raise', to: pickSize(1.0), reason: effStr >= betThresh ? 'value' : 'bluff' };
    }
    return { type: 'check' };
  }

  // Facing a bet (Fold, Call, or Raise)
  const callAdj = facingHero ? read.callAdj : 0;
  const posCallAdj = pos.isIP ? -0.04 : 0.03;
  const scaryCallAdj = (isScaryBoard && hasVulnerableMade && toCall >= t.pot * 0.45) ? (0.11 * (0.4 + iq * 0.6)) : 0;

  const callThreshold = Math.max(0.16, potOdds + (tr.tight * 0.30) - (tr.call * 0.24) - tiltBoost + posCallAdj + scaryCallAdj + callAdj);
  const raiseThreshold = Math.max(0.56, 0.82 - tr.agg * 0.22 - tiltBoost + (isScaryBoard && !hasMonster ? 0.12 : 0));

  // Check-raise / Raise with monsters, combo draws, or occasional blocker bluffs
  if (canRaise) {
    const semiRaise = tex && tex.hasComboDraw && random() < (0.28 + tr.agg * 0.35);
    const bluffRaise = (!isScaryBoard || tex.hasScaryBlocker) && random() < (effBluff * 0.26);
    if (effStr >= raiseThreshold || semiRaise || bluffRaise) {
      if (effStr > 0.84 && !tex.wet && random() < effSlow) {
        return { type: 'call', reason: 'slowplay_call' };
      }
      return { type: 'raise', to: pickSize(1.08), reason: semiRaise ? 'semibluff' : 'raise' };
    }
  }

  if (effStr >= callThreshold || (toCall <= t.bb && effStr > 0.25)) {
    const heroCallTag = facingHero && read.style === 'aggro' && effStr < callThreshold + 0.12 ? 'adaptive_call' : 'call';
    return { type: 'call', reason: heroCallTag };
  }
  return { type: 'fold', reason: facingHero && read.style === 'nit' ? 'respect_nit' : 'fold' };
}
