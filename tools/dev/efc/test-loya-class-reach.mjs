// LoYa W72: every class of the band can be reached. What the raid's own loot tables drop (rolled in the built game), what convoys carry and
// what free places trade must between them hold every piece of kit every class needs, and island/loya/sources.js must tell the truth about
// where. Also: nothing a class needs is so rare that nobody would live to see it. node tools/dev/efc/test-loya-class-reach.mjs
import assert from 'node:assert/strict';
import '../island/pp.mjs';
import { openGame } from './harness.mjs';
const { TROOPS, GEAR, pathTo } = await import('pp/band/troops.js'), { MANIFESTS } = await import('pp/shared/campaign/cargo.js'), { gearOf } = await import('pp/loya/spoils.js');
const { IN_RAIDS, IN_HANDS, IN_CACHE, IN_TRADE, whereFrom } = await import('pp/loya/sources.js'), { newCampaign } = await import('pp/shared/campaign/state.js');
const { SETTLEMENTS } = await import('pp/map/island.js'), { villageStock, villageAvailable, barterValue } = await import('pp/shared/campaign/village.js');

// the free places' stock over a year of weeks, the band standing in each
const trade = new Set();
for (let week = 0; week < 52; week++) {
  const c = newCampaign({ id: 'reach', seed: 5 }); c.world.clock.day = week * 7 + 1;
  for (const s of SETTLEMENTS) { c.world.party = { x: s.x, z: s.z, route: null }; if (villageAvailable(c, s)) for (const [g, n] of Object.entries(villageStock(c, s))) if (n > 0 && barterValue(g) > 0) trade.add(g); }
}

const N = 20000, { browser, page, errors } = await openGame({});
const { rolls, defs, cache, hands } = await page.evaluate((N) => {
  let s = 1; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647, rolls = {};
  for (const t of [...Object.keys(EFC_LOOT), 'warden', 'warden_elite']) { const c = (rolls[t] = {}); for (let i = 0; i < N; i++) for (const it of efcCall('loot:roll', t, rng)) { const k = [it.id, ...((it.mods || {}).parts || [])].join(); c[k] = (c[k] || 0) + 1; } }
  // the guns men carry, which their bodies drop (40j): the marksman's two, and an elite's
  const item = (d) => { const it = efcItemOfGun(d.key); return { id: it.id, parts: (it.mods || {}).parts || [] }; }, hands = { 'machine gunners': [item(efcArmDef('gunner'))], 'rooftop marksmen': [0, 1].map((id) => item(efcArmMarksman({ id }))), 'elite posts': EFC_ARMS_ELITE.map(([, k]) => item(efcArmDef(k))) };
  return { rolls, hands, cache: EFC_CACHE_LOAD, defs: Object.fromEntries(efcCall('item:all').map((d) => [d.id, { id: d.id, name: d.name, kind: d.kind, cat: d.weapon ? d.weapon.cat : null }])) };
}, N);
assert.deepEqual(errors, []); await browser.close();
const per = {}; // gear -> table -> how many a container (or body) holds on average
for (const [t, c] of Object.entries(rolls)) for (const [k, n] of Object.entries(c)) { const [id, ...parts] = k.split(','), g = gearOf({ ...defs[id], parts }); if (g) (per[g] ||= {})[t] = (per[g][t] || 0) + n / N; }

const held = Object.fromEntries(Object.entries(hands).map(([who, l]) => [who, l.map((i) => gearOf({ ...defs[i.id], parts: i.parts }))]));
const convoys = new Set(Object.values(MANIFESTS).flatMap(Object.keys)), found = new Set([...Object.keys(per), ...convoys, ...trade, ...Object.values(held).flat()]);
const needed = [...new Set(Object.values(TROOPS).flatMap((t) => Object.keys(t.needs)))], missing = needed.filter((g) => !found.has(g));
const blocked = Object.keys(TROOPS).filter((id) => pathTo(id).some((c) => Object.keys(TROOPS[c].needs).some((g) => !found.has(g))));
console.log(`${Object.keys(TROOPS).length} classes, ${needed.length} kinds of kit; missing ${missing.join(' ') || 'none'}; out of reach ${blocked.join(' ') || 'none'}`);
assert.deepEqual(missing, []); assert.deepEqual(blocked, []);

const TABLE = { 'medical crates': 'medical', 'weapons crates': 'weapons', lockers: 'locker' };
for (const [g, where] of Object.entries(IN_RAIDS)) assert.ok(per[g]?.[TABLE[where]] >= 0.01, `${g} is in ${where}, at least once in a hundred: ${JSON.stringify(per[g])}`);
for (const [g, who] of Object.entries(IN_HANDS)) assert.ok(held[who].includes(g), `${g} is carried by ${who}: ${held[who]}`);
for (const g of IN_CACHE) assert.ok(cache.some((id) => gearOf(defs[id]) === g), `${g} is in every supply cache`);
for (const g of IN_TRADE) assert.ok(trade.has(g), `${g} is traded`);
// kit found in no raid worth the name has to be told, and what is told names a place
for (const g of needed) { const raid = Math.max(0, ...Object.values(per[g] || {})); assert.ok(raid >= 0.01 || convoys.has(g) || trade.has(g) || IN_HANDS[g], `${g} is too rare: ${raid}`); if (!Object.keys(per[g] || {}).length) assert.ok(whereFrom(g), `${g} (${GEAR[g].label}) says where it is`); }
console.log('class reach: ok');
