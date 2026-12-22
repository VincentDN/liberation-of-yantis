// LoYa S56 on the island, headless and muted: Yantov's districts are named when the camera is near the capital and gone from afar; an
// operation on the capital offers its districts (the nearest first) and loya-op carries the chosen one's raid map; fights elsewhere keep
// their maps; a save from before the districts, with an operation already under way, still launches and settles.
// Usage: python3 build.py; node tools/dev/island/test-districts.mjs [dist] ; SHOT_DIR=dir writes PNGs.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [];
const open = async save => {
  const ctx = await b.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1, reducedMotion: 'reduce'}), pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(e.message));
  if (save) await pg.addInitScript(c => { if (!sessionStorage.getItem('in')) { sessionStorage.setItem('in', 1); localStorage.setItem('loya-campaign-v1', JSON.stringify(c)); } }, save);
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await pg.waitForFunction(() => window.PARP_MAP && localStorage.getItem('loya-campaign-v1'), null, {timeout: 90000});
  if (!save) { await pg.click('.opening-skip', {timeout: 5000}).catch(() => {}); }
  await pg.waitForFunction(() => PARP_MAP.ready, null, {timeout: 60000});
  return pg;
};
const look = async (pg, x, z, d, yaw = 0.2, again = false) => { // the camera there, and two frames drawn since: software frames can take seconds
  const n = await pg.evaluate(a => { const m = PARP_MAP; for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, {key: 'd', bubbles: true})); /* a pan key: the camera stops following the band */ Object.assign(m.cam, {tx: a.x, tz: a.z, td: a.d, tyaw: a.yaw, x: a.x, z: a.z, d: a.d, yaw: a.yaw}); m.setSpeed(1); return m.performance.frames; }, {x, z, d, yaw});
  await pg.waitForFunction(n => PARP_MAP.performance.frames >= n + 2, n, {timeout: 60000});
  if (!again && await pg.evaluate(a => Math.hypot(PARP_MAP.cam.tx - a.x, PARP_MAP.cam.tz - a.z) > 1, {x, z})) await look(pg, x, z, d, yaw, true); // the opening's end puts the camera on the band once more
};
const named = pg => pg.evaluate(() => [...document.querySelectorAll('.plate-district')].filter(e => e.style.display !== 'none').map(e => e.textContent));
const saved = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1')));
const MAPS = {harbour: 'embruns', oldtown: 'meltem', centre: 'floreal', station: 'givre', suburbs: 'lotissement', quarry: 'tephra', outskirts: 'sable'};
try {
  const p = await open();
  await look(p, 222, 156, 180, 0);
  assert.deepEqual((await named(p)).sort(), ['Central Station', 'Classical Centre', 'Harbour', 'Old Town', 'Outskirts', 'Quarry', 'Suburbs']);
  if (shots) {
    await p.evaluate(() => { document.querySelector('#toast').hidden = true; for (const e of document.querySelectorAll('.hud, .loya-bar')) e.style.visibility = 'hidden'; });
    for (const [n, ...a] of [['city', 222, 156, 175, 0.25], ['harbour', 226, 172, 95, 0.55]]) { await look(p, ...a); await p.screenshot({path: path.join(shots, `districts-${n}.png`)}); }
  }
  await look(p, 220, 160, 400);
  assert.deepEqual(await named(p), [], 'only the city itself is named from afar');
  if (shots) {
    await p.screenshot({path: path.join(shots, 'districts-far.png')});
  await p.evaluate(() => { for (const e of document.querySelectorAll('.hud, .loya-bar')) e.style.visibility = ''; });
  }

  // pure parts: where each fight happens, with and without a district in the deployment
  const maps = await p.evaluate(async raw => {
    const {opFor} = await import('pp/loya/bridge.js'), {DISTRICTS} = await import('pp/loya/districts.js'), {normalize} = await import('pp/shared/campaign/state.js');
    const c = normalize(raw), city = {x: 220, z: 160};
    const at = (at, level, variant = null) => { c.deployment = {id: 'x', fighters: ['player'], level, at, seed: 1, variant}; return opFor(normalize(JSON.parse(JSON.stringify(c)))).map; };
    return {
      picked: DISTRICTS.map(d => [d.id, at(city, 'compound', {settlement: {district: d.id}})]),
      near: DISTRICTS.map(d => [d.id, at({x: d.x, z: d.z}, 'hilltop')]),
      old: at(city, 'compound', {settlement: {intent: 'capture'}}), unknown: at(city, 'compound', {settlement: {district: 'gone'}}),
      country: at({x: 220, z: 95}, 'hilltop'), marezha: at({x: -290, z: 0}, 'compound'), orion: at({x: 120, z: 40}, 'compound'), hills: at({x: -150, z: 200}, 'hilltop'), nowhere: at(null, 'cave'),
    };
  }, await saved(p));
  assert.deepEqual(Object.fromEntries(maps.picked), MAPS); assert.deepEqual(Object.fromEntries(maps.near), MAPS);
  assert.equal(maps.old, 'floreal'); assert.equal(maps.unknown, 'floreal');
  assert.deepEqual([maps.country, maps.marezha, maps.orion, maps.hills, maps.nowhere], ['claudov', 'claudov', 'claudov', 'simoun', 'claudov']);

  // the band marches in from the south-west: the Old Town is offered first; the Quarry is chosen and launched
  const meet = (pg, x, z) => pg.evaluate(a => { PARP_MAP.setSpeed(0); Object.assign(PARP_MAP.travel.party, {...a, route: null}); PARP_MAP.travel.place(); const c = PARP_MAP.campaign.contactAt(a); PARP_MAP.campaign.showEncounter(c); return c.id; }, {x, z});
  assert.equal(await meet(p, 208, 178), 'kastro');
  assert.equal(await p.inputValue('#enc-district'), 'oldtown');
  // W22: with other places still occupied it can only be raided for supplies, and the panel says why
  assert.deepEqual(await p.locator('#enc-intent option').evaluateAll(o => o.map(x => x.value)), ['raid']);
  assert.match(await p.textContent('#enc-city'), /cannot be freed while they hold/);
  if (shots) { await look(p, 215, 165, 100, 0.4); await p.screenshot({path: path.join(shots, 'districts-locked.png')}); }
  await p.keyboard.press('Escape');
  await p.evaluate(() => { for (const id of ['agia-marina', 'fort-orion', 'myrtia']) PARP_MAP.travel.campaign.world.settlements[id] = {owner: 'resistance', garrison: 0, militia: 0}; });
  assert.equal(await meet(p, 208, 178), 'kastro');
  assert.equal(await p.inputValue('#enc-intent'), 'capture');
  assert.equal(await p.locator('#enc-district option').count(), 7);
  await p.selectOption('#enc-district', 'quarry');
  assert.match(await p.textContent('#enc-district-text'), /limestone/);
  if (shots) { await look(p, 215, 165, 100, 0.4); await p.screenshot({path: path.join(shots, 'districts-panel.png')}); }
  await p.route('**/index.html*', r => r.fulfill({contentType: 'text/html', body: '<title>game</title>'}));
  await p.click('.enc-actions .primary'); await p.waitForURL(/index\.html/);
  const op = await p.evaluate(() => JSON.parse(localStorage.getItem('loya-op')));
  assert.deepEqual([op.region, op.op, op.map], ['kastro', 'depot', 'tephra']);

  // won: the Quarry is free, the city is not (W22): its name turns green, its flag flies, and it is not offered again
  const c = await saved(p);
  assert.equal(c.deployment.variant.settlement.district, 'quarry');
  const win = async id => { await p.evaluate(id => localStorage.setItem('loya-result', JSON.stringify({opId: id, outcome: 'extracted', kills: 4, losses: 4, xp: 120, carriedValue: 0, items: [], objective: {done: true}})), id); await p.goto(`${U}/island.html#result`); await p.waitForSelector('.loya-victory', {timeout: 90000}); };
  await win(op.id);
  assert.equal(await p.locator('.loya-victory h2').textContent(), 'The Quarry is free.');
  assert.match(await p.textContent('#raid-report'), /The Quarry of Yantov is free/);
  assert.equal((await saved(p)).world.settlements.kastro.owner, undefined);
  assert.equal(await p.locator('.end-screen, .loya-end').count(), 0);
  if (shots) await p.screenshot({path: path.join(shots, 'districts-one-free.png')});
  await look(p, 222, 156, 170, 0.25);
  assert.deepEqual(await p.locator('.plate-district.free').allTextContents(), ['Quarry']);
  if (shots) { await p.evaluate(() => { document.querySelector('.loya-victory')?.remove(); document.querySelector('#raid-report-close')?.click(); }); await p.screenshot({path: path.join(shots, 'districts-map-one-free.png')}); }
  assert.equal(await meet(p, 208, 178), 'kastro');
  assert.equal(await p.locator('#enc-district option').count(), 6);
  assert.match(await p.textContent('#enc-city'), /^Free so far: Quarry\./);
  // it must be held for a day before the next one can be freed (CITY_RULE.hours)
  assert.match(await p.textContent('#enc-city'), /Hold what you have for 24 hours/);
  assert.deepEqual(await p.locator('#enc-intent option').evaluateAll(o => o.map(x => x.value)), ['raid']);
  await p.keyboard.press('Escape');
  await p.evaluate(() => { PARP_MAP.travel.campaign.world.clock.day++; });
  assert.equal(await meet(p, 208, 178), 'kastro');
  assert.equal(await p.inputValue('#enc-intent'), 'capture');
  if (shots) await p.screenshot({path: path.join(shots, 'districts-panel-second.png')});

  // the last one: the city is Yantov again
  await p.evaluate(async () => { const {CITY_RULE, cityState} = await import('pp/loya/yantov.js'), c = PARP_MAP.travel.campaign, k = c.world.settlements.kastro; for (const d of cityState(c).held) if (k.districts.length < CITY_RULE.raids - 1) k.districts.push(d.id); });
  await p.click('.enc-actions .primary'); await p.waitForURL(/index\.html/);
  await win(await p.evaluate(() => JSON.parse(localStorage.getItem('loya-op')).id));
  assert.equal(await p.locator('.loya-victory h2').textContent(), 'Kastro is Yantov again.');
  assert.equal((await saved(p)).world.settlements.kastro.owner, 'resistance');
  await p.context().close();

  // a save from before the districts, its raid on the capital under way: it settles, and other places offer no district
  delete c.deployment.variant.settlement.district; delete c.world.settlements['agia-marina']; c.world.openingSeen = true;
  const q = await open(c);
  assert.equal((await saved(q)).deployment, null);
  assert.equal(await meet(q, -285, 5), 'agia-marina');
  assert.equal(await q.locator('#enc-district').count(), 0);
  assert.deepEqual(errs, []);
  console.log('island districts: ok');
} finally { await b.close(); srv.close(); }
