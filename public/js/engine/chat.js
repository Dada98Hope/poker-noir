// What people type at the table. Each regular has a voice: how talkative they are,
// their tone, spelling, laugh and language. Most say little, which is what makes
// a table sound real.

import { bestHand } from './cards.js';
import { inHand, isCash } from './table.js';
import { person } from './people.js';

const HELLO = { CZ: 'ahoj', SK: 'cau', PL: 'siema', DE: 'moin', AT: 'servus', CH: 'hoi', FR: 'salut', BE: 'hallo', ES: 'hola', MX: 'hola', AR: 'buenas', IT: 'ciao', PT: 'ola', BR: 'fala galera', SE: 'hej', NO: 'hei', DK: 'hej', FI: 'moi', NL: 'hoi', HU: 'szia', RO: 'salut', UA: 'pryvit', GR: 'geia' };
const BYE = { CZ: 'cus', SK: 'cau', PL: 'nara', DE: 'tschau', AT: 'baba', FR: 'a+', ES: 'hasta luego', MX: 'nos vemos', IT: 'ciao ciao', PT: 'ate logo', BR: 'falou', SE: 'hejda', FI: 'moikka', NL: 'doei' };
const PLACE = { CZ: 'czech republic', SK: 'slovakia', DE: 'germany', UK: 'england', US: 'the states', CA: 'canada', PL: 'poland', SE: 'sweden', NL: 'netherlands', FR: 'france', BR: 'brazil', FI: 'finland', NO: 'norway', AU: 'australia', JP: 'japan', UA: 'ukraine', ES: 'spain', IT: 'italy', AT: 'austria', CH: 'switzerland', MX: 'mexico', AR: 'argentina', KR: 'korea', DK: 'denmark', IE: 'ireland', PT: 'portugal', GR: 'greece', HU: 'hungary', RO: 'romania', BE: 'belgium' };

/* `any` lines suit everyone; the others are for that tone only. */
const LINES = {
  hello: { any: ['hi', 'hey', 'hi all', 'hello', 'evening', 'gl all', 'hey guys'], friendly: ['hey everyone, gl', 'hi all good luck'], cocky: ['ok who wants to pay for dinner', 'nice, seat with chips on it'], grumpy: ['please better than last table', 'new table same luck probably'], dry: ['hi. dont mind me'] },
  helloYou: { any: ['wb {hero}', 'hey {hero}', 'oh hi {hero}', '{hero} again, nice'], friendly: ['heyy {hero} good to see you', 'wb {hero}! how you running'], dry: ['ah {hero}. there goes my evening', 'of course its {hero}'], cocky: ['{hero} is back, wallet open?', 'yes {hero} sit sit'], grumpy: ['great, {hero}', 'not you again'] },
  helloRich: { any: ['{hero} you still have my money', 'want my chips back today {hero}', '{hero} we have unfinished business'] },
  helloPoor: { any: ['{hero} my favorite player', 'oh good {hero} is here', 'welcome back {hero}, missed you 😄'] },
  bye: { any: ['gtg gl all', 'ok im out, gl', 'gotta go', 'bb all', 'thats me done, gn'], friendly: ['fun table, gl everyone', 'gotta sleep, was nice playing'], dry: ['bed. bye', 'work tomorrow. bye'], cocky: ['ty for the chips', 'gym time, gl boys'], grumpy: ['enough for today', 'done with this'] },
  byeAhead: { any: ['ok locking that up, gl', 'hit my target, cya', 'ty all, good session'], cocky: ['ty for the donation', 'too easy, bye'], dry: ['leaving a winner for once', 'quitting while my wife still likes me'] },
  byeAngry: { any: ['unreal. bye', 'im done', 'every. single. time.', 'cant win here, gone'], grumpy: ['this site i swear', 'rigged. bye', 'never again (see you tomorrow)'] },
  byeBroke: { any: ['and thats my roll', 'gg me', 'busto. gl', 'ok thats enough for today'], dry: ['noodles again this week', 'well that was quick'], grumpy: ['of course', 'yeah yeah enjoy it'] },
  rebuy: { any: ['one more bullet', 'reload', 'ok round 2', 'again'], cocky: ['now im awake', 'ok playing serious now'], dry: ['my accountant will hate this', 'money is just numbers'], grumpy: ['want it back', 'not leaving like this'] },
  away: { any: ['brb', 'brb 2 min', 'sec, door', 'brb food', 'phone brb'], dry: ['brb dog', 'brb kid woke up'] },
  back: { any: ['back', 'ok back', 're', 'im back what did i miss'] },
  winBig: { any: ['ty', 'finally', 'phew', 'needed that', 'there we go', 'gg'], friendly: ['ty, was nervous there', 'sorry mate'], cocky: ['easy', 'ship it', 'thats how its done', 'next'], dry: ['i accept cash and card', 'thank you for your contribution'], grumpy: ['about time', 'first hand i win today'] },
  loseBig: { any: ['nh', 'wp', 'ouch', 'ugh', 'ok nh', 'knew it', 'had to call'], friendly: ['nice hand!', 'wp, good bet'], cocky: ['lucky', 'youll give it back', 'enjoy while it lasts'], dry: ['cool cool cool', 'my own fault', 'i do this for fun apparently'], grumpy: ['every time', 'always', 'how', 'of course you have it'] },
  badBeat: { any: ['wow', 'really', 'omg', 'river again', 'sick', 'how is that even possible', 'ouch'], friendly: ['haha wow ok nh', 'poker is fun they said'], cocky: ['how do you even get there', 'nice call... no', 'keep playing like that pls'], dry: ['mathematically impressive', 'ok im calling the police', 'i would like to speak to the dealer'], grumpy: ['rigged', 'unbelievable', 'this site man', 'JOKE', 'of course the river'] },
  luckyWin: { any: ['sorry', 'oops', 'ups sry', 'omg river', 'i ran good there'], friendly: ['sorry!! that was nasty', 'aw sry, sick card'], cocky: ['skill', 'called it', 'never in doubt'], dry: ['calculated', 'as planned'] },
  watcher: { any: ['wow', 'sick hand', 'omg', 'nh', 'gross', 'what a pot'], friendly: ['unlucky mate', 'rough one, gl'], dry: ['popcorn time', 'glad i folded that'], cocky: ['id have folded that easy', 'lol that call'] },
  bluffCaught: { any: ['well i tried', 'ok you got me', 'nice call', 'busted'], cocky: ['you call with THAT?', 'cant bluff these people'], dry: ['i had a story and everything', 'worth a shot'], grumpy: ['nobody folds here', 'why do i even bluff'] },
  heroCaught: { any: ['got you', 'knew it', 'you dont have it every time {hero}', 'thought so'], friendly: ['nice try {hero} 😄', 'haha almost believed you'], cocky: ['read you like a book', 'not today {hero}'], dry: ['nice story {hero}', 'interesting line'] },
  foldHero: { any: ['ok ok take it', 'you have it', 'fine', 'nh', 'take it {hero}'], dry: ['i believe you. mostly', 'ok ill never know'], cocky: ['one day i call that', 'show the bluff'], grumpy: ['always a bet', 'again?'] },
  showBluff: { any: ['😄', 'show one time', 'had to', 'just checking youre awake'], cocky: ['too scared?', 'you had me beat btw'], dry: ['oops wrong button', 'art'] },
  suspicious: { any: ['you raise every hand', 'not buying it', 'hmm ok lets see', 'i think youre bluffing', 'cant fold to you anymore'], cocky: ['nope, show me', 'youre full of it {hero}'], dry: ['sure you do', 'convince me'] },
  slow: { any: ['...', 'time', 'zzz', 'hello?', 'u there {hero}?'], friendly: ['take your time 😄', 'tough one huh'], dry: ['i grew a beard', 'its a $20 decision'], grumpy: ['come on', 'today pls'] },
  bored: { any: ['card dead', 'anyone else getting 72 every hand', 'last 20 hands: garbage', 'zzz no cards'], dry: ['i folded so much my mouse is sad', 'im basically a spectator'], grumpy: ['nice cards, thanks dealer', '93o again'] },
  allin: { any: ['gl', 'gl all', 'one time', 'here we go'], dry: ['nice knowing you', 'mom im on tv'], cocky: ['lets gooo', 'hold'], grumpy: ['just hold once'] },
  outTourney: { any: ['gg all', 'gg gl', 'out, gl everyone'], grumpy: ['gg, unreal', 'min cash and cry'] },
  streak: { any: ['{hero} on fire', 'ok {hero} has cheat codes', 'someone stop {hero}', 'save some for us {hero}'] }
};

/* Small talk: someone says the first line and others may answer. */
const TALK = [
  [['how is everyone running today', 'anyone winning today'], ['down 2 buyins lol', 'break even as always', 'up a bit', 'dont ask', 'running hot actually', 'define winning']],
  [['anyone watching the game tonight', 'whats the score, anyone watching?'], ['its on in the other tab', 'no spoilers pls', '1-1 last i saw', 'nah too boring']],
  [['coffee or bed, vote now', 'should i make another coffee'], ['coffee', 'always coffee', 'bed old man', 'beer', 'its never too late for coffee']],
  [['where is everyone from'], ['{place}', '{place} here', '{place}, you?', 'somewhere cold. {place}']],
  [['my cat just walked over the keyboard, if i shove thats him', 'cat is sitting on my mouse hand'], ['cat plays better than me', 'pics', 'let the cat play', 'classic']],
  [['this table is actually nice', 'chill table today'], ['agree', 'dont jinx it', 'yeah for now', 'you say that because youre winning']],
  [['anyone play the sunday tourney', 'who is playing the big one on sunday'], ['yes, out in 10 min every week', 'maybe satty in', 'too expensive for me', 'ill rail']],
  [['should be sleeping, work at 7', 'why am i still up'], ['same', 'sleep is for winners', 'one more orbit', 'call in sick']],
  [['what is the worst beat you guys ever had'], ['quads over quads. true story', 'aces 4 times in a row', 'you dont want to know', 'runner runner for 3 buyins']],
  [['is it just me or is everyone tight today'], ['just you', 'were waiting for you', 'im not tight im scared', 'yes']],
  [['raining here all week', 'finally some sun today'], ['same here in {place}', 'jealous', 'perfect poker weather', 'what is outside']],
  [['ordering pizza, any requests'], ['pepperoni pls', 'pineapple 😄', 'send one to {place}', 'win a pot first']]
];

/* Answers to what you type. First match wins. `mood` is how it lands. */
const INTENTS = [
  { id: 'bot', re: /\b(bot|bots|ai|robot|computer|npc)\b/, any: ['beep boop. yes 🤖', 'yep, were all bots here. good ones though', '100% bot, 0% scared of you', 'bot, but with feelings'] },
  { id: 'insult', mood: -2, re: /\b(idiot|donk|donkey|noob|moron|stupid|trash|fish|clown|terrible|suck|sucks|loser|shut up|stfu|fuck|kokot|debil)\b|🤡/, friendly: ['haha ok', 'be nice 😄', 'rough day?'], cocky: ['says the guy with {stack}', 'scoreboard', 'cry more', 'keep typing, ill keep stacking'], dry: ['noted', 'my mother says the same', 'ill add it to my cv'], grumpy: ['look who is talking', 'play your cards', 'yeah you too'] },
  { id: 'had', re: /what.*(have|had)|had what|(you|u) (have|had) it|did (you|u) have|show me|\bshow\b.*\?/, special: 'had' },
  { id: 'bluff', re: /bluff/, any: ['maybe 😉', 'costs money to find out', 'me? never', 'youll never know', 'every time', 'i always have it'], grumpy: ['no', 'pay and see'], dry: ['i dont know that word'] },
  { id: 'where', re: /where.*(from|live)|what country|odkud/, any: ['{place}', '{place}, you?', '{place} 🙂'] },
  { id: 'how', re: /how (are|r|is) (you|u|it)|how.*(going|running)|hows|what'?s up|\bsup\b|jak se/, any: ['good, you?', 'not bad', 'cant complain', 'tired but ok'], up: ['running good today', 'cant complain, look at my stack'], down: ['been better', 'losing, so great', 'dont ask lol'] },
  { id: 'why', re: /^why\b|\bwhy (call|raise|fold|bet|did)/, any: ['felt right', 'pot odds', 'why not', 'had a feeling', 'bored'], dry: ['spreadsheet told me to', 'long story'], cocky: ['because i win when i do that'] },
  { id: 'sorry', mood: 1, re: /\b(sorry|sry|my bad)\b/, any: ['np', 'all good', 'happens', 'no worries'], grumpy: ['sure you are', 'its ok i guess'] },
  { id: 'thanks', mood: 1, re: /\b(ty|thx|thanks|thank you|dik|diky)\b/, any: ['np', 'yw', 'sure', '👍'] },
  { id: 'nice', mood: 1, re: /\b(nh|wp|gj|nice|well played|good (hand|call|bet|fold)|respect)\b|👏|🔥/, any: ['ty', 'thx', 'cheers', 'ty sir', 'got lucky'], cocky: ['i know', 'just getting started'], grumpy: ['ty i guess'] },
  { id: 'luck', mood: 1, re: /\b(gl|good luck|glhf|hf)\b/, any: ['u2', 'gl', 'gl hf', 'you too'], cocky: ['youll need it more', 'dont need it but ty'] },
  { id: 'lucky', mood: -1, re: /\b(lucky|luckbox|rigged|river)\b/, any: ['better lucky than good', 'runs in the family', 'thats poker'], cocky: ['skill', 'practice makes lucky'], grumpy: ['me?? lucky??', 'you havent seen my last week'] },
  { id: 'hi', mood: 1, re: /\b(hi|hey|hello|hola|ahoj|cau|čau|nazdar|yo|sup|evening|morning)\b|^h[ea]+y+/, special: 'hi' },
  { id: 'bye', re: /\b(bye|cya|gtg|gn|good night|see you|brb|leaving)\b/, any: ['cya {hero}', 'gn', 'bye gl', 'later'], friendly: ['bye {hero}, was fun'], cocky: ['leave the chips'], grumpy: ['finally'] },
  { id: 'gg', mood: 1, re: /\bgg\b/, any: ['gg', 'gg wp', 'gg 🙂'] },
  { id: 'bad', re: /\b(ouch|oof|unlucky|omg|wtf|damn|sick|noo+)\b|💀/, any: ['brutal', 'rough', 'ouch', 'been there', 'thats poker for you'] },
  { id: 'laugh', mood: 1, re: /\b(lol|lmao|haha\w*|hehe|xd|rofl)\b|😂|😄/, any: ['{laugh}', '😂', 'right?', '{laugh} yeah'] },
  { id: 'quick', re: /\b(hurry|faster|slow|time|zzz|wake up|come on)\b|☕/, any: ['patience', 'ok ok', 'thinking!', 'cant rush art', 'my net is slow'] },
  { id: 'q', re: /\?/, any: ['no idea', 'good question', 'ask the dealer', 'depends', 'maybe', 'hm no clue'] }
];
const FALLBACK = ['true', 'hm', '👍', '{laugh}', 'if you say so', 'yeah', 'ok', 'same'];

/* ------------------------------------------------------------------ voice */

const pickFrom = (arr, random) => arr[Math.floor(random() * arr.length)];

/** A line for this person, avoiding anything said at the table recently. */
function choose(t, bot, set, random, tag = bot.stack > bot.startStack ? 'up' : 'down') {
  const { tone } = person(bot.name).voice;
  const own = [...(set[tone] || []), ...(set[tag] || [])];
  const recent = new Set(t.said || []);
  const fresh = xs => (xs || []).filter(x => !recent.has(x));
  const pool = own.length && random() < 0.6 ? fresh(own) : fresh(set.any);
  const line = pickFrom(pool.length ? pool : [...fresh(set.any), ...fresh(own)].length ? [...fresh(set.any), ...fresh(own)] : set.any || own, random);
  t.said = [...(t.said || []), line].slice(-40);
  return line;
}

/** Fill in names and add this person's typing habits. */
function speak(t, bot, line, random) {
  const { voice, country } = person(bot.name);
  const hero = t.players[0].name;
  let s = line.replaceAll('{hero}', hero === 'You' ? 'mate' : random() < 0.6 ? hero.toLowerCase() : hero)
    .replaceAll('{place}', PLACE[country] || 'europe').replaceAll('{laugh}', voice.laugh)
    .replaceAll('{stack}', `${Math.round(t.players[0].stack / t.bb)}bb`);
  if (voice.caps && s.length > 3) s = s[0].toUpperCase() + s.slice(1);
  if (voice.dots && s.length > 8 && /[a-z]$/i.test(s)) s += '...';
  if (random() < voice.typo && s.length > 7 && !s.includes(hero.toLowerCase())) {
    const i = 1 + Math.floor(random() * (s.length - 3));
    if (/[a-z]{2}/i.test(s.slice(i, i + 2))) s = s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2);
  }
  if (random() < voice.emoji * 0.6 && s.length > 3 && !/\p{Extended_Pictographic}/u.test(s)) s += ` ${pickFrom(['😄', '😅', '🙂', '😂', '🙃'], random)}`;
  return s;
}

/** Time to notice and type a message, in ms. */
const typing = (bot, text, random) => 500 + random() * 1100 + Math.min(4500, (text.length / 5 / person(bot.name).voice.wpm) * 60e3 * 0.6);

function msg(t, bot, set, random, delay = 0) {
  const text = speak(t, bot, choose(t, bot, set, random), random);
  return { seat: bot.id, name: bot.name, text, delay: delay + typing(bot, text, random) };
}

const talkers = t => t.players.filter(p => !p.isHero && !p.gone && !p.busted && !(p.awayFor > 0));
/** Would this person say something, for an event that makes an average talker speak with chance `base`? */
const feels = (bot, base, random) => {
  const { talk } = person(bot.name).voice;
  return random() < base * talk * 2.2 * (bot.tilt > 55 ? 1.5 : 1);
};

/* ---------------------------------------------------------------- moments */

/** When you sit down: regulars who know you say so. `people` is your history with them. */
export function greetings(t, people = {}, random = Math.random) {
  const out = [];
  for (const b of talkers(t)) {
    const k = people[b.name];
    const chance = !k ? 0.22 : k.hands > 25 ? 0.75 : 0.45;
    if (out.length >= 2 || !feels(b, chance, random)) continue;
    const set = !k || k.hands < 8 ? LINES.hello : k.net > t.bb * 60 && random() < 0.6 ? LINES.helloRich : k.net < -t.bb * 60 && random() < 0.6 ? LINES.helloPoor : LINES.helloYou;
    out.push(set === LINES.hello && HELLO[b.country] && random() < 0.35
      ? { seat: b.id, name: b.name, text: HELLO[b.country], delay: 1200 + random() * 1500 }
      : msg(t, b, set, random, out.length * 1500 + 600));
  }
  return out;
}

/** People arriving, leaving, rebuying or stepping away. */
export function comings(t, events, people = {}, random = Math.random) {
  const out = [];
  for (const e of events) {
    if (e.kind === 'leave') {
      // They're already gone from the seat, but the goodbye still shows in the chat.
      const bot = { name: e.name, id: e.seat, stack: 1, startStack: 0, tilt: e.why === 'angry' ? 90 : 0, country: person(e.name).country };
      if (!feels(bot, 0.6, random)) continue;
      const set = { ahead: LINES.byeAhead, angry: LINES.byeAngry, broke: LINES.byeBroke }[e.why] || LINES.bye;
      const m = msg(t, bot, set, random);
      out.push({ ...m, text: set === LINES.bye && BYE[bot.country] && random() < 0.25 ? BYE[bot.country] : m.text, delay: 200, gone: true });
      continue;
    }
    const bot = t.players[e.seat];
    if (e.kind === 'join') {
      const k = people[e.name];
      if (feels(bot, k?.hands > 15 ? 0.7 : 0.35, random)) out.push(msg(t, bot, k?.hands > 15 ? LINES.helloYou : LINES.hello, random, 700));
    } else if (feels(bot, 0.6, random)) out.push(msg(t, bot, LINES[e.kind], random));
  }
  return out;
}

/** Someone just acted. */
export function onMove(t, seat, move, random = Math.random) {
  const bot = t.players[seat];
  if (move.reason === 'suspicious' && feels(bot, 0.35, random)) return [msg(t, bot, LINES.suspicious, random)];
  if (move.reason === 'fold_hero' && t.street > 0 && move.hard > 0.3 && feels(bot, 0.3, random)) return [msg(t, bot, LINES.foldHero, random)];
  if (bot.allIn && bot.last?.type === 'allin' && feels(bot, 0.2, random)) return [msg(t, bot, LINES.allin, random)];
  return [];
}

/** You're taking a while. */
export function impatient(t, random = Math.random) {
  const bot = pickFrom(inHand(t).filter(p => !p.isHero), random);
  return bot && feels(bot, 0.22, random) ? [msg(t, bot, LINES.slow, random)] : [];
}

/**
 * The hand is over. `peak` maps seats to their winning chances when the money
 * went in, which tells a bad beat from an ordinary loss.
 */
export function afterHand(t, peak = new Map(), random = Math.random) {
  const r = t.result, out = [];
  if (!r) return out;
  const big = r.pot >= t.bb * 28;
  const winSeat = r.winners[0].seat, winner = t.players[winSeat];
  const losers = t.players.filter(p => !p.isHero && !p.gone && !p.folded && p.hole.length && !r.winners.some(w => w.seat === p.id));
  const say = (bot, set, chance, delay = 0) => { if (out.length < 3 && feels(bot, chance, random)) out.push(msg(t, bot, set, random, delay + out.length * 900)); };

  for (const p of t.players) if (!isCash(t) && !p.isHero && p.busted && p.hole.length) say(p, LINES.outTourney, 0.9);
  if (r.uncontested) {
    if (!winner.isHero && t.revealed.includes(winSeat)) say(winner, LINES.showBluff, 0.6);
  } else {
    let beat = false;
    for (const p of losers) {
      if ((peak.get(p.id) || 0) >= 70 && r.pot >= t.bb * 14) { beat = true; say(p, LINES.badBeat, 1); }
      else if (big && t.lastAgg === p.id && t.community.length === 5 && bestHand([...p.hole, ...t.community]).cat === 0) say(p, LINES.bluffCaught, 0.6);
      else if (big) say(p, LINES.loseBig, 0.55);
    }
    if ((peak.get(0) || 0) >= 70 && !r.winners.some(w => w.seat === 0) && r.pot >= t.bb * 14) beat = true;
    const hero = t.players[0];
    const heroBluffed = hero.hole.length && !hero.folded && !r.mucked && t.track?.lateAgg && winSeat !== 0 && bestHand([...hero.hole, ...t.community]).cat === 0;
    if (!winner.isHero) {
      if (heroBluffed) say(winner, LINES.heroCaught, 0.8, 300);
      else if (beat && (peak.get(winSeat) || 100) <= 32) say(winner, LINES.luckyWin, 0.85, 500);
      else if (big) say(winner, LINES.winBig, 0.45, 400);
    }
    const crowd = talkers(t).filter(p => p.folded && p.id !== winSeat);
    if (crowd.length && (beat || r.pot >= t.bb * 80)) say(pickFrom(crowd, random), LINES.watcher, 0.6, 900);
  }
  t.streak = winSeat === 0 ? (t.streak || 0) + 1 : 0;
  if (t.streak === 4 && talkers(t).length) say(pickFrom(talkers(t), random), LINES.streak, 1, 800);
  return out;
}

/** Quiet moments between hands: someone starts a conversation. */
export function smallTalk(t, random = Math.random) {
  const here = talkers(t);
  if (!here.length || random() > 0.10) return [];
  const starter = here.slice().sort((a, b) => person(b.name).voice.talk - person(a.name).voice.talk)[random() < 0.7 ? 0 : Math.floor(random() * here.length)];
  if (person(starter.name).voice.talk < 0.2) return [];
  if (starter.foldRow >= 9 && random() < 0.7) return [msg(t, starter, LINES.bored, random)];
  const [ask, answers] = pickFrom(TALK, random);
  if ((t.said || []).some(x => ask.includes(x))) return [];
  const out = [msg(t, starter, { any: ask }, random)];
  let at = out[0].delay;
  for (const b of here) {
    if (b === starter || out.length > 3 || !feels(b, 0.55, random)) continue;
    const m = msg(t, b, { any: answers }, random, at + 700);
    at = m.delay;
    out.push(m);
  }
  return out;
}

/** What they held last hand, told the way they'd tell it. */
function confession(t, bot, random) {
  if (t.phase !== 'idle') return pickFrom(['wait and see', 'ask me after', 'nice try'], random);
  if (!bot.hole.length) return pickFrom(['wasnt even in that hand', 'me? nothing, i was out'], random);
  if (t.revealed.includes(bot.id)) return pickFrom(['i showed it', 'you saw it'], random);
  if (random() < 0.4) return pickFrom(['pay to see', 'the nuts obviously', 'secret', 'not telling'], random);
  const names = { 14: 'ace', 13: 'king', 12: 'queen', 11: 'jack', 10: 'ten' };
  const [a, b] = bot.hole.map(c => c.r).sort((x, y) => y - x);
  const n = r => names[r] || String(r);
  return a === b ? `pocket ${n(a)}s, honest` : `${n(a)} ${n(b)}${bot.hole[0].s === bot.hole[1].s ? ' suited' : ''}`;
}

/**
 * Someone answers what you typed. `to` is a seat, when it was aimed at one.
 * @returns {{replies: object[], target: number, mood: number}} mood: how it landed with the target
 */
export function answer(t, text, random = Math.random, to = -1) {
  const here = talkers(t);
  let low = text.toLowerCase();
  if (!here.length) return { replies: [], target: -1, mood: 0 };
  const named = here.find(b => b.id === to) || here.find(b => low.includes(b.name.toLowerCase()) || low.split(/\W+/).some(w => w.length > 3 && b.name.toLowerCase().startsWith(w)));
  if (named) low = low.replace(named.name.toLowerCase(), ' '); // "fish" in a nickname isn't an insult
  const lastTalk = here.find(b => b.name === t.chat?.filter(m => !m.you).at(-1)?.name);
  const rival = here.find(b => t.result?.winners.some(w => w.seat === b.id));
  const target = named || (random() < 0.65 && lastTalk) || rival || here.slice().sort((a, b) => person(b.name).voice.talk - person(a.name).voice.talk)[0];
  const intent = INTENTS.find(i => i.re.test(low));
  const direct = named || /\?/.test(low) || ['hi', 'insult', 'bot', 'had', 'bluff'].includes(intent?.id);
  const { talk } = person(target.name).voice;
  if (intent?.id !== 'bot' && random() > (direct ? 0.6 : 0.3) + talk * 0.5) return { replies: [], target: target.id, mood: intent?.mood || 0 };

  let set = intent || { any: FALLBACK };
  if (intent?.special === 'hi') set = HELLO[target.country] && random() < 0.35 ? { any: [HELLO[target.country]] } : { any: ['hi {hero}', 'hey', 'hello', 'hey {hero}'], grumpy: ['hi'], cocky: ['hey, brought chips?'] };
  if (intent?.special === 'had') set = { any: [confession(t, target, random)] };
  const replies = [msg(t, target, set, random, 400)];
  const second = here.find(b => b !== target && !named && feels(b, 0.18, random));
  if (second && intent && !intent.special) replies.push(msg(t, second, intent, random, replies[0].delay + 600));
  return { replies, target: target.id, mood: intent?.mood || 0 };
}
