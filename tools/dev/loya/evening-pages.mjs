// The campaign's evening in one tab (GREATEST.md W52): island page, game page with a loaded map, island page and so on, as the campaign really
// switches. Each page starts empty, so what could climb is what the browser keeps of the pages left behind (its back/forward cache, which
// Playwright turns off and the small headless browser lacks: this starts the full one with it on). Prints the memory of the browser's processes after each page. Headless, muted.
// Fails when a page was kept or the third turn stands more than 400 MB above the second.
// Usage: python3 build.py; node tools/dev/loya/evening-pages.mjs [turns=4] ; NOCACHE=1 with that cache off, for comparing
import assert from 'node:assert/strict'; import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
import { REPO } from '../efc/harness.mjs'; import { homeSave } from '../efc/loya-home-save.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.join(REPO, 'dist'), turns = +(process.argv[2] || 4), mark = '--efc-evening=' + process.pid;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { const p = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])) || 'index.html'); fs.readFile(p.endsWith('/') ? p + 'index.html' : p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }).listen(0);
const U = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.EFC_CHROMIUM || chromium.executablePath(), ignoreDefaultArgs: ['--headless', ...(process.env.NOCACHE ? [] : ['--disable-back-forward-cache'])], args: ['--headless=new', ...(process.env.NOCACHE ? [] : ['--enable-features=BackForwardCache']), '--mute-audio', mark, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } }); page.setDefaultTimeout(300000); const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(([s, c]) => { if (!localStorage.getItem('dc_settings')) { localStorage.setItem('dc_settings', s); localStorage.setItem('loya-campaign-v1', c); } window.MATCH_COUNTDOWN = 0; addEventListener('pagehide', (e) => { sessionStorage.setItem('kept', (sessionStorage.getItem('kept') || '') + (e.persisted ? 'k' : '-')); }); }, [JSON.stringify({ quality: 'low', sv: 7, dynres: false, eco: false, map: 'claudov', mode: 'raid', difficulty: 1 }), JSON.stringify(homeSave())]);
const rss = () => { const by = {}; for (const d of fs.readdirSync('/proc').filter((q) => /^\d+$/.test(q))) try {
  const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'), st = fs.readFileSync(`/proc/${d}/status`, 'utf8'); let q = d, ours = false;
  for (let k = 0; k < 6 && +q > 1 && !ours; k++) { ours = fs.readFileSync(`/proc/${q}/cmdline`, 'utf8').includes(mark); q = /PPid:\s+(\d+)/.exec(fs.readFileSync(`/proc/${q}/status`, 'utf8'))[1]; }
  const t = (/--type=([a-z-]+)/.exec(cmd) || [])[1]; if (ours && (t === 'renderer' || t === 'gpu-process')) (by[t] ||= []).push(Math.round(+(/VmRSS:\s+(\d+)/.exec(st) || [0, 0])[1] / 1024)); } catch { /* gone */ } for (const k in by) by[k].sort((a, b) => b - a); return by; };
const sums = []; const say = async (n) => { await page.waitForTimeout(3000); const m = rss(); if (/game/.test(n)) sums.push(Object.values(m).flat().reduce((a, b) => a + b, 0)); console.log(n, JSON.stringify(m), 'pages kept (k) or let go (-):', await page.evaluate(() => sessionStorage.getItem('kept') || '')); };
await page.goto(U + '/island.html');
for (let i = 1; i <= turns; i++) {
  await page.waitForFunction(() => window.PARP_MAP?.campaign); await say(`turn ${i} island`);
  await page.waitForSelector('.loya-walk-camp', { state: 'attached' }); await page.evaluate(() => setTimeout(() => document.querySelector('.loya-walk-camp').click(), 0));
  await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'playing' && EFC_HOME.on, null, { polling: 300 }); await say(`turn ${i} game`);
  await Promise.all([page.waitForURL(/island\.html/), page.evaluate(() => { setTimeout(() => efcCall('raid:leave'), 0); })]);
}
await page.waitForFunction(() => window.PARP_MAP?.campaign); await say('last island'); const kept = await page.evaluate(() => sessionStorage.getItem('kept'));
console.log('errors', JSON.stringify(errors.slice(0, 4))); await browser.close(); srv.close();
if (!process.env.NOCACHE) {
  assert.ok(!/k/.test(kept), 'the browser kept no page that was left: ' + kept); assert.deepEqual(errors, []);
  if (sums.length > 2) assert.ok(sums.at(-1) - sums[1] < 400, `the game page weighs the same every time, in MB: ${sums}`);
  console.log('evening-pages ok', sums.join(' '));
}
