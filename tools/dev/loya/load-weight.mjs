// What a player downloads: bytes fetched to reach the main menu, then on leaving it (guns, heads, rifle meshes: src/efc/00b-efc-lazy.js),
// then to start a raid (map, sounds), against the size of dist/.
// Serves dist/ over http (same origin rules as Pages), boots headless, sums response bodies. Usage: node tools/dev/loya/load-weight.mjs [map=simoun]
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(fileURLToPath(import.meta.url), '../../../..');
const root = join(REPO, 'dist'), map = process.argv[2] || 'simoun';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try {
    if (!p.startsWith(root + sep) && p !== root) throw 0;
    const st = statSync(p); if (!st.isFile()) throw 0;
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream', 'content-length': st.size }); res.end(readFileSync(p));
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/index.html`;
process.env.EFC_TEST_URL = url;
const { openGame, startSolo, simRun } = await import('../efc/harness.mjs'); // reads EFC_TEST_URL when loaded

const seen = new Map(); let phase = 'menu';
const tally = (page) => page.on('response', async (r) => {
  const u = new URL(r.url()); if (seen.has(u.pathname)) return;
  let n = +(r.headers()['content-length'] || 0); if (!n) { try { n = (await r.body()).length; } catch { n = 0; } }
  seen.set(u.pathname, { n, phase });
});
const { browser, page, errors } = await openGame({ settings: { map, mode: 'raid' }, noMap: true, w: 960, h: 540, keepCsp: true, init: 'window.EFC_LAZY_TEST = true;' }).catch(async (e) => { server.close(); throw e; });
tally(page); // late listener: re-read what was fetched for the menu from the performance timeline
const early = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => [new URL(e.name).pathname, e.encodedBodySize || e.decodedBodySize || 0])
  .concat([[location.pathname, performance.getEntriesByType('navigation')[0].decodedBodySize || 0]]));
for (const [p, n] of early) if (!seen.has(p)) seen.set(p, { n, phase: 'menu' });
await page.waitForTimeout(4000); // anything the menu fetches once idle
phase = 'lazy';
const lazyMs = await page.evaluate(async () => { await efcLazyStart('load-weight'); return EFC_LAZY.ms; });
await page.waitForTimeout(500);
phase = 'raid';
await page.evaluate((m) => mapEnsure(m), map);
await startSolo(page); await simRun(page, 5); await page.waitForTimeout(4000);
await browser.close(); server.close();

let total = 0; const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else total += s.size; } };
walk(root);
const mb = (n) => (n / 1e6).toFixed(1) + ' MB', sum = (ph) => [...seen.values()].filter((v) => v.phase === ph).reduce((s, v) => s + v.n, 0);
for (const ph of ['menu', 'lazy', 'raid']) {
  console.log(`${ph === 'menu' ? 'to the main menu' : ph === 'lazy' ? `leaving the menu (guns, heads, rifle meshes; ${lazyMs} ms here)` : `then a ${map} raid`}: ${mb(sum(ph))}`);
  for (const [p, v] of [...seen].filter(([, v]) => v.phase === ph).sort((a, b) => b[1].n - a[1].n).slice(0, 12)) console.log(`  ${mb(v.n).padStart(8)}  ${p}`);
}
console.log(`dist/ on disk: ${mb(total)}`);
if (errors.length) { console.error(errors.slice(0, 10).join('\n')); process.exit(1); }
