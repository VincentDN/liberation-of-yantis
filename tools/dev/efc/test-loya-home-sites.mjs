// The camp once the band has moved (98m, GREATEST.md W16, W31): #camp=<name>&at=<settlement> opens the beach for a place on the sea, the
// shepherd's cottage for one in the hills (98m2), the farmyard at the crossroads for the others and the compound for Ghoravi: everybody of the save is there with a place of their own on free ground, the wounded in bed, the beam,
// guns, cloth and bread stand there too, you can walk to the fire and to every bed; M goes home and the map is the Occupier's again.
// Headless, muted. python3 build.py; node tools/dev/efc/test-loya-home-sites.mjs [settlement ...]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { SETTLEMENTS, heightAt } from '../../../island/map/island.js';
import { homeSave } from './loya-home-save.mjs';
// the kind of place follows the island's relief: hills within 60 units of it rise above 34 (the coast's lie lower), the sea within 25 units
const around = (s, r) => Array.from({ length: 48 }, (_, k) => heightAt(s.x + r * Math.cos((k / 48) * 2 * Math.PI), s.z + r * Math.sin((k / 48) * 2 * Math.PI)));
const kindOf = (s) => (s.kind === 'base' ? 'fort' : s.id === 'kastro' ? 'farm' : Math.max(...around(s, 60)) > 34 ? 'hills' : Math.min(...around(s, 25)) < 0 ? 'coast' : 'farm'); // Yantov: its harbour is the Occupier's, the band stays at the edge of the city
const KINDS = Object.fromEntries(SETTLEMENTS.filter((s) => s.kind !== 'camp').map((s) => [s.id, kindOf(s)]));
const save = homeSave(), WANT = { pelekas: ['roadblock', 'farm'], 'fort-orion': ['outpost', 'fort'], myrtia: ['simoun', 'coast'], lithia: ['outpost', 'hills'] }, list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WANT);
for (const at of list) {
  const browser = await launchEfcBrowser(['--mute-audio']);
  try {
    const { page, errors } = await openGame({ browser, hash: `#camp=The%20camp&at=${at}`, noMap: true, settings: { map: 'simoun' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});` });
    await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 150000, polling: 200 });
    const r = await page.evaluate(() => {
      EFC.loya.test = true; window.requestAnimationFrame = () => 0; for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
      const L = EFC_FOLK.list, near = (x, z) => { const n = navNode(x, gy0(x, z), z); return n >= 0 && NAV.comp[n] === NAV.mainComp ? Math.hypot(NAV.nx[n] - x, NAV.nz[n] - z) : 99; }, K = EFC_YARD.rack, F = EFC_FOLK.fire;
      return {
        map: MAPL.id, site: EFC_HOME.site, kinds: Object.fromEntries(Object.keys(EFC_YARD.places).map((id) => [id, efcHomeSiteFor(id)])), names: L.map((e) => e.name).sort(), beds: L.filter((e) => e.bed).map((e) => [e.name, +(e.model.J[J_HEAD].y - e.pos.y - e.up).toFixed(2), near(e.pos.x - 1.7, e.pos.z)]), foes: entities.filter((e) => e.alive && !e.isPlayer).length, boxes: (efcCall('world:list') || []).length,
        stuck: EFC_FOLK.seats.filter((s) => s.at !== 'fire' && !botSpotFree(s.x, s.z, gy0(s.x, s.z), false)).map((s) => [s.x, s.z]), level: [...EFC_FOLK.seats.slice(0, 7), K, EFC_YARD.table].map((s) => +(gy0(s.x, s.z) - gy0(F.x, F.z)).toFixed(2)),
        beam: EFC_FOLK.beam[1].userData.names.length, guns: EFC_YARD.guns.length, cloths: EFC_YARD.cloths.length, loaves: EFC_YARD.loaves, start: Math.hypot(PL.ent.pos.x - EFC_HOME.start.x, PL.ent.pos.z - EFC_HOME.start.z), free: botSpotFree(PL.ent.pos.x, PL.ent.pos.z, PL.ent.pos.y, false),
        ways: [near(EFC_HOME.start.x, EFC_HOME.start.z), near(F.x + 2.8, F.z - 2.4), near(K.x, K.z - 1.4)], flag: EFC_LC_FLAG.color === EFC_LC_FLAG.ours, d0: Math.hypot(PL.ent.pos.x - F.x, PL.ent.pos.z - F.z),
      };
    });
    if (WANT[at]) assert.deepEqual([r.map, r.site], WANT[at]); assert.deepEqual(r.names, Object.entries(save.band.fighters).filter(([id]) => id !== 'player').map(([, f]) => f.name).sort());
    assert.deepEqual(r.kinds, KINDS); assert.equal(r.beds.length, 3); for (const [n, y, w] of r.beds) assert.ok(y > 0 && y < 0.4 && w < 1.6, `${n} lies on the bed, and you can stand beside it: ${y}, ${w}`);
    assert.deepEqual([r.foes, r.boxes, r.stuck], [0, 0, []]); for (const h of r.level) assert.ok(Math.abs(h) < 0.06, `the yard is level: ${r.level}`);
    assert.deepEqual([r.beam, r.guns, r.cloths, r.loaves, r.flag || r.site === 'coast'], [2, 12, 3, 8, true]); assert.ok(r.start < 1 && r.free, `starts at the way in (${r.start})`); for (const w of r.ways) assert.ok(w < 1.2, `walkable: ${r.ways}`);
    // you walk in, and everybody keeps their seat
    const w = await page.evaluate(() => {
      const F = EFC_FOLK.fire, key = (t) => document.body.dispatchEvent(new KeyboardEvent(t, { code: 'KeyW', bubbles: true, cancelable: true })); key('keydown');
      for (let i = 0; i < 90; i++) matchTick(1 / 30, false); key('keyup'); return Math.hypot(PL.ent.pos.x - F.x, PL.ent.pos.z - F.z);
    });
    assert.ok(w < r.d0 - 2.5, `walked towards the fire: ${r.d0} to ${w}`);
    // fifteen seconds at the edge of the yard: no map's own zone kills you there
    const z = await page.evaluate(() => { const s = EFC_FOLK.seats[7], p = PL.ent.pos; for (let i = 0; i < 450; i++) { p.x = s.x; p.z = s.z; p.y = gy0(s.x, s.z); matchTick(1 / 30, false); } return [PL.ent.alive, MATCH.state]; });
    assert.deepEqual(z, [true, 'playing'], 'safe at the edge of the yard');
    const d = await page.evaluate(async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', bubbles: true })); const m = EFC_HOME.map, out = { went: EFC_HOME.went, state: MATCH.state, ready: mapReady(m) };
      await mapEnsure(m); return { ...out, ring: !MAP_DEFS[m].ring || MAP_DEFS[m].ring.r < 80, built: EFC_HOME.built, theirs: EFC_LC_FLAG.color === EFC_LC_FLAG.theirs, ins: MAP_DEFS[m].efc.extracts.length, dusk: MAP_DEFS[m].skyPhoto.key === EFC_HOME_SKY.key };
    });
    assert.deepEqual(d, { went: 'island', state: 'menu', ready: false, ring: true, built: false, theirs: true, ins: 3, dusk: false }); assert.deepEqual(errors, []);
    console.log(`test-loya-home-sites ${at} ok`);
  } finally { await browser.close(); }
}
