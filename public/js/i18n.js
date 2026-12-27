// Languages. The English text is the key; data/cs.js holds the Czech.
//
//   L('Buy in for {x}', { x: '$200' })      fills in values
//   L('{n} {n:hand|hands}', { n: 3 })       picks the right form for a number
//                                           (two forms in English, three in Czech)
import { CS } from './data/cs.js';

let current = 'en';
export const lang = () => current;
export const setLang = l => { current = l === 'cs' ? 'cs' : 'en'; };

const form = n => {
  const x = Math.abs(n);
  if (current === 'cs') return x === 1 ? 0 : x >= 2 && x <= 4 ? 1 : 2;
  return x === 1 ? 0 : 1;
};

export function L(text, vars) {
  const s = current === 'cs' ? CS[text] ?? text : text;
  if (!vars) return s;
  return s.replace(/\{(\w+)(?::([^}]*))?\}/g, (all, k, forms) => {
    if (!(k in vars)) return all;
    if (forms) { const f = forms.split('|'); return f[Math.min(form(vars[k]), f.length - 1)]; }
    return typeof vars[k] === 'number' ? fmt(vars[k]) : vars[k];
  });
}

/* Czech groups thousands with a space and puts the dollar sign last. */
export const fmt = n => {
  const s = Math.round(Number(n) || 0).toLocaleString('en-US');
  return current === 'cs' ? s.replaceAll(',', '\u00a0') : s;
};
const dollars = s => (current === 'cs' ? `${s}\u00a0$` : `$${s}`);
export const cash = n => dollars(fmt(n));
export const signed = n => `${n < 0 ? '−' : '+'}${cash(Math.abs(n))}`;
export const blinds = (sb, bb) => (current === 'cs' ? `${sb}/${bb}\u00a0$` : `$${sb}/$${bb}`);
/** A decimal number, already rounded to a string. */
export const dec = s => (current === 'cs' ? String(s).replace('.', ',') : String(s));
export const locale = () => (current === 'cs' ? 'cs-CZ' : 'en-GB');

/** What someone just did, on the badge above their seat. */
const DID = { Fold: 'Složeno', Call: 'Dorovnáno', Raise: 'Navýšeno', Bet: 'Sázka' };
export const badge = verb => (current === 'cs' && DID[verb]) || L(verb);

const ONE = { Two: 'dvojka', Three: 'trojka', Four: 'čtyřka', Five: 'pětka', Six: 'šestka', Seven: 'sedmička', Eight: 'osmička', Nine: 'devítka', Ten: 'desítka', Jack: 'kluk', Queen: 'dáma', King: 'král', Ace: 'eso' };
const MANY = { Twos: ['dvojky', 'dvojek'], Threes: ['trojky', 'trojek'], Fours: ['čtyřky', 'čtyřek'], Fives: ['pětky', 'pětek'], Sixes: ['šestky', 'šestek'], Sevens: ['sedmičky', 'sedmiček'], Eights: ['osmičky', 'osmiček'], Nines: ['devítky', 'devítek'], Tens: ['desítky', 'desítek'], Jacks: ['kluci', 'kluků'], Queens: ['dámy', 'dam'], Kings: ['králové', 'králů'], Aces: ['esa', 'es'] };
const HANDS = [
  [/^Pair of (\w+)$/, m => `Pár ${MANY[m[1]][1]}`],
  [/^Pocket (\w+)$/, m => `Pár ${MANY[m[1]][1]} v ruce`],
  [/^Two Pair, (\w+) & (\w+)$/, m => `Dva páry, ${MANY[m[1]][0]} a ${MANY[m[2]][0]}`],
  [/^Three (\w+s)$/, m => `Trojice ${MANY[m[1]][1]}`],
  [/^Four (\w+s)$/, m => `Čtveřice ${MANY[m[1]][1]}`],
  [/^Full House, (\w+) over (\w+)$/, m => `Full house, ${MANY[m[1]][0]} a ${MANY[m[2]][0]}`],
  [/^Straight Flush, (\w+) High$/, m => `Čistá postupka, nejvyšší ${ONE[m[1]]}`],
  [/^Straight, (\w+) High$/, m => `Postupka, nejvyšší ${ONE[m[1]]}`],
  [/^Flush, (\w+) High$/, m => `Barva, nejvyšší ${ONE[m[1]]}`],
  [/^(\w+) High$/, m => `Nejvyšší karta ${ONE[m[1]]}`]
];

/** Hand descriptions are stored in English, so stats stay readable after switching language. */
export function handName(label) {
  if (current !== 'cs') return label;
  if (CS[label]) return CS[label];
  for (const [re, f] of HANDS) {
    const m = re.exec(label);
    if (m) try { return f(m); } catch { break; }
  }
  return label;
}
