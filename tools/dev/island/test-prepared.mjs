// What the island hands the raid about a prepared ambush and the Occupation response (W10, W18), headless and muted: hunters met in the open,
// "Prepare an ambush" pressed or not, at the lowest and the highest response; and a freed place whose defence was prepared before the column came (W70).
// Usage: python3 build.py; node tools/dev/island/test-prepared.mjs [dist]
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
    addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = document.querySelector('#toast')?.textContent; if (t && t !== window.lastSaid) window.loyaSaid(window.lastSaid = t); }).observe(document, {subtree: true, childList: true, characterData: true}));
    if (!c || sessionStorage.getItem('in')) return;
    sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); if (r) localStorage.setItem('loya-result', JSON.stringify(r));
  }, [KEY, save, result]);
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000});
  return pg;
}
const saved = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
/** Meets the hunters away from the camp, digs in if asked, starts the fight; returns {op, save}. The game page is not loaded. */
async function meet(save, prepared) {
  const pg = await open(save); await pg.waitForSelector('.encounter:not([hidden])', {timeout: 60000});
  await pg.route(/index\.html/, r => r.fulfill({contentType: 'text/html', body: '<p>game</p>'}));
  await pg.click(prepared ? '#enc-prepare' : '#enc-attack');
  await pg.waitForURL(/index\.html#loya-op/, {timeout: 60000});
  const out = await pg.evaluate(k => ({op: JSON.parse(localStorage.getItem('loya-op')), save: JSON.parse(localStorage.getItem(k))}), KEY); await pg.close(); return out;
}
try {
  const p0 = await open(null), c = await saved(p0), p0spots = await p0.evaluate(async () => { const {byId} = await import('pp/map/island.js'), k = byId('korfos'), f = byId('agia-marina'); return {korfos: {x: k.x, z: k.z, from: {x: f.x, z: f.z}}}; }); await p0.close();
  c.world.openingSeen = true; c.world.clock = {day: 3, hour: 10, speed: 0};
  c.world.party = {x: -60, z: 40, route: null}; c.world.hunters = {raiders: {x: -54, z: 40, hunting: true, seen: {x: -60, z: 40}}};
  const [plain, dug] = await Promise.all([meet(c, false), meet(c, true)]);
  assert.equal(plain.op.prepared, false); assert.equal(dug.op.prepared, true); assert.equal(dug.op.op, 'ambush'); assert.equal(dug.op.defend, null);
  for (const r of [plain, dug]) { assert.ok([0, 1, 2, 3].includes(r.op.response), `response ${r.op.response}`); assert.equal(r.op.early, 0, 'nothing won yet: the easy start'); assert.equal(r.op.response, 0); }
  assert.ok(dug.save.world.clock.hour >= 12, 'two hours spent');
  // the Orion patrol, met where it walks (W87): the same choice, a raid on its road
  const o = structuredClone(c); o.world.hunters = {}; o.world.party = {x: 72, z: 52, route: null};
  const orion = await meet(o, true);
  assert.equal(orion.op.prepared, true); assert.equal(orion.op.patrol, true); assert.equal(orion.op.op, 'ambush'); assert.equal(orion.op.defend, null); assert.ok(orion.save.world.clock.hour >= 12, 'two hours spent on the patrol too');
  // W70: a band waiting in a freed place has two hours to dig in before the column is there; the world goes on, once is enough, and the raid is told
  const t = structuredClone(c), {korfos} = p0spots; t.world.hunters = {}; t.world.party = {...korfos, route: null}; t.world.settlements.korfos = {...t.world.settlements.korfos, owner: 'resistance', garrison: 0, militia: 0, taken: 1, counterAt: 1};
  const column = (x, z) => ({korfos: {id: 'retake-korfos', target: 'korfos', from: 'agia-marina', strength: 12, x, z, route: null, state: 'marching'}});
  t.world.counterattacks = column(korfos.from.x, korfos.from.z); delete t.world.party.from;
  const tp = await open(t), digs = tp.locator('.objective-dig'); await digs.waitFor({timeout: 30000}); assert.equal(await digs.textContent(), 'Prepare the defence (2 h)');
  if (shots) await tp.screenshot({path: path.join(shots, 'dig-in.png')});
  await digs.click(); await digs.waitFor({state: 'hidden', timeout: 10000}); const after = await saved(tp), A = after.world.counterattacks.korfos;
  assert.equal(A.prepared, true); assert.equal(Math.round(after.world.clock.hour), 12); assert.ok(Math.hypot(A.x - korfos.from.x, A.z - korfos.from.z) > 1, 'the column came closer');
  assert.match(await tp.locator('.objective-relief').textContent(), /has dug in/); assert.match(await tp.locator('#campaign-journal').textContent(), /dug in at Khorava/); assert.ok(tp.said.some(x => /dug in at Khorava/.test(x)), 'said');
  if (shots) await tp.screenshot({path: path.join(shots, 'dug-in.png')}); await tp.close();
  /** The column at the gates of the place, the band in it. */
  async function defend(save, prepared) {
    const s = structuredClone(save), a = s.world.counterattacks.korfos; Object.assign(a, {x: korfos.x + 3, z: korfos.z, route: null}); if (!prepared) delete a.prepared;
    const pg = await open(s); await pg.waitForSelector('.encounter:not([hidden])', {timeout: 60000}); const text = await pg.locator('.encounter').textContent(); if (shots && prepared) await pg.screenshot({path: path.join(shots, 'panel.png')});
    assert.equal(await pg.locator('#enc-prepare').count(), 0, 'too late for it at the gates'); await pg.route(/index\.html/, r => r.fulfill({contentType: 'text/html', body: '<p>game</p>'})); await pg.click('#enc-attack'); await pg.waitForURL(/index\.html#loya-op/, {timeout: 60000});
    const op = await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-op'))); await pg.close(); return {op, text};
  }
  const [ready, late] = await Promise.all([defend(after, true), defend(after, false)]);
  assert.ok(ready.op.prepared && ready.op.defend && /has dug in/.test(ready.text), 'the raid is told'); assert.ok(!late.op.prepared && late.op.defend && !/dug in/.test(late.text));
  // no time left: nothing is offered
  const l = structuredClone(t); l.world.counterattacks = column(korfos.x + 14, korfos.z); const lp = await open(l); await lp.waitForSelector('.objective-relief:not([hidden]), .encounter:not([hidden])', {timeout: 60000}); assert.equal(await lp.locator('.objective-dig:visible').count(), 0, 'no time left'); await lp.close();
  assert.deepEqual(errs, []);
  console.log('island prepared ambush: ok, response', plain.op.response);
} finally { await b.close(); srv.close(); }
