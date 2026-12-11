// LoYa Quick raid on the island, headless and muted: a quick result (written by the game page, 90-efc-loya-bridge.js) waits in
// loya-result; the island reopens, credits the XP to the rebel who played, writes the journal entry, leaves the deployment alone and
// says it on the map. Usage: python3 build.py; node tools/dev/island/test-quick.mjs dist
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [];
try {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}}); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`${U}/island.html#new`); await pg.waitForTimeout(5000); await pg.click('.opening-skip').catch(() => {}); await pg.waitForTimeout(1500);
  const before = await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1')));
  assert.ok(before.band.fighters.mila, 'Mila is in the band');
  const Q = {opId: 'quick-abc', quick: true, raids: 2, extracted: 1, map: 'claudov', rebel: 'mila', outcome: 'killed', kills: 3, xp: 130, carriedValue: 4000, items: ['pack_s', 'armor_t1']};
  await pg.evaluate(q => localStorage.setItem('loya-result', JSON.stringify(q)), Q);
  await pg.goto(`${U}/island.html`); await pg.waitForTimeout(6000);
  const after = await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1')));
  assert.equal(await pg.evaluate(() => localStorage.getItem('loya-result')), null, 'the quick result is taken');
  assert.equal((after.band.fighters.mila.career || 0) - (before.band.fighters.mila.career || 0), 130, 'Mila earns the XP');
  const e = after.log.filter(x => x.kind === 'quick-raid').at(-1);
  assert.ok(e, 'journal entry written');
  assert.deepEqual([e.raids, e.kills, e.items, e.value, e.map, e.rebel, e.rebelName, e.xp], [2, 3, 2, 4000, 'Claudov', 'mila', 'Mila', 130]);
  assert.equal(after.deployment, before.deployment ?? null, 'no deployment touched');
  const toast = await pg.locator('body').innerText();
  assert.match(toast, /2 quick raids: 2 items \(value 4,000\) went to the Resistance stash\. Mila earned 130 XP/);
  assert.deepEqual(errs, []);
  console.log('island quick raid: ok');
} finally { await b.close(); srv.close(); }
