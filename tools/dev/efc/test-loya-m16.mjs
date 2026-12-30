// The M16A1 up close and far away (Vincent, 30 Dec 2026: "a lot of clipping errors and loose polygons"): no imported gun's light level comes apart,
// a fitted magazine never moves the next gun's, the long magazine stays under the bolt, the drum's neck stays inside the well, and nothing
// is see-through. EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-m16.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const r = await page.evaluate(() => {
    const out = { open: {} }, box = (I) => { I.group.updateMatrixWorld(true); return new THREE.Box3().setFromObject(I.mag); };
    // share of edges with a triangle on one side only, points at the same place counted as one
    const open = (g) => {
      const P = g.attributes.position, I = g.index.array, at = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((n) => Math.round(n * 1e5)).join(), n = new Map();
      for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const e = [at(I[t + k]), at(I[t + (k + 1) % 3])].sort().join('|'); n.set(e, (n.get(e) || 0) + 1); }
      return [...n.values()].filter((x) => x === 1).length / n.size;
    };
    for (const id of ['m16', 'ak74m', 'ak15k', 'g3', 'mk14', 'spear', 'rpk']) {
      const lo = buildWorldGun(id).group.children.filter((m) => m.userData.gunLod === 'lo').sort((a, b) => b.geometry.index.count - a.geometry.index.count)[0];
      const raw = Object.values(worldGunGeometry(id).lo).filter(Boolean).sort((a, b) => b.index.count - a.index.count)[0];
      out.open[id] = [open(raw), open(lo.userData.lite[0])];
    }
    const own = box(buildGunModel('m16')), clear = () => box(buildGunModel(weaponDef('m16', ['p34fe4bdb1']).key)), before = clear(), drum = box(buildGunModel(weaponDef('m16', ['p1b607c424']).key));
    out.moved = clear().min.distanceTo(before.min); out.ownMoved = box(buildGunModel('m16')).min.distanceTo(own.min);
    const long = box(buildGunModel(weaponDef('m16', ['rifle_xmag']).key)); out.top = long.max.y - own.max.y; out.longer = own.min.y - long.min.y;
    // the drum's neck, above the well's mouth, against the well's front and back
    const D = buildGunModel(weaponDef('m16', ['p1b607c424']).key), v = new V3(), neck = new THREE.Box3(); D.group.updateMatrixWorld(true);
    D.mag.traverse((o) => { if (o.isMesh) for (let i = 0; i < o.geometry.attributes.position.count; i++) if (v.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.matrixWorld).y > -0.03) neck.expandByPoint(v); });
    out.neck = [neck.min.z, neck.max.z]; out.drum = drum.min.y;
    // straight up the empty well, and down through a vent hole: something is always hit from its front
    const G = buildGunModel('m16'); G.group.updateMatrixWorld(true); const ray = (o, d) => new THREE.Raycaster(new V3(...o), new V3(...d)).intersectObjects(G.group.children.filter((c) => c !== G.mag), true).length;
    out.up = ray([0.004, -0.2, 0.09], [0, 1, 0]); out.down = [-0.235, -0.18, -0.12].map((z) => ray([0.018, 0.3, z], [-0.1, -1, 0].map((n) => n / Math.hypot(0.1, 1))));
    return out;
  });
  console.log(JSON.stringify(r));
  for (const [id, [raw, near]] of Object.entries(r.open)) assert.ok(raw < 0.12 && near < 0.12, id + ' comes apart: ' + raw.toFixed(3) + ', ' + near.toFixed(3));
  assert.ok(r.moved < 1e-6 && r.ownMoved < 1e-6, 'a fitted magazine moves the next one');
  assert.ok(r.top < 1e-6 && r.longer > 0.015, 'the long magazine grows downwards only');
  assert.ok(r.neck[0] > 0.051 && r.neck[1] < 0.129, 'the drum stands out of the well: ' + r.neck);
  assert.ok(r.up > 0 && r.down.every((n) => n > 0), 'one looks through the gun');
  assert.deepEqual(errors, []);
  console.log('m16: OK');
} finally { await browser.close(); }
