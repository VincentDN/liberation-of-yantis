// What stands on Fort Orion and in the village is solid (U33): the bunks, the market stalls, the concrete barriers. The gate of the fort is open.
// Usage: python3 build.py; node tools/dev/efc/test-loya-u33-solid.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180, settings: { map: 'outpost', mode: 'raid' } });
const out = await page.evaluate(async () => {
  GPUX.halt = true; const R = {};
  // how high a man stands there above the bare ground: on top of the thing when it is solid
  const top = (x, z) => { const y = gy0(x, z); return +(groundHeight(x, z, y + 2.2) - y).toFixed(2); };
  await mapEnsure('outpost');
  R.bunks = [[-19.4, 17.1], [-16.2, 17.1], [-13, 17.1], [-9.8, 17.1], [-19.4, 6.9], [-9.2, 6.9]].map(([x, z]) => top(x, z));
  R.gate = [-2, 0, 2].map((x) => !!WORLD_AT(x, 1, -22.3));
  await mapEnsure('village');
  R.stalls = [[-6.4, -4.4], [-2.6, -4.7], [1, -4.3]].map(([x, z]) => top(x, z));
  R.barriers = [[-42, 0.2], [-46, 3.9], [46, 3.8], [50, 0.2]].map(([x, z]) => top(x, z));
  return R;
  function WORLD_AT(x, y, z) { return COL.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y > c.y0 && y < c.y1); }
});
console.log(JSON.stringify(out));
for (const h of out.bunks) assert.ok(h > 1.6, 'a bunk is solid: ' + out.bunks);
for (const h of out.stalls) assert.ok(h > 0.8, 'a stall is solid: ' + out.stalls);
for (const h of out.barriers) assert.ok(h > 0.7, 'a barrier is solid: ' + out.barriers);
assert.deepEqual(out.gate, [false, false, false], 'the gate is open');
assert.deepEqual(errors, []); await browser.close(); console.log('test-loya-u33-solid ok');
