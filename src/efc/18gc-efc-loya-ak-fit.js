/* The AKMS put together properly (Vincent, 30 Dec 2026: "the base AK cleaned up with proper attachments and modding that work in any
   combination"). The Zenitco's receiver is made for a folding stock: its silver latch, button and hinge pin are pieces of their own here
   (slot 'hinge'), fitted only with the PT-1; behind a wooden stock a closed end takes their place. Screws, pins and the rear sight are
   black like the receiver, only the bolt carrier and the springs stay steel. An underbarrel part on a wooden handguard hangs from a
   short rail screwed to the wood, so the barrel you picked is the barrel you see. */
const EFC_LOYA_AK_FIT = {
  steel: 0x46484b, black: 0x1b1b1b,
  hinge: 0.226, // gun metres: steel pieces wholly behind this belong to the folding stock
  carrier: [[0.079, 0.0927], [0.0792, 0.0938]], // height of the bolt carrier's spring and of the piston, the pieces that stay steel
  end: { x: [-0.0222, 0.0134], y: [0.0248, 0.0692], z: [0.231, 0.2562] }, // the closed rear end behind the wood
  front: { x: [-0.0212, 0.0124], y: [0.037, 0.0705], z: [-0.0125, -0.004] }, // closes the slit between receiver and wooden handguard
  cut: 0.302, // where the sawn-off stock ends
  railY: 0.0342, // underside of the railed handguard's lower rail
  belly: { ak_heavy: 0.0329, wood: 0.0359 }, // underside of the wooden handguards over the short rail
  rail: { z: [-0.166, -0.066], h: 0.0062 },
};
const efcLoyaAkRailed = (A) => EFC_LOYA_AK_ZEN[A.handguard] === 'handguard';
/* How much lower than on the railed handguard an underbarrel part hangs */
function efcLoyaAkUnderDrop(A) {
  const F = EFC_LOYA_AK_FIT;
  return efcLoyaAkRailed(A) || !EFC_LOYA_AK.parts ? 0 : F.railY - ((F.belly[A.handguard] || F.belly.wood) - F.rail.h);
}
/* A point of the model (which is tipped a third of a degree to level its sights) in the gun's frame */
const efcLoyaAkTilted = (p) => efcPartisanTiltPoint(efcPartisanTilt(EFC_LOYA_AK.model), p);

/* The steel mesh of the receiver in three: moving steel, screws and pins, folding stock hinge (called once per decode, 18's efcPartisanGeometry) */
function efcLoyaAkRefine(meshes) {
  const at = meshes.findIndex((m) => m.slot === 'receiver' && m.material.color.r > 0.1); if (at < 0) return;
  const geo = meshes[at].geometry, F = EFC_LOYA_AK_FIT, p = geo.attributes.position, I = geo.index.array, root = efcLoyaAkPieces(geo), box = new Map(), lists = [[], [], []];
  for (let i = 0; i < p.count; i++) {
    const r = root[i], b = box.get(r) || [9, -9, 9]; box.set(r, b);
    b[0] = Math.min(b[0], p.getY(i)); b[1] = Math.max(b[1], p.getY(i)); b[2] = Math.min(b[2], p.getZ(i));
  }
  for (let t = 0; t < I.length; t += 3) {
    const [y0, y1, z0] = box.get(root[I[t]]);
    lists[z0 > F.hinge ? 2 : F.carrier.some(([a, b]) => y0 > a - 0.001 && y1 < b + 0.001) ? 0 : 1].push(I[t], I[t + 1], I[t + 2]);
  }
  const made = lists.map((list, k) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', p); g.setIndex(list);
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.efcExtLow = efcPartisanLowGeometry;
    return { slot: k === 2 ? 'hinge' : 'receiver', geometry: g, material: efcPartisanMaterial(k === 0 ? F.steel : F.black) };
  }).filter((m) => m.geometry.index.count);
  meshes[at] = made[0]; meshes.push(...made.slice(1)); // the others keep their place in the list
}
/* For each vertex, the piece it belongs to: corners at one place count as one, whatever their normal */
function efcLoyaAkPieces(geo) {
  const p = geo.attributes.position, ix = geo.index, seen = new Map(), up = Array.from({ length: p.count }, (_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join();
    if (seen.has(k)) up[i] = seen.get(k); else seen.set(k, i);
  }
  for (let t = 0, n = ix ? ix.count : p.count; t < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => root(ix ? ix.getX(t + k) : t + k));
    up[b] = a; up[root(c)] = a;
  }
  return up.map((_, i) => root(i));
}

/* A mesh sawn off at z (gun metres): what is behind goes, and the cut is closed */
function efcLoyaAkSaw(geo, z) {
  const p = geo.attributes.position, ix = geo.index, out = [], edges = [], v = [0, 1, 2].map(() => new V3());
  for (let t = 0, n = ix ? ix.count : p.count; t < n; t += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(p, ix ? ix.getX(t + k) : t + k));
    const poly = [], cut = [];
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3];
      if (a.z <= z) poly.push(a.clone());
      if ((a.z <= z) !== (b.z <= z)) { const q = a.clone().lerp(b, (z - a.z) / (b.z - a.z)); q.z = z; poly.push(q); cut.push(q); }
    }
    for (let k = 1; k + 1 < poly.length; k++) out.push(poly[0], poly[k], poly[k + 1]);
    if (cut.length === 2) edges.push(cut);
  }
  const mid = new V3(); for (const e of edges) mid.add(e[0]).add(e[1]); mid.multiplyScalar(0.5 / Math.max(1, edges.length));
  for (const [a, b] of edges) out.push(mid, ...((a.x - mid.x) * (b.y - mid.y) - (a.y - mid.y) * (b.x - mid.x) > 0 ? [a, b] : [b, a]));
  const g = new THREE.BufferGeometry().setFromPoints(out);
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

/* The steel cap over the front of a wooden lower handguard, cut to its outline (the wood there is an open shell) */
function efcLoyaAkGuardCap(pieces) {
  const pts = [], top = EFC_LOYA_AK.wood.split - 0.004; let front = 0;
  for (const { geo } of pieces) front = Math.min(front, geo.boundingBox ? geo.boundingBox.min.z : (geo.computeBoundingBox(), geo.boundingBox.min.z));
  for (const { geo } of pieces) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < front + 0.012 && p.getY(i) < top) pts.push([p.getX(i), p.getY(i)]); }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 1e-7) h.pop(); h.push(q); } return h.slice(0, -1); };
  const hull = half(pts).concat(half(pts.slice().reverse())), mid = hull.reduce((m, q) => [m[0] + q[0] / hull.length, m[1] + q[1] / hull.length], [0, 0]);
  const shape = new THREE.Shape(hull.map(([x, y]) => new THREE.Vector2(mid[0] + (x - mid[0]) * 1.04, mid[1] + (y - mid[1]) * 1.04)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.0085, bevelEnabled: false });
  geo.translate(0, 0, front - 0.0012); geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { geo, mat: efcPartisanMaterial(EFC_LOYA_AK_FIT.black), metal: true };
}

/* A block that closes the receiver: 'end' behind (for a stock that does not fold), 'front' behind a wooden handguard */
function efcLoyaAkBlock(body, which, mat) {
  const { x, y, z } = EFC_LOYA_AK_FIT[which];
  efcAkFacetPart(body, new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]), mat, (x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
}
/* The short rail under a wooden handguard */
function efcLoyaAkWoodRail(body, A, mat) {
  const { belly, rail: R } = EFC_LOYA_AK_FIT, x = EFC_LOYA_AK.zen.x, top = belly[A.handguard] || belly.wood, low = top - R.h, len = R.z[1] - R.z[0], z = (R.z[0] + R.z[1]) / 2;
  efcAkFacetPart(body, new THREE.BoxGeometry(0.0155, R.h + 0.004, len), mat, x, low + 0.0024 + (R.h + 0.0016) / 2, z);
  efcAkFacetPart(body, new THREE.BoxGeometry(0.0212, 0.003, len - 0.002), mat, x, low + 0.0036, z);
  for (let k = R.z[0] + 0.005; k < R.z[1] - 0.003; k += 0.01) efcAkFacetPart(body, new THREE.BoxGeometry(0.0212, 0.0024, 0.0054), mat, x, low + 0.0012, k);
}
