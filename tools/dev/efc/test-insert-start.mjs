// Raid starts (F7): on each map a solo player placed at every insert faces out along the insert's heading, not back into the shelter, and can
// walk off (straight out of the doors on Claudov); the drawn back of Claudov's open containers is checked by audit-map.mjs, 'thin'.
// node tools/dev/efc/test-insert-start.mjs [map ids]
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';
const maps = process.argv.length > 2 ? process.argv.slice(2) : ['claudov', 'simoun', 'outpost', 'roadblock', 'elatos', 'embruns'];
const { browser, page, errors } = await openGame({ settings: { map: maps[0] } });
try {
  for (const map of maps) {
    await page.evaluate(async (m) => { Settings.map = m; await mapEnsure(m); }, map);
    await startSolo(page);
    const r = await page.evaluate(() => {
      GPUX.halt = true;
      const p = PL.ent, md = efcCall('map:data'), by = EFC_INS.by[0];
      return { id: MAPL.id, n: md.inserts.length, starts: md.inserts.map((s, i) => {
        EFC_INS.by[0] = i; const at = efcRaidInsert(p), yaw = p.efcYawDoor ? p.efcYaw : spawnFace(at, p.efcYaw);
        const face = -Math.sin(yaw) * Math.sin(s.yaw) - Math.cos(yaw) * Math.cos(s.yaw); // 1: straight along the insert's heading
        const walk = (a) => { p.pos.copy(at); p.vel.set(0, 0, 0); p.vy = 0; p.onGround = true; p.input = makeInput(); p.input.mz = 1; p.yaw = a; for (let k = 0; k < 60; k++) ctlMove(p, 1 / 60); return Math.hypot(p.pos.x - at.x, p.pos.z - at.z); };
        const row = { i, face: +face.toFixed(2), ahead: +walk(yaw).toFixed(2), back: +walk(yaw + Math.PI).toFixed(2) };
        EFC_INS.by[0] = by; return row;
      }) };
    });
    console.log(map, JSON.stringify(r.starts));
    assert.equal(r.id, map); assert.ok(r.n > 0);
    for (const s of r.starts) {
      assert.ok(s.face > (map === 'claudov' ? 0.99 : 0.05), `${map} insert ${s.i} starts facing away from its heading: ${JSON.stringify(s)}`);
      assert.ok(s.ahead > 1.5, `${map} insert ${s.i} is blocked straight ahead: ${JSON.stringify(s)}`);
    }
    await page.evaluate(() => toMenu());
  }
  assert.deepEqual(errors, []);
  console.log('every start faces its way out');
} finally { await browser.close(); }
