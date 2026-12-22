// The camp once the band has moved (98m, GREATEST.md W16, W31): #camp=<name>&at=<settlement> opens the farmyard at the crossroads for a town or
// a village and the compound for Ghoravi: everybody of the save is there with a place of their own on free ground, the wounded in bed, the beam,
// guns, cloth and bread stand there too, you can walk to the fire and to every bed; M goes home and the map is the Occupier's again.
// Headless, muted. python3 build.py; node tools/dev/efc/test-loya-home-sites.mjs [settlement ...]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { homeSave } from './loya-home-save.mjs';
const save = homeSave(), WANT = { myrtia: 'roadblock', 'fort-orion': 'outpost' }, list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WANT);
for (const at of list) {
  const browser = await launchEfcBrowser(['--mute-audio']);
  try {
    const { page, errors } = await openGame({ browser, hash: `#camp=The%20camp&at=${at}`, noMap: true, settings: { map: 'simoun' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});` });
    await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 150000, polling: 200 });
    const r = await page.evaluate(() => {
      EFC.loya.test = true; window.requestAnimationFrame = () => 0; for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
      const L = EFC_FOLK.list, near = (x, z) => { const n = navNode(x, gy0(x, z), z); return n >= 0 && NAV.comp[n] === NAV.mainComp ? Math.hypot(NAV.nx[n] - x, NAV.nz[n] - z) : 99; }, K = EFC_YARD.rack, F = EFC_FOLK.fire;
      return {
        map: MAPL.id, names: L.map((e) => e.name).sort(), beds: L.filter((e) => e.bed).map((e) => [e.name, +(e.model.J[J_HEAD].y - e.pos.y - e.up).toFixed(2), near(e.pos.x - 1.7, e.pos.z)]), foes: entities.filter((e) => e.alive && !e.isPlayer).length, boxes: (efcCall('world:list') || []).length,
        stuck: EFC_FOLK.seats.filter((s) => s.at !== 'fire' && !botSpotFree(s.x, s.z, gy0(s.x, s.z), false)).map((s) => [s.x, s.z]), level: [...EFC_FOLK.seats.slice(0, 7), K, EFC_YARD.table].map((s) => +(gy0(s.x, s.z) - gy0(F.x, F.z)).toFixed(2)),
        beam: EFC_FOLK.beam[1].userData.names.length, guns: EFC_YARD.guns.length, cloths: EFC_YARD.cloths.length, loaves: EFC_YARD.loaves, start: Math.hypot(PL.ent.pos.x - EFC_HOME.start.x, PL.ent.pos.z - EFC_HOME.start.z), free: botSpotFree(PL.ent.pos.x, PL.ent.pos.z, PL.ent.pos.y, false),
        ways: [near(EFC_HOME.start.x, EFC_HOME.start.z), near(F.x + 2.8, F.z - 2.4), near(K.x, K.z - 1.4)], flag: EFC_LC_FLAG.color === EFC_LC_FLAG.ours, d0: Math.hypot(PL.ent.pos.x - F.x, PL.ent.pos.z - F.z),
      };
    });
    assert.equal(r.map, WANT[at] || 'roadblock'); assert.deepEqual(r.names, Object.entries(save.band.fighters).filter(([id]) => id !== 'player').map(([, f]) => f.name).sort());
    assert.equal(r.beds.length, 3); for (const [n, y, w] of r.beds) assert.ok(y > 0 && y < 0.4 && w < 1.6, `${n} lies on the bed, and you can stand beside it: ${y}, ${w}`);
    assert.deepEqual([r.foes, r.boxes, r.stuck], [0, 0, []]); for (const h of r.level) assert.ok(Math.abs(h) < 0.06, `the yard is level: ${r.level}`);
    assert.deepEqual([r.beam, r.guns, r.cloths, r.loaves, r.flag], [2, 12, 3, 8, true]); assert.ok(r.start < 1 && r.free, `starts at the way in (${r.start})`); for (const w of r.ways) assert.ok(w < 1.2, `walkable: ${r.ways}`);
    // you walk in, and everybody keeps their seat
    const w = await page.evaluate(() => {
      const F = EFC_FOLK.fire, key = (t) => document.body.dispatchEvent(new KeyboardEvent(t, { code: 'KeyW', bubbles: true, cancelable: true })); key('keydown');
      for (let i = 0; i < 90; i++) matchTick(1 / 30, false); key('keyup'); return Math.hypot(PL.ent.pos.x - F.x, PL.ent.pos.z - F.z);
    });
    assert.ok(w < r.d0 - 2.5, `walked towards the fire: ${r.d0} to ${w}`);
    const d = await page.evaluate(async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', bubbles: true })); const m = EFC_HOME.map, out = { went: EFC_HOME.went, state: MATCH.state, ready: mapReady(m) };
      await mapEnsure(m); return { ...out, built: EFC_HOME.built, theirs: EFC_LC_FLAG.color === EFC_LC_FLAG.theirs, ins: MAP_DEFS[m].efc.extracts.length, dusk: MAP_DEFS[m].skyPhoto.key === EFC_HOME_SKY.key };
    });
    assert.deepEqual(d, { went: 'island', state: 'menu', ready: false, built: false, theirs: true, ins: 3, dusk: false }); assert.deepEqual(errors, []);
    console.log(`test-loya-home-sites ${at} ok`);
  } finally { await browser.close(); }
}
