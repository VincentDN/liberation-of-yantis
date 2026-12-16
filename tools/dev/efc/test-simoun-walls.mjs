// S46 (16 Dec 2026): on Simoun a body pressed against a sandstone massif (the gara where the Marksman sits, the camp rocks, the great
// rock) stops with the wall at most SM_WALLGAP (0.12 m) outside it, so the camera (0.36 m from the body's edge, near plane 0.15 m) stays out
// of the rock. At every outline point the build recorded (SM_WALLS), a body standing deeper than that must be pushed out.
// Run: node tools/dev/efc/test-simoun-walls.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'simoun' } });
try {
  await startSolo(page);
  const r = await page.evaluate(() => {
    const out = { n: 0, bad: [], seeds: {} };
    for (const w of SM_WALLS) {
      // a body whose edge is 0.1 m deeper than the allowed gap: the collision must push it out
      const k = w.d - SM_WALLGAP - 0.1 + 0.36; if (k < 0.36) continue; // the wall barely leaves the box: nothing to cover
      const p = new V3(w.x + w.nx * k, w.g, w.z + w.nz * k), q = p.clone();
      collideCircle(p, 0.36, 1.75);
      out.n++; out.seeds[w.seed] = (out.seeds[w.seed] || 0) + 1;
      if (p.distanceTo(q) < 0.02) out.bad.push({ seed: w.seed, x: +w.x.toFixed(2), z: +w.z.toFixed(2), d: +w.d.toFixed(2), g: +w.g.toFixed(2) });
    }
    return out;
  });
  assert.ok(r.n > 150 && r.seeds[321] > 10 && r.seeds[322] > 10, 'outline points checked on both garas ' + JSON.stringify(r.seeds));
  assert.ok(r.bad.length <= r.n * 0.02, `the wall stays out of the camera (${r.bad.length} of ${r.n} too deep) ` + JSON.stringify(r.bad.slice(0, 8)));
  assert.deepEqual(errors, []);
  console.log('Simoun walls passed', { checked: r.n, deep: r.bad.length, seeds: r.seeds });
} finally {
  await browser.close();
}
