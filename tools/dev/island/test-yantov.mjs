// LoYa W22, no browser: Yantov falls district by district, only once no other place is occupied (island/loya/yantov.js). Raids before that
// bring supplies and free nothing; each district won stays won over a reload; the city changes hands with the last one, and columns under
// way stop; older saves (freed in one raid, or with that raid under way) keep what they had; one number switches back to the older rule.
// Usage: node tools/dev/island/test-yantov.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
Object.assign(globalThis, {location: {hash: ''}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}});
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {deploy, enter, writeResult, settle} = await import('pp/shared/campaign/encounter.js');
const {encounterFor, readResults, settlementSource, ownerOf, isGone} = await import('pp/shared/campaign/contacts.js');
const {toPartisan, opFor} = await import('pp/loya/bridge.js');
const {lookBefore, raidReport} = await import('pp/loya/raid-report.js');
const {CITY_RULE, cityState, cityLine, battleLine} = await import('pp/loya/yantov.js');
const {DISTRICTS} = await import('pp/loya/districts.js');
const {SETTLEMENTS, byId} = await import('pp/map/island.js');
const city = byId('kastro'), reload = c => normalize(JSON.parse(JSON.stringify(c)));
const fresh = freed => {
  const c = reload(newCampaign({id: 'y', seed: 9}));
  if (freed) for (const s of SETTLEMENTS) if (s.faction === 'invader' && s !== city) c.world.settlements[s.id] = {owner: 'resistance', garrison: 0, militia: 0};
  c.world.party = {x: city.x - 12, z: city.z + 18, route: null};
  return c;
};
/** One raid on Yantov, as the panel, the game and the map do it. */
function raid(c, {district, intent, outcome = 'extracted', done = true, losses = 6} = {}) {
  const e = encounterFor(c, 'kastro', settlementSource(city, c)), s = e.variant.settlement;
  if (district) s.district = district;
  if (intent) s.intent = intent;
  for (const f of Object.values(c.band.fighters)) f.wounded = false;
  e.fighters = Object.keys(c.band.fighters).slice(0, 6);
  deploy(c, {...e, at: {x: city.x, z: city.z}});
  enter(c, e.id);
  const op = opFor(c), was = lookBefore(c);
  writeResult(c, e.id, toPartisan(c.deployment, {opId: e.id, outcome, kills: losses, xp: 50, losses, objective: {done}}));
  settle(c, e.id);
  const [line] = readResults(c), report = raidReport(c, was, {line});
  return {op, line, report, s, c: reload(c)};
}

// before the other places are free: a raid for supplies only
let c = fresh(false), r = raid(c);
assert.equal(r.op.intent, 'raid');
assert.equal(ownerOf(r.c, city), 'invader');
assert.deepEqual(cityState(r.c).free, []);
assert.ok(!isGone(r.c, 'kastro'));
assert.match(cityLine(r.c), /cannot be freed while they hold .+ and .+\. Until then/);
assert.equal(battleLine(r.c), null);

// the battle: nearest held district first, each on its own map, a lost or unfinished raid frees nothing
c = fresh(true);
c.world.counterattacks = {myrtia: {id: 'retake-myrtia', target: 'myrtia', from: 'kastro', strength: 12, x: 0, z: 0, state: 'marching'}};
const maps = new Set();
for (let n = 1; n <= CITY_RULE.raids; n++) {
  r = raid(c, {outcome: 'killed', done: false});
  assert.equal(cityState(r.c).free.length, n - 1);
  r = raid(r.c, {done: false});
  assert.equal(cityState(r.c).free.length, n - 1);
  const held = cityState(r.c).held.map(d => d.id);
  r = raid(r.c);
  c = r.c;
  assert.equal(r.op.intent, 'capture');
  if (n < CITY_RULE.raids) {
    // the next one waits: a raid now is for supplies only, and the wait survives a reload
    assert.equal(Math.round(cityState(c).hold), CITY_RULE.hours);
    assert.match(cityLine(c), /Hold what you have for 24 hours/);
    const early = raid(reload(c));
    assert.equal(early.op.intent, 'raid');
    assert.equal(cityState(early.c).free.length, n);
    c.world.clock.day++;
    assert.equal(cityState(c).hold, 0);
    assert.doesNotMatch(cityLine(c), /Hold/);
  }
  assert.ok(held.includes(r.s.district), 'a district they still hold is offered');
  maps.add(r.op.map);
  assert.match(r.op.target, /^Yantov ./);
  if (n < CITY_RULE.raids) {
    assert.equal(ownerOf(c, city), 'invader');
    assert.deepEqual([cityState(c).free.length, cityState(c).left], [n, CITY_RULE.raids - n]);
    assert.ok(!isGone(c, 'kastro'));
    const g = c.world.settlements.kastro.garrison;
    assert.ok(g >= city.garrison * 0.45 && g <= city.garrison, `men left for the next district: ${g}`);
    assert.match(r.report.title, /^The .+ of Yantov (is|are) free\.$/);
    assert.match(r.report.rows.find(([l]) => l === 'Their losses')[1], /districts?/);
    assert.match(battleLine(c), new RegExp(`${n} of 7 districts free`));
    assert.equal(c.world.counterattacks.myrtia.state, 'marching');
  }
}
assert.equal(maps.size, CITY_RULE.raids, 'each on its own map');
assert.equal(ownerOf(c, city), 'resistance');
assert.equal(cityState(c).free.length, DISTRICTS.length);
assert.match(r.report.title, /is Yantov again/);
assert.equal(c.world.counterattacks.myrtia.state, 'defeated', 'nobody is left to send columns');
assert.ok(isGone(c, 'kastro') && !c.world.settlements.kastro.districts);

// a town lost during the battle: the districts won stay won, no more can be freed until it is back
c = raid(fresh(true)).c;
c.world.settlements.myrtia = {owner: 'invader', garrison: 12, militia: 0};
r = raid(c);
assert.equal(r.op.intent, 'raid');
assert.equal(cityState(r.c).free.length, 1);
assert.match(battleLine(r.c), /cannot be freed while they hold/);

// older saves
c = fresh(false);
c.world.settlements.kastro = {owner: 'resistance', garrison: 0, militia: 0, taken: 2};
assert.ok(cityState(reload(c)).fallen && cityState(c).free.length === 7, 'freed in one raid: still free');
r = raid(fresh(false), {intent: 'capture', district: 'quarry'});
assert.deepEqual(cityState(r.c).free.map(d => d.id), ['quarry'], 'begun under the older rule: its district counts');
assert.equal(ownerOf(r.c, city), 'invader');
r = raid(fresh(true), {district: 'gone'});
assert.equal(cityState(r.c).free.length, 1, 'an unknown district: the nearest');

// the other answers Vincent can still pick
const rule = {...CITY_RULE};
Object.assign(CITY_RULE, {after: 'any', raids: 1, hours: 0});
assert.equal(ownerOf(raid(fresh(false)).c, city), 'resistance', 'the older rule: one raid, any day');
CITY_RULE.raids = 3;
c = fresh(false);
assert.equal(encounterFor(c, 'kastro', settlementSource(city, c)).variant.response.tier, 3, 'any day, but against their best');
for (let i = 0; i < 3; i++) c = raid(c).c;
assert.equal(ownerOf(c, city), 'resistance');
Object.assign(CITY_RULE, rule);
console.log(`OK Yantov: after ${rule.after}, ${rule.raids} districts`);
