// Caught by hunters with nobody fit, headless and muted: a save stuck on that panel (every button was off until 22 Dec 2026) opens with one
// that works; the band gets away, part of the stash stays behind, time runs again, and a reload does not bring the panel back.
// Usage: python3 build.py; node tools/dev/island/test-scatter.mjs [dist]   SHOT_DIR=dir writes a PNG.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR, KEY = 'loya-campaign-v1';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}/island.html`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [], pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1});
pg.on('pageerror', e => errs.push(e.message));
const ready = () => pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000});
const saved = () => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
try {
  await pg.addInitScript(k => { const s = sessionStorage.getItem('put'); if (s) { sessionStorage.removeItem('put'); localStorage.setItem(k, s); } }, KEY);
  await pg.goto(`${U}#new`); await ready();
  const c = await saved(), [x, z] = [-60, 40];
  c.world.openingSeen = true; c.world.heat = 30; c.world.party = {x, z, route: null}; c.stash = {ak74: 7, medkit: 1};
  c.world.hunters = {raiders: {x: x + 6, z, hunting: true, seen: {x, z}}};
  for (const [i, f] of Object.values(c.band.fighters).entries()) Object.assign(f, {wounded: true, healIn: i ? 24 : 48});
  await pg.evaluate(s => sessionStorage.setItem('put', s), JSON.stringify(c));
  await pg.goto(U); await ready();
  await pg.waitForSelector('.encounter:not([hidden])', {timeout: 60000});
  const on = await pg.$$eval('.enc-actions button:not([disabled])', l => l.map(e => e.textContent));
  assert.deepEqual(on, ['Scatter into the hills']);
  assert.equal(await pg.evaluate(() => document.activeElement.id), 'enc-scatter', 'the keyboard is on it');
  if (shots) { await pg.waitForTimeout(1500); await pg.screenshot({path: path.join(shots, 'scatter-panel.png')}); }
  await pg.keyboard.press('Enter');
  await pg.waitForSelector('.encounter[hidden]', {state: 'attached', timeout: 10000});
  await pg.waitForFunction(() => /scatters into the hills\. 2 items of the stash/.test(document.querySelector('#toast')?.textContent || ''), null, {timeout: 10000});
  const s = await saved();
  assert.deepEqual(s.stash, {ak74: 5, medkit: 1});
  assert.equal(s.world.hunters.raiders.hunting, false);
  await pg.waitForFunction(() => /band scattered/.test(document.querySelector('#campaign-journal')?.textContent || ''), null, {timeout: 10000}).catch(() => {}); // the log is drawn a moment after the save
  assert.match(await pg.locator('#campaign-journal').textContent(), /band scattered before the Raiding party; 2 items/);
  const h = () => pg.evaluate(() => { const k = window.PARP_MAP.travel.campaign.world.clock; return k.day * 24 + k.hour; }), before = await h();
  await pg.evaluate(() => window.PARP_MAP.setSpeed(1));
  await pg.waitForFunction(t => { const k = window.PARP_MAP.travel.campaign.world.clock; return k.day * 24 + k.hour > t + 0.3; }, before, {timeout: 30000});
  await pg.reload(); await ready(); await pg.waitForTimeout(2000);
  assert.ok(await pg.evaluate(() => document.querySelector('.encounter').hidden), 'the panel stays away after a reload');
  assert.deepEqual(errs, []);
  console.log('OK scatter: a stuck save is playable again');
} finally { await b.close(); srv.close(); }
