// Screenshots of the island's soldiers and columns (island/view-test.html), headless and muted: the whole island at 1920x1080 and 1024x640,
// close-ups of the band and of a column, a column caught mid-drive, and the view after the moves. Fails on page errors.
// Usage: node tools/dev/island/view-soldiers-shot.mjs [suffix] [only-shot-name,...]   -> /tmp/island-soldiers-<name><suffix>.png
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = createRequire(path.join(process.execPath, '../../lib/node_modules/'))('playwright');
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const PORT = 8161;
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg', '.css': 'text/css'};
const suffix = process.argv[2] || '';
const only = process.argv[3] ? process.argv[3].split(',') : null;

// [name, width, height, query, action]: action runs in the page after it is ready ('drive': start the column move and shoot mid-way;
// 'wreck': the camera goes to the ambush wrecks at Pelekas). '&follow' in the query: the camera goes to the moving party before the shot.
const SHOTS = [
  ['1920', 1920, 1080, ''],
  ['1024', 1024, 640, ''],
  ['band', 1920, 1080, '?at=band&zoom=70'],
  ['column', 1920, 1080, '?at=c1&zoom=60'],
  ['drive', 1920, 1080, '?motion&at=c1&zoom=90', 'drive'],
  ['walk', 1280, 720, '?motion&at=band&zoom=45', 'walk'],
  ['moved', 1920, 1080, '?move'],
  ['band-near', 1280, 720, '?at=band&zoom=30'],
  ['truck-near', 1280, 720, '?at=c2&zoom=40'],
  ['moved-1024', 1024, 640, '?move&focus=korfos&zoom=110'],
  ['drive-near', 1280, 720, '?motion&at=c1&zoom=38&follow', 'drive'],
  ['wreck', 1280, 720, '?zoom=34', 'wreck'],
];

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return void res.writeHead(404).end();
  res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(PORT, r));
const browser = await playwright.chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errors = [];
try {
  for (const [name, w, h, query, action] of SHOTS) {
    if (only && !only.includes(name)) continue;
    const page = await browser.newPage({viewport: {width: w, height: h}, deviceScaleFactor: 1});
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    page.on('console', m => m.type() === 'error' && errors.push(`${name} console: ${m.text()}`));
    page.on('requestfailed', r => errors.push(`${name} request failed: ${r.url()}`));
    page.on('response', r => r.status() >= 400 && errors.push(`${name} ${r.status()}: ${r.url()}`));
    const t0 = Date.now();
    await page.goto(`http://localhost:${PORT}/island/view-test.html${query}`, {waitUntil: 'commit', timeout: 120000});
    await page.waitForFunction(() => window.ISL_READY, null, {timeout: 180000});
    if (action === 'wreck') {
      await page.waitForFunction(() => {
        let w = null;
        window.ISL_VIEW.debug.scene.traverse(o => o.name === 'wreck' && (w = o));
        if (!w) return false;
        const p = w.getWorldPosition(w.position.clone());
        Object.assign(window.ISL_VIEW.debug.cam, {x: p.x, z: p.z, tx: p.x, tz: p.z});
        return true;
      }, null, {timeout: 60000});
      await page.waitForTimeout(1500);
    } else if (action) {
      // the column drives from Fort Orion toward Korfos, or the band walks to Pelekas; SwiftShader frames are slow, so the shot waits on
      // the party's progress (a few map units under way), not on the clock
      const who = action === 'drive' ? 'c1' : 'band';
      await page.evaluate(follow => (window.ISL_FOLLOW = follow), query.includes('follow'));
      await page.evaluate(who => {
        const v = window.ISL_VIEW;
        window.ISL_FROM = v.debug.parties.where(who);
        if (who === 'c1') v.moveColumns([{id: 'c1', from: 'fort-orion', to: 'korfos'}]);
        else v.moveBand('korfos', 'pelekas');
      }, who);
      // once under way, the parties and the soldiers' clips are frozen where they are (the frame keeps drawing) for the screenshot
      await page.waitForFunction(
        ([who, far]) => {
          const d = window.ISL_VIEW.debug;
          if (d.parties.where(who).distanceTo(window.ISL_FROM) <= far) return false;
          d.parties.update = d.soldiers.update = () => {};
          if (who === 'band' || window.ISL_FOLLOW) {
            const p = d.parties.where(who); // the camera goes to the walking band (or the moving party, with &follow)
            Object.assign(d.cam, {x: p.x, z: p.z, tx: p.x, tz: p.z});
          }
          return true;
        },
        [who, who === 'c1' ? 20 : 6],
        {polling: 'raf', timeout: 60000},
      );
      await page.waitForTimeout(800);
    } else await page.waitForTimeout(1500);
    const info = await page.evaluate(() => window.ISL_VIEW.debug.soldiers?.source);
    const out = `/tmp/island-soldiers-${name}${suffix}.png`;
    await page.screenshot({path: out});
    console.log(`${out} (${((Date.now() - t0) / 1000).toFixed(1)} s, motion: ${info})`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
