// The camp found by the hunters (GREATEST.md W19), headless and muted: the panel says what is at stake, the fight goes to the game as the
// defence of Oros Camp with the hunters' share for those who go in, a camp held stays, a fallen one is overrun and the band moves (Partisan's
// overrun), also when the lead got away with loot; a camp already moved is "the camp at ..."; hunters far from the camp are met on the high ground of where they are (W59, W113).
// Usage: python3 build.py; node tools/dev/island/test-camp.mjs [dist]   SHOT_DIR=dir writes PNGs.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`, errs = [];
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
/** The island on a save (null: a fresh campaign), optionally with a raid result waiting. */
async function open(save, result = null) {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1});
  pg.on('pageerror', e => errs.push(e.message));
  pg.said = []; await pg.exposeFunction('loyaSaid', t => pg.said.push(t));
  await pg.addInitScript(([k, c, r]) => {
    addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = ['#toast', '#raid-report'].map(q => document.querySelector(q)?.textContent || '').join(' ').trim(); if (t && t !== window.lastSaid) window.loyaSaid(window.lastSaid = t); }).observe(document, {subtree: true, childList: true, characterData: true}));
    if (!c || sessionStorage.getItem('in')) return;
    sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); if (r) localStorage.setItem('loya-result', JSON.stringify(r));
  }, [KEY, save, result]);
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000});
  return pg;
}
const saved = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const heard = async (pg, re) => { for (let i = 0; i < 120 && !pg.said.some(t => re.test(t)); i++) await pg.waitForTimeout(250); assert.ok(pg.said.some(t => re.test(t)), `${re} in ${pg.said.join(' | ')}`); };
/** A save with the hunters on the band at x, z. */
const caught = (c, x, z) => { const s = structuredClone(c); s.world.party = {x, z, route: null}; s.world.hunters = {raiders: {x: x + 6, z, hunting: true, seen: {x, z}}}; return s; };
/** Opens the panel of a save, starts the fight and returns {text, op, save}. The game page is not loaded: only what it is handed counts. */
async function fight(save, shot) {
  const pg = await open(save);
  await pg.waitForSelector('.encounter:not([hidden])', {timeout: 60000});
  const text = await pg.locator('.encounter').innerText();
  if (shot && shots) { await pg.waitForTimeout(1500); await pg.screenshot({path: path.join(shots, shot)}); }
  await pg.route(/index\.html/, r => r.fulfill({contentType: 'text/html', body: '<p>game</p>'}));
  await pg.click('#enc-attack', {timeout: 90000}); await pg.waitForURL(/index\.html#loya-op/, {timeout: 60000});
  const out = await pg.evaluate(k => ({op: JSON.parse(localStorage.getItem('loya-op')), save: JSON.parse(localStorage.getItem(k))}), KEY);
  await pg.close(); return {text, ...out};
}
try {
  const p0 = await open(null), c = await saved(p0); await p0.close();
  c.world.openingSeen = true; c.world.heat = 30; c.world.clock = {day: 3, hour: 12, speed: 0}; c.stash = {ak74: 7, medkit: 1};

  const [home, moved, far] = await Promise.all([
    fight(caught(c, -175, -25), 'camp-panel.png'),
    fight(caught({...c, world: {...c.world, camp: {id: 'lithia', ready: null}, burnt: ['oros-camp']}}, -236, -186)),
    fight(caught(c, -60, 40)),
  ]);
  assert.match(home.text, /Camp defence/i);
  assert.match(home.text, /They have found Oros Camp\. If it falls, half of the stash and of the troops is lost and the band moves to Lithia\./);
  assert.deepEqual([home.op.camp, home.op.defend], ['oros-camp', 'Oros Camp']);
  const inRaid = 1 + home.op.allies.length, all = home.save.deployment.enemy.strength;
  assert.equal(home.op.strength, Math.max(8, Math.round(all * inRaid / 9)), `the share of ${all} for ${inRaid}`);
  assert.deepEqual([moved.op.camp, moved.op.defend], ['lithia', 'the camp at Lithia']);
  assert.match(moved.text, /They have found the camp at Lithia\./);
  assert.deepEqual([home.op.hill, far.op.camp, far.op.hill, far.op.defend, far.op.strength], [false, null, 'ridge', 'the hilltop', home.op.strength], 'caught in the forest: the hilltop (W59)');
  const [shore, fields] = await Promise.all([fight(caught(c, 250, 160)), fight(caught(c, 90, 40))]);
  assert.deepEqual([shore.op.hill, shore.op.defend, fields.op.hill, fields.op.defend], ['coast', 'the dune', 'country', 'the chapel hill'], 'by the sea and in the fields (W113)');
  assert.match(far.text, new RegExp(`Hilltop defence · ${far.op.strength} enemies`, 'i'));
  assert.doesNotMatch(far.text, /Camp defence|They have found/i);

  // back from the raid
  const allies = Object.fromEntries(home.op.allies.map(a => [a.id, {down: false, kills: 1}])), id = home.save.deployment.id;
  const back = async (r, check) => { const pg = await open(home.save, {opId: id, kills: 6, xp: 120, carriedValue: 0, items: [], allies, ...r}); await check(pg, await saved(pg)); assert.equal(await pg.locator('#enc-title').isVisible(), false, 'no panel opens at once'); await pg.close(); };
  const overrun = shot => async (pg, s) => {
    await heard(pg, /Raiding party overran Oros Camp: 3 items of the stash and 24 troops lost\. The band fell back to Lithia/);
    assert.equal(s.world.camp.id, 'lithia'); assert.deepEqual(s.stash, {ak74: 4, medkit: 1}); assert.equal(s.world.heat, 15);
    assert.ok(Math.hypot(s.world.party.x + 240, s.world.party.z + 190) < 20, 'the band is at the new camp');
    if (shots && shot) { await pg.waitForTimeout(1500); await pg.screenshot({path: path.join(shots, shot)}); }
  };
  await Promise.all([
    back({outcome: 'extracted', defence: 'held'}, async (pg, s) => { await heard(pg, /Oros Camp held\. The raiding party is broken\./); assert.equal(s.world.camp, null); assert.equal(s.stash.ak74, 7); }),
    back({outcome: 'extracted', defence: 'fallen'}, overrun('camp-lost.png')),
    back({outcome: 'killed', defence: 'fallen'}, overrun()),
  ]);
  assert.deepEqual(errs, []);
  console.log('island camp defence: ok');
} finally { await b.close(); srv.close(); }
