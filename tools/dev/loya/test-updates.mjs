// What an update costs a player (S79), on a copy of dist/ served from a folder like GitHub Pages, every file stamped as new: the second visit
// takes the game script and the other hashed files from the service worker; an update of the script sends the page and that script only and drops the
// old one; a page kept from before the update, whose script is gone, opens itself again once, then says so and opens the new page by itself once the site has it.
// Run after python3 build.py: node tools/dev/loya/test-updates.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = mkdtempSync(join(tmpdir(), 'loya-updates-')); cpSync(resolve(fileURLToPath(import.meta.url), '../../../../dist'), root, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
let hits = [];
const server = createServer((q, r) => {
  const u = new URL(q.url, 'http://x').pathname, p = resolve(root, '.' + u.replace(/^\/site/, '').replace(/\/$/, '/index.html'));
  try {
    if (!u.startsWith('/site/') || !p.startsWith(root + sep) || !statSync(p).isFile()) throw 0;
    hits.push(p.slice(root.length + 1)); r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(p));
  } catch { hits.push('404 ' + u); r.writeHead(404); r.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/site/`;
const browser = await chromium.launch({ executablePath: process.env.EFC_CHROMIUM || undefined, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage(); page.setDefaultTimeout(90000);
await page.addInitScript(() => { window.EFC_TEST = true; });
const menu = () => page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { polling: 300 });
const visit = async () => { hits = []; await page.goto(url); await menu(); await page.waitForTimeout(1500); };
const kept = () => page.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const q of await (await caches.open(k)).keys()) out.push(new URL(q.url).pathname.replace('/site/', '')); return out; });
const game = readdirSync(join(root, 'game')).find((f) => f.startsWith('game.')); // (beside it lies core2.*.js, the second core's page)
try {
  await visit(); assert.ok(hits.includes('game/' + game), 'first visit: the script comes from the site');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(() => caches.open('someone-elses-cache'));
  await visit(); // fills the cache
  await page.waitForTimeout(1500);
  await visit();
  const again = hits.filter((f) => /\.[0-9a-f]{8}\.\w+$/.test(f) && !f.startsWith('music/'));
  assert.deepEqual(again, [], 'later visit: no hashed file is sent again');
  assert.ok(hits.includes('index.html'), 'the page itself always comes from the site');

  // an update that changes the game script
  const next = 'game.0123abcd.js', index = join(root, 'index.html'), old = readFileSync(index, 'utf8');
  renameSync(join(root, 'game', game), join(root, 'game', next)); writeFileSync(index, old.replaceAll(game, next));
  await visit(); await page.waitForTimeout(1000);
  assert.deepEqual(hits.filter((f) => /\.[0-9a-f]{8}\.\w+$/.test(f) && !f.startsWith('music/')), ['game/' + next], 'an update sends the new script and nothing else that is hashed');
  const K = await kept(); assert.ok(K.includes('game/' + next) && !K.includes('game/' + game), 'the old script is dropped from the cache');
  assert.ok(await page.evaluate(() => caches.has('someone-elses-cache')), 'other caches of the origin are left alone');

  // a page from before the update, whose script is on neither the site nor the disk: opened again once with ?v=, then a message until the site hands out the new page
  writeFileSync(index, old); await page.goto('about:blank'); hits = [];
  await page.goto(url + '#loya-op', { waitUntil: 'load' }); await page.waitForURL(/\?v=\d+#loya-op$/);
  await page.waitForFunction(() => /did not load/.test(document.getElementById('loadMsg').textContent));
  assert.equal(hits.filter((f) => f === 'index.html').length, 2, 'opened again once, not in a loop');
  await page.waitForTimeout(12000); assert.ok(await page.evaluate(() => /did not load/.test(document.getElementById('loadMsg').textContent)), 'still the old page: it waits, without reloading');
  writeFileSync(index, old.replaceAll(game, next)); await menu(); // nobody presses anything
  assert.ok(page.url().endsWith('#loya-op'), 'the address keeps its hash');
  assert.ok(!/[?&]v=/.test(page.url()), 'the address is clean again');

  // a page left open hears of a new version (version.json beside the page): it waits while the stash is open, and loads it at the main menu
  await page.goto('about:blank'); await visit(); await page.evaluate(() => { UI.screen = 'hideout'; });
  const j = JSON.parse(readFileSync(join(root, 'version.json'), 'utf8')); writeFileSync(join(root, 'version.json'), JSON.stringify({ ...j, build: 'abcdef012345' }));
  await page.evaluate(() => updCheck(true)); await page.waitForTimeout(1500);
  assert.ok(await page.evaluate(() => UPD.pending && !!UPD.el && !UPD.el.classList.contains('hidden')), 'the banner says so in the stash, without a reload');
  hits = []; await Promise.all([page.waitForRequest(/\?v=abcdef012345/), page.evaluate(() => { UI.screen = 'main'; })]); await menu();
  assert.ok(hits.includes('index.html'), 'the main menu loads the new version');
  console.log('updates: ok (second visit from the cache, an update sends the changed script only, a stale page recovers, an open page updates itself at the main menu)');
} finally { await browser.close(); server.close(); rmSync(root, { recursive: true, force: true }); }
