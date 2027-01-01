// The first hour (GREATEST.md W25, island/loya/first-hour.js), two parts. Rules, no browser: the four steps from the save, in and out of
// order, old saves, the checkpoint that frees Khorava. Then the island page, headless and muted: the panel names the step, "Show on the map"
// turns the camera, a march to an enemy just left meets it again, a ready promotion is one press away, and the freed village celebrates.
// Usage: python3 build.py; node tools/dev/island/test-first-hour.mjs [dist] ; SHOT_DIR=dir writes PNGs.
import { createRequire, register } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const island = new URL('../../../island/', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => n(s.startsWith('pp/') ? ${JSON.stringify(island)} + s.slice(3) : s, c);`));
const { firstHour, nextPromotion, LESSON } = await import(island + 'loya/first-hour.js');
const { newCampaign, normalize } = await import(island + 'shared/campaign/state.js');
const { deploy, writeResult, settle } = await import(island + 'shared/campaign/encounter.js');
const { encounterFor, readResults, ownerOf } = await import(island + 'shared/campaign/contacts.js');
const { recordIn } = await import(island + 'shared/campaign/cargo.js');
const { provisions, stepTerritory } = await import(island + 'shared/campaign/territory.js');
const { recruit } = await import(island + 'shared/campaign/village.js');
const { byId } = await import(island + 'map/island.js');

const fight = (c, id, outcome = 'won') => {
  const e = encounterFor(c, id);
  deploy(c, { ...e, at: { x: 0, z: 0 } }); writeResult(c, e.id, { outcome, fighters: Object.fromEntries(e.fighters.map((f) => [f, { state: outcome === 'won' ? 'fit' : 'wounded', xp: 40 }])) });
  settle(c); return readResults(c, {});
};
const steal = (c, kit) => { for (const [g, n] of Object.entries(kit)) c.stash[g] = (c.stash[g] || 0) + n; recordIn(c, kit, 'Oros roadblock'); };
const at = (c) => firstHour(c)?.step.id ?? null;

// ---------- the rules ----------
{ // the rifles that pay for the first promotion: the occupier's modern ones, not the old AKs
  const { gearOf } = await import(island + 'loya/spoils.js'), as = (id) => gearOf({ id, kind: 'weapon', cat: 'ar' });
  for (const id of ['w_m4', 'w_m4a1lp', 'w_m16', 'w_bren805', 'w_ia2', 'w_qhb']) assert.equal(as(id), 'ak74m', id);
  assert.equal(as('w_ak47'), 'ak74'); assert.equal(as('w_sks'), 'ak74');
  // one AKMS or Mosin is many guns: its parts say which (GUNS.md FG4)
  const built = (id, ...parts) => gearOf({ id, kind: 'weapon', cat: id === 'w_mosin' ? 'sniper' : 'ar', parts: parts.map((p) => `part_${p}`) });
  assert.deepEqual([built('w_ak47', 'red'), built('w_ak47', 'nostock', 'ak_draco'), built('w_ak47', 'red', 'ak_railhg'), built('w_ak47', 'ak_15k'), built('w_ak47', 'ak_rpk', 'rpk_waffle'), built('w_mosin', 'bipod'), built('w_mosin', 'mos_pu'), built('w_mosin', 'mos_heavy', 'mos_pu')],
    ['ak74', 'ak74', 'ak74m', 'ak15k', 'rpk', 'hunting', 'svd', 'mk14']);
}
{ // without loot from operations (LOOT_COMES_HOME off) nobody is asked for a gun they cannot bring home
  const c = newCampaign(); LESSON.LOOT_COMES_HOME = false;
  assert.deepEqual(firstHour(c).steps.map((s) => s.id), ['raid', 'village']); fight(c, 'oros-roadblock'); assert.equal(at(c), 'village');
  LESSON.LOOT_COMES_HOME = true;
}
{
  const c = newCampaign();
  assert.equal(at(c), 'raid'); assert.equal(firstHour(c).target.name, 'Oros roadblock');
  fight(c, 'oros-roadblock', 'lost');
  assert.equal(at(c), 'raid', 'a lost raid is not the first one won'); assert.match(firstHour(c).text, /Oros roadblock/);
  for (const f of Object.values(c.band.fighters)) Object.assign(f, { wounded: true, healIn: 24 });
  assert.equal(firstHour(c).target.name, 'Oros Camp', 'a wounded band is sent to rest');
  for (const f of Object.values(c.band.fighters)) Object.assign(f, { wounded: false, healIn: 0 });
  fight(c, 'oros-roadblock');
  assert.equal(at(c), 'gun'); assert.equal(firstHour(c).target.name, 'Checkpoint Khorava');
  recordIn(c, { ak74: 1 }, 'Khorava barter'); assert.equal(at(c), 'gun', 'a bought gun is not a stolen one');
  steal(c, { ak74m: 1 });
  assert.equal(at(c), 'promotion'); assert.match(firstHour(c).text, /still need: Flak vest/); assert.equal(firstHour(c).band, false);
  steal(c, { vest: 1 });
  c.band.fighters.sara.xp = 120;
  assert.deepEqual(nextPromotion(c), { id: 'sara', to: 'guerrilla', xp: 0, kit: [] }); assert.equal(firstHour(c).band, true); assert.match(firstHour(c).text, /Sara is ready to become a Guerrilla/);
  c.band.fighters.sara.class = 'guerrilla'; delete c.stash.ak74m;
  assert.equal(at(c), 'village', 'the gun was spent and still counts');
  provisions(c, byId('korfos')); // looked in while it was neutral: no volunteers that week
  const village = byId('korfos');
  assert.equal(ownerOf(c, village), 'neutral');
  fight(c, 'korfos-checkpoint', 'withdrawn'); assert.equal(ownerOf(c, village), 'neutral', 'leaving early frees nothing');
  for (const f of Object.values(c.band.fighters)) Object.assign(f, { wounded: false, healIn: 0 });
  fight(c, 'korfos-checkpoint');
  assert.equal(ownerOf(c, village), 'resistance'); assert.equal(firstHour(c), null, 'the first hour is over');
  c.world.party = { x: village.x, z: village.z }; assert.ok(recruit(c, village), 'a volunteer the same week');
  const back = normalize(JSON.stringify(c)); assert.equal(ownerOf(back, village), 'resistance'); assert.equal(firstHour(back), null);
  c.world.clock.day += 2; assert.equal(stepTerritory(c, { dt: 0 }).length, 0, 'two quiet days'); c.world.clock.day += 1; assert.equal(stepTerritory(c, { dt: 0 })[0]?.target, 'korfos', 'then the occupier comes for it');
}
{
  const c = newCampaign(); fight(c, 'korfos-checkpoint'); // out of order: the village first
  assert.deepEqual(firstHour(c).steps.map((s) => s.done), [true, false, false, true]);
  const old = newCampaign(); old.record.convoy = { played: 5, won: 3 }; assert.equal(firstHour(old), null, 'a campaign under way is left alone');
  const past = newCampaign(); past.record.checkpoint.won = 1; past.world.parties.push({ id: 'korfos-checkpoint', state: 'destroyed', day: 1, hour: 0 });
  assert.equal(firstHour(past).steps.at(-1).done, true, 'an old save that beat the checkpoint is not sent back to it');
}
console.log('first hour rules: ok');

// ---------- on the island ----------
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`, KEY = 'loya-campaign-v1', errs = [];
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function open(save, result = null) {
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: shots ? 2 : 1 });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([k, c, r]) => { if (!sessionStorage.getItem('in')) { sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); if (r) localStorage.setItem('loya-result', JSON.stringify(r)); }
    new MutationObserver(() => { const v = document.querySelector('.loya-victory'); if (v) window.greeted = v.textContent; }).observe(document, { childList: true, subtree: true }); // the banner goes after 10 s
  }, [KEY, save, result]);
  await pg.goto(`${U}/island.html`, { timeout: 90000 });
  await pg.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelector('.objective-next')?.textContent, null, { timeout: 90000 });
  return pg;
}
const shot = async (pg, n) => { if (shots) { await pg.waitForTimeout(2500); await pg.screenshot({ path: path.join(shots, n + '.png') }); } };
const says = (pg, re) => pg.waitForFunction((s) => new RegExp(s).test(document.querySelector('.campaign-objective').textContent), re.source, { timeout: 60000 });
const c1 = newCampaign({ seed: 5 }); c1.world.openingSeen = true;
const c2 = structuredClone(c1); fight(c2, 'oros-roadblock'); steal(c2, { ak74m: 1, vest: 1 }); c2.band.fighters.sara.xp = 120;
const c3 = structuredClone(c2); c3.band.fighters.sara.class = 'guerrilla';
async function march1(c) {
  const p1 = await open(c);
  await says(p1, /Win your first raid[\s\S]*Click it on the map/); await shot(p1, '1-first-raid');
  await p1.click('.objective-go');
  await p1.waitForFunction(() => Math.hypot(PARP_MAP.cam.tx + 138, PARP_MAP.cam.tz - 60) < 1 && !PARP_MAP.travel.following, null, { timeout: 30000 });
  // to the roadblock, leave, and back on purpose: it is met again
  const march = () => p1.evaluate(() => { PARP_MAP.travel.moveTo(-138, 60); PARP_MAP.setSpeed(3); });
  await march(); await p1.waitForSelector('.encounter:not([hidden]) #enc-attack', { timeout: 90000 });
  await p1.click('#enc-leave'); await p1.waitForSelector('.encounter', { state: 'hidden' });
  await p1.waitForTimeout(1500); assert.ok(await p1.locator('.encounter').isHidden(), 'left is left');
  await march(); await p1.waitForSelector('.encounter:not([hidden]) #enc-attack', { timeout: 90000 }); await p1.close();
}
async function promotion2(c) { // a promotion that can be paid is one press away
  const p2 = await open(c);
  await says(p2, /Sara is ready to become a Guerrilla/); await shot(p2, '2-promotion');
  await p2.click('.objective-go'); assert.equal(await p2.evaluate(() => document.activeElement?.dataset.promote), 'sara:guerrilla');
  await shot(p2, '3-band'); await p2.keyboard.press('Enter'); await p2.keyboard.press('Escape');
  await says(p2, /Free Khorava[\s\S]*the village is free/); await shot(p2, '4-village'); await p2.close();
}
async function village3(c) { // back from the checkpoint: Khorava is free, and Operation Foothold takes over
  const e = encounterFor(c, 'korfos-checkpoint'); deploy(c, { ...e, at: { x: -30, z: 92 } }); writeResult(c, e.id, { outcome: 'won' }); settle(c);
  c.world.party = { x: -40, z: 100, route: null };
  const p3 = await open(c);
  await p3.waitForFunction(() => /Khorava is free/.test(window.greeted || ''), null, { timeout: 60000 }); await shot(p3, '5-khorava-free');
  await says(p3, /Establish a foothold/); assert.equal(await p3.locator('.objective-go').isVisible(), false);
  assert.ok(await p3.locator('.plate-town.resistance', { hasText: 'Khorava' }).count());
  assert.ok(await p3.evaluate(() => PARP_MAP.parties.parties.some((p) => p.id === 'retake-korfos')), 'the column that comes for it can be seen');
}
async function loot4(c) { // the real way: the game page's result of the roadblock carries his rifle and vest home, and they pay for the lead's promotion
  const e = encounterFor(c, 'oros-roadblock'); deploy(c, { ...e, at: { x: -138, z: 60 } }); c.deployment.entered = true;
  const spoils = [{ id: 'w_m4', name: 'M4A1', kind: 'weapon', cat: 'ar', value: 4500 }, { id: 'armor_t1', name: 'Padded work vest', kind: 'armor', cat: null, value: 1500 }];
  const p4 = await open(c, { opId: c.deployment.id, outcome: 'extracted', kills: 4, xp: 130, carriedValue: 0, items: spoils.map((s) => s.id), objective: { done: true }, losses: 4, spoils });
  await says(p4, /is ready to become a Guerrilla/); assert.match(await p4.locator('.campaign-objective').textContent(), /2\s*\/\s*4/);
  await p4.click('.objective-go'); assert.match(await p4.evaluate(() => document.activeElement?.dataset.promote || ''), /^player:guerrilla$/);
  await p4.keyboard.press('Enter'); await p4.keyboard.press('Escape'); await says(p4, /Free Khorava/); await p4.close();
}
try {
  await Promise.all([march1(c1), promotion2(c2), village3(c3), loot4(structuredClone(c1))]);
  assert.deepEqual(errs, []);
  console.log('first hour on the island: ok');
} finally { await b.close(); srv.close(); }
