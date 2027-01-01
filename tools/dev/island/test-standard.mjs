// LoYa W13: the guns the band steals most become standard issue (island/loya/standard.js). The rules run on the island's own modules in Node: the
// count through the real settle, promotions, older saves, damaged saves. Then the real page: the band panel's list, the free loadout's
// pick kept in the save, a promotion that uses no rifle, the raid report and the field log.
// Usage: python3 build.py; node tools/dev/island/test-standard.mjs [dist]   SHOT_DIR=dir writes PNGs.
import './pp.mjs';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js'), S = await import('pp/loya/standard.js'), {promote, missingFor} = await import('pp/convoy/progression.js');
const {deploy, writeResult, settle} = await import('pp/shared/campaign/encounter.js'), {encounterFor, sourceFor} = await import('pp/shared/campaign/contacts.js'), {toPartisan} = await import('pp/loya/bridge.js');
const {TROOPS, GEAR} = await import('pp/band/troops.js'), {recordIn} = await import('pp/shared/campaign/cargo.js'), {journalEntry} = await import('pp/shared/campaign/journal.js');
const gun = (id, name, cat = 'ar') => ({id, name, kind: 'weapon', cat, value: 4900}), again = c => normalize(JSON.parse(JSON.stringify(c)));
let n = 0;
/** One fight settled with these things carried out. */
function raid(c, spoils, {outcome = 'extracted', source = 'supply-convoy', cargo} = {}) {
  const e = encounterFor(c, source, sourceFor(c, source)); for (const f of Object.values(c.band.fighters)) f.wounded = false;
  deploy(c, {...e, id: `t${n++}`, fighters: Object.keys(c.band.fighters).slice(0, 6)}); writeResult(c, c.deployment.id, toPartisan(c.deployment, {outcome, objective: {done: true}, kills: 1, xp: 10, spoils, ...(cargo ? {cargo} : {})})); settle(c); return c;
}
const logged = c => c.log.filter(e => e.kind === 'standard');

let c = newCampaign({id: 'c1', seed: 1});
assert.deepEqual(c.arms, S.newArms()); assert.deepEqual(S.choices(c), [S.FIRST_GUN]);
const most = Array.from({length: S.NEED - 1}, (_, i) => (i % 4 ? gun('w_m4', 'M4A1') : gun('w_famas', 'FAMAS')));
raid(c, [...most, {id: 'armor_t1', kind: 'armor', name: 'Vest'}, gun('w_usp', 'USP', 'pistol')], {cargo: []});
assert.equal(c.arms.taken.ak74m, S.NEED - 1); assert.deepEqual(Object.keys(c.arms.taken), ['ak74m'], 'no vest, no pistol'); assert.equal(logged(c).length, 0); assert.equal(c.arms.issue, null);
raid(c, [{...gun('w_ak47', 'Railed AKMS'), parts: ['part_ak_railhg']}], {outcome: 'killed', cargo: []}); assert.equal(c.arms.taken.ak74m, S.NEED - 1, 'lost with the raid');
raid(c, [{...gun('w_ak47', 'Railed AKMS'), parts: ['part_ak_railhg']}], {cargo: []});
assert.deepEqual(S.standardKinds(c), ['ak74m']); assert.equal(logged(c).length, 1); assert.match(journalEntry(logged(c)[0]).text, /^The band lifts the M4A1\. .*standard issue/); assert.deepEqual(c.arms.issue, {gun: 'w_m4', guns: {ak74m: 'w_m4'}});
raid(c, [gun('w_m4', 'M4A1')], {cargo: []}); assert.equal(logged(c).length, 1, 'said once');
// promotions: the standard kind is not needed and not used up, the rest is
const squad = {classes: {ivana: 'insurgent'}, xp: {ivana: 200}, stash: {ak74m: 2, vest: 1}, standard: S.standardKinds(c)}, up = promote(squad, 'ivana', 'guerrilla');
assert.deepEqual(up.stash, {ak74m: 2}); assert.deepEqual(missingFor({stash: {}, standard: ['ak74m']}, 'guerrilla'), [['vest', 1]]); assert.equal(promote({...squad, stash: {ak74m: 1, vest: 1}, standard: undefined}, 'ivana', 'guerrilla').stash.ak74m, undefined, 'without the rule it is spent');
// the save keeps it, and the player's pick; a damaged one is repaired
S.carry(c, 'w_mosin'); assert.equal(c.arms.issue.gun, null); assert.deepEqual(again(c).arms, c.arms); S.carry(c, 'w_nothing'); assert.equal(c.arms.issue.gun, 'w_m4');
assert.deepEqual(again({...c, arms: {taken: {ak74m: 'x', rpg: 90, smg: 3.7}, models: {bad: 1, w_mp5: {kind: 'smg', name: 'MP5', n: 2}}, carry: 5}}).arms, {taken: {smg: 3}, models: {w_mp5: {kind: 'smg', name: 'MP5', n: 2}}, carry: null, issue: null, kept: []});
// an older save starts from its ledger or from what it holds; bought guns do not count
const old = newCampaign({id: 'c1', seed: 2}); delete old.arms; recordIn(old, {ak74: S.needOf('ak74')}, 'Oros roadblock'); recordIn(old, {ak74m: S.NEED}, 'Vrisi barter'); old.stash = {smg: 3, rpk: 1};
assert.deepEqual(again(old).arms.taken, {ak74: S.needOf('ak74'), smg: 3, rpk: 1}); assert.deepEqual(again(old).arms.issue, {gun: 'w_ak47', guns: {ak74: 'w_ak47'}}, 'no model noted: the usual one'); assert.equal(logged(again(old)).length, 0);
// a convoy's guns count too, and the .50 is never handed out
const k = raid(newCampaign({id: 'c1', seed: 3}), Array.from({length: S.NEED}, () => gun('w_m82', 'M82', 'sniper')), {cargo: [gun('w_ak47', 'AKMS'), gun('w_ak47', 'AKMS'), {id: 'cargo_pkm', kind: 'loot', name: 'PKM'}]});
assert.equal(k.arms.taken.ak74, 2); assert.equal(k.arms.taken.pkm, undefined); assert.deepEqual(k.arms.issue, {gun: null, guns: {hunting: 'w_mosin'}});
for (const [id, v] of Object.entries(S.KINDS)) assert.ok(GEAR[id] && v.name && Object.values(TROOPS).some(t => t.needs[id]), id);
// 1 Jan 2027: the guns that are gone count as their kind's own build, and what was standard at the lower number stays standard (GUNS.md FG4)
const gone = again({...newCampaign({id: 'c1', seed: 4}), arms: {taken: {ak74: S.NEED, ak74m: 9, svd: 2}, models: {w_sks: {kind: 'ak74', name: 'SKS', n: 6}, w_ak47: {kind: 'ak74', name: 'AK-47', n: 2}, w_g3: {kind: 'ak74', name: 'G3', n: 1}, w_scarh: {kind: 'ak74m', name: 'SCAR-H', n: 5}, w_l96: {kind: 'hunting', name: 'L96', n: 1}}, carry: 'w_sks', issue: {gun: 'w_sks', guns: {ak74: 'w_sks', ak74m: 'w_scarh'}}}});
assert.deepEqual(gone.arms, {taken: {ak74: S.NEED, ak74m: 9, svd: 2}, models: {w_ak47: {kind: 'ak74', name: 'AKMS', n: 9}, w_ak74m: {kind: 'ak74m', name: 'Railed AKMS', n: 5}, w_mosin: {kind: 'hunting', name: 'Mosin-Nagant', n: 1}}, carry: 'w_ak47', issue: {gun: 'w_ak47', guns: {ak74: 'w_ak47', ak74m: 'w_ak74m'}}, kept: ['ak74']});
assert.deepEqual(again(gone).arms, gone.arms); assert.equal(S.isStandard(raid(newCampaign({id: 'c1', seed: 6}), Array.from({length: S.NEED}, () => gun('w_ak47', 'AKMS')), {cargo: []}), 'ak74'), false, 'a plain AKMS takes more');
// a better gun of the family pays for a lesser one, when there is none of those
const b1 = {classes: {a: 'volunteer'}, xp: {a: 999}, stash: {ak74m: 2}}, first = Object.keys(TROOPS).find(k => TROOPS[k].needs.ak74), from = Object.keys(TROOPS).find(k => TROOPS[k].to.includes(first));
b1.classes.a = from; for (const [g, k] of Object.entries(TROOPS[first].needs)) if (g !== 'ak74') b1.stash[g] = k; assert.equal(promote(b1, 'a', first).stash.ak74m, 1); assert.equal(promote({...b1, stash: {...b1.stash, ak74: 1}}, 'a', first).stash.ak74m, 2); assert.deepEqual(missingFor({stash: {mk14: 1, scope: 1}}, 'sharpshooter'), []);
console.log('ok   rules: counted once a gun, said once, free of promotions, saved, older saves');

const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1', errs = [];
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  // a band one rifle short, back from the raid that brings it
  const p = newCampaign({id: 'c1', seed: 5}); p.world.openingSeen = true; p.world.party = {x: 60, z: 60};
  raid(p, [...most, ...Array.from({length: 3}, () => gun('w_mp5', 'MP5', 'smg'))], {cargo: []}); p.band.fighters.ivana.xp = 500; p.stash.vest = 1; p.world.seen = p.log.at(-1).seq;
  deploy(p, {...encounterFor(p, 'fuel-convoy', sourceFor(p, 'fuel-convoy')), fighters: Object.keys(p.band.fighters).slice(0, 6), at: {x: 60, z: 60}}); p.deployment.entered = true;
  const result = {opId: p.deployment.id, outcome: 'extracted', objective: {done: true}, kills: 2, xp: 60, items: ['w_m4'], spoils: [gun('w_m4', 'M4A1')], cargo: []};
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1}); pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(([k, s, r]) => { if (!sessionStorage.in) { sessionStorage.in = 1; localStorage.setItem(k, s); localStorage.setItem('loya-result', r); } }, [KEY, JSON.stringify(p), JSON.stringify(result)]);
  await pg.goto(`http://localhost:${srv.address().port}/island.html`, {timeout: 90000}); await pg.waitForSelector('#raid-report', {timeout: 90000});
  assert.match(await pg.textContent('#raid-report'), /Standard issueThe band lifts the M4A1\./); if (shots) await pg.screenshot({path: `${shots}/standard-report.png`});
  await pg.click('#raid-report-close'); await pg.keyboard.press('p'); await pg.waitForSelector('#standard-kinds');
  assert.match(await pg.textContent('#standard-kinds [data-kind=ak74m]'), new RegExp(`Standard issue, ${S.NEED} taken, mostly M4A1`)); assert.match(await pg.textContent('#standard-kinds [data-kind=smg]'), new RegExp(`3 of ${S.NEED} taken, mostly MP5`));
  assert.match(await pg.textContent('[data-squad=ivana]'), /✓ Railed AKMS \(standard issue\)/);
  await pg.locator('#standard-carry').scrollIntoViewIfNeeded(); if (shots) await pg.screenshot({path: `${shots}/standard-panel.png`});
  const save = () => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY), had = (await save()).stash.ak74m;
  await pg.click('#standard-carry [data-gun=w_mosin]'); assert.equal((await save()).arms.issue.gun, null); assert.equal(await pg.getAttribute('#standard-carry [data-gun=w_mosin]', 'aria-pressed'), 'true');
  await pg.click('#standard-carry [data-gun=w_m4]'); assert.equal((await save()).arms.issue.gun, 'w_m4');
  await pg.click('[data-promote="ivana:guerrilla"]'); const s = await save(); assert.equal(s.band.fighters.ivana.class, 'guerrilla'); assert.equal(s.stash.ak74m, had, 'the promotion took no rifle'); assert.ok(!s.stash.vest);
  if (shots) { await pg.locator('[data-squad=petar]').scrollIntoViewIfNeeded(); await pg.screenshot({path: `${shots}/standard-promotion.png`}); }
  assert.deepEqual(errs, []); console.log('ok   page: report, band panel, pick saved, promotion without a rifle');
} finally { await b.close(); srv.close(); }
