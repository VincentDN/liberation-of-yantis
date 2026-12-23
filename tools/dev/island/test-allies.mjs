// LoYa allies on the island (island/loya/allies.js, bridge.js): one at the start, one more with each Occupation response tier; an operation
// names the deployed fighters after the lead; the save carries the count for Quick raids; an ally who went down in a won raid comes home
// wounded. W23: an attack on Yantov brings one fighter from each place freed, and the encounter panel says who. SHOT=file.png. Headless and muted: python3 build.py; node tools/dev/island/test-allies.mjs [dist]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/island.html#new`, {timeout: 90000});
  await pg.waitForFunction(() => localStorage.getItem('loya-campaign-v1'), null, {timeout: 60000});
  const r = await pg.evaluate(async () => {
    const {allyCount, alliesOf} = await import('pp/loya/allies.js'), {toPartisan} = await import('pp/loya/bridge.js'), {SETTLEMENTS} = await import('pp/map/island.js');
    const c = JSON.parse(localStorage.getItem('loya-campaign-v1')), out = {saved: c.allies, counts: [allyCount(c)]};
    const seats = SETTLEMENTS.filter(s => s.faction === 'invader').map(s => s.id);
    for (const id of seats) { c.world.settlements[id] = {...c.world.settlements[id], owner: 'resistance'}; out.counts.push(allyCount(c)); }
    const ids = Object.keys(c.band.fighters).slice(0, 7);
    out.names = alliesOf(c, ids).map(a => a.name); out.want = ids.slice(1, 5).length; out.lead = ids[0]; out.roadblock = alliesOf(c, ids.slice(0, 2)).length; out.shape = Object.keys(alliesOf(c, ids)[0]).sort();
    const res = o => toPartisan({fighters: ['player', 'mila', 'dragan']}, {outcome: o, kills: 2, xp: 90, allies: {mila: {down: true, kills: 3}, dragan: {down: false, kills: 1}}}).fighters;
    out.won = res('extracted'); out.lost = res('killed'); return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.saved, 1); assert.equal(r.counts[0], 1, 'one ally at the start');
  assert.ok(r.counts.every((n, i) => n >= 1 && n <= 4 && (!i || n >= r.counts[i - 1])) && r.counts.at(-1) > 1, 'more as you free the island');
  assert.equal(r.names.length, Math.min(r.want, r.counts.at(-1))); assert.equal(r.roadblock, 1);
  assert.deepEqual(r.shape, ['class', 'cosmetics', 'id', 'level', 'name']);
  assert.deepEqual([r.won.player.state, r.won.mila.state, r.won.dragan.state, r.won.mila.kills], ['fit', 'wounded', 'fit', 3]);
  assert.deepEqual([r.lost.player.state, r.lost.mila.state], ['down', 'wounded']);

  // W23: who comes from the freed places, only for Yantov, and never somebody the band already has
  const v = await pg.evaluate(async () => {
    const {cityVolunteers, volunteersLine} = await import('pp/loya/allies.js'), {opFor} = await import('pp/loya/bridge.js'), {NEWCOMERS} = await import('pp/loya/people.js');
    const c = JSON.parse(localStorage.getItem('loya-campaign-v1')), free = (id, day) => { c.world.settlements[id] = {...c.world.settlements[id], owner: 'resistance', taken: day}; }, brief = () => cityVolunteers(c).map(v => `${v.name}/${v.from}`);
    const out = {none: brief(), noneLine: volunteersLine(c)};
    free('agia-marina', 4); free('korfos', 2); out.two = cityVolunteers(c); out.again = brief(); out.twoLine = volunteersLine(c);
    const op = source => { c.deployment = {id: 'x', fighters: ['player', 'mila'], level: 'compound', source, at: {x: 220, z: 160}, seed: 1, variant: null}; return opFor(c).volunteers.length; };
    out.ops = [op('kastro'), op('myrtia'), op('retake-kastro')]; c.deployment = null;
    c.band.fighters[out.two[0].name] = {class: 'volunteer', name: out.two[0].name}; out.joined = cityVolunteers(c).map(v => v.name); delete c.band.fighters[out.two[0].name];
    for (const id of ['pelekas', 'myrtia', 'fort-orion', 'kastro']) free(id, 6); out.all = cityVolunteers(c);
    for (const n of NEWCOMERS.slice(0, 10)) c.band.fighters[n] = {class: 'volunteer', name: n}; out.full = new Set([...cityVolunteers(c).map(v => v.name), ...NEWCOMERS.slice(0, 10)]).size; return out;
  });
  console.log(JSON.stringify(v));
  assert.deepEqual(v.none, [], 'Lithia and Vrisi were never taken'); assert.match(v.noneLine, /^Every place you free sends a fighter/);
  assert.deepEqual(v.two.map(x => [x.id, x.from, x.class, x.level]), [['from-korfos', 'Khorava', 'volunteer', 1], ['from-agia-marina', 'Marezha', 'volunteer', 1]], 'the first freed comes first');
  assert.deepEqual(v.again, v.two.map(x => `${x.name}/${x.from}`)); assert.equal(v.twoLine, `${v.two[0].name} from Khorava and ${v.two[1].name} from Marezha will fight beside you.`);
  assert.deepEqual(v.ops, [2, 0, 0], 'only a raid on Yantov'); assert.ok(!v.joined.includes(v.two[0].name) && v.joined.length === 2);
  assert.deepEqual(v.all.map(x => x.from).sort(), ['Ghoravi', 'Khorava', 'Marezha', 'Myrtia', 'Velekha']); assert.equal(v.full, 15);

  // W127: one ally is too few for a town, the fort or Yantov: said with how to get more, and only where it helps
  const w = await pg.evaluate(async () => {
    const {fewAlliesLine: F} = await import('pp/loya/allies.js'), c = JSON.parse(localStorage.getItem('loya-campaign-v1')), ids = Object.keys(c.band.fighters), few = (id, n = ids.length, risen = false) => F(c, id, ids.slice(0, n), n, risen);
    const out = {town: few('agia-marina'), fort: few('fort-orion'), city: few('kastro'), none: [few('myrtia'), few('oros-roadblock'), few('agia-marina', 2), few('agia-marina', ids.length, true)]};
    for (const id of ['korfos', 'pelekas']) c.world.settlements[id] = {...c.world.settlements[id], owner: 'resistance', taken: 2}; out.none.push(few('kastro')); out.still = few('agia-marina');
    for (const id of ['myrtia', 'fort-orion', 'kastro']) c.world.settlements[id] = {...c.world.settlements[id], owner: 'resistance'}; out.none.push(few('agia-marina')); return out;
  });
  console.log(JSON.stringify(w));
  assert.match(w.town, /^One ally is too few for Marezha\. .*Strength \d+, the next one joins at 40\.$/); assert.match(w.fort, /too few for Ghoravi/); assert.match(w.city, /too few for Yantov/); assert.ok(w.still);
  assert.deepEqual(w.none, ['', '', '', '', '', ''], 'not elsewhere, not with nobody left to send, not when others fight beside you');

  // the panel, and the operation it launches
  await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('loya-campaign-v1')); c.world.openingSeen = true; for (const [id, day] of [['korfos', 1], ['agia-marina', 1], ['myrtia', 1]]) c.world.settlements[id] = {...c.world.settlements[id], owner: 'resistance', taken: day}; c.world.party = {x: 208, z: 178, route: null}; sessionStorage.setItem('v', JSON.stringify(c)); });
  await pg.addInitScript(() => { const v = sessionStorage.getItem('v'); if (v) { localStorage.setItem('loya-campaign-v1', v); sessionStorage.removeItem('v'); } });
  await pg.goto(`http://localhost:${srv.address().port}/island.html`, {timeout: 90000});
  await pg.waitForFunction(() => window.PARP_MAP?.ready, null, {timeout: 90000});
  await pg.evaluate(() => { PARP_MAP.setSpeed(0); PARP_MAP.campaign.showEncounter(PARP_MAP.campaign.contactAt({x: 208, z: 178})); });
  assert.match(await pg.textContent('#enc-volunteers'), /^\w+ from \w+, \w+ from \w+ and \w+ from \w+ will fight beside you\.$/);
  await pg.keyboard.press('Escape'); await pg.waitForSelector('.encounter', {state: 'hidden'});
  await pg.evaluate(async () => { const c = PARP_MAP.travel.campaign, {settlementSource} = await import('pp/shared/campaign/contacts.js'), {byId} = await import('pp/map/island.js'), s = byId('fort-orion'); window.OWN = structuredClone(c.world.settlements); for (const id of ['agia-marina', 'myrtia']) c.world.settlements[id].owner = 'invader'; PARP_MAP.campaign.showEncounter({id: s.id, source: settlementSource(s, c), at: {x: s.x, z: s.z}}); });
  const said = await pg.textContent('#enc-few'), going = await pg.textContent('.enc-count'), one = / goes in with you/.test(going);
  assert.ok(one, going); assert.match(said, /^One ally is too few for Ghoravi\./); assert.equal(await pg.isDisabled('#enc-attack'), false, 'never a block'); console.log(going, said);
  if (process.env.SHOT) { await pg.locator('#enc-few').scrollIntoViewIfNeeded(); await pg.screenshot({path: process.env.SHOT}); }
  await pg.evaluate(() => { PARP_MAP.travel.campaign.world.settlements = window.OWN; });
  await pg.keyboard.press('Escape'); await pg.waitForSelector('#enc-volunteers', {timeout: 60000}); // the band stands at Yantov: its panel opens again by itself
  await pg.route('**/index.html*', r => r.fulfill({contentType: 'text/html', body: '<title>game</title>'}));
  await pg.click('.enc-actions .primary'); await pg.waitForURL(/index\.html/);
  const op = await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-op')));
  assert.deepEqual(op.volunteers.map(x => x.from).sort(), ['Khorava', 'Marezha', 'Myrtia']); assert.ok(op.allies.length >= 1);
  assert.deepEqual(errs, []);
  console.log('island allies: ok');
} finally { await b.close(); srv.close(); }
