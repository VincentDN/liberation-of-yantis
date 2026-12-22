// W55: what the map says about a column on its way is what then happens. For every freed place and a band all over the island: the hour the
// column arrives, the hour the place falls without the band, and whether a band that sets out now is there in time, each played out in the
// real world step. No page, no browser. Usage: node tools/dev/island/test-relief.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
const {newCampaign} = await import('pp/shared/campaign/state.js');
const {createWorld} = await import('pp/shared/campaign/world.js');
const {buildNav, findPath} = await import('pp/shared/campaign/nav.js');
const {HOLD_RANGE} = await import('pp/shared/campaign/territory.js');
const {SETTLEMENTS} = await import('pp/map/island.js');
const {relief, reliefText} = await import('pp/loya/relief.js');
const nav = buildNav(), at = c => c.world.clock.day * 24 + c.world.clock.hour, seen = {};
const HOUR = 1.01; // the words are rounded to the hour
let slowest = 0;
const world = c => createWorld(c, {nav, party: c.world.party});
/** Play on until `done` says so; the hours it took. */
const until = (c, w, done) => { const t = at(c); while (!done()) { w.step(0.1); assert.ok(at(c) - t < 200, 'never happened'); } return at(c) - t; };

for (const target of SETTLEMENTS.filter(s => ['korfos', 'myrtia', 'agia-marina', 'fort-orion'].includes(s.id)))
  for (const home of [...SETTLEMENTS, ...[[45, 0], [-45, 0], [0, 45], [0, -45]].map(([x, z]) => ({id: 'beside', x: target.x + x, z: target.z + z})).filter(p => findPath(nav, p, target))]) {
    const c = newCampaign(7);
    c.world.counterattacks = {};
    c.world.settlements[target.id] = {owner: 'resistance', garrison: 0, militia: 0, taken: 1, counterAt: 1};
    c.world.party = {x: home.x, z: home.z, route: null};
    world(c).step(0.1);
    const a = () => c.world.counterattacks[target.id];
    assert.equal(a()?.state, 'marching');
    // said as it sets out, and again with the column at the gates
    for (const when of ['marching', 'besieging']) {
      if (when === 'besieging') { until(c, world(c), () => a().state !== 'marching'); }
      if (a().state !== when) break;
      const t = performance.now(), r = relief(c, nav), text = reliefText(r), line = `${home.id} to ${target.id}, ${when}: ${text}`;
      slowest = Math.max(slowest, performance.now() - t);
      seen[`${when} ${r.verdict}`] ||= text;
      const by = c.world.party;
      assert.equal(r.verdict === 'there', Math.hypot(by.x - target.x, by.z - target.z) <= HOLD_RANGE, line);
      if (r.verdict === 'there') continue;
      // nobody goes: it arrives and falls when it was said to
      const stay = structuredClone(c), w1 = world(stay), b = stay.world.counterattacks[target.id];
      if (when === 'marching') assert.ok(Math.abs(until(stay, w1, () => b.state !== 'marching') - r.arrives) < 0.3, line);
      const falls = at(stay) - at(c) + until(stay, w1, () => b.state === 'retaken');
      assert.ok(Math.abs(falls - r.falls) < 0.3, `${line} (fell after ${falls}, said ${r.falls})`);
      // the band goes at once
      const go = structuredClone(c), w2 = world(go), p = go.world.party, d = go.world.counterattacks[target.id];
      p.route = {...findPath(nav, p, target), leg: 0};
      const took = until(go, w2, () => Math.hypot(p.x - target.x, p.z - target.z) <= HOLD_RANGE);
      assert.ok(Math.abs(took - r.needs) < 0.3, `${line} (took ${took}, said ${r.needs})`);
      if (Math.abs(r.needs - r.falls) > 0.3) assert.equal(d.state === 'retaken', r.verdict === 'late', line);
      if (r.verdict === 'first' && Math.abs(r.needs - r.arrives) > 0.3) assert.equal(d.state, 'marching', line);
      // the words never promise more than the numbers
      const n = +(text.match(/The band (?:needs|can)[^.]*?about (\d+) hours/) || [0, 1])[1];
      assert.ok(n >= r.needs && n - r.needs < HOUR, line);
    }
  }
console.log(Object.entries(seen).map(([k, v]) => `${k}: ${v}`).join('\n'));
for (const k of ['marching there', 'marching first', 'marching siege', 'marching late', 'besieging siege', 'besieging late']) assert.ok(seen[k], `never seen: ${k}`);
// nothing on the march, nothing said; and a word on the island that is not a column's
assert.equal(relief(newCampaign(7), nav), null);
assert.equal(reliefText(null), '');
console.log(`ok: the map's hours are the world's (slowest look ${slowest.toFixed(1)} ms)`);
