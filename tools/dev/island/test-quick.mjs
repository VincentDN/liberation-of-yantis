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

  // two rebels in one accumulated quick result (xpBy): each rebel receives their own XP and both are named
  const mid = after;
  const Q2 = {opId: 'quick-two', quick: true, raids: 2, extracted: 1, map: 'simoun', rebel: 'player', outcome: 'extracted', kills: 2, xp: 50, xpBy: {mila: 30, player: 50}, carriedValue: 1200, items: ['loot_wrench']};
  await pg.close();
  const pg2 = await b.newPage({viewport: {width: 1280, height: 720}}); pg2.on('pageerror', e => errs.push(e.message));
  await pg2.addInitScript(([c, q]) => {
    localStorage.setItem('loya-campaign-v1', JSON.stringify(c));
    localStorage.setItem('loya-result', JSON.stringify(q));
  }, [mid, Q2]);
  await pg2.goto(`${U}/island.html`, {timeout: 90000});
  await pg2.waitForFunction(() => localStorage.getItem('loya-result') === null && document.body.innerText.includes('earned'), null, {timeout: 60000});
  const after2 = await pg2.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1')));
  assert.equal(await pg2.evaluate(() => localStorage.getItem('loya-result')), null, 'the two-rebel quick result is taken');
  assert.equal((after2.band.fighters.mila.career || 0) - (mid.band.fighters.mila.career || 0), 30, 'Mila earns her 30 XP');
  assert.equal((after2.band.fighters.player.career || 0) - (mid.band.fighters.player.career || 0), 50, 'Lead rebel earns their 50 XP');
  const e2 = after2.log.filter(x => x.kind === 'quick-raid').at(-1);
  assert.ok(e2 && e2.xp === 80 && /Mila/.test(e2.rebelName) && /Lead rebel/.test(e2.rebelName), 'journal entry names both rebels: ' + JSON.stringify(e2));
  assert.deepEqual(e2.xpBy, {mila: 30, player: 50});
  const toast2 = await pg2.locator('body').innerText();
  assert.match(toast2, /Mila earned 30 XP/);
  assert.match(toast2, /Lead rebel earned 50 XP/);
  await pg2.close();
  assert.deepEqual(errs, []);
  console.log('island quick raid: ok');
} finally { await b.close(); srv.close(); }
