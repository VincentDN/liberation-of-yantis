// LoYa SC7 on the island (loya/large.js), no fighting: which fights are large and when, who comes, what the dead cost and how a place gets over it, an
// attack lost again and again never ends a campaign, the save keeps it all; then the encounter panel says both numbers and follows the aim.
// SHOT=file.png. Headless and muted: python3 build.py; node tools/dev/island/test-large.mjs [rules]
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import {disk, sendOff, FIGHTS, LARGE, largeFight, reload, toPartisan, writeResult, settle, readResults, encounterFor, settlementSource, sourceFor, byId, SETTLEMENTS, ownerOf, opFor} from '../efc/large-ops.mjs';
const {largeLines} = await import('pp/loya/large.js'), {fallenLines} = await import('pp/loya/fallen.js'), {lookBefore, raidReport} = await import('pp/loya/raid-report.js'), {autoPreview} = await import('pp/shared/campaign/auto-resolve.js'), {largeOn} = await import('pp/loya/large.js');
const lost = L => L.people.map(p => ({id: p.id, name: p.name, from: p.from, how: 'battle', gun: false}));
const home = (c, op, r) => { writeResult(c, op.id, toPartisan(c.deployment, {opId: op.id, outcome: 'extracted', kills: 9, xp: 50, allies: {}, objective: {done: false}, ...r})); settle(c, op.id); const lines = readResults(c); return {c: reload(c), lines}; };

delete disk['loya-large']; assert.equal(largeOn(), LARGE.on, 'as the game ships'); disk['loya-large'] = 'off'; assert.equal(largeOn(), false); for (const k of Object.keys(FIGHTS)) assert.equal(sendOff(k).L, null, k); disk['loya-large'] = 'on';
// each kind, its size, and everybody who comes is one person from a place you freed
for (const k of Object.keys(FIGHTS)) {
  const {L, op, c} = sendOff(k), S = LARGE.sizes[LARGE.fights[k]];
  assert.equal(L.kind, k); assert.equal(op.men, LARGE.total[k]?.men ?? S.men); assert.equal(op.volunteers.length, op.large.rebels); assert.equal(new Set(op.volunteers.map(v => v.id)).size, op.volunteers.length);
  assert.ok(op.volunteers.length >= Math.min(S.more, 50), `${k}: ${op.volunteers.length}`); assert.deepEqual(op, JSON.parse(JSON.stringify(opFor(c))), 'the same people each time it is asked');
  if (k === 'hold') assert.equal(op.volunteers[0].from, 'Marezha', 'their own town first'), assert.equal(op.strength, S.men);
}
// ordinary: a supply raid, a village, the fuel convoy, the camp's hunters, the city before its last district, early in the war, a walk unarmed
{
  const {c} = sendOff('fort'); c.deployment = null; const at = (id, src) => encounterFor(c, id, src), fort = at('fort-orion', settlementSource(byId('fort-orion'), c));
  assert.ok(largeFight(c, fort)); assert.equal(autoPreview(c, at('armoured-column', sourceFor(c, 'armoured-column'))).eligible, false);
  assert.equal(largeFight(c, {...fort, variant: {...fort.variant, scout: true}}), null); fort.variant.settlement.intent = 'raid'; assert.equal(largeFight(c, fort), null);
  assert.equal(largeFight(c, at('fuel-convoy', sourceFor(c, 'fuel-convoy'))), null); assert.equal(largeFight(c, at('kastro', settlementSource(byId('kastro'), c))), null);
  for (const s of SETTLEMENTS) if (s.id !== 'myrtia' && c.world.settlements[s.id]?.owner === 'resistance') c.world.settlements[s.id].owner = 'invader';
  assert.equal(largeFight(c, at('fort-orion', settlementSource(byId('fort-orion'), c))), null, 'one free place is not late in the war');
}
// lost again and again: fewer come on both sides, never nobody, and a place gets its people back with the days
{
  let {c, L, op} = sendOff('city'); const first = L, names = new Set();
  for (let n = 0; n < 6; n++) {
    for (const p of L.people) assert.ok(n > 1 || !names.has(p.id), `${p.name} died before`), names.add(p.id);
    const r = home(c, op, {outcome: 'killed', losses: Math.round(op.men * 0.6), fallen: lost(L), objective: undefined}); c = r.c;
    assert.equal(ownerOf(c, byId('kastro')), 'invader'); assert.equal(c.band.fallen.at(-1).how, 'battle');
    for (const f of Object.values(c.band.fighters)) f.wounded = false;
    const e = encounterFor(c, 'kastro', settlementSource(byId('kastro'), c)); e.id += `-${n}`; const {deploy} = await import('pp/shared/campaign/encounter.js'); deploy(c, {...e, fighters: e.fighters.slice(0, 6), at: {x: 220, z: 160}});
    L = largeFight(c, c.deployment); op = opFor(c); assert.ok(L.people.length >= LARGE.least * LARGE.places && L.people.length < first.people.length); assert.ok(op.men >= L.foes && op.men <= first.men);
  }
  assert.equal(op.men, LARGE.total.city.least); c.deployment = null; c.world.clock.day += 60; const later = largeFight(c, encounterFor(c, 'kastro', settlementSource(byId('kastro'), c)));
  assert.ok(later.people.length > L.people.length, 'after two months more of them come again (as many as the moods of their places allow)'); assert.ok(c.band.fallen.length > 100); console.log('lost six times:', first.people.length, '->', L.people.length, '->', later.people.length, 'rebels;', first.men, '->', op.men, 'Occupiers');
  const lines = fallenLines(c.band.fallen); assert.ok(lines.length < 40 && /, of \w+, fell at Yantov\.$/.test(lines[0].text), lines[0].text);
}
// the report counts everybody who came, not the men the place has on the map
for (const [k, down, want] of [['city', 90, 'All 90 dead.'], ['city', 71, '71 of 90 dead, the rest ran.'], ['column', 47, '47 of 68 down, the rest ran.']]) {
  const {c, op} = sendOff(k), was = lookBefore(c), t = home(c, op, {losses: down, objective: {done: true}}), rows = Object.fromEntries(raidReport(t.c, was).rows);
  assert.equal(rows['Their losses'], want, k);
}
// broken values in the save
{ const {c} = sendOff('fort'); c.world.settlements.myrtia.fell = {n: 'x', at: 1e9}; assert.equal(reload(c).world.settlements.myrtia.fell, undefined); c.world.settlements.myrtia.fell = {n: 4, at: 280}; assert.deepEqual(reload(c).world.settlements.myrtia.fell, {n: 4, at: 280}); }
{ const {c} = sendOff('city'); console.log(largeLines(c, c.deployment, 3).join('\n')); }
console.log('rules ok'); if (process.argv.includes('rules')) process.exit(0);

// the panel
const { createRequire } = await import('node:module'), { chromium } = createRequire(import.meta.url)('playwright'), root = 'dist';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); });
await new Promise(ok => srv.listen(0, ok));
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2}), errs = []; pg.on('pageerror', e => errs.push(e.message));
  const save = FIGHTS.city()[0]; save.world.openingSeen = true; save.world.party = {x: 208, z: 178, route: null};
  await pg.addInitScript(v => { localStorage.setItem('loya-large', 'on'); if (!localStorage.getItem('loya-campaign-v1')) localStorage.setItem('loya-campaign-v1', v); }, JSON.stringify(save));
  await pg.goto(`http://localhost:${srv.address().port}/island.html`, {timeout: 90000}); await pg.waitForFunction(() => window.PARP_MAP?.ready, null, {timeout: 90000});
  await pg.evaluate(() => { PARP_MAP.setSpeed(0); PARP_MAP.campaign.showEncounter(PARP_MAP.campaign.contactAt({x: 208, z: 178})); });
  const text = await pg.innerText('#enc-large'), men = await pg.innerText('#enc-men'); console.log(men, '|', text.replace(/\n+/g, ' '));
  assert.match(text, /^Large battle: \d+ rebels against 90 Occupiers\./); assert.equal(men, '90 enemies'); assert.equal(await pg.isVisible('#enc-volunteers'), false);
  if (process.env.SHOT) await pg.screenshot({path: process.env.SHOT});
  await pg.selectOption('#enc-intent', 'raid'); assert.equal(await pg.isVisible('#enc-large'), false); assert.equal(await pg.innerText('#enc-men'), '13 enemies'); assert.equal(await pg.isVisible('#enc-volunteers'), true);
  await pg.selectOption('#enc-intent', 'capture'); assert.ok(await pg.isVisible('#enc-large'));
  await Promise.all([pg.waitForURL(/index\.html/, {timeout: 60000}), pg.click('#enc-attack')]);
  await pg.waitForFunction(() => typeof EFC !== 'undefined' && EFC.loya && EFC.loya.op, null, {timeout: 90000});
  const op = await pg.evaluate(() => EFC.loya.op), dep = await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1')).deployment);
  assert.equal(op.large.size, 'front'); assert.equal(op.men, 90); assert.ok(op.volunteers.length > 25); assert.deepEqual(dep.variant.large, {kind: 'city', men: 90}); assert.deepEqual(errs, []);
  console.log('page ok');
} finally { await b.close(); srv.close(); }
