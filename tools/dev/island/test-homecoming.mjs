// LoYa W11 and W12 on the island: the operation carries the convoy's manifest and true news, every item that stands for a piece of the
// manifest comes back as that piece, the band never brings more than the manifest nor anything twice, and a decoded message is in the
// field log and keeps its party's nameplate on the map for a day. Usage: python3 build.py; node tools/dev/island/test-homecoming.mjs [dist]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', KEY = 'loya-campaign-v1';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { r.writeHead(e ? 404 : 200, {'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream'}); r.end(d); })); await new Promise(r => srv.listen(0, r));
const U = `http://localhost:${srv.address().port}`, b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), errs = [];
const ITEMS = Function(`return {${fs.readFileSync('src/efc/97j-efc-loya-cargo.js', 'utf8').match(/EFC_CARGO_ITEMS = \{([^}]*)\}/)[1]}}`)();
const CAT = {w_ak47: 'ar', w_ak74m: 'ar', w_rpk: 'ar', w_pkm: 'ar'};
const ready = pg => pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000});
try {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}}); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`${U}/island.html#new`, {timeout: 90000}); await ready(pg);
  const out = await pg.evaluate(async ([ITEMS, CAT]) => {
    const [B, E, C, S, M, H, J] = await Promise.all(['loya/bridge.js', 'shared/campaign/encounter.js', 'shared/campaign/contacts.js', 'loya/spoils.js', 'shared/campaign/cargo.js', 'loya/homecoming.js', 'shared/campaign/journal.js'].map(m => import('pp/' + m)));
    const base = JSON.parse(localStorage.getItem('loya-campaign-v1')), R = {}, item = g => ({id: ITEMS[g], name: g, kind: CAT[ITEMS[g]] ? 'weapon' : ITEMS[g].startsWith('part_') ? 'attachment' : 'loot', cat: CAT[ITEMS[g]] || null, value: 100});
    const gears = [...new Set(Object.values(M.MANIFESTS).flatMap(Object.keys))];
    R.round = gears.filter(g => S.gearOf(item(g)) !== g);
    function fight(result, {source = 'supply-convoy', edit = null} = {}) {
      const c = structuredClone(base); if (edit) edit(c);
      E.deploy(c, {...C.encounterFor(c, source, C.sourceFor(c, source)), at: {x: 0, z: 0}});
      const along = H.takenAlong(c), before = {...c.stash}, ledger = c.ledger.length;
      localStorage.setItem('loya-result', JSON.stringify({opId: c.deployment.id, kills: 0, xp: 10, items: [], ...result})); const settled = (B.takeResult(c), c.deployment.result); E.settle(c);
      const said = B.reportLine(B.takeReport()); localStorage.removeItem('loya-result'); B.takeResult(c);
      const got = {}; for (const g of new Set([...Object.keys(c.stash), ...Object.keys(before)])) { const n = (c.stash[g] || 0) - (before[g] || 0) - 0; if (n) got[g] = n; }
      for (const [g, n] of Object.entries({})) got[g] = n;
      return {c, along, said, settled, got, from: c.ledger.slice(ledger).map(e => e.gear + ':' + e.from), log: c.log.filter(e => e.kind === 'intercept').map(e => J.journalEntry(e))};
    }
    const pick = ({along, said, settled, from, log}) => ({along, said, loot: settled.loot, cargo: settled.cargo, from, log});
    const done = {outcome: 'extracted', objective: {done: true}}, left = {outcome: 'extracted', objective: {done: false}}, n = (g, k) => Array(k).fill(item(g));
    R.some = pick(fight({...done, spoils: n('ak74', 1), cargo: [...n('ak74', 3), ...n('helmet', 2)], heard: ['fuel-convoy', 'fuel-convoy', 'nonsense', '__proto__']}));
    R.many = pick(fight({...done, cargo: [...n('ak74', 30), ...n('pkm', 2)]}));
    R.none = pick(fight({...done, cargo: []})); R.old = pick(fight({...done})); R.raid = pick(fight({...left, spoils: n('ak74m', 1), cargo: n('ak74', 3)})); R.dead = pick(fight({outcome: 'killed', objective: {done: true}, cargo: n('ak74', 3), spoils: n('ak74', 1)}));
    const hot = c => { c.world.heat = 60; c.world.hunters = {raiders: {x: -150, z: 45}, 'orion-hunters': {x: 78, z: 52}}; };
    R.hunted = pick(fight({...done, heard: ['raiders']}, {source: 'korfos-checkpoint', edit: hot}));
    R.cold = pick(fight({...done, heard: ['raiders']}, {source: 'korfos-checkpoint'})); // no longer out: nothing to tell
    const c = fight({...done, heard: ['fuel-convoy']}).c; R.known = [H.isKnown(c, 'fuel-convoy'), H.isKnown(c, 'raiders')]; c.world.clock.day++; c.world.clock.hour += 0.1; R.known.push(H.isKnown(c, 'fuel-convoy'), H.isKnown(null, 'x'));
    return R;
  }, [ITEMS, CAT]);
  if (process.env.VERBOSE) console.log(JSON.stringify(out, null, 1));
  assert.deepEqual(out.round, [], 'every piece of every manifest has its item, and back');
  assert.deepEqual(out.some.along.cargo, {ak74: 4, ak74m: 2, grenades: 3, medkit: 2, rig: 2, helmet: 2, surgical: 1, gp25: 1, scope: 1}); assert.equal(out.some.along.news.length, 2); assert.ok(out.some.along.news.every(n => n.id !== 'supply-convoy' && /^Actual: .* on the road to /.test(n.text)));
  assert.deepEqual(out.some.loot, {ak74: 1}); assert.deepEqual(out.some.cargo, {ak74: 3, helmet: 2}); assert.ok(out.some.from.includes('helmet:Supply convoy’s cargo'));
  assert.match(out.some.said, /From the convoy's crates: 3 AK-74, 2 Helmets\./); assert.match(out.some.said, /Heard on their radio: The fuel convoy is on the road to /); assert.equal(out.some.log.length, 1); assert.equal(out.some.log[0].source, 'Heard on their radio');
  assert.deepEqual(out.many.cargo, {ak74: 4}); assert.deepEqual(out.none.cargo, {}); assert.equal(out.old.cargo.ak74, 4); assert.deepEqual(out.raid.cargo, {}); assert.deepEqual(out.raid.loot, {ak74m: 1}); assert.deepEqual([out.dead.cargo, out.dead.loot], [{}, {}]);
  assert.equal(out.hunted.along.cargo, null); assert.deepEqual(out.hunted.along.news.map(n => n.id), ['raiders', 'orion-hunters']); assert.match(out.hunted.said, /The raiding party is searching near /); assert.equal(out.cold.log.length, 0);
  assert.deepEqual(out.known, [true, false, false, false]);

  // the real page, at night: the convoy heard of has its nameplate far out of sight, the others have none, and the log says why
  const save = await pg.evaluate(k => { const c = JSON.parse(localStorage.getItem(k)); c.world.openingSeen = true; c.world.clock = {...c.world.clock, day: 1, hour: 23}; c.world.party = {x: -160, z: 40}; c.log.push({day: 1, hour: 22, kind: 'intercept', source: 'supply-convoy', text: 'The supply convoy is on the road to Marezha.', seq: (c.log.at(-1)?.seq || 0) + 1}); return c; }, KEY);
  const cx = await b.newContext(), p2 = await cx.newPage(); await p2.setViewportSize({width: 1280, height: 720}); p2.on('pageerror', e => errs.push(e.message));
  await p2.addInitScript(([k, c]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(c)); }, [KEY, save]);
  await p2.goto(`${U}/island.html`, {timeout: 90000}); await ready(p2);
  // {name: [distance from the band, does its nameplate show]}, once the map has drawn
  const look = () => p2.evaluate(async k => {
    const {convoyRoad, vehicleAt} = await import('pp/shared/campaign/world.js'), {sightRange} = await import('pp/shared/campaign/daylight.js'), c = JSON.parse(localStorage.getItem(k)), o = {sight: sightRange(23), mid: [0, 0]};
    for (const [id, name] of [['supply-convoy', 'Supply convoy'], ['fuel-convoy', 'Fuel convoy']]) {
      const v = vehicleAt(convoyRoad(id), c.world.parties.find(p => p.id === id && p.motion).motion, 0), el = [...document.querySelectorAll('.plate-party')].find(e => e.querySelector('.pname').textContent === name);
      o[id] = [Math.round(Math.hypot(v.x - c.world.party.x, v.z - c.world.party.z)), el.style.display !== 'none', el.style.transform !== '']; o.mid[0] += v.x / 2; o.mid[1] += v.z / 2;
    }
    return o;
  }, KEY);
  await p2.addStyleTag({content: '.command-panel, .campaign-reports, .timebar, .loya-bar {display: none !important}'}); // (a name under a panel is left out)
  let plates = await look();
  const mid = plates.mid; await p2.evaluate(([x, z]) => { PARP_MAP.setSpeed(0); PARP_MAP.travel.look(x, z); Object.assign(PARP_MAP.cam, {x, z, td: 420, d: 420}); }, mid); // both convoys in the picture
  for (const end = Date.now() + 40000; Date.now() < end && !plates['supply-convoy'][2]; ) { await p2.waitForTimeout(500); plates = await look(); }
  console.log('plates', JSON.stringify(plates));
  assert.ok(plates['supply-convoy'][0] > plates.sight && plates['supply-convoy'][1], 'heard of: on the map out of sight'); assert.ok(plates['fuel-convoy'][0] > plates.sight && !plates['fuel-convoy'][1], 'not heard of: hidden');
  assert.ok((await p2.locator('#campaign-journal').textContent()).includes('Heard on their radio'));
  if (process.env.SHOT) await p2.screenshot({path: path.join(process.env.SHOT, 'island-news.png')});
  assert.deepEqual(errs, []); console.log('island homecoming: ok');
} finally { await b.close(); srv.close(); }
