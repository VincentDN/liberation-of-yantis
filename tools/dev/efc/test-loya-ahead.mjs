// LoYa: the operator screen fetches the raid's surface photos, sky and light ahead (89z), under the page's own content policy, and the loading then takes no
// file of its own from the line that was fetched. Served from dist with the cache headers of the live site; nothing is fetched for a player who saves data.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { REPO, launchEfcBrowser, seedScript } from './harness.mjs';
const DIST = path.join(REPO, 'dist'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const sent = []; const server = http.createServer((q, s) => {
  const p = path.join(DIST, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { s.writeHead(404); s.end(); return; }
  if (/\/tex\//.test(p)) sent.push(path.basename(p).split('.')[0]);
  s.writeHead(200, { 'Content-Type': TYPE[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); fs.createReadStream(p).pipe(s);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await launchEfcBrowser(['--mute-audio']);
async function open(save) {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } }), page = await ctx.newPage(), bad = []; sent.length = 0;
  page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (/Content Security/.test(m.text())) bad.push(m.text()); });
  await page.addInitScript(`try { localStorage.setItem('dc_settings', JSON.stringify({ quality: 'low', sv: 7, dynres: false, map: 'claudov', mode: 'raid' })); } catch {} window.EFC_TEST = true;
    ${save ? "Object.defineProperty(navigator, 'connection', { value: { saveData: true, addEventListener() {} } });" : ''}` + seedScript());
  await page.goto(url); await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 120000 });
  await page.waitForTimeout(1500); const before = sent.length;
  const want = await page.evaluate(() => { EFC_KITLOAD.off = true; /* the map built behind this screen (99zzb) fetches the same files: 89z alone here */ efcEmit('loya:op', { type: 'raid', map: 'simoun', region: 'khorava', quick: true }); return { screen: UI.screen, keys: efcAheadKeys(MAP_DEFS.simoun) }; });
  // lowest priority: on a busy machine the browser may take its time, so wait for the files themselves
  if (save) await page.waitForTimeout(2500); else for (let i = 0; i < 80 && !want.keys.every((k) => sent.includes(k)); i++) await page.waitForTimeout(500);
  return { page, ctx, bad, want, got: sent.slice(before) };
}
try {
  const a = await open(false); console.log(JSON.stringify({ want: a.want, got: a.got })); assert.equal(a.want.screen, 'loyaop'); assert.ok(a.want.keys.length > 3);
  for (const k of a.want.keys) assert.ok(sent.includes(k), k + ' is fetched on the operator screen');
  const n = sent.length; const d = await a.page.evaluate(async (keys) => { const out = []; for (const k of keys) out.push(!!(await fetchTexPack(k))); return out; }, a.want.keys);
  assert.ok(d.every(Boolean), 'every file arrives'); assert.equal(sent.length, n, 'the loading takes them from the cache'); assert.deepEqual(a.bad, []); await a.ctx.close();
  const b = await open(true); assert.deepEqual(b.got.filter((k) => b.want.keys.includes(k)), [], 'saving data: nothing ahead'); assert.deepEqual(b.bad, []);
  console.log('fetched ahead: OK');
} finally { await browser.close(); server.close(); }
