// A/B review page (tools/dev/loya/ab_review.py): both builds reach the firing range, A/B flips carry the gun and the view.
// Needs a round in docs/loya/ab/active.json and `EFC_AB=1 python3 build.py`. AB_SHOTS=<dir> writes a screenshot per side.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { REPO, launchEfcBrowser } from '../efc/harness.mjs';

const DIST = path.join(REPO, 'dist');
assert.ok(fs.existsSync(path.join(DIST, 'ab.html')), 'dist/ab.html missing: EFC_AB=1 python3 build.py with docs/loya/ab/active.json');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(DIST) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
const browser = await launchEfcBrowser(['--mute-audio']);
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.addInitScript(`try{if(!localStorage.getItem('dc_settings'))localStorage.setItem('dc_settings', JSON.stringify({quality:'low',dynres:false}))}catch(e){}; window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;`);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/ab.html`);
  const t0 = Date.now();
  await page.waitForFunction(() => !document.getElementById('ba').disabled && !document.getElementById('bb').disabled, null, { timeout: 600000, polling: 1000 });
  console.log('both builds in the range after', Math.round((Date.now() - t0) / 1000), 's');
  const fr = (id) => page.frame({ url: new RegExp(id + '\\.html') });
  const A = fr('ab-a'), B = fr('ab-b');
  const gun = await A.evaluate(() => efcRangeWeaponKeys().find((k) => WEAPONS[k].cat === 'ar') || efcRangeWeaponKeys()[0]);
  await A.evaluate((g) => { efcRangeTake(g); PL.yaw = 1.1; PL.pitch = -0.2; PL.ent.pos.x += 0.7; }, gun);
  const before = await A.evaluate(() => ({ x: PL.ent.pos.x, yaw: PL.yaw, fov: VM.fovHip }));
  await page.click('#bb');
  await page.waitForTimeout(500);
  const after = await B.evaluate(() => ({ gun: curW().def.id, x: PL.ent.pos.x, yaw: PL.yaw, fov: VM.fovHip }));
  assert.equal(after.gun, gun, 'B holds the gun A held');
  assert.ok(Math.abs(after.x - before.x) < 0.05 && Math.abs(after.yaw - before.yaw) < 1e-6, 'B stands where A stood');
  assert.equal(await page.evaluate(() => [document.getElementById('fb').classList.contains('on'), document.getElementById('fa').classList.contains('on')].join()), 'true,false');
  if (process.env.AB_SHOTS) {
    fs.mkdirSync(process.env.AB_SHOTS, { recursive: true });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(process.env.AB_SHOTS, 'ab-b.png') });
    await page.click('#ba'); await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(process.env.AB_SHOTS, 'ab-a.png') });
    await page.hover('#ba'); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(process.env.AB_SHOTS, 'ab-tooltip.png') });
  }
  assert.deepEqual(errors, [], 'no page errors');
  console.log('ab review ok', JSON.stringify({ gun, fovA: before.fov, fovB: after.fov }));
} finally {
  await browser.close();
  server.close();
}
