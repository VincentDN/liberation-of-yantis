// The campaign fixes from the playtest of 23 Dec 2026: leaving before a raid begins is free, volunteers come armed, a rest fills the starting
// guns, guns keep their names on the way home, no convoy or new response once the island is free, a promotion says whose gun it took, "New
// campaign" asks first, panels open at the top, and a siege is met after a rest. Usage: python3 build.py; node tools/dev/island/test-playtest-fixes.mjs [dist]
// RULES=1: without the page.
import './pp.mjs';
import {createRequire} from 'node:module'; const {chromium} = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
globalThis.location ??= {hash: ''};
const mem = {}; globalThis.localStorage ??= {getItem: k => mem[k] ?? null, setItem: (k, v) => (mem[k] = String(v)), removeItem: k => delete mem[k]};
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {deploy, settleAbandoned} = await import('pp/shared/campaign/encounter.js');
const {encounterFor, settlementSource, isGone, islandFree, sourceFor} = await import('pp/shared/campaign/contacts.js');
const {takeBack, takeResult, takeReport, toPartisan} = await import('pp/loya/bridge.js');
const {armBand, refillRounds, starterKit} = await import('pp/shared/campaign/starter-kit.js');
const {autoPreview, resolveAuto} = await import('pp/shared/campaign/auto-resolve.js');
const {recruit} = await import('pp/shared/campaign/village.js');
const {rest} = await import('pp/shared/campaign/operations.js');
const {createWorld} = await import('pp/shared/campaign/world.js');
const {lookBefore, nextMoves, raidReport} = await import('pp/loya/raid-report.js');
const {cityState} = await import('pp/loya/yantov.js');
const {startOf} = await import('pp/shared/campaign/convoys.js');
const {describeManifest} = await import('pp/shared/campaign/cargo.js');
const {aOr} = await import('pp/convoy/camp.js');
const {SETTLEMENTS, byId} = await import('pp/map/island.js');
const {kitRounds} = await import('pp/map/campaign-hud.js');
const fresh = id => { const c = newCampaign({id, seed: 5}); c.world.party = {x: 0, z: 0}; return c; };
const hours = c => c.world.clock.day * 24 + c.world.clock.hour;

// leaving before the raid begins: everything as it was; once it has begun: withdrawn, as before
{
  const c = fresh('back'), s = byId('myrtia'); c.stash.explosives = 2; c.stash.medkit = 3;
  const before = structuredClone(c), e = encounterFor(c, 'myrtia', settlementSource(s, c));
  const go = () => { deploy(c, {...e, at: {x: s.x, z: s.z}, kit: {medkit: 2}, spend: {explosives: 1}}); c.deployment.entered = true; };
  go(); assert.equal(c.stash.medkit, 1);
  assert.equal(takeBack(c), true);
  assert.deepEqual([c.stash, c.band.fighters, c.deployment, c.log, c.settled], [before.stash, before.band.fighters, null, before.log, before.settled]);
  go(); mem['loya-op-began'] = JSON.stringify(e.id); const id = e.id;
  assert.equal(takeBack(c), false, 'the raid had begun'); assert.equal(settleAbandoned(c).outcome, 'withdrawn'); assert.ok(c.band.fighters[e.fighters[0]].wounded);
  assert.equal(takeBack(c), false, 'nothing to take back'); assert.deepEqual(c.settled, [id]);
}
// rounds and volunteers
{
  const c = fresh('kits'); c.world.settlements.lithia = {owner: 'resistance'}; const l = byId('lithia'); c.world.party = {x: l.x, z: l.z};
  const id = recruit(c, l); assert.equal(kitRounds(c.band.fighters[id].kit), 10); assert.match(c.band.fighters[id].kit.primary.uid, new RegExp(`-${id}-rifle$`));
  c.band.fighters.mila.kit = null; armBand(c); assert.equal(kitRounds(c.band.fighters.mila.kit), 10);
  const e = encounterFor(c, 'orion-patrol'); e.enemy.strength = 10; e.fighters = Object.keys(c.band.fighters).slice(0, 9);
  const p = autoPreview(c, e); assert.ok(p.supplied, p.reason); resolveAuto(c, e);
  const left = Object.values(c.band.fighters).map(f => kitRounds(f.kit)); assert.ok(left.some(n => n < 10));
  rest(c, SETTLEMENTS, 24); assert.deepEqual([...new Set(Object.values(c.band.fighters).map(f => kitRounds(f.kit)))], [10], 'ten again, never more');
  assert.deepEqual(refillRounds(c), []);
  for (const k of ['player', 'lena', 'dragan']) { const f = {kit: starterKit(k)}, was = structuredClone(f.kit); f.kit.primary.chamber = null; f.kit.primary.mag.rounds = []; for (const g of f.kit.pockets.grids) for (const i of g.items) i.item.rounds = []; refillRounds({band: {fighters: {[k]: f}}}); assert.equal(kitRounds(f.kit), 10, k); assert.ok(was); }
}
// guns by their own names
{
  const c = fresh('guns'), e = encounterFor(c, 'oros-roadblock'); deploy(c, {...e, at: {x: 0, z: 0}}); c.deployment.entered = true;
  const gun = (id, name, cat) => ({id, name, kind: 'weapon', cat});
  mem['loya-result'] = JSON.stringify({opId: e.id, outcome: 'extracted', objective: {done: true}, kills: 4, xp: 50, spoils: [gun('w_mp7', 'MP7', 'smg'), gun('w_mp7', 'MP7', 'smg'), gun('w_scarh', 'SCAR-H', 'ar'), {id: 'med_kit', name: 'Medkit', kind: 'med'}]});
  takeResult(c); assert.equal(takeReport().loot, '2 MP7 (Submachine gun), 1 SCAR-H (Railed AKMS), 1 Medical kit');
  assert.deepEqual(toPartisan({...c.deployment, result: null}, JSON.parse(mem['loya-result'])).loot, {smg: 2, ak74m: 1, medkit: 1}); delete mem['loya-result'];
  assert.equal(describeManifest({smg: 2, ak74: 2, plates: 1, grenades: 2, tools: 2, medkit: 2}), '2 Submachine guns, 2 AKMS, 1 Plate carrier, 2 Grenades (x4), 2 Engineer tools, 2 Medical kits');
  assert.deepEqual(['Insurgent', 'Medic', 'FPV Pilot', 'Anti-Armour Gunner'].map(aOr), ['an Insurgent', 'a Medic', 'an FPV Pilot', 'an Anti-Armour Gunner']);
}
// the island is free: no convoy, no new one, no step up; before that a new convoy starts from a seat they still have
{
  const c = fresh('free'); assert.equal(startOf(c, 'fuel-convoy'), 'fort-orion');
  c.world.settlements['fort-orion'] = {owner: 'resistance'}; assert.equal(startOf(c, 'fuel-convoy'), 'myrtia');
  const was = lookBefore(c); was.tier = -1;
  for (const s of SETTLEMENTS) if (s.faction === 'invader') c.world.settlements[s.id] = {owner: 'resistance'};
  assert.ok(islandFree(c)); assert.equal(startOf(c, 'fuel-convoy'), null); assert.ok(isGone(c, 'supply-convoy')); assert.equal(isGone(c, 'oros-roadblock'), false);
  assert.deepEqual(nextMoves(c, was, {source: 'kastro'}), ['Nothing. Every place on the island is free.']);
  c.world.parties.push({id: 'fuel-convoy', state: 'destroyed', day: 1, hour: 0}); c.world.clock.day = 9;
  assert.deepEqual(createWorld(c, {}).step(2).respawned, []);
}
{ const c = fresh('hold'); for (const s of SETTLEMENTS) if (s.faction === 'invader' && s.id !== 'kastro') c.world.settlements[s.id] = {owner: 'resistance'}; c.world.settlements.kastro = {districts: ['x'], holdUntil: hours(c) + 1e-9}; assert.equal(cityState(c).hold, 0); }
assert.ok(sourceFor(fresh('x'), 'raiders') && normalize(JSON.parse(JSON.stringify(fresh('y')))));
// lost hunter ambush: title says raiding party is still out there, so next moves must not say no hunters are looking yet (G61 #19)
{
  const c = fresh('hunt-lost'); c.world.heat = 0; c.world.hunters = {}; c.world.settlements = {};
  const was = lookBefore(c);
  c.log.push({seq: was.seen + 1, kind: 'result', source: 'raiders', outcome: 'lost', kills: 1, down: 1, men: 16, wounded: ['player'], fallen: [{id: 'lena', name: 'Lena', home: 'vrisi', homeName: 'Vrisi', how: 'all'}]});
  const r = raidReport(c, was);
  assert.equal(r.title, 'The raiding party is still out there.');
  const next = r.rows.find(([k]) => k === 'What they do next')?.[1];
  assert.equal(next, 'Nothing you know of.');
}
console.log('rules ok');
if (process.env.RULES) process.exit(0);

const root = process.argv[2] || 'dist', TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm'};
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => (e ? r.writeHead(404) : r.writeHead(200, {'content-type': TYPES[path.extname(q.url.split('?')[0])] || 'application/octet-stream'}), r.end(d)))).listen(0);
const U = `http://localhost:${srv.address().port}`, KEY = 'loya-campaign-v1', errs = [];
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
async function open(save, hash = '', extra = {}) {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}}); pg.on('pageerror', e => errs.push(e.message)); pg.setDefaultTimeout(90000);
  await pg.addInitScript(([k, c, x]) => { if (sessionStorage.getItem('in')) return; sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); for (const [a, v] of Object.entries(x)) localStorage.setItem(a, v); }, [KEY, save, extra]);
  await pg.goto(`${U}/island.html${hash}`); return pg;
}
const ready = pg => pg.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelectorAll('.tname').length >= 9);
const saved = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
try {
  // a raid left before it began, on the page: no wounds, and the fight can be chosen again from the top of its panel
  const c = fresh('page'), s = byId('myrtia'); c.world.openingSeen = true; c.world.party = {x: s.x, z: s.z, route: null};
  for (const id of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8']) c.band.fighters[id] = {...structuredClone(c.band.fighters.mila), kit: starterKit(`page-${id}`)};
  deploy(c, {...encounterFor(c, 'myrtia', settlementSource(s, c)), at: {x: s.x, z: s.z}}); c.deployment.entered = true;
  let pg = await open(c, '', {'loya-op-began': '"another-op"'}); await ready(pg);
  let got = await saved(pg); assert.equal(got.deployment, null); assert.ok(!Object.values(got.band.fighters).some(f => f.wounded));
  await pg.waitForSelector('.encounter:not([hidden]) #enc-attack'); assert.equal(await pg.evaluate(() => document.querySelector('.encounter').scrollTop), 0, 'the panel opens at its top');
  await pg.close();

  // under siege: the band panel says so, and after the rest the column is met
  const d = fresh('siege'), m = byId('myrtia'); d.world.openingSeen = true; d.world.party = {x: m.x + 20, z: m.z, route: null}; d.world.settlements.myrtia = {owner: 'resistance', garrison: 0, militia: 0, taken: 1, counterAt: 1};
  d.world.counterattacks = {myrtia: {id: 'retake-myrtia', target: 'myrtia', from: 'fort-orion', strength: 8, x: m.x, z: m.z, route: null, state: 'besieging', arrived: hours(d)}};
  for (const f of Object.values(d.band.fighters)) Object.assign(f, {wounded: true, healIn: 5});
  pg = await open(d); await ready(pg);
  await pg.waitForSelector('.encounter:not([hidden])'); await pg.click('#enc-leave'); await pg.keyboard.press('p');
  assert.match(await pg.textContent('#rest-siege'), /^Myrtia is under siege\./);
  await pg.getByRole('button', {name: 'Rest 12 h'}).click();
  await pg.waitForSelector('.encounter:not([hidden]) #enc-attack:not([disabled])'); assert.match(await pg.textContent('.enc-mission'), /Town defence/); assert.ok(await pg.locator('.band-panel').isHidden());
  await pg.close();

  // "New campaign": asked first, and either answer holds
  const old = fresh('old'); old.world.openingSeen = true; old.world.clock.day = 12;
  pg = await open(old, '#start-over'); await pg.waitForSelector('.save-rescue'); assert.match(await pg.textContent('#save-rescue-text'), /Your campaign is on day 12/);
  assert.equal(await pg.evaluate(() => document.activeElement.textContent), 'Carry on from day 12'); await pg.keyboard.press('Enter'); await ready(pg); assert.equal((await saved(pg)).id, 'old'); await pg.close();
  pg = await open(old, '#start-over', {'loya-result': '{"opId":"x"}'}); await pg.getByRole('button', {name: 'Start a new campaign'}).click(); await ready(pg);
  got = await saved(pg); assert.notEqual(got.id, 'old'); assert.equal(got.world.clock.day, 1); assert.equal(await pg.evaluate(() => localStorage.getItem('loya-result')), null); await pg.close();
  // kit screen: Old kit copy states In a raid overrides the rifle kept there (G61 #13)
  pg = await open(old); await ready(pg);
  await pg.keyboard.press('p'); await pg.waitForSelector('.band-panel:not([hidden])');
  await pg.locator('.kit-open').first().click(); await pg.waitForSelector('.kit-spare');
  const spareText = await pg.textContent('.kit-spare');
  assert.match(spareText, /Any gun chosen under In a raid above overrides the rifle kept here/);
  assert.doesNotMatch(spareText, /Primary slot here is the one they carry in a raid/);
  await pg.close();
  assert.deepEqual(errs, []); console.log('ok');
} catch (e) { console.log('FAIL', e.stack, errs); process.exitCode = 1; }
await b.close(); srv.close();
