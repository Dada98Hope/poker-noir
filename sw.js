// Caches the whole game on first visit so it opens with no connection.
// The two values below are filled in from the files on disk by the local server and the build.
const VERSION = "oAnHNT_bU3lT";
const ASSETS = ["./","cards/argyle.svg","cards/baubles.svg","cards/black.svg","cards/blue.svg","cards/bolt.svg","cards/carbon.svg","cards/cat.svg","cards/checks.svg","cards/cherry.svg","cards/circuit.svg","cards/compass.svg","cards/crown.svg","cards/damask.svg","cards/deco.svg","cards/detective.svg","cards/diamonds.svg","cards/dino.svg","cards/dots.svg","cards/dragon.svg","cards/duck.svg","cards/emerald.svg","cards/fireworks.svg","cards/fox.svg","cards/glass.svg","cards/green.svg","cards/grid.svg","cards/hearts.svg","cards/honey.svg","cards/koi.svg","cards/lanterns.svg","cards/leaves.svg","cards/mandala.svg","cards/marble.svg","cards/monster.svg","cards/moon.svg","cards/night.svg","cards/octopus.svg","cards/onyx-face.svg","cards/onyx.svg","cards/orange.svg","cards/panda.svg","cards/paws.svg","cards/peacock.svg","cards/peaks.svg","cards/pearl.svg","cards/pink.svg","cards/pinstripes.svg","cards/prague.svg","cards/pumpkin.svg","cards/purple.svg","cards/red.svg","cards/robot.svg","cards/rosegold.svg","cards/roses.svg","cards/roulette.svg","cards/ruby.svg","cards/santa.svg","cards/sapphire.svg","cards/skull.svg","cards/smile.svg","cards/snow.svg","cards/stripes.svg","cards/suits.svg","cards/sunset.svg","cards/tartan.svg","cards/tiger.svg","cards/triangles.svg","cards/ufo.svg","cards/vinyl.svg","cards/waves.svg","cards/white.svg","cards/zigzag.svg","css/base.css","css/cards.css","css/lobby.css","css/sheet.css","css/table.css","css/themes.css","css/wide.css","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon.svg","js/app.js","js/career.js","js/data/avatars.js","js/data/changelog.js","js/data/chat.cs.js","js/data/chat.en.js","js/data/cs.js","js/data/decks.js","js/data/players.js","js/data/regulars.js","js/data/tiers.js","js/engine/bot.js","js/engine/cards.js","js/engine/chat.js","js/engine/field.js","js/engine/people.js","js/engine/reactions.js","js/engine/table.js","js/i18n.js","js/main.js","js/save.js","js/store.js","js/ui/cardStyle.js","js/ui/cardView.js","js/ui/career.js","js/ui/changelog.js","js/ui/dom.js","js/ui/field.js","js/ui/game.js","js/ui/lobby.js","js/ui/players.js","js/ui/prefs.js","js/ui/saves.js","js/ui/settings.js","js/ui/sfx.js","js/ui/sheet.js","js/ui/stats.js","js/ui/tableView.js","manifest.webmanifest"];
const CACHE = `poker-noir-${VERSION}`;

/** Download whatever is missing. Another game on the same address may have cleared our copy. */
async function restore() {
  const cache = await caches.open(CACHE);
  const have = new Set((await cache.keys()).map(r => r.url));
  const missing = ASSETS.filter(a => !have.has(new URL(a, location.href).href));
  if (missing.length) await cache.addAll(missing.map(url => new Request(url, { cache: 'reload' })));
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await restore();
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('poker-noir-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.waitUntil(restore().catch(() => {})); // offline: nothing to do
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
