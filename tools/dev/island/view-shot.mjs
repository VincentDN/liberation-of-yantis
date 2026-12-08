// Screenshot the island view test page (island/view-test.html) headless and muted at 1920x1080 and 1024x640; fails on page errors.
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
const PORT = 8160;
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.css': 'text/css'};
const query = process.argv[2] || '';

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
  for (const [w, h, name] of [[1920, 1080, 'island-view-1920'], [1024, 640, 'island-view-1024']]) {
    const page = await browser.newPage({viewport: {width: w, height: h}, deviceScaleFactor: 1});
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    page.on('console', m => m.type() === 'error' && errors.push(`${name} console: ${m.text()}`));
    page.on('requestfailed', r => errors.push(`${name} request failed: ${r.url()}`));
    page.on('response', r => r.status() >= 400 && errors.push(`${name} ${r.status()}: ${r.url()}`));
    const t0 = Date.now();
    await page.goto(`http://localhost:${PORT}/island/view-test.html${query}`, {waitUntil: 'commit', timeout: 120000});
    await page.waitForFunction(() => window.ISL_READY, null, {timeout: 120000});
    await page.waitForTimeout(1500);
    const picked = await page.evaluate(() => window.ISL_PICK);
    if (picked) console.log(`${name} pick centre, corner: ${JSON.stringify(picked)}`);
    const out = `/tmp/${name}${process.argv[3] || ''}.png`;
    await page.screenshot({path: out});
    console.log(`${out} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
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
