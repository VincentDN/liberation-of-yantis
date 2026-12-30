// LoYa U26: names enough for a whole war (island/loya/people.js). Whole simulated campaigns, large battles included: nobody, alive or dead, has the name of
// somebody else; the people of a large battle all have their own, and a place keeps its people; a save of before the longer list keeps every name.
// Usage: node tools/dev/island/test-people-names.mjs [campaigns=100]     (500: the card's own count, about a minute on four cores)
import {FIGHTS, LARGE, byId, deploy, encounterFor, largeFight, newCampaign, reload} from '../efc/large-ops.mjs';
import assert from 'node:assert/strict';
import {availableParallelism} from 'node:os';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
const {PLAYERS, simulate} = await import('./campaign-sim.mjs');
const {NEWCOMERS, namesFrom} = await import('pp/loya/people.js'), {NAMES} = await import('pp/convoy/roster.js'), {cityVolunteers} = await import('pp/loya/allies.js');
const band = c => Object.entries(c.band.fighters).map(([id, f]) => f.name || NAMES[id] || id), twice = L => L.filter((n, i) => L.indexOf(n) !== i);

if (!isMainThread) {
  const kinds = Object.keys(PLAYERS), out = [];
  for (let seed = workerData.from; seed <= workerData.to; seed += workerData.step) {
    const c = simulate({seed, player: kinds[seed % 4], skill: [0.5, 0.7, 0.9][seed % 3]}).state, all = [...band(c), ...c.band.fallen.map(f => f.name)];
    out.push({seed, people: all.length, battle: c.band.fallen.filter(f => f.how === 'battle').length, twice: twice(all), alive: twice(band(c))});
  }
  parentPort.postMessage(out);
} else {
  assert.equal(new Set([...NEWCOMERS, ...Object.values(NAMES)]).size, NEWCOMERS.length + Object.keys(NAMES).length, 'every name once, none of a founder');
  assert.ok(NEWCOMERS.length % 2 === 0 && NEWCOMERS.every(n => /^[A-Z][a-z]{1,10}$/.test(n)), 'women and men in pairs, plain letters');
  assert.deepEqual([NEWCOMERS[0], NEWCOMERS[23]], ['Ana', 'Stanko'], 'the first 24 stay where they were: volunteers of battles go by their place in the list');

  // one large battle: everybody by a name of their own, and none of the band's
  for (const kind of Object.keys(FIGHTS)) for (let seed = 1; seed <= 60; seed++) {
    const [c, id, source] = FIGHTS[kind](); c.seed = seed * 7919;
    const e = encounterFor(c, id, source); if (kind === 'hold') e.variant.response.tier = LARGE.tier; e.fighters = Object.keys(c.band.fighters).slice(0, 6);
    const L = largeFight(c, e); assert.ok(L, kind); assert.deepEqual(twice([...band(c), ...L.people.map(p => p.name)]), [], `${kind} ${seed}`);
    for (const p of L.people) assert.equal(p.id, `from-${/^from-(.+)-\d+$/.exec(p.id)[1]}-${NEWCOMERS.indexOf(p.name) + 1}`);
    if (kind === 'city') for (const v of cityVolunteers(c)) assert.equal(L.people.find(p => p.name === v.name)?.from, v.from, 'who comes to a small battle comes to the large one, from the same place');
  }

  // a save from before: a full band and many dead under the old 24 names
  { const old = newCampaign({id: 'old', seed: 5}); for (const n of NEWCOMERS.slice(0, 10)) old.band.fighters[n] = {class: 'volunteer', xp: 0, home: 'vrisi', joined: 3};
    old.band.fighters['Ana 2'] = {class: 'volunteer', xp: 0, name: 'Tamar', home: 'lithia', joined: 9}; old.band.fallen = ['Ana', 'Toma', 'Toma'].map((name, i) => ({id: `${name} x${i}`, name, day: 4, home: 'vrisi', how: 'left'}));
    const now = reload(old); assert.deepEqual(band(now), [...Object.values(NAMES).slice(0, 8), ...NEWCOMERS.slice(0, 10), 'Tamar']); assert.deepEqual(now.band.fallen.map(f => f.name), ['Ana', 'Toma', 'Toma']);
    const next = namesFrom(now, 'vrisi'); assert.ok(!twice([...band(now), next[0]]).length && next[0] !== 'Toma'); assert.equal(next.at(-1), 'Toma', 'the dead last'); }

  const N = Number(process.argv[2] || 100), step = Math.min(4, availableParallelism(), N);
  const runs = (await Promise.all(Array.from({length: step}, (_, k) => new Promise((ok, no) => new Worker(new URL(import.meta.url), {workerData: {from: k + 1, to: N, step}}).on('message', ok).on('error', no))))).flat();
  const most = runs.reduce((a, b) => (b.people > a.people ? b : a)), bad = runs.filter(r => r.twice.length);
  console.log(`${runs.length} campaigns, ${NEWCOMERS.length} names; the most people in one: ${most.people} (${most.battle} fell in large battles); with a name twice: ${bad.length}`);
  assert.equal(runs.length, N); assert.ok(runs.some(r => r.battle > 0), 'large battles were fought'); assert.deepEqual(bad, []);
  console.log('ok');
}
