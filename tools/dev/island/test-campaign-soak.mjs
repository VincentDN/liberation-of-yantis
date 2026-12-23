// The campaign soak, ported from Partisan (tests/campaign-soak.test.mjs, WP-QA7), no browser: 90 encounters in a row through the pure
// campaign modules with LoYa's raid results (island/loya/bridge.js toPartisan), and invariants after each: every result is reported once,
// a won fight takes its enemy off the map, the stash never goes negative, nobody stays wounded, the log stays bounded, the save survives a
// round trip. Then whole campaigns through campaign-sim.mjs: they run to an end and the same seed gives the same campaign.
// Usage: node tools/dev/island/test-campaign-soak.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
import {simulate, PLAYERS} from './campaign-sim.mjs';
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {deploy, enter, writeResult, settle, HEAL_DOWN} = await import('pp/shared/campaign/encounter.js');
const {encounterFor, fitFighters, readResults, passTime, isGone, SOURCES} = await import('pp/shared/campaign/contacts.js');
const {toPartisan} = await import('pp/loya/bridge.js');

let c = newCampaign({id: 'soak', seed: 5}), r = 12345;
const rand = () => (r = (Math.imul(r, 1103515245) + 12345) >>> 0) / 4294967296;
const sources = Object.keys(SOURCES);
for (let n = 0; n < 90; n++) {
  const src = sources[n % sources.length];
  while (fitFighters(c).length < (SOURCES[src].kind === 'roadblock' ? 2 : 1)) passTime(c, 6);
  // each fight is with a fresh party of that kind (on the map they respawn); the result names the party met
  const enc = encounterFor(c, src);
  deploy(c, enc);
  assert.equal(enter(c, enc.id), 'play');
  const roll = rand(), outcome = roll < 0.6 ? 'extracted' : roll < 0.9 ? 'killed' : 'timeout';
  const allies = Object.fromEntries(enc.fighters.slice(1, 3).map(f => [f, {down: rand() < 0.3, kills: 1}]));
  // `objective` is what an operation's result says of its target; rules without it ignore it
  writeResult(c, enc.id, toPartisan(c.deployment, {opId: enc.id, outcome, kills: 2, xp: 90, allies, items: [], objective: {done: true}}));
  const won = c.deployment.result.outcome === 'won';
  assert.equal(won, outcome === 'extracted', `encounter ${n}: ${outcome}`);
  assert.ok(settle(c, enc.id), `encounter ${n} settles`);
  assert.equal(settle(c, enc.id), null, `encounter ${n} settles once`);
  const lines = readResults(c);
  assert.equal(lines.length, 1, `encounter ${n}: the map reports the result once (got ${lines.length})`);
  if (won) assert.ok(isGone(c, src), `encounter ${n}: a won fight takes ${src} off the map`);
  c.world.parties = c.world.parties.filter(p => p.id !== src); // the party respawns for the next meeting
  assert.equal(readResults(c).length, 0, 'and never again');
  for (const [g, k] of Object.entries(c.stash)) assert.ok(k >= 1, `stash ${g} ${k}`);
  assert.ok(c.log.length <= 200, 'the log is bounded');
  assert.equal(new Set(c.settled).size, c.settled.length, 'each encounter settled once');
  passTime(c, 1 + rand() * 10);
  if (n % 10 === 9) c = normalize(JSON.parse(JSON.stringify(c))); // a reload now and then
}
passTime(c, HEAL_DOWN);
assert.ok(Object.values(c.band.fighters).every(f => !f.wounded), 'nobody stays wounded');

// Caught by hunters with nobody fit: the band can always get away, and the stash is never emptied by it
const {scatter, stancesFor, resting} = await import('pp/shared/campaign/stances.js');
for (const caught of [true, false])
  for (const fit of [0, 1, 5, 8]) {
    const can = stancesFor('hunters', {caught, fit});
    assert.ok(can.leave || can.scatter || (can.rearguard && fit > 0), `hunters, caught ${caught}, ${fit} fit: a way out`);
  }
c = newCampaign({id: 'caught', seed: 3});
c.stash = {ak74: 7, medkit: 1};
assert.throws(() => scatter(c, 'raiders', [-80, 24]), /still fit/);
for (const f of Object.values(c.band.fighters)) Object.assign(f, {wounded: true, healIn: 24});
assert.equal(scatter(c, 'raiders', [-80, 24]).items, 2);
assert.deepEqual(c.stash, {ak74: 5, medkit: 1});
c = normalize(JSON.parse(JSON.stringify(c)));
assert.ok(resting(c, 'raiders'), 'the hunters rest, also after a reload');
passTime(c, 24);
assert.ok(!resting(c, 'raiders') && fitFighters(c).length === 8);

// How hard a place fights follows the men it has (W30): small places as before, then more up to the fort, less again as it is worn down
const {settlementSource} = await import('pp/shared/campaign/contacts.js');
const {SETTLEMENTS} = await import('pp/map/island.js');
c = newCampaign({id: 'garrisons', seed: 4});
const seat = id => SETTLEMENTS.find(s => s.id === id), force = id => encounterFor(c, id, settlementSource(seat(id), c)).variant.strength;
const [village, town, city, fort] = ['myrtia', 'agia-marina', 'kastro', 'fort-orion'].map(force);
assert.equal(village, 1.6);
assert.ok(village < town && town < city && city < fort && fort === 2.4, `${[village, town, city, fort]}`);
// a raid never meets more than the island says, and a garrison never grows past its start (W37)
const {CONVOYS, arrive} = await import('pp/shared/campaign/convoys.js');
for (let i = 0; i < 40; i++) for (const id of Object.keys(CONVOYS)) for (const end of ['to', 'from']) arrive(c, id, end);
for (const s of SETTLEMENTS) assert.ok((c.world.settlements[s.id]?.garrison ?? 0) <= s.garrison, `${s.id} grew`);
c.world.settlements.kastro = {garrison: 10, militia: 0};
for (let i = 0; i < 40; i++) arrive(c, 'armoured-column', 'from');
assert.equal(c.world.settlements.kastro.garrison, seat('kastro').garrison, 'losses are made good');
const old = JSON.parse(JSON.stringify(newCampaign({id: 'old', seed: 4})));
old.world.settlements = {'fort-orion': {garrison: 436}, kastro: {garrison: 358, militia: 40}, myrtia: {owner: 'invader', garrison: 24, militia: 0}};
const now = normalize(old).world.settlements;
assert.deepEqual([now['fort-orion'].garrison, now.kastro.garrison, now.kastro.militia, now.myrtia.garrison], [40, 26, 6, 24], 'an older save');
c.world.settlements.kastro = {garrison: 24, militia: 0};
assert.ok(force('kastro') < city && force('kastro') > village, 'worn down');
c.world.settlements.kastro = {garrison: 4, militia: 0};
assert.ok(force('kastro') < 1, 'nearly empty');
assert.equal(encounterFor(c, 'raiders').variant.strength, 1.6, 'hunters keep their scale');
console.log(`force: village ${village}, town ${town}, city ${city}, fort ${fort}`);

let campaigns = 0, deaths = 0;
for (const player of Object.keys(PLAYERS))
  for (let seed = 1; seed <= 5; seed++) {
    const one = simulate({seed, player, days: 60}); // throws when the clock stands still
    assert.ok(one.yantov !== null || one.state.lost || one.hours >= 60 * 24, `${player} ${seed} ends`);
    assert.equal(one.state.settled.length, one.raids);
    assert.equal(one.deadEnd, null, `${player} ${seed}: losses never lock a campaign (W14)`);
    assert.ok(one.state.band.fighters.player && one.state.band.fallen.every(f => !one.state.band.fighters[f.id]));
    deaths += one.deaths;
    if (seed === 1) assert.deepEqual(simulate({seed, player, days: 60}), one, `${player}: the same seed gives the same campaign`);
    campaigns++;
  }
assert.ok(deaths > 0, 'some fighters died for good');
console.log(`OK campaign soak: 90 encounters, ${campaigns} whole campaigns, ${deaths} deaths`);
