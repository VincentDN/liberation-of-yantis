/* Service worker (build.py copies it as it is to dist/sw.js). It keeps the files whose name carries a hash of their content: the game
   script, textures, sounds, pictures, models. Same name, same content, so a kept copy is always right and an update only sends what
   changed. GitHub Pages stamps every file as new on each deploy, so without this a player downloads all of it again after every update.
   The page, island.html and version.json are NEVER served from here: the game must not stay on an old version (src/09h-update.js).
   Music streams in ranges and stays with the browser. The live site, /beta/ and /unstable/ share one origin (with other projects too):
   each has its own cache, named after its folder, and only ever clears its own. */
const SCOPE = new URL(self.registration.scope).pathname;
const FAMILY = 'loya-files:' + SCOPE + ':', CACHE = FAMILY + 'v1';
const HASHED = /^((?:game|tex|sfx|maps|icons|guns|fppack|scenery|characters)\/.+)\.[0-9a-f]{8}\.\w+$/;
const stem = (url) => { const p = new URL(url).pathname, m = p.startsWith(SCOPE) && HASHED.exec(p.slice(SCOPE.length)); return m ? m[1] : null; };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(FAMILY) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
/* Keep res and drop the older versions of the same file */
async function keep(c, r, res, name) {
  await c.put(r, res);
  for (const old of await c.keys()) if (old.url !== r.url && stem(old.url) === name) await c.delete(old);
}
self.addEventListener('fetch', (e) => {
  const r = e.request, name = r.method === 'GET' && !r.headers.has('range') && new URL(r.url).origin === location.origin ? stem(r.url) : null;
  if (!name) return; // everything else: the network, as without a service worker
  e.respondWith((async () => {
    let c = null;
    try { c = await caches.open(CACHE); const hit = await c.match(r.url); if (hit) return hit; } catch (err) { c = null; } // storage refused or full: the network
    const res = await fetch(r);
    if (c && res.status === 200) e.waitUntil(keep(c, r, res.clone(), name).catch(() => {}));
    return res;
  })());
});
