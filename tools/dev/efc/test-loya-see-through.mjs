// Nobody sees or shoots through what looks solid, nor is stopped by nothing (U22): on each map, looks from posts and places all over it, the game's ray
// against what is drawn (tools/dev/loya/sight-truth.mjs). Before the repairs 5 to 10 looks in 1000 were wrong. Also: cloth and dark panes stop a look
// both ways and let a shot through, a car's roof stops both, its windows neither.
// node tools/dev/efc/test-loya-see-through.mjs [map ...]     N=looks a map (12000)
import { openGame } from './harness.mjs';
import { sightTruth } from '../loya/sight-truth.mjs';
const maps = process.argv.length > 2 ? process.argv.slice(2) : ['tephra', 'roadblock', 'embruns', 'claudov'], N = +(process.env.N || 12000); let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok   ' : 'FAIL ') + t); if (!ok) bad++; };
const LIMIT = { through: 4, air: 2.5 }; // in 1000 looks: thin poles, twigs and the corners of round things are left
for (const map of maps) {
  const { browser, page, errors } = await openGame({ settings: { map }, noMap: true });
  const r = await sightTruth(page, map, N), t = (r.through / r.looks) * 1000, a = (r.air / r.looks) * 1000;
  say(t <= LIMIT.through, `${map}: ${t.toFixed(2)} in 1000 looks pass through something drawn; most: ${r.throughPlaces.slice(0, 2).map((p) => `${p.n} x ${p.what} at ${p.at}`).join('; ')}`);
  say(a <= LIMIT.air, `${map}: ${a.toFixed(2)} in 1000 looks stop at nothing; most: ${r.airPlaces.slice(0, 2).map((p) => `${p.n} x ${p.what}`).join('; ')}`);
  const q = await page.evaluate(() => {
    const V = EFC_VEIL, a = new V3(), b = new V3(); smokeBlocks(a.set(0, 1, 0), b.set(3, 1, 0)); let n = 0, both = 0, shots = 0;
    for (let i = 0; i < V.T.length; i += 9) {
      const T = V.T, e1 = [T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2]], e2 = [T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]], c = [0, 1, 2].map((k) => (T[i + k] + T[i + 3 + k] + T[i + 6 + k]) / 3), m = new V3(...e1).cross(new V3(...e2)).normalize().multiplyScalar(0.4);
      a.set(c[0] - m.x, c[1] - m.y, c[2] - m.z); b.set(c[0] + m.x, c[1] + m.y, c[2] + m.z); n++; if (efcVeilBlocks(a, b) && efcVeilBlocks(b, a)) both++; if (lineClear(a, b)) shots++;
    }
    // a car of our own, far from everything, two boxes: body and glazed cabin
    colShape(0, 60, 0, 0, [[-0.9, 0.9, 0, 0.9, -2, 2], [-0.8, 0.8, 0.9, 1.5, -1.2, 1, 'vitre']]); const own = COL.splice(COL.length - 3), hit = (y0, y1) => own.some((c) => !c.noRay && [0.1, 0.3, 0.5, 0.7, 0.9].some((t) => { const x = -3 + 6 * t, y = 60 + y0 + (y1 - y0) * t; return x > c.x0 - 0.7 && x < c.x1 + 0.7 && y > c.y0 && y < c.y1; }));
    return { n, both, shots, window: hit(1.15, 1.15), roof: own.some((c) => c.ray && c.y1 > 61.49) };
  });
  say(q.both === q.n && q.shots >= q.n * 0.95, `${map}: ${q.n} pieces of cloth and dark glass, all stop a look both ways, ${q.shots} let a shot through`);
  say(!q.window && q.roof, `${map}: a car's windows let looks through, its roof does not`);
  if (errors.length) { console.log(errors.slice(0, 3)); bad++; }
  await browser.close();
}
console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
