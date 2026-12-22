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

let campaigns = 0;
for (const player of Object.keys(PLAYERS))
  for (let seed = 1; seed <= 5; seed++) {
    const one = simulate({seed, player, days: 60}); // throws when the clock stands still
    assert.ok(one.yantov !== null || one.deadEnd || one.hours >= 60 * 24, `${player} ${seed} ends`);
    assert.equal(one.state.settled.length, one.raids);
    if (seed === 1) assert.deepEqual(simulate({seed, player, days: 60}), one, `${player}: the same seed gives the same campaign`);
    campaigns++;
  }
console.log(`OK campaign soak: 90 encounters, ${campaigns} whole campaigns`);
