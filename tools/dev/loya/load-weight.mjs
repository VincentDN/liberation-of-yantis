// What a player downloads: bytes fetched to reach the main menu, then on leaving it (guns, heads, rifle meshes: src/efc/00b-efc-lazy.js),
// then to start a raid (map, sounds), against the size of dist/.
// and the island page on its own (island.html, a second page: what it shares with the first is counted again only if the browser would fetch it).
// Serves dist/ over http as GitHub Pages does, gzip included (checked against the live site, 22 Dec 2026: .js, .json, .css, .html, .svg and .glb
// come compressed; pictures and sound as they are), boots headless, sums what goes over the line. Usage: node tools/dev/loya/load-weight.mjs [map=simoun]
// ALL=1 lists every file.
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(fileURLToPath(import.meta.url), '../../../..');
const root = join(REPO, 'dist'), map = process.argv[2] || 'simoun';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const packed = new Map(), sent = new Map(); // file -> its gzip; address -> bytes on the line
const server = createServer((req, res) => {
  const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try {
    if (!p.startsWith(root + sep) && p !== root) throw 0;
    const st = statSync(p); if (!st.isFile()) throw 0;
    let body = readFileSync(p); const zip = /\.(html|m?js|json|css|glb|svg)$/.test(p); if (zip) { if (!packed.has(p)) packed.set(p, gzipSync(body)); body = packed.get(p); }
    sent.set(new URL(req.url, 'http://x').pathname, body.length);
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream', 'content-length': body.length, ...(zip ? { 'content-encoding': 'gzip' } : {}) }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/index.html`;
process.env.EFC_TEST_URL = url;
const { openGame, startSolo, simRun } = await import('../efc/harness.mjs'); // reads EFC_TEST_URL when loaded

const seen = new Map(); let phase = 'menu';
/* What was sent since the last call belongs to the phase that ends now */
const close = () => { for (const [p, n] of sent) if (!seen.has(p)) seen.set(p, { n, phase }); };
const { browser, page, errors } = await openGame({ settings: { map, mode: 'raid' }, noMap: true, w: 960, h: 540, keepCsp: true, init: 'window.EFC_LAZY_TEST = true;' }).catch(async (e) => { server.close(); throw e; });
await page.waitForTimeout(4000); // anything the menu fetches once idle
close(); phase = 'lazy';
const lazyMs = await page.evaluate(async () => { await efcLazyStart('load-weight'); return EFC_LAZY.ms; });
await page.waitForTimeout(500);
close(); phase = 'raid';
await page.evaluate((m) => mapEnsure(m), map);
await startSolo(page); close(); phase = 'after';
await simRun(page, 5); await page.waitForTimeout(8000); close();
// the island, as a new player's browser: nothing kept
await page.close(); sent.clear(); const isle = await (await browser.newContext()).newPage(); isle.on('pageerror', (e) => errors.push(e.message));
await isle.goto(url.replace('index.html', 'island.html#new')); await isle.waitForFunction(() => window.PARP_MAP?.campaign, null, { timeout: 120000 }); await isle.waitForTimeout(2000);
const island = new Map(sent); sent.clear();
for (const end = Date.now() + 240000; ; await isle.waitForTimeout(1000)) {
  if (['done', 'off'].includes(await isle.evaluate(() => import('pp/loya/ahead.js').then((m) => m.AHEAD.state)))) break;
  if (Date.now() > end) { errors.push('the island never finished fetching ahead'); break; }
}
const ahead = new Map([...sent].filter(([p]) => !island.has(p)));
await browser.close(); server.close();

let total = 0; const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else total += s.size; } };
walk(root);
const mb = (n) => (n / 1e6).toFixed(2) + ' MB', sum = (ph) => [...seen.values()].filter((v) => v.phase === ph).reduce((s, v) => s + v.n, 0);
const names = { menu: 'to the main menu', lazy: `leaving the menu (guns, heads, rifle meshes; ${lazyMs} ms here)`, raid: `then until a ${map} raid begins`, after: 'during its first seconds', island: 'the island page on its own', ahead: 'fetched while the island map is on screen (island/loya/ahead.js)' };
for (const [p, n] of ahead) seen.set('ahead: ' + p, { n, phase: 'ahead' });
for (const [p, n] of island) seen.set('island: ' + p, { n, phase: 'island' });
for (const ph of Object.keys(names)) {
  console.log(`${names[ph]}: ${mb(sum(ph))}, ${[...seen.values()].filter((v) => v.phase === ph).length} files`);
  for (const [p, v] of [...seen].filter(([, v]) => v.phase === ph).sort((a, b) => b[1].n - a[1].n).slice(0, process.env.ALL ? 999 : 14)) console.log(`  ${mb(v.n).padStart(8)}  ${p}`);
}
const left = [...seen].filter(([p, v]) => ['lazy', 'raid', 'after'].includes(v.phase) && !ahead.has(p) && !island.has(p));
console.log(`a first ${map} raid from the island, after that: ${mb(left.reduce((n, [, v]) => n + v.n, 0))} left to fetch (${left.map(([p]) => p.split('/').pop().split('.')[0]).join(', ')})`);
console.log(`dist/ on disk: ${mb(total)}`);
if (errors.length) { console.error(errors.slice(0, 10).join('\n')); process.exit(1); }
