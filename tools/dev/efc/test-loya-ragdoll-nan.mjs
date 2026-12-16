// LoYa S50 hard freeze: a kill with no recorded hit force (Shield Warden bash on a bot, scripted kills, void or zone deaths) gave the
// ragdoll NaN joints, and the S44 blood pool a second later looked the ground up at a point 6e300 m away, which looped queryBoxes forever.
// Checks: such kills give a finite ragdoll and a pool; efcGorePool and queryBoxes return at once on a broken (NaN or huge) body.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 320, h: 180, settings: { quality: 'low', map: 'claudov', efcGore: true } });
const guard = setTimeout(() => { console.error('test-loya-ragdoll-nan: page hung (the S50 freeze is back)'); process.exit(1); }, 180000);
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    Settings.efcGore = true; EFC_LGORE.log = [];
    const me = PL.ent, bots = entities.filter((e) => !e.isPlayer && e.alive && e.model).slice(0, 3);
    for (const b of entities) if (!b.isPlayer && !bots.includes(b)) b.off = true;
    // three kills the way the bash, a scripted kill and a void death make them: no lastForce, or one with no lift
    const dir = new V3(0, 0, -1);
    bots[0].lastForce = null; killEnt(bots[0], me, 'test', false, dir);
    bots[1].lastForce = null; killEnt(bots[1], me, 'test', true, dir);
    bots[2].lastForce = { dir: dir.clone(), mag: 1, part: 'body' }; killEnt(bots[2], me, 'test', false, dir);
    const joints = (b) => { const R = b.model.rag; if (!R) return 'no ragdoll'; for (const p of R.p) if (![p.x, p.y, p.z].every((v) => Number.isFinite(v) && Math.abs(v) < 1e4)) return 'bad ' + [p.x, p.y, p.z].join(','); return 'ok'; };
    for (let i = 0; i < 5; i++) { matchTick(1 / 30, false); updateFx(1 / 30); } // the ragdoll starts on the next frames
    const early = bots.map(joints);
    for (let t = 0; t < 6; t += 1 / 30) { matchTick(1 / 30, false); updateFx(1 / 30); }
    const late = bots.map(joints), pools = EFC_LGORE.log.filter((l) => l.k === 'pool').length;
    // a body broken some other way must not hang the pool or the box query
    const t0 = performance.now();
    const bad = bots[0], J = bad.model.J;
    for (const k of [J_PEL, J_CHE]) J[k].set(6e300, 0.5, 6e300);
    efcGorePool(bad, 2);
    for (const k of [J_PEL, J_CHE]) J[k].set(NaN, NaN, NaN);
    efcGorePool(bad, 2);
    const n = queryBoxes(-6e300, -6e300, 6e300, 6e300).length, h = groundHeight(6e300, -6e300, 1, 0);
    return { early, late, pools, ms: performance.now() - t0, n, h: Number.isFinite(h) };
  });
  assert.deepEqual(r.early, ['ok', 'ok', 'ok'], JSON.stringify(r));
  assert.deepEqual(r.late, ['ok', 'ok', 'ok'], JSON.stringify(r));
  // three pools per body; one may be skipped when a body slides off a step or ledge mid-settle (56c: no pool in the air)
  assert.ok(r.pools >= 7 && r.pools <= 9, `three pools per body (one may miss off a ledge), got ${r.pools}`);
  assert.ok(r.ms < 2000 && r.h, JSON.stringify(r));
  assert.deepEqual(errors.filter((e) => !/favicon|AudioContext/.test(e)), []);
  console.log('test-loya-ragdoll-nan: ok', JSON.stringify(r));
} finally {
  clearTimeout(guard);
  await browser.close();
}
