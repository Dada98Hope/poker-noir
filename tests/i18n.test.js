import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CS } from '../public/js/data/cs.js';
import * as EN_CHAT from '../public/js/data/chat.en.js';
import * as CS_CHAT from '../public/js/data/chat.cs.js';
import { PERSONALITIES, TEMPERS } from '../public/js/data/players.js';
import { BACKS, FACES } from '../public/js/data/decks.js';
import { CHANGELOG } from '../public/js/data/changelog.js';
import { HAND_NAMES, bestHand, makeCard } from '../public/js/engine/cards.js';
import { L, blinds, cash, handName, setLang, signed } from '../public/js/i18n.js';

const root = new URL('../public/', import.meta.url);
const files = readdirSync(new URL('js', root), { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('data'));
const read = f => readFileSync(new URL(f, root), 'utf8');

/** Every string literal inside L( … ) up to its first argument's end. */
function keysIn(src) {
  src = src.replace(/^\/\/.*$/gm, '');
  const out = [];
  for (const m of src.matchAll(/\bL\(/g)) {
    let i = m.index + 2, depth = 1;
    while (depth && i < src.length) {
      const c = src[i];
      if (c === "'" || c === '"') {
        let j = i + 1;
        while (src[j] !== c) j += src[j] === '\\' ? 2 : 1;
        if (src[i - 1] !== '[') out.push(src.slice(i + 1, j).replaceAll("\\'", "'"));
        i = j;
      } else if (c === ',' && depth === 1) break;
      else if (c === '(') depth++;
      else if (c === ')') depth--;
      i++;
    }
  }
  return out;
}

test('every text has a Czech version', () => {
  const keys = new Set(files.flatMap(f => keysIn(read(`js/${f}`))));
  for (const m of read('index.html').matchAll(/<[^>]*data-l[^>]*>([^<]*)/g)) {
    for (const a of m[0].matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)) keys.add(a[1]);
    if (!m[0].includes('aria-label') && m[1].trim()) keys.add(m[1]);
  }
  for (const p of PERSONALITIES) keys.add(p.name).add(p.desc);
  for (const p of TEMPERS) keys.add(p.name);
  for (const p of [...FACES, ...BACKS]) keys.add(p.name);
  for (const n of HAND_NAMES) keys.add(n);
  const grab = (f, re) => { for (const m of read(f).matchAll(re)) keys.add(m[1] ?? m[2]); };
  grab('js/engine/bot.js', /summary: (?:s\.caught \? )?'([^']+)'|summary: "([^"]+)"/g);
  grab('js/engine/table.js', /verb: (?:p\.allIn \? '[^']+' : )?(?:opening \? '[^']+' : )?'([^']+)'/g);
  grab('js/ui/stats.js', /return '([^']+)'/g);
  grab('js/ui/stats.js', /fig\(.+?, '([^']+)'[,)]/g);
  grab('js/ui/prefs.js', /name: '([^']+)'/g);
  grab('js/ui/settings.js', /^  \['\w+', '([^']+)'/gm);
  grab('js/ui/tableView.js', /\w+: \['([A-Z][a-z]+)', '#/g);
  grab('js/ui/saves.js', /^  \w+: ['"](.+)['"],?$/gm);
  assert.ok(keys.size > 280, `${keys.size}`);
  assert.deepEqual([...keys].filter(k => k && !(k in CS)), []);
});

test('Czech keeps every placeholder and has three plural forms', () => {
  const names = s => [...new Set([...s.matchAll(/\{(\w+)[:}]/g)].map(m => m[1]))].sort().join();
  for (const [en, cs] of Object.entries(CS)) {
    assert.equal(names(cs), names(en), en);
    for (const m of cs.matchAll(/\{\w+:([^}]+)\}/g)) assert.equal(m[1].split('|').length, 3, cs);
    assert.ok(!/"/.test(cs), cs); // used inside attributes
  }
  for (const r of CHANGELOG) assert.equal(r.cs.changes.length, r.changes.length, r.version);
});

test('numbers, plurals and hand names follow the language', () => {
  const kings = bestHand(['13s', '13h', '10d', '10c', '4s'].map(x => makeCard(Number(x.slice(0, -1)), x.at(-1)))).label;
  assert.equal(cash(12500), '$12,500');
  assert.equal(handName(kings), kings);
  setLang('cs');
  try {
    assert.equal(cash(12500), '12\u00a0500\u00a0$');
    assert.equal(signed(-50), '−50\u00a0$');
    assert.equal(blinds(5, 10), '5/10\u00a0$');
    assert.deepEqual([1, 3, 5, 0].map(n => L('{n} {n:hand|hands}', { n })), ['1 hand', '3 handy', '5 handů', '0 handů']);
    assert.equal(handName(kings), 'Dva páry, králové a desítky');
    assert.equal(handName('Three Sixes'), 'Trojice šestek');
    assert.equal(handName('Ace High'), 'Nejvyšší karta eso');
    assert.equal(handName('something else'), 'something else');
  } finally { setLang('en'); }
});

test('chat has the same moments in both languages', () => {
  for (const k of ['LINES', 'REPLY']) assert.deepEqual(Object.keys(CS_CHAT[k]).sort(), Object.keys(EN_CHAT[k]).sort());
  // Every temperament has its own way of saying things, in both.
  for (const { id } of TEMPERS) {
    const own = book => Object.entries({ ...book.LINES, ...book.REPLY }).filter(([, set]) => set[id]).length;
    assert.ok(own(EN_CHAT) >= 12 && own(CS_CHAT) >= 12, id);
  }
  assert.ok(CS_CHAT.TALK.length >= 15 && EN_CHAT.TALK.length >= 15);
  for (const k of Object.keys(CS_CHAT.SLOVAK)) assert.ok(k in CS_CHAT.LINES || k in CS_CHAT.REPLY, k);
});
