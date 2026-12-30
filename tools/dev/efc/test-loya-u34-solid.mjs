// Claudov and Simoun (U34): what the look-over of 30 Dec fixed stays fixed. Both: the Marksman Warden's roof spots have something drawn under
// his boots. Claudov: every start stands in the doorway, still hidden, and looks along open ground with room to walk; loads drawn as solid stop a
// body; the housing block has no slot between its floors; the boats' wheelhouses are whole. Simoun: feet stand on the drawn sand, the start
// shacks and the ruined corners included, and no light is lost at the foot of the rocks. node tools/dev/efc/test-loya-u34-solid.mjs [map ids]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const only = process.argv.slice(2);
async function check(id) {
  const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 320, h: 180, settings: { map: id } });
  try {
    const r = await page.evaluate(async (id) => {
      THREE.BufferAttribute.prototype.onUpload = function () { return this; }; window.freeArray = () => {}; // keep the drawn triangles readable
      window.requestAnimationFrame = () => 0; await mapEnsure(id); scene.updateMatrixWorld(true);
      const out = {}, drawn = []; MAPL.root.traverseVisible((o) => { if (o.isMesh && o.geometry?.attributes.position?.array?.length && !o.material.transparent) drawn.push(o); });
      const hit = (o, d, far) => { const c = new THREE.Raycaster(new V3(...o), new V3(...d).normalize(), 0, far); let t = null; for (const m of drawn) { try { for (const h of c.intersectObject(m, false)) if (t === null || h.distance < t) t = h.distance; } catch { /* a mesh without readable triangles */ } } return t; };
      const spots = efcMkRoofs().flatMap((f) => f.perches); out.spots = spots.length;
      out.inAir = spots.filter((s) => hit([s.x, s.y + 0.6, s.z], [0, -1, 0], 1.1) === null).map((s) => [s.x, +s.y.toFixed(2), s.z]);
      if (id === 'simoun') {
        out.black = [[46.4, 2.9, 27.5], [44, 2.9, 30.9], [-57, 2.9, 28.4], [-57, 2.9, -28.4]].filter((q) => lightAt(...q)[0] < 0.12); // just inside the rocks' drawn walls
        out.off = [];
        for (const [cx, cz] of [...EFC_SM_INSERTS, ...EFC_SM_COVER.flatMap(([x, z]) => [[x, z], [x, -z]])]) for (let a = 0; a < 8; a++) {
          const x = cx + Math.cos(a * 0.785) * 4.2, z = cz + Math.sin(a * 0.785) * 4.2, y = gy0(x, z);
          if (queryBoxes(x - 0.2, z - 0.2, x + 0.2, z + 0.2).some((b) => b.y1 > y + 0.3 && b.y0 < y + 1.2 && b.x0 < x + 0.2 && b.x1 > x - 0.2 && b.z0 < z + 0.2 && b.z1 > z - 0.2)) continue; // a rock or a jeep, not sand
          const t = hit([x, y + 1.2, z], [0, -1, 0], 5); // 1.2 m up: under any roof
          if (t === null || t > 1.35 || t < 0.2) out.off.push([+x.toFixed(1), +z.toFixed(1), t === null ? null : +(1.2 - t).toFixed(2)]);
        }
      } else {
        const p = new V3(), md = efcCall('map:data'), push = (x, y, z) => { p.set(x, y, z); collideCircle(p, 0.3, 1.2); return Math.hypot(p.x - x, p.z - z); };
        out.starts = md.inserts.map((s) => { const h = rayWorld(s.x, 1.6, s.z, Math.sin(s.yaw), 0, Math.cos(s.yaw), 60, 2); return { x: s.x, z: s.z, sees: +(h ? h.t : 60).toFixed(1), why: efcInsertWhy({ x: s.x, z: s.z, y: 0 }, md) }; });
        out.walkIn = [[18.2, 0, -23.5], [-51.1, 0, -57.4], [-13, 0, -70.2]].filter((q) => push(...q) < 0.05);
        out.slot = [[60.5, 3.09, 35], [54, 3.09, 55], [45, 3.09, 47], [75, 3.09, 47]].filter(([x, y, z]) => hit([x, y, z], [x < 50 ? 1 : x > 70 ? -1 : 0, 0, z < 40 ? 1 : z > 50 ? -1 : 0], 5.5) === null);
        out.house = hit([CLV.coast - 3.4 + 6, CLV.wl + 1.9 + 1.5, 53.5], [-1, 0, 0], 6); // the pilot boat's wheelhouse from the quay
      }
      return out;
    }, id);
    console.log(id, JSON.stringify(r));
    assert.ok(r.spots > 0); assert.deepEqual(r.inAir, [], `${id}: the Marksman Warden would stand in the air`);
    if (id === 'simoun') assert.deepEqual(r.off, [], 'Simoun: feet off the drawn sand'), assert.deepEqual(r.black, [], 'Simoun: black patches at the foot of the rocks');
    else {
      for (const s of r.starts) { assert.ok(s.sees > 6, `Claudov: a start looks at a wall: ${JSON.stringify(s)}`); assert.equal(s.why, null, `Claudov: a start is not hidden: ${JSON.stringify(s)}`); }
      assert.deepEqual(r.walkIn, [], 'Claudov: drawn as solid, but a body walks in'); assert.deepEqual(r.slot, [], 'Claudov: a slot between the floors of the housing block');
      assert.ok(r.house !== null, 'Claudov: the pilot boat has no wheelhouse');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
await Promise.all(['claudov', 'simoun'].filter((m) => !only.length || only.includes(m)).map(check));
console.log('Claudov and Simoun: starts look out, loads solid, sand under the feet');
