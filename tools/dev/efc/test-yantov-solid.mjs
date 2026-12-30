// The four outer districts of Yantov (U31): what the look-over of 30 Dec fixed stays fixed. On each map no loot lies inside something solid and every
// roof spot of the Marksman Warden has something drawn under his boots; then, a map at a time: rooms are lit, walls and roofs have an inside face,
// and loads that are drawn as solid stop a body. node tools/dev/efc/test-yantov-solid.mjs [map ids]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const both = (L) => L.flatMap((q) => [q, q.map((v, i) => (i % 3 === 2 ? -v : v))]);
const MAPS = {
  // faces: [eye, direction]: a drawn face must be met within 6 m (walls and roofs are drawn on one side only)
  lotissement: { name: 'Yantov Suburbs', faces: [[8.5, 1.6, -8.5, 0.38, 0.38, 0.15], [-14.5, 1.6, -26.5, 1.13, 0.38, -0.33]] }, // the garden walls' coping from below
  givre: { name: 'Yantov Central Station',
    // [x, y, z, how light the baked light must be there]: timber yard, train shed, goods hall, under the warehouse loft
    light: [[14, 1.5, 0, 0.1], [21, 1.5, 3, 0.1], [-15.6, 1.5, 6, 0.1], [-23, 1.5, 0, 0.1], [-18.2, 4.6, 6.2, 0.1], [-6, 1.5, 17, 0.1], [14.5, 1.5, 28, 0.1], [14.5, 1.5, -28, 0.1]],
    faces: [[15.5, 4.4, 24.5, 0.71, 1.07, -1.5], [15.5, 4.4, -28.5, 0.73, 0.98, -3.5]], // the warehouse's gables from the loft
    solid: both([[-12.85, 0.16, 29.4], [15.52, 0, 28], [15.52, 0, 24.5]]) },
  tephra: { name: 'Quarry', faces: both([[-21, 3.9, 58, 0, 0, 1], [22, 3.9, 58, 0, 0, 1]]), free: both([[23.75, 0, 22.45], [26.65, 0, 22.45]]) },
  sable: { name: 'Outskirts', solid: both([[30.5, 0, 37.45]]) },
};
const only = process.argv.slice(2);
async function check(id) {
  const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 320, h: 180, settings: { map: id } });
  try {
    const r = await page.evaluate(async ([id, T]) => {
      THREE.BufferAttribute.prototype.onUpload = function () { return this; }; // keep the drawn triangles readable
      window.requestAnimationFrame = () => 0; await mapEnsure(id); scene.updateMatrixWorld(true);
      const out = {}, p = new V3(), drawn = []; MAPL.root.traverseVisible((o) => { if (o.isMesh && o.geometry?.attributes.position?.array?.length && !o.material.transparent) drawn.push(o); });
      const ray = (o, d, far) => { const c = new THREE.Raycaster(new V3(...o), new V3(...d).normalize(), 0, far); return drawn.some((m) => { try { return c.intersectObject(m, false).length > 0; } catch { return false; } }); }; // front faces only, as they are drawn
      const lit = (x, y, z) => { const c = new THREE.Color(); lampAt(x, y, z, c); return +Math.max(c.r, c.g, c.b).toFixed(3); };
      const push = (x, y, z) => { p.set(x, y, z); collideCircle(p, 0.3, 1.2); return Math.hypot(p.x - x, p.z - z); };
      out.loot = MAP_DEFS[id].efc.containers.filter((c) => { const y = groundHeight(c.x, c.z, (c.y ?? gy0(c.x, c.z)) + 0.3); return COL.some((b) => !b.ray && c.x > b.x0 + 0.05 && c.x < b.x1 - 0.05 && c.z > b.z0 + 0.05 && c.z < b.z1 - 0.05 && b.y0 < y + 0.3 && b.y1 > y + 0.1); }).map((c) => [c.kind, c.x, c.z]);
      const spots = efcMkRoofs().flatMap((f) => f.perches); out.spots = spots.length; out.inAir = spots.filter((s) => !ray([s.x, s.y + 0.6, s.z], [0, -1, 0], 1.1)).map((s) => [s.x, +s.y.toFixed(2), s.z]);
      out.dark = (T.light || []).filter(([x, y, z, min]) => lit(x, y, z) < min);
      out.light = (T.light || []).map((q) => lit(q[0], q[1], q[2]));
      out.open = (T.faces || []).filter((f) => !ray(f.slice(0, 3), f.slice(3), 6));
      out.walkIn = (T.solid || []).filter((q) => push(...q) < 0.05); out.stops = (T.free || []).filter((q) => push(q[0], q[1], q[2]) > 0.32);
      return out;
    }, [id, MAPS[id]]);
    console.log(id, JSON.stringify(r)); const n = MAPS[id].name;
    assert.deepEqual(r.loot, [], `${n}: loot inside something solid`); assert.deepEqual(r.inAir, [], `${n}: the Marksman Warden would stand in the air`);
    assert.deepEqual(r.dark, [], `${n}: rooms without light`); assert.deepEqual(r.open, [], `${n}: walls that are only drawn from outside`);
    assert.deepEqual(r.walkIn, [], `${n}: drawn as solid, but a body walks in`); assert.deepEqual(r.stops, [], `${n}: stopped by air beside a round tank`); assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
const ids = Object.keys(MAPS).filter((m) => !only.length || only.includes(m));
for (let i = 0; i < ids.length; i += 2) await Promise.all(ids.slice(i, i + 2).map(check));
console.log('Yantov, outer districts: loot free, roof spots drawn, rooms lit, loads solid');
