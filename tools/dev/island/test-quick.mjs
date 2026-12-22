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

  // S74: the result is only removed once the campaign holding it is saved, and never counted twice. An operation's result carries
  // quick raids; campaign writes fail at first (storage full), then work after a reload.
  const lead = 'mila', c3 = structuredClone(after2);
  c3.deployment = {id: 'enc-s74', kits: {mila: null}, level: 'checkpoint', seed: 1, fighters: [lead], kit: {}, enemy: null, ground: null, time: null,
    source: null, variant: null, cargo: null, at: null, spent: {}, entered: true, result: null};
  const Q3 = {opId: 'enc-s74', outcome: 'extracted', kills: 2, xp: 90, carriedValue: 0, items: [],
    quickRaids: {opId: 'quick-three', quick: true, raids: 1, extracted: 1, map: 'claudov', rebel: 'player', outcome: 'extracted', kills: 0, xp: 50, xpBy: {player: 50}, carriedValue: 10, items: []}};
  const ctx = await b.newContext({viewport: {width: 1280, height: 720}}), pg3 = await ctx.newPage(); pg3.on('pageerror', e => errs.push(e.message));
  await pg3.addInitScript(([c, r]) => {
    if (!sessionStorage.getItem('s74')) { sessionStorage.setItem('s74', 'full'); localStorage.setItem('loya-campaign-v1', c); localStorage.setItem('loya-result', r); }
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'loya-campaign-v1' && sessionStorage.getItem('s74') === 'full') throw new DOMException('full', 'QuotaExceededError');
      return set.call(this, k, v);
    };
  }, [JSON.stringify(c3), JSON.stringify(Q3)]);
  const said = () => document.body.innerText.includes('Mila earned 90 XP') && document.body.innerText.includes('Lead rebel earned 50 XP');
  const stored = () => pg3.evaluate(() => ({c: JSON.parse(localStorage.getItem('loya-campaign-v1')), r: localStorage.getItem('loya-result')}));
  const gains = s => [lead, 'player'].map(id => (s.c.band.fighters[id].career || 0) - (c3.band.fighters[id].career || 0));
  await pg3.goto(`${U}/island.html`, {timeout: 90000}); await pg3.waitForFunction(said, null, {timeout: 60000});
  let s = await stored();
  assert.equal(s.r, JSON.stringify(Q3), 'an unsaved result stays'); assert.deepEqual(gains(s), [0, 0]);
  await pg3.goto(`${U}/404.html`); await pg3.evaluate(() => sessionStorage.setItem('s74', 'ok')); // left without a save; storage works again
  await pg3.goto(`${U}/island.html`, {timeout: 90000});
  await pg3.waitForFunction(() => localStorage.getItem('loya-result') === null && !!window.document.querySelector('.campaign-active'), null, {timeout: 60000});
  s = await stored();
  assert.deepEqual(gains(s), [90, 50], 'operation and quick raid XP both booked, once'); assert.equal(s.c.deployment, null, 'the operation is settled');
  // the same result found again (the save went through, the removal did not) changes nothing
  await pg3.goto(`${U}/404.html`);
  await pg3.evaluate(r => localStorage.setItem('loya-result', r), JSON.stringify(Q3));
  await pg3.goto(`${U}/island.html`, {timeout: 90000}); await pg3.waitForFunction(() => localStorage.getItem('loya-result') === null, null, {timeout: 60000});
  s = await stored();
  assert.deepEqual(gains(s), [90, 50], 'a result already saved is not counted twice');
  assert.equal(s.c.log.filter(x => x.kind === 'quick-raid' && x.raid === 'quick-three').length, 1);
  await ctx.close();
  assert.deepEqual(errs, []);
  console.log('island quick raid: ok');
} finally { await b.close(); srv.close(); }
