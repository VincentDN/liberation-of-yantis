// LoYa W100 and W101 on the island (island/loya/gear.js): a gun, vest, helmet or part from the stash is given to one fighter, never to two,
// goes into the operation and into the save for Quick raids, is let go when a promotion uses it up, and is lost with the dead unless the gun
// comes home. The rules run on the island's own modules in Node, then the real kit screen.
// Usage: python3 build.py; node tools/dev/island/test-gear.mjs [dist]   SHOT=file.png. Headless and muted.
import './pp.mjs';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js'), G = await import('pp/loya/gear.js'), {alliesOf} = await import('pp/loya/allies.js'), {NEED} = await import('pp/loya/standard.js');
const {bury} = await import('pp/loya/fallen.js'), {TROOPS, GEAR} = await import('pp/band/troops.js'), {ARMS} = await import('pp/shared/inventory/arms.js'), {createStore} = await import('pp/shared/campaign/store.js'), {starterKit} = await import('pp/shared/campaign/starter-kit.js');
const again = c => normalize(JSON.parse(JSON.stringify(c))), fresh = (stash = {}) => Object.assign(newCampaign({id: 'c1', seed: 1}), {stash});
const op = c => alliesOf(c, ['player', 'mila', 'dragan'])[0];

let c = fresh();
for (const id of Object.keys(c.band.fighters)) assert.deepEqual(G.raidGear(c, id), {}, `${id}: a kit nobody changed is the class gun`);
assert.deepEqual(Object.keys(op(c)).sort(), ['class', 'cosmetics', 'id', 'level', 'name']); assert.equal(G.give(c, 'mila', 'gun', 'svd'), false, 'not in the stash');
for (const cls of Object.keys(TROOPS)) assert.ok(GEAR[G.classKind(cls)], cls);
// one of each: one fighter only, kept in the save, still counted in the stash
c = fresh({svd: 1, ak74m: 1, vest: 1, plates: 1, helmet: 1, scope: 1, suppressor: 1, bipod: 1});
assert.ok(G.give(c, 'mila', 'gun', 'ak74m') && G.give(c, 'mila', 'sight', 'scope') && G.give(c, 'mila', 'muzzle', 'suppressor') && G.give(c, 'mila', 'under', 'bipod') && G.give(c, 'mila', 'body', 'plates') && G.give(c, 'mila', 'head', 'helmet'));
assert.deepEqual(G.raidGear(c, 'mila'), {gun: 'ak74m', model: 'w_ak74m', parts: ['scope', 'suppressor', 'bipod'], wear: ['plates', 'helmet']}); assert.equal(op(c).gun, 'ak74m'); assert.equal(c.stash.ak74m, 1);
assert.equal(G.give(c, 'dragan', 'muzzle', 'suppressor'), false, 'a part is on one gun only'); assert.equal(G.free(c, 'ak74m', 'dragan'), 0); assert.equal(G.free(c, 'ak74m', 'mila'), 1);
assert.deepEqual(G.held(again(c)), G.held(c)); assert.equal(G.give(c, 'mila', 'gun', 'vest'), false); assert.equal(G.give(c, 'nobody', 'gun', 'svd'), false);
// another gun: what does not go on it is free again
assert.ok(G.give(c, 'mila', 'gun', 'svd')); assert.deepEqual(G.raidGear(c, 'mila').parts, ['suppressor', 'bipod']); assert.equal(G.free(c, 'scope', 'dragan'), 1); assert.equal(G.give(c, 'mila', 'sight', 'scope'), false);
// used up by a promotion: back to the class gun; taken back by hand: nothing left on the fighter
delete c.stash.svd; assert.equal(op(c).gun, undefined); for (const s of Object.keys(G.SLOTS)) G.give(c, 'mila', s, null); assert.equal(c.band.fighters.mila.build, undefined);
// a rifle swapped on the grid counts, their own starter and a pistol do not
c = fresh(); const K = c.band.fighters; for (const id in K) K[id].kit = starterKit(`c1-${id}`); assert.deepEqual(op(c).gun, undefined); [K.mila.kit.primary, K.dragan.kit.primary] = [starterKit('dragan').primary, K.mila.kit.primary];
assert.deepEqual([G.raidGear(c, 'mila'), G.raidGear(c, 'dragan')], [{gun: 'ak74', model: 'w_ak47'}, {gun: 'hunting', model: 'w_mosin'}]); K.mila.kit.primary = starterKit('lena').primary; assert.deepEqual(G.raidGear(c, 'mila'), {}); assert.ok(ARMS.akm);
// standard issue is there for everybody, as the model taken most
c = fresh(); c.arms.taken.ak74m = NEED; c.arms.models.w_m4 = {kind: 'ak74m', name: 'M4', n: 5}; assert.ok(G.give(c, 'mila', 'gun', 'ak74m') && G.give(c, 'dragan', 'gun', 'ak74m')); assert.equal(op(c).model, 'w_m4');
// out with a deployment it is still theirs, and a Quick raid finds it in the save
c = fresh({vest: 1}); G.give(c, 'mila', 'body', 'vest'); c.deployment = {kit: {vest: 1}}; c.stash = {}; assert.deepEqual(op(c).wear, ['vest']); c.deployment = null; c.stash = {vest: 1};
const mem = new Map(), store = createStore({getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k)}); assert.ok(store.save(c)); assert.ok([...mem.values()].some(v => JSON.parse(v).gear?.mila?.wear[0] === 'vest'));
// the dead: lost, the gun and what is on it saved when it came home; the one you played had the hideout's loadout
const die = (how, gun) => { const d = fresh({ak74m: 1, vest: 1, scope: 1}); for (const [s, g] of [['gun', 'ak74m'], ['body', 'vest'], ['sight', 'scope']]) assert.ok(G.give(d, 'mila', s, g)); const e = bury(d, {at: null, source: 'x'}, [{id: 'mila', name: 'Mila', how, gun}])[0]; return [d.stash, e.gun, d.armoury.inbox.length]; };
assert.deepEqual(die('left', false), [{}, false, 0]); assert.deepEqual(die('twice', true), [{ak74m: 1, scope: 1}, true, 0]); assert.deepEqual(die('lead', false), [{ak74m: 1, vest: 1, scope: 1}, false, 0]);
console.log('ok   rules: one fighter each, in the operation and the save, let go, lost with the dead');

const root = process.argv[2] || 'dist', KEY = 'loya-campaign-v1', errs = [];
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  const p = fresh({ak74m: 2, svd: 1, vest: 1, helmet: 1, scope: 1, suppressor: 1}); p.world.openingSeen = true; p.world.party = {x: 60, z: 60}; p.arms.models.w_m4 = {kind: 'ak74m', name: 'M4', n: 2};
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: process.env.SHOT ? 2 : 1}); pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(([k, s]) => { if (!sessionStorage.in) { sessionStorage.in = 1; localStorage.setItem(k, s); } }, [KEY, JSON.stringify(p)]);
  await pg.goto(`http://localhost:${srv.address().port}/island.html`, {timeout: 90000}); await pg.waitForFunction(() => window.PARP_MAP?.ready, null, {timeout: 90000});
  const save = () => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY), on = g => pg.getAttribute(`[data-gear="${g}"]`, 'aria-pressed');
  await pg.keyboard.press('p'); await pg.click('.kit-open[data-id=mila]'); await pg.waitForSelector('#raid-gear');
  assert.equal(await on('gun:'), 'true'); assert.match(await pg.textContent('[data-gear="gun:"]'), /^Own gun: Hunting rifle$/); assert.equal(await pg.textContent('[data-gear="gun:ak74m"]'), 'M4'); assert.equal(await pg.locator('[data-gear="muzzle:suppressor"]').count(), 0, 'none on a Mosin');
  for (const g of ['gun:ak74m', 'sight:scope', 'muzzle:suppressor', 'body:vest']) { await pg.click(`[data-gear="${g}"]`); assert.equal(await on(g), 'true', g); }
  assert.match(await pg.textContent('.kit-screen .search-status'), /Mila takes the Flak vest/); const s = await save(); assert.deepEqual(s.gear.mila, {gun: 'ak74m', model: 'w_m4', parts: ['scope', 'suppressor'], wear: ['vest']}); assert.equal(s.stash.ak74m, 2);
  if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT});
  await pg.keyboard.press('Escape'); await pg.click('.kit-open[data-id=dragan]'); await pg.waitForSelector('#raid-gear'); assert.equal(await pg.locator('[data-gear="body:vest"]').count(), 0, 'Mila has it'); assert.equal(await pg.locator('[data-gear="gun:ak74m"]').count(), 1, 'the second one');
  assert.deepEqual(errs, []); console.log('ok   page: the kit screen gives, saves and offers only what is free');
} finally { await b.close(); srv.close(); }
