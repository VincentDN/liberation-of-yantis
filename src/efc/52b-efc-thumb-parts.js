/* A picture of its own for every gun part (U18): the part is taken off a gun that wears it, so the picture is the very model the player gets. Parts
   that sit on their own objects come from efcRailParts (18h); parts a gun's own file changes in place (an M4's stock) are what the gun with the part has
   and the bare gun has not, triangle by triangle; a part that only takes something away (a sawn-off stock) is the end of the gun it leaves.
   Until the gun's own file is there the plain stand-in of 52-efc-thumb-props.js is drawn, and taken again when it arrives (glbguns:ready, 52). */
const EFC_TH_PART = { from: {}, end: 0.16 }; // from: item id -> the gun its picture was taken on; end: metres of gun shown for a part that only cuts

/* The gun a part's picture is taken on: the first on the range that takes it */
function efcThumbPartGun(def) {
  return EFC_TH_PART.from[def.id] ??= EFC_LOYA_MOD_GUNS.find((g) => WEAPONS[g] && efcCall('weaponmods:fit', { id: 'w_' + g, n: 1 }, def.id)) || '';
}
/* Every triangle of a gun in the gun's own frame: f(key, mesh, [9 numbers], [9 normals]) */
function efcThumbPartTris(group, f) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
  group.traverseVisible((m) => {
    if (!m.isMesh || Array.isArray(m.material)) return;
    const g = m.geometry, P = g.attributes.position, Q = g.attributes.normal, I = g.index; if (!P || !Q) return;
    M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M);
    for (let i = 0, n = I ? I.count : P.count; i + 2 < n; i += 3) {
      const p = [], q = []; let key = '';
      for (let k = 0; k < 3; k++) {
        const j = I ? I.getX(i + k) : i + k;
        v.fromBufferAttribute(P, j).applyMatrix4(M); p.push(v.x, v.y, v.z); key += Math.round(v.x * 4000) + ',' + Math.round(v.y * 4000) + ',' + Math.round(v.z * 4000) + ';';
        v.fromBufferAttribute(Q, j).applyMatrix3(N).normalize(); q.push(v.x, v.y, v.z);
      }
      f(key, m, p, q);
    }
  });
}
/* Meshes of loose triangles, one per material */
function efcThumbPartMeshes(out, tris) {
  const by = new Map();
  for (const [m, p, q] of tris) { let b = by.get(m.material); if (!b) by.set(m.material, b = { p: [], q: [], c: !!m.material.vertexColors }); b.p.push(...p); b.q.push(...q); }
  for (const [mat, b] of by) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.q, 3));
    let m = efcThumbGunMat(mat); if (b.c) { m = m.clone(); m.vertexColors = false; }
    out.add(new THREE.Mesh(g, m));
  }
}
function efcThumbPartModel(def) {
  const wkey = efcThumbPartGun(def), key = ATT[def.part.key], item = { id: 'w_' + wkey, n: 1 };
  if (!wkey || (typeof efcLazyGunHit === 'function' && !EFC_LAZY.ready && efcLazyGunHit(wkey))) return null;
  const on = efcCall('weaponmods:definition', { ...item, mods: { parts: [def.id] } }); if (!on) return null;
  const info = buildGunModel(on.key), out = new THREE.Group();
  const L = wkey === 'ak47' && key.slot === 'handguard' ? [] : (efcRailParts(info, key.slot) || []).filter(Boolean); // the AK's barrels are more than the handguard on them
  info.group.updateMatrixWorld(true);
  const inv = info.group.matrixWorld.clone().invert();
  for (const o of L) o.traverseVisible((m) => {
    if (!m.isMesh) return;
    const c = new THREE.Mesh(m.geometry.clone(), Array.isArray(m.material) ? m.material.map(efcThumbGunMat) : efcThumbGunMat(m.material));
    c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(inv, m.matrixWorld); out.add(c);
  });
  if (!out.children.length) {
    const have = new Set(), fresh = [], all = [];
    efcThumbPartTris(buildGunModel(wkey).group, (k) => have.add(k));
    efcThumbPartTris(info.group, (k, m, p, q) => { const t = [m, p, q]; all.push(t); if (!have.has(k)) fresh.push(t); });
    let tris = fresh;
    if (fresh.length < 12) { // it only takes something away: the end of the gun on that side (the muzzle is at -z)
      const back = key.slot === 'stock' || key.slot === 'grip', zs = all.map((t) => t[1][2]), e = zs.reduce((a, z) => back ? Math.max(a, z) : Math.min(a, z), back ? -1e9 : 1e9);
      tris = all.filter((t) => Math.abs(t[1][2] - e) < EFC_TH_PART.end);
    }
    efcThumbPartMeshes(out, tris);
  }
  if (!out.children.length) return null;
  out.rotation.y = -Math.PI / 2; // its length across the picture, like the guns
  const g = new THREE.Group(); g.add(out); return g;
}
