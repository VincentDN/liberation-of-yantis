// LoYa W90: a campaign save that opens but holds broken values. Every kind of value in the saves of old-saves.json.gz, in two played by today's
// rules and in one with everything a save can hold is broken in turn (nothing, a text, below zero, far too much, a list, an object, gone); each
// must load, show no hole in any text, let the days pass, trade, and go on a raid and come back. Healthy and older saves come through as they are, only the broken part starts
// again, and a war with a dozen broken values at once can still be won. Then the real page, headless and muted, with such saves.
// Usage: python3 build.py; node tools/dev/island/test-broken-saves.mjs [dist]. RULES=1: without the page; EVERY=1: all cases (default one in 4).
import './pp.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
globalThis.localStorage ??= {getItem: () => null, setItem() {}, removeItem() {}};
const {simulate} = await import('./campaign-sim.mjs');
const {normalize} = await import('pp/shared/campaign/state.js');
const {createWorld} = await import('pp/shared/campaign/world.js');
const {buildNav} = await import('pp/shared/campaign/nav.js');
const {ownerOf, readResults, settlementSource, encounterFor, aftermathLook, ageOf} = await import('pp/shared/campaign/contacts.js');
const {deploy, enter, settle, withdraw, writeResult, settleAbandoned, kitItems} = await import('pp/shared/campaign/encounter.js');
const {journalEntry} = await import('pp/shared/campaign/journal.js');
const {rebuildingFor} = await import('pp/shared/campaign/defence.js');
const {waitingVolunteers, provisions} = await import('pp/shared/campaign/territory.js');
const {villageAvailable, villageStock, volunteersAvailable} = await import('pp/shared/campaign/village.js');
const {provenance, describeProvenance} = await import('pp/shared/campaign/cargo.js');
const {kitCounts} = await import('pp/shared/campaign/loot-report.js');
const {starterKit} = await import('pp/shared/campaign/starter-kit.js');
const {SETTLEMENTS, PARTY_SPOTS} = await import('pp/map/island.js');
const {scripFor} = await import('pp/convoy/loot.js');
const {moodLine, moodValue, isShut} = await import('pp/loya/moods.js');
const {cityState, cityLine, goalLine, battleLine} = await import('pp/loya/yantov.js');
const {campHuntStatus} = await import('pp/loya/camp-hunt.js');
const {scoutedAt} = await import('pp/loya/scout.js');
const {relief} = await import('pp/loya/relief.js');
const {rumoursIn} = await import('pp/loya/rumours.js');
const {fallenLine} = await import('pp/loya/fallen.js');
const {xpLine, perkPoints} = await import('pp/loya/perks.js');
const {standardKinds, modelOf, carried} = await import('pp/loya/standard.js');
const {opFor} = await import('pp/loya/bridge.js');

const copy = o => JSON.parse(JSON.stringify(o)), nav = buildNav(), names = Object.fromEntries(SETTLEMENTS.map(s => [s.id, s.name]));
const hours = c => c.world.clock.day * 24 + c.world.clock.hour;
const old = JSON.parse(gunzipSync(fs.readFileSync(new URL('old-saves.json.gz', import.meta.url))));
const saves = {...old, 'played, day 9': simulate({seed: 3, player: 'thorough', skill: 0.7, days: 9}).state, 'played, day 40': simulate({seed: 5, player: 'steady', skill: 0.7, days: 40}).state};
{
  // everything a save can hold at once, with a raid under way
  const c = (saves['with everything'] = normalize(copy(saves['played, day 9']))), p = c.world.settlements, week = Math.floor((c.world.clock.day - 1) / 7), t = hours(c);
  p.lithia = {...p.lithia, market: {week, stock: {food: 2, medkit: 1}}, dialogue: {week, barter: {die: 12, modifier: 0, target: 12, success: true}}};
  p.myrtia = {...p.myrtia, scouted: {at: t, seen: [1, 2], radio: true, ways: []}, guardUntil: t + 10, mood: {v: 60, at: t, why: 'You freed it.', day: 2, freed: true, owed: ['Mila'], traded: week}};
  p.kastro = {...p.kastro, districts: ['centre'], holdUntil: t + 12, scoutedIn: {centre: {at: t, seen: [3], radio: false, ways: []}}};
  c.world.felt = {kastro: {silent: t + 10, burnt: 'APC', fights: 1}, 'oros-roadblock': {silent: t + 2}};
  c.goods = [{name: 'Icon', price: 40}];
  c.armoury.grids[0].items.push({item: starterKit('mila').primary, x: 0, y: 0});
  c.armoury.inbox.push(starterKit('petar').primary);
  for (const [id, f] of Object.entries(c.band.fighters)) Object.assign(f, {kit: starterKit(id), wounded: false, healIn: 0, career: 300, perks: ['steady'], cosmetics: {shirt: 'green'}});
  const s = SETTLEMENTS.find(x => x.id === 'kastro');
  deploy(c, {...encounterFor(c, 'kastro', settlementSource(s, c), {ground: 'plain'}), at: {x: s.x, z: s.z}, kit: c.stash.medkit ? {medkit: 1} : {}});
  enter(c, c.deployment.id);
  c.deployment.cargo = {medkit: 2};
}

/** Where a hole shows: a number that is none, or a text that says so. */
function hole(v, at = '') {
  if (typeof v === 'number' && !Number.isFinite(v)) return at;
  if (typeof v === 'string' && /\bNaN\b|\bundefined\b|\[object/.test(v)) return `${at}: ${v.slice(0, 80)}`;
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { const h = hole(x, `${at}.${k}`); if (h) return h; }
  return null;
}
const whole = (v, at) => assert.equal(hole(v), null, at);
/** All a page tells from a save. */
function tell(c) {
  whole(c, 'the save');
  whole(c.log.map(e => journalEntry(e, names)), 'field log');
  for (const s of SETTLEMENTS) whole([moodValue(c, s), moodLine(c, s), settlementSource(s, c), scoutedAt(c, s.id, 'centre')], s.id);
  whole([cityState(c), cityLine(c), goalLine(c), battleLine(c), campHuntStatus(c), rebuildingFor(c), relief(c, nav), rumoursIn(c), waitingVolunteers(c)], 'the war');
  for (const g of Object.keys(c.stash)) whole(describeProvenance(provenance(c, g)), g);
  whole([c.goods.map(scripFor), c.band.fallen.map(fallenLine), standardKinds(c).map(k => modelOf(c, k)), carried(c), c.world.aftermath.map(a => [ageOf(c, a), aftermathLook(c, a)])], 'the band');
  for (const f of Object.values(c.band.fighters)) whole([xpLine(f), perkPoints(f), kitCounts({f: f.kit}), f.kit && kitItems(f.kit)], 'a fighter');
}
/** Load it and live with it: the map opens, a day passes, the band trades, raids and comes home. */
function use(raw) {
  const c = normalize(copy(raw));
  assert.deepEqual(normalize(copy(c)), copy(c), 'saves and loads as it is');
  settleAbandoned(c);
  if (c.deployment) whole(opFor(c), 'the raid waiting'), withdraw(c, c.deployment.id), settle(c);
  assert.equal(c.deployment, null, 'no raid stays open');
  whole(readResults(c, names, {settlements: SETTLEMENTS}), 'the report');
  c.world.party ||= {x: PARTY_SPOTS.player[0], z: PARTY_SPOTS.player[1], route: null};
  tell(c);
  const world = createWorld(c, {nav, party: c.world.party, hunters: {raiders: PARTY_SPOTS.raiders, 'orion-hunters': PARTY_SPOTS.column}, vehicles: {}}), t = hours(c);
  for (let h = 0; h < 24; h += 6) world.skip(6);
  assert.ok(hours(c) > t + 23, 'the clock runs');
  for (const id of ['supply-convoy', 'armoured-column', 'fuel-convoy']) whole(world.convoy(id), id);
  tell(c);
  const s = SETTLEMENTS.find(s => ownerOf(c, s) !== 'invader' && s.kind !== 'camp' && !isShut(c, s));
  if (s) {
    c.world.party = {x: s.x, z: s.z, route: null};
    if (villageAvailable(c, s)) whole([villageStock(c, s), provisions(c, s), volunteersAvailable(c, s)], 'trade');
  }
  for (const f of Object.values(c.band.fighters)) Object.assign(f, {wounded: false, healIn: 0});
  const to = SETTLEMENTS.find(s => s.id === 'fort-orion');
  deploy(c, {...encounterFor(c, to.id, settlementSource(to, c), {ground: 'plain'}), at: {x: to.x, z: to.z}});
  whole(opFor(c), 'the next raid');
  const back = normalize(copy(c));
  assert.equal(back.deployment?.id, c.deployment.id, 'a raid under way is still under way');
  writeResult(back, back.deployment.id, {outcome: 'won', kills: 3});
  settle(back), readResults(back, names, {settlements: SETTLEMENTS});
  tell(back);
}

/** Whatever `a` says, `b` says too. */
const says = (a, b, at) => {
  if (a && typeof a === 'object') for (const [k, v] of Object.entries(a)) says(v, b?.[k], `${at}.${k}`);
  else assert.equal(b, a, at);
};
for (const [name, c] of Object.entries(saves)) {
  const n = normalize(copy(c)), was = copy(c);
  // (what loading has always changed: garrisons larger than a place holds now, W37; where a founder is from and since when; the guns on issue)
  for (const id of Object.keys(was.world.settlements)) for (const k of ['garrison', 'militia']) if (was.world.settlements[id][k] > (k === 'militia' ? 5 : 24)) delete was.world.settlements[id][k];
  for (const f of Object.values(was.band.fighters)) delete f.joined, delete f.homeName, delete f.home;
  says(was, n, name);
  use(c);
}
console.log(`${Object.keys(saves).length} healthy and older saves load as they are`);

// ---------- one value at a time ----------
const VALUES = [null, 'broken', -1, 1e9, 0.5, [], {}, true, [null], {x: null}, undefined], every = process.env.EVERY ? 1 : 4, seen = {};
/** Every kind of field: [keys, name with places, people and list places left open]. */
function fields(v, keys = [], at = '', out = []) {
  if (keys.length) out.push([keys, at]);
  if (v && typeof v === 'object') for (const k of Array.isArray(v) ? new Set([0, v.length - 1].filter(i => i in v)) : Object.keys(v)) fields(v[k], [...keys, k], `${at}.${Array.isArray(v) || /(settlements|counterattacks|fighters|kits|models|stash|lost|taken|guns)$/.test(at) ? '*' : k}`, out);
  return out;
}
const breakAt = (c, keys, value) => {
  const at = keys.slice(0, -1).reduce((o, k) => o?.[k], c);
  if (!at || typeof at !== 'object') return;
  if (value === undefined) delete at[keys.at(-1)];
  else at[keys.at(-1)] = copy(value);
};
let n = 0, turn = 0;
for (const [name, c] of Object.entries(saves).reverse())
  for (const [keys, at] of fields(copy(c))) {
    if (/^\.(version|world|band)$/.test(at) || (seen[at] = (seen[at] || 0) + 1) > 2) continue; // (no world or no band is a damaged save: test-save-rescue.mjs)
    for (const value of VALUES) {
      if (turn++ % every) continue;
      const broken = copy(c);
      breakAt(broken, keys, value);
      n++;
      try { use(broken); } catch (e) { throw new Error(`${name}: ${keys.join('.')} = ${JSON.stringify(value)}: ${e.message}`, {cause: e}); }
    }
  }
console.log(`${n} broken saves of ${Object.keys(seen).length} kinds of field go on`);

// ---------- only the broken part starts again ----------
{
  const base = saves['with everything'], load = f => { const c = copy(base); f(c); return normalize(c); }, good = normalize(copy(base));
  const freed = Object.keys(good.world.settlements).find(id => good.world.settlements[id].owner === 'resistance' && Number.isFinite(good.world.settlements[id].counterAt));
  const but = (f, undo) => { const c = load(f); undo(c); assert.deepEqual(copy(c), copy(good)); };
  but(c => (c.world.settlements[freed].owner = 7), () => {}); // still the band's: only a freed place expects a counter-attack
  but(c => (c.world.settlements.kastro.holdUntil = 1e9), c => (assert.equal(cityState(c).hold, 0, 'Yantov is not locked for good'), (c.world.settlements.kastro.holdUntil = good.world.settlements.kastro.holdUntil)));
  const [someone] = Object.entries(good.band.fighters).find(([, f]) => f.class === 'insurgent'), x = Object.keys(good.band.fighters).at(-1);
  but(c => (c.band.fighters[someone].class = 'wizard'), c => assert.match(c.band.fighters[someone].class, /^(insurgent|volunteer|marksman|machinegunner)$/) ?? (c.band.fighters[someone].class = 'insurgent'));
  but(c => (c.world.clock.speed = 1e9), () => {});
  const clock = load(c => (c.world.clock = 'broken')).world.clock;
  assert.equal(clock.day, good.log.at(-1).day, 'the day is read back from the field log');
  const lost = load(c => (c.deployment.id = null)), who = base.deployment.fighters[0];
  assert.deepEqual([lost.deployment, lost.band.fighters[who].kit], [null, base.deployment.kits[who]], 'a raid nobody can name is over, and the kit is back');
  assert.equal(Object.keys(load(c => (c.band.fighters[x] = null)).band.fighters).length, Object.keys(good.band.fighters).length, 'nobody leaves the band');
  assert.equal(load(c => (c.band.fighters[x] = {...c.band.fighters[x], wounded: true, healIn: 1e9})).band.fighters[x].healIn, 24);
  assert.equal(load(c => (c.log[3] = 'broken')).log.length, good.log.length - 1, 'one entry of the log, not the log');
  assert.ok(load(c => (c.world.seen = 1e9)).world.seen <= good.log.at(-1).seq, 'the next result is still read');
}
// ---------- a dozen at once, and the war can still be won ----------
let r = 90;
const rand = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296, pick = a => a[Math.floor(rand() * a.length)];
const battered = (c, times = 12) => {
  const out = copy(c), all = fields(copy(c)).filter(([, at]) => !/^\.(version|world|band|world\.settlements|band\.fighters)$/.test(at));
  for (let i = 0; i < times; i++) breakAt(out, pick(all)[0], pick(VALUES));
  return out;
};
const many = [];
for (let i = 0; i < 60; i++) { const c = battered(pick(Object.values(saves))); many.push(c), use(c); }
for (const c of many.slice(0, 6)) {
  const from = normalize(copy(c));
  settleAbandoned(from), readResults(from, {}, {settlements: SETTLEMENTS});
  if (from.deployment) withdraw(from, from.deployment.id), settle(from);
  const won = simulate({seed: 1, skill: 0.7, days: from.world.clock.day + 120, from});
  assert.ok(!SETTLEMENTS.some(s => ownerOf(won.state, s) === 'invader'), `day ${from.world.clock.day}: ${won.raids} raids and still not free`);
}
console.log('rules ok');

if (!process.env.RULES) {
  const {chromium} = createRequire(import.meta.url)('playwright');
  const root = process.argv[2] || 'dist', KEY = 'loya-campaign-v1';
  const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg'};
  const srv = http.createServer((q, r) => {
    const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(p, (e, b) => (e ? r.writeHead(404).end() : r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}).end(b)));
  }).listen(0);
  const U = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  try {
    for (const [i, save] of many.slice(0, 3).entries()) {
      const page = await b.newPage({viewport: {width: 1280, height: 720}}), errs = [];
      page.on('pageerror', e => errs.push(e.stack || e.message));
      await page.route('**/blank', r => r.fulfill({body: '<html></html>', contentType: 'text/html'}));
      await page.goto(`${U}/blank`);
      await page.evaluate(([k, c]) => (localStorage.clear(), localStorage.setItem(k, JSON.stringify(c))), [KEY, {...save, world: {...save.world, openingSeen: true}}]);
      await page.goto(`${U}/island.html`);
      await page.waitForFunction(() => document.getElementById('loading')?.hidden !== false && window.PARP_MAP, null, {timeout: 90000});
      assert.equal(await page.$('#save-rescue-title'), null, 'it is not a damaged save');
      await page.keyboard.press('p'); // the Rebel band panel
      await page.waitForTimeout(8000);
      assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /\bNaN\b|\bundefined\b|\[object/, `save ${i + 1}`);
      assert.deepEqual(errs, [], `save ${i + 1}`);
      await page.close();
    }
    console.log('page ok');
  } finally {
    await b.close();
    srv.close();
  }
}
