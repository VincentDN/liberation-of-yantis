// Headless, muted island page test on dist/: new campaign, select a region, launch (loya-op), come back with loya-result, debrief,
// end turn; screenshots at the jam sizes. Usage: python3 build.py && node tools/dev/island/test-page.mjs [--sizes]
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve('dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(8165);
const base = 'http://localhost:8165/';
const browser = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;
const fail = (m) => { failed++; console.error('FAIL', m); };
const sizes = process.argv.includes('--sizes') ? [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]] : [[1920, 1080]];
try {
  for (const [width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.route('**/index.html*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>game</title>' }));
    const t0 = Date.now();
    await page.goto(base + 'island.html#new');
    await page.waitForFunction(() => window.ISLAND_READY, null, { timeout: 120000 });
    console.log(`${width}x${height}: island ready in ${Date.now() - t0} ms`);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `/tmp/island-page-${width}.png` });
    if (width !== 1920) { if (errors.length) fail(`${width}: ${errors.join(' | ')}`); await page.close(); continue; }
    await page.locator('.isl-reg[data-region="agia-marina"]').click();
    await page.getByRole('button', { name: 'Raid the checkpoint', exact: true }).click();
    await page.waitForURL(/index\.html#loya-op/);
    const op = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-op')));
    if (op?.region !== 'agia-marina' || op.map !== 'claudov' || !op.rebel?.perks) fail(`loya-op wrong: ${JSON.stringify(op)}`);
    await page.evaluate((id) => {
      localStorage.setItem('loya-result', JSON.stringify({ opId: id, outcome: 'extracted', kills: 3, xp: 60, carriedValue: 420, items: ['ak74m', 'bandage'] }));
      localStorage.setItem('loya-rebel-look', JSON.stringify({ r1: { bandana: 2, shirt: 1, pants: 0, hat: 1 } }));
    }, op.id);
    await page.goto(base + 'island.html#result');
    await page.waitForFunction(() => window.ISLAND_READY, null, { timeout: 120000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: '/tmp/island-page-debrief.png' });
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1')));
    if (save.regions['agia-marina'].control !== 66) fail(`control not 66: ${save.regions['agia-marina'].control}`);
    if (save.rebels[0].cosmetics?.hat !== 1) fail('rebel look not folded in');
    if (await page.evaluate(() => localStorage.getItem('loya-result'))) fail('loya-result not consumed');
    await page.getByRole('button', { name: 'Back to the island', exact: true }).click();
    await page.waitForTimeout(500);
    await page.keyboard.press('n');
    await page.waitForTimeout(2500);
    const turn = await page.evaluate(() => window.__island.c.turn);
    if (turn !== 3) fail(`turn after N is ${turn}, want 3`);
    await page.screenshot({ path: '/tmp/island-page-turn3.png' });
    if (errors.length) fail(`${width}: ${errors.join(' | ')}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (failed) process.exit(1);
console.log('island page ok');
