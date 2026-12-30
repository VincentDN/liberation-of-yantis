// LoYa W14: the dead leave the band and are remembered (island/loya/fallen.js). The rules on the island's own modules: who is taken off, who
// never is, the gun that comes home, names that are not given again too soon, fights a small band may still start, and saves; then the real
// page: the raid report, the band panel's names and the field log. Usage: python3 build.py; node tools/dev/island/test-fallen.mjs [dist]
// RULES=1: without the page; SHOT_DIR=dir writes PNGs.
import './pp.mjs';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
globalThis.location ??= {hash: ''}; // (victory.js looks at the page's address)
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {deploy, writeResult, settle, settleAbandoned} = await import('pp/shared/campaign/encounter.js');
const {encounterFor, settlementSource, readResults, sourceFor} = await import('pp/shared/campaign/contacts.js');
const {recruit} = await import('pp/shared/campaign/village.js');
const {toPartisan, takeResult, takeReport, resultSaved} = await import('pp/loya/bridge.js');
const {squadMin, fallenLine} = await import('pp/loya/fallen.js');
const {cityVolunteers} = await import('pp/loya/allies.js');
const {NEWCOMERS, namesFrom} = await import('pp/loya/people.js');
const {raidReport, lookBefore} = await import('pp/loya/raid-report.js');
const {journalEntry} = await import('pp/shared/campaign/journal.js');
const {firstHour} = await import('pp/loya/first-hour.js');
const {SETTLEMENTS, byId} = await import('pp/map/island.js');

const reload = c => normalize(JSON.parse(JSON.stringify(c)));
const ids = c => Object.keys(c.band.fighters);
/** One operation on `id`, settled as the map settles it. */
function fight(c, id, fighters, result) {
  const s = byId(id), e = encounterFor(c, id, s ? settlementSource(s, c) : sourceFor(c, id));
  deploy(c, {...e, fighters, at: s ? {x: s.x, z: s.z} : {x: 60, z: 60}});
  c.deployment.entered = true;
  const was = lookBefore(c), lead = {id: fighters[0], name: fighters[0], xp: 40, before: 1, after: 1, points: 0};
  writeResult(c, c.deployment.id, toPartisan(c.deployment, {opId: c.deployment.id, kills: 3, xp: 40, items: [], ...result}));
  const r = settle(c, c.deployment.id), lines = readResults(c, {}, {settlements: SETTLEMENTS});
  return {r, e: c.log.filter(x => x.kind === 'result').at(-1), report: raidReport(c, was, {lead, line: lines.at(-1)})};
}
const six = ['player', 'mila', 'dragan', 'ivana', 'petar', 'lena'];
const out = {outcome: 'extracted', objective: {done: true}};

// left behind, and one whose gun came home; a third saved and only wounded
let c = newCampaign({id: 'w14', seed: 5});
const gun = c.band.fighters.dragan.kit.primary;
let f = fight(c, 'myrtia', six, {...out, allies: {mila: {down: true, kills: 0}, dragan: {down: true, kills: 0}, ivana: {down: true, kills: 0}},
  fallen: [{id: 'mila', name: 'Mila', how: 'left', gun: false}, {id: 'dragan', name: 'Dragan', how: 'twice', gun: true}, {id: 'player', name: 'x', how: 'lead'}, {id: 'sara', name: 'Sara', how: 'left'}, {id: 'nobody', how: 'left'}]});
assert.deepEqual(ids(c), ['player', 'ivana', 'petar', 'lena', 'niko', 'sara'], 'only who was there, never the Lead rebel');
assert.deepEqual(c.band.fallen.map(x => [x.id, x.name, x.home, x.homeName, x.place, x.how, x.gun, x.day]), [['mila', 'Mila', 'vrisi', 'Vrisi', 'myrtia', 'left', false, 1], ['dragan', 'Dragan', 'myrtia', 'Myrtia', 'myrtia', 'twice', true, 1]]);
assert.deepEqual(c.armoury.inbox, [gun], 'one gun home, the rest is lost'); assert.ok(c.band.fighters.ivana.wounded, 'saved: wounded'); assert.deepEqual(f.e.wounded, ['ivana']);
const row = l => f.report.rows.find(([a]) => a === l)?.[1];
assert.equal(row('Fallen'), 'Mila, of Vrisi, left behind at Myrtia. Dragan, of Myrtia, died at Myrtia. The gun came home.'); assert.match(row('Wounded'), /^Ivana \(fit in a day\)\.$/); assert.match(row('Experience'), /player earned/);
assert.match(journalEntry(f.e).text, /Fallen: Mila, of Vrisi, left behind at Myrtia\./);
c = reload(c); assert.equal(c.band.fallen.length, 2); assert.equal(ids(c).includes('mila'), false, 'not back after a reload'); assert.equal(c.armoury.inbox.length, 1);
assert.equal(newCampaign({id: 'x'}).band.fallen.length, 0); const old = JSON.parse(JSON.stringify(newCampaign({id: 'old'}))); delete old.band.fallen; assert.deepEqual(normalize(old).band.fallen, [], 'an older save');

// killed with nobody standing: the one you played too, and no experience row for them; on the road: near the place
f = fight(c, 'orion-patrol', ['niko', 'petar', 'lena', 'sara', 'player'].filter(id => !c.band.fighters[id].wounded), {outcome: 'killed', objective: {done: false}, allies: {petar: {down: true, kills: 0}},
  fallen: [{id: 'niko', name: 'Niko', how: 'lead'}, {id: 'petar', name: 'Petar', how: 'all'}]});
assert.deepEqual(ids(c), ['player', 'ivana', 'lena', 'sara']); assert.equal(row('Experience'), undefined); assert.match(row('Fallen'), /^Niko, of Lithia, died leading the raid near .+\. Petar, of Yantov, died with nobody left standing near /);
assert.equal(squadMin(c), 4, 'the whole band is enough'); assert.equal(squadMin(c, true), 2);

// a lost raid takes one of them, and says the others got away
{ const w = newCampaign({id: 'w14w', seed: 5}), {report} = fight(w, 'myrtia', six, {outcome: 'killed', objective: {done: false}, allies: {mila: {down: true, kills: 0}, dragan: {down: true, kills: 0}}, fallen: [{id: 'mila', name: 'Mila', how: 'all'}]});
  assert.equal(report.rows[0][1], 'Mila, of Vrisi, died with nobody left standing at Myrtia. The others got away wounded.'); assert.ok(w.band.fighters.dragan.wounded && w.band.fighters.player.wounded); }

// results that never name the dead: an older one, a raid that was left, time that ran out; and one that does with time run out
let d = newCampaign({id: 'w14b', seed: 5}); fight(d, 'myrtia', six, {outcome: 'killed', allies: {mila: {down: true, kills: 0}}}); assert.equal(ids(d).length, 8);
d = newCampaign({id: 'w14c', seed: 5}); deploy(d, {...encounterFor(d, 'orion-patrol', sourceFor(d, 'orion-patrol')), fighters: six}); d.deployment.entered = true; settleAbandoned(d); assert.equal(ids(d).length, 8);
fight(d = newCampaign({id: 'w14d', seed: 5}), 'myrtia', six, {outcome: 'timeout', allies: {}, fallen: [{id: 'mila', how: 'left'}]}); assert.equal(ids(d).length, 7, 'out of time, left behind');

// a raid that was quit, reloaded or closed (loya-left): who lay there dies, who went in is wounded, who waited outside is fit; not for another
// operation, not when a result came, and quick raids that wait are still counted
{ const LS = new Map(), was = globalThis.localStorage; Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {getItem: k => LS.get(k) ?? null, setItem: (k, v) => LS.set(k, String(v)), removeItem: k => LS.delete(k)}});
  const go = (opId, waiting) => { const w = newCampaign({id: 'left', seed: 5}); deploy(w, {...encounterFor(w, 'orion-patrol', sourceFor(w, 'orion-patrol')), fighters: six}); w.deployment.entered = true;
    LS.clear(); LS.set('loya-left', JSON.stringify({opId: opId || w.deployment.id, outcome: 'timeout', left: true, kills: 0, xp: 0, items: [], allies: {mila: {down: true, kills: 0}, dragan: {down: false, kills: 0}}, fallen: [{id: 'mila', name: 'Mila', how: 'left', gun: false}]}));
    if (waiting) LS.set('loya-result', JSON.stringify(waiting(w))); takeResult(w); const said = takeReport(), r = settleAbandoned(w); resultSaved(); return {w, r, said, keys: [...LS.keys()]}; };
  let g = go(); assert.equal(g.r.outcome, 'withdrawn'); assert.equal(g.said, null); assert.deepEqual(g.keys, []); assert.equal(g.w.band.fighters.mila, undefined, 'left behind');
  assert.deepEqual(six.slice(2).concat('player').map(id => !!g.w.band.fighters[id].wounded), [true, false, false, false, true], 'Dragan and the lead went in');
  g = go('other'); assert.ok(g.w.band.fighters.mila.wounded && g.w.band.fighters.lena.wounded, 'not this one: as before');
  g = go(null, w => ({opId: w.deployment.id, outcome: 'extracted', objective: {done: true}, xp: 10, kills: 0, items: [], allies: {mila: {down: false, kills: 0}}})); assert.equal(g.r.outcome, 'won'); assert.equal(g.w.band.fighters.mila.wounded, false);
  g = go(null, () => ({opId: 'quick-1', quick: true, raids: 1, extracted: 1, kills: 2, xp: 30, rebel: 'player', items: []})); assert.equal(g.w.band.fighters.mila, undefined); assert.equal(g.w.band.fighters.player.career, 30); assert.deepEqual(g.keys, []);
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: was}); }

// the last one is never lost, and a lone rebel may still fight
d = newCampaign({id: 'last', seed: 5}); for (const id of ids(d)) if (id !== 'mila') delete d.band.fighters[id];
fight(d, 'oros-roadblock', ['mila'], {outcome: 'killed', allies: {}, fallen: [{id: 'mila', how: 'lead'}]}); assert.deepEqual(ids(d), ['mila']); assert.ok(d.band.fighters.mila.wounded);
assert.ok(firstHour(d) === null || firstHour(d).text);

// a volunteer who dies at Yantov: remembered, and the place sends somebody else; anywhere else such an id is nobody
d = newCampaign({id: 'city', seed: 5}); d.world.settlements.myrtia = {owner: 'resistance', garrison: 0, militia: 0};
const [v] = cityVolunteers(d); fight(d, 'kastro', six, {...out, allies: {}, fallen: [{id: v.id, name: v.name, how: 'left', gun: true}]});
assert.deepEqual(d.band.fallen.map(x => [x.name, x.home, x.joined, x.gun]), [[v.name, 'myrtia', null, false]]); assert.equal(ids(d).length, 8);
assert.notEqual(cityVolunteers(d).find(x => x.id === v.id)?.name, v.name);
fight(d = newCampaign({id: 'nocity', seed: 5}), 'myrtia', six, {...out, allies: {}, fallen: [{id: v.id, name: v.name, how: 'left'}]}); assert.equal(d.band.fallen.length, 0);

// names: a dead one's is only given again once every other has been used, to somebody with an id of their own
d = newCampaign({id: 'names', seed: 0}); const last = namesFrom(d, 'vrisi').at(-1); d.band.fallen = NEWCOMERS.filter(n => n !== last).map(name => ({id: name, name, day: 1, home: null})); assert.equal(namesFrom(d, 'vrisi')[0], last);
d.band.fallen.push({id: last, name: last, day: 1, home: null}); const [again] = namesFrom(d, 'vrisi');
const s = SETTLEMENTS.find(x => x.id === 'vrisi'); d.world.party = {x: s.x, z: s.z}; const id = recruit(d, s); assert.equal(id, `${again} 2`); assert.equal(reload(d).band.fighters[id].name, again);
for (const x of c.band.fallen) assert.doesNotMatch(fallenLine(x), /undefined|null|NaN/);
console.log('rules ok');

if (!process.env.RULES) {
  const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1', errs = [];
  const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm'};
  const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(b); }); }).listen(0);
  const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  try {
    const save = newCampaign({id: 'page', seed: 5}), m = byId('myrtia'); save.world.openingSeen = true; save.world.party = {x: m.x, z: m.z};
    deploy(save, {...encounterFor(save, 'myrtia', settlementSource(m, save)), fighters: six, at: {x: m.x, z: m.z}}); save.deployment.entered = true;
    const p = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1}); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([k, s, r]) => { if (sessionStorage.getItem('in')) return; sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem('loya-result', JSON.stringify(r)); },
      [KEY, save, {opId: save.deployment.id, ...out, objective: {done: false}, kills: 6, losses: 6, xp: 160, items: [], allies: {mila: {down: true, kills: 1}, dragan: {down: true, kills: 0}}, fallen: [{id: 'mila', name: 'Mila', how: 'left', gun: false}]}]);
    await p.goto(`http://localhost:${srv.address().port}/island.html#result`, {timeout: 90000});
    const card = p.locator('#raid-report'); await card.waitFor({timeout: 90000}); assert.match(await card.textContent(), /FallenMila, of Vrisi, left behind at Myrtia\./);
    if (shots) await p.screenshot({path: path.join(shots, 'w14-report.png'), timeout: 200000});
    await p.keyboard.press('Escape'); await p.keyboard.press('p'); const names = p.locator('#fallen-names'); await names.waitFor({timeout: 60000});
    assert.equal(await names.textContent(), 'Mila, of Vrisi, left behind at Myrtia. Day 1.'); assert.equal(await p.locator('[data-squad="mila"]').count(), 0);
    if (shots) { await names.scrollIntoViewIfNeeded(); await p.screenshot({path: path.join(shots, 'w14-band.png'), timeout: 200000}); }
    const kept = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY); assert.deepEqual([kept.band.fallen.length, !!kept.band.fighters.mila, !!kept.band.fighters.dragan.wounded], [1, false, true]);
    assert.deepEqual(errs, []);
  } finally { await b.close(); srv.close(); }
}
console.log('ok');
