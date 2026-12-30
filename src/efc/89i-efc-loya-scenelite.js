/* LoYa: less work per picture for the processor in a big raid (roadmap: smooth frames). About 60 % of its time went into handing objects to the
   graphics card one at a time, and into walking through the scene to find them. The picture is the same; there are fewer things to hand over:
   - Shadows: the map's pieces that span the whole map, all the loot containers, and a far man's gun with its magazine, are each one object in
     the shadow maps. The shadow passes get a flat list of what casts (made once a picture) instead of walking the whole scene up to three times.
   - A soldier is 31 empty points and a body: while the picture is drawn the empty points are left out of the scene (900 of 1,400 objects), and
     their matrices are only computed again when they have moved.
   - Small men and the light guns skip the depth pre-pass: it saves shading behind large surfaces only.
   Uses the shadow passes of 89g. EFC_SCENE.off = true puts the old way back (for comparing). */
const EFC_SCENE = {
  off: false, map: [], crates: null, cratesOld: true, tick: 0, frame: 0,
  fall: 14, casters: [], bag: new THREE.Object3D(), roots: [], kids: [],
};

/* ---------- The shadow passes' list ---------- */
/* Every visible thing that casts, without its place in the scene. One with things of its own under it stays whole (the renderer walks those) */
function efcSceneCasters(o, out) {
  if (!o.visible || o.efcNoCast) return;
  const kids = o.children;
  if (o.castShadow && (o.isMesh || o.isLine || o.isPoints)) { if (!o.userData.efcJoined) out.push(o); if (kids.length) return; }
  for (let i = 0; i < kids.length; i++) if (kids[i].children.length || kids[i].castShadow) efcSceneCasters(kids[i], out);
}
/* A man whose shadow cannot reach the picture does not cast: he is outside the view, and so is the way his shadow falls until EFC_SCENE.fall metres
   under his feet. The near shadow map covers 50 m all round, so in a crowd half of what it drew was behind the player */
const _scF = new THREE.Frustum(), _scM = new THREE.Matrix4();
function efcSceneUnseenShadows() {
  const S = EFC_SCENE, on = !S.noCull && scene.children.length && csm && camera.isPerspectiveCamera, d = on && csm.lightDirection, down = on ? -d.y : 0, len = down > 0.02 ? Math.min(150, S.fall / down) : 150;
  if (on) _scF.setFromProjectionMatrix(_scM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  S.uncast = 0; const turn = Math.max(0.05, EFC_EASE.now.turn || 0); // (while the raid eases off, 89n, a map is kept until the view has turned further: more room, or men turn up without a shadow)
  for (const e of entities) {
    const M = e.model; if (!M || !M.root) continue;
    let out = false;
    if (on && M.P && !KC.active) {
      const p = M.P.pelvis.position, r = 2.2 + turn * p.distanceTo(camera.position); // (a far map can be a picture old: some room for a turn)
      for (const pl of _scF.planes) { const a = pl.distanceToPoint(p); if (a < -r && a + pl.normal.dot(d) * len < -r) { out = true; break; } }
    }
    M.root.efcNoCast = out; if (out) S.uncast++;
  }
}
/* The stand-in scene of one shadow pass. put(mesh, geometry) lends a mesh another geometry until the pass is over (89g) */
function efcSceneShadow(far, put) {
  const S = EFC_SCENE, bag = S.bag, list = bag.children; list.length = 0;
  if (S.casters.at !== S.frame || !S.frame) { S.casters.length = 0; efcSceneUnseenShadows(); efcSceneCasters(scene, S.casters); S.casters.at = S.frame; }
  const whole = new Set();
  for (const e of entities) { const M = e.model; if (M && M.gun && M.root.visible && (far || (M.lod && M.lod.far))) whole.add(M.gun); }
  for (const m of S.casters) {
    const g = m.userData.gunWhole;
    if (g !== undefined && whole.has(m.parent)) { if (!g) continue; put(m, g); } // the magazine is in it
    list.push(m);
  }
  if (MAPL.root && MAPL.root.visible) { for (const G of S.map) list.push(far ? G.far : G.near); if (EFC_SMALL.root === MAPL.root) for (const m of EFC_SMALL.live) list.push(m); } // (89j: small things, cloth)
  if (S.crates) list.push(S.crates);
  return bag;
}
function efcSceneProxy(geo, layers) {
  const S = EFC_SCENE; S.mat = S.mat || new THREE.MeshBasicMaterial();
  const m = new THREE.Mesh(geo, S.mat); m.customDepthMaterial = depthOwn(S.mat); m.castShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.layers.mask = layers;
  return m;
}
/* One geometry (points; with `all` their sides and colours too) from several; at[i] is the place of the i-th, or nothing when its points are in the world already */
function efcSceneMerge(geos, at, all) {
  let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += (g.index || g.attributes.position).count; }
  const P = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
  geos.forEach((g, j) => {
    const p = g.attributes.position, idx = g.index, n = p.count, m = at && at[j].elements;
    if (!m) P.set(p.array, v * 3);
    else for (let i = 0, a = p.array; i < n; i++) { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], o = (v + i) * 3; P[o] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
    if (idx) for (let i = 0, a = idx.array; i < idx.count; i++) I[k++] = a[i] + v; else for (let i = 0; i < n; i++) I[k++] = i + v;
    v += n;
  });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setIndex(new THREE.BufferAttribute(I, 1));
  if (all) {
    const N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), n = new V3(), r = new THREE.Matrix3(); v = 0;
    if (!at) for (const g of geos) { N.set(g.attributes.normal.array, v * 3); C.set(g.attributes.color.array, v * 3); v += g.attributes.position.count; }
    else geos.forEach((g, j) => { const a = g.attributes.normal, c = g.attributes.color; r.getNormalMatrix(at[j]); for (let i = 0; i < a.count; i++, v++) { n.fromBufferAttribute(a, i).applyMatrix3(r).normalize().toArray(N, v * 3); C[v * 3] = c.getX(i); C[v * 3 + 1] = c.getY(i); C[v * 3 + 2] = c.getZ(i); } });
    out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  }
  return out;
}

/* ---------- The map ---------- */
/* Pieces that span the map are in every shadow map whatever their material: joined per layer, and the pieces of one sector with each other.
   Made after their thinned versions (89g), before the engine lets go of the points */
const efcSceneFinalize = finalizeWorld;
finalizeWorld = function () { // eslint-disable-line no-func-assign
  const r = efcSceneFinalize(), S = EFC_SCENE, by = new Map();
  for (const m of WORLD.meshes) {
    const [, mat, cls, ck] = m.name.split(':'), M = m.material;
    // the ground stays apart: a map can take its shadow away later (94e3)
    if (m.userData.efcJoined || cls !== '0' || !m.castShadow || mat === 'ground' || LIVING.has(mat) || m.isInstancedMesh || M.side !== THREE.FrontSide || M.shadowSide !== null || M.alphaTest || M.alphaMap || M.displacementMap || !m.geometry.attributes.position.array) continue;
    const k = m.layers.mask + '|' + (/^-?\d/.test(ck) ? ck : '*'), l = by.get(k); if (l) l.push(m); else by.set(k, [m]);
  }
  for (const l of by.values()) {
    if (l.length < 2) continue;
    const full = efcSceneMerge(l.map((m) => m.geometry)), thin = l.some((m) => m.userData.lite) ? efcSceneMerge(l.map((m) => m.userData.lite || m.geometry)) : full;
    for (const g of new Set([full, thin])) { g.computeBoundingSphere(); g.attributes.position.onUpload(freeArray); g.index.onUpload(freeArray); }
    const G = { of: l, near: efcSceneProxy(full, l[0].layers.mask), far: efcSceneProxy(thin, l[0].layers.mask) };
    G.near.frustumCulled = G.far.frustumCulled = true; S.map.push(G);
    for (const m of l) { m.userData.efcJoined = true; if (m.userData.lite) { m.userData.lite.dispose(); m.userData.lite = null; } }
  }
  return r;
};
/* A group goes with its map. A piece that no longer casts, or is hidden, takes its group apart again (nothing does so today) */
function efcSceneMapCheck() {
  const S = EFC_SCENE;
  for (let i = S.map.length - 1; i >= 0; i--) {
    const G = S.map[i]; if (G.of.every((m) => m.castShadow && m.visible && m.parent === MAPL.root)) continue;
    for (const m of G.of) m.userData.efcJoined = false;
    G.near.geometry.dispose(); G.far.geometry.dispose(); S.map.splice(i, 1);
  }
}

/* ---------- The loot containers ---------- */
/* About forty small boxes that stand still, in two materials (full, emptied): one piece each on screen, one for both in the shadow maps. Joined
   again when one opens, comes or goes. Their own meshes stay where they are, on no layer */
const efcSceneMeshSet = efcWorldMeshSet, efcSceneMeshDel = efcWorldMeshDel;
efcWorldMeshSet = function (c) { EFC_SCENE.cratesOld = true; return efcSceneMeshSet(c); }; // eslint-disable-line no-func-assign
efcWorldMeshDel = function (id) { EFC_SCENE.cratesOld = true; return efcSceneMeshDel(id); }; // eslint-disable-line no-func-assign
/* One container's points, sides and colours where it stands: worked out once for each. Every man who falls leaves a container, and working all forty out
   again was 4 to 17 ms in the picture of his death; now only the new one is, the rest is copied */
function efcSceneCrateAt(m) {
  const w = m.matrixWorld.elements, had = m.userData.efcAt; if (had && had.of === m.geometry && had.at.every((v, i) => v === w[i])) return had.geo;
  const geo = efcSceneMerge([m.geometry], [m.matrixWorld], true); m.userData.efcAt = { of: m.geometry, at: Array.from(w), geo }; return geo; // (never drawn itself: nothing of it is on the graphics card)
}
function efcSceneCratesJoin() {
  const S = EFC_SCENE; if (!S.cratesOld) return;
  S.cratesOld = false; efcSceneCratesApart();
  const l = Array.from(EFC_WM.meshes.values()).filter((m) => m.visible && m.castShadow && !m.matrixAutoUpdate && !m.children.length && m.geometry.attributes.position.array);
  if (l.length < 2) return;
  S.crates = efcSceneProxy(efcSceneMerge(l.map(efcSceneCrateAt)), l[0].layers.mask); S.crates.of = l; S.crates.screen = [];
  for (const mat of new Set(l.map((m) => m.material))) {
    const of = l.filter((m) => m.material === mat), g = efcSceneMerge(of.map(efcSceneCrateAt), null, true); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.layers.mask = of[0].layers.mask; m.name = 'containers'; scene.add(m); S.crates.screen.push(m);
  }
  for (const m of l) { m.userData.efcJoined = true; m.userData.layers = m.layers.mask; m.layers.mask = 0; m.userData.noPrepass = true; } // (markPrepass would put them back on its layer)
}
function efcSceneCratesApart() {
  const S = EFC_SCENE, C = S.crates; if (!C) return;
  for (const m of C.of) { m.userData.efcJoined = false; m.layers.mask = m.userData.layers; m.userData.noPrepass = false; }
  for (const m of C.screen) { scene.remove(m); m.geometry.dispose(); }
  C.geometry.dispose(); S.crates = null;
}

/* ---------- Soldiers: bones ---------- */
/* The bones hang straight from a root that never moves, so a bone's matrix is its own place and turn: computed only when one of them changed */
function efcSceneBones(M, still) {
  const root = M.root, B = M.bones, skin = M.lod && M.lod.lo && M.lod.lo.skeleton;
  if (!B || !skin || root.parent !== scene || root.position.x || root.position.y || root.position.z || root.quaternion.w !== 1 || root.scale.x !== 1) return false;
  if (still && M.efcBoneAt && skin.efcDrawn) { skin.efcSeen = EFC_SCENE.frame; return true; } // not posed since the last picture (89h): nothing on him moved
  skin.efcDrawn = true;
  const c = M.efcBoneAt || (M.efcBoneAt = new Float64Array(B.length * 10)); let moved = false;
  for (let i = 0, k = 0; i < B.length; i++, k += 10) {
    const b = B[i], p = b.position, q = b.quaternion, s = b.scale;
    if (!(c[k] === p.x && c[k + 1] === p.y && c[k + 2] === p.z && c[k + 3] === q.x && c[k + 4] === q.y && c[k + 5] === q.z && c[k + 6] === q.w && c[k + 7] === s.x && c[k + 8] === s.y && c[k + 9] === s.z)) {
      c[k] = p.x; c[k + 1] = p.y; c[k + 2] = p.z; c[k + 3] = q.x; c[k + 4] = q.y; c[k + 5] = q.z; c[k + 6] = q.w; c[k + 7] = s.x; c[k + 8] = s.y; c[k + 9] = s.z;
      b.matrix.compose(p, q, s); b.matrixWorld.copy(b.matrix); b.matrixWorldNeedsUpdate = false; moved = true;
    }
    for (let j = 0; j < b.children.length; j++) b.children[j].updateMatrixWorld(true); // the body, the head
  }
  for (const o of root.children) if (o.children.length && !B.includes(o)) o.updateMatrixWorld();
  if (M.gun && skin.bones.length > B.length) { // the gun is a bone of his shadow (89o)
    const a = M.efcGunAt || (M.efcGunAt = new Float64Array(16)), w = M.gun.matrixWorld.elements; for (let i = 0; i < 16; i++) if (a[i] !== w[i]) { a[i] = w[i]; moved = true; }
  }
  skin.efcSeen = EFC_SCENE.frame; if (moved) skin.efcDone = false; // (his body, light body and head share one skeleton)
  return true;
}
/* three.js keeps a turn twice, as a quaternion and as angles, and works out the angles at every write: nobody reads a bone's angles */
const efcSceneSoldier = makeSoldier;
makeSoldier = function (skin, rel, weaponKey, opts = {}) { // eslint-disable-line no-func-assign
  const M = efcSceneSoldier(skin, rel, weaponKey, opts); for (const b of M.bones) b.quaternion._onChange(() => {}); return M;
};
/* The skin's matrices: only for a man who moved since they were made. Outside renderFrame, or for any other skeleton, as three.js does it */
{
  const P = THREE.Skeleton.prototype, base = P.update;
  P.update = function () {
    const at = EFC_SCENE.frame;
    if (at && this.efcSeen === at && this.efcDone) return;
    base.call(this); this.efcDone = !!at && this.efcSeen === at;
  };
}
const efcSceneRenderFrame = renderFrame;
renderFrame = function (dt) { // eslint-disable-line no-func-assign
  const S = EFC_SCENE, R = S.roots;
  if (S.off) { if (S.crates) { efcSceneCratesApart(); S.cratesOld = true; } return efcSceneRenderFrame(dt); }
  efcSceneMapCheck(); efcSceneCratesJoin(); R.length = 0; S.frame = ++S.tick;
  const one = (M, still) => { if (M && M.root && M.root.matrixWorldAutoUpdate && efcSceneBones(M, still)) { M.root.matrixWorldAutoUpdate = false; R.push(M.root); } };
  for (const e of entities) one(e.model, (e.model && e.model.efcIdle) || (e.alive && e.model && e.model.efcLaid !== EFC_UNSEEN.frame && (e.efcAnimOwed > 0 || e.efcBotOwed > 0) && !e.efcSlid)); // (idle: he is not drawn at all, 89y)
  one(KC.body);
  const composed = composer.render;
  composer.render = function (d) { // the matrices are done: the empty points leave the scene for the passes
    composer.render = composed;
    for (const r of R) { S.kids.push(r, r.children); r.children = r.children.filter((o) => o.children.length || o.type !== 'Object3D'); }
    try { return composed.call(this, d); } finally { for (let i = 0; i < S.kids.length; i += 2) S.kids[i].children = S.kids[i + 1]; S.kids.length = 0; }
  };
  try { return efcSceneRenderFrame(dt); } finally { composer.render = composed; for (const r of R) r.matrixWorldAutoUpdate = true; S.frame = 0; }
};

/* ---------- Small men skip the pre-pass ---------- */
const efcSceneLods = updateSoldierLods;
updateSoldierLods = function () { // eslint-disable-line no-func-assign
  efcSceneLods(); const on = EFC_SCENE.off ? MASK_SCREEN : 1;
  for (const e of entities) {
    const M = e.model; if (!M || !M.gun || !M.lod || !M.lod.lo || !M.root.visible) continue;
    for (const m of M.gun.children) if (m.userData.gunLod === 'lo' && m.layers.mask !== MASK_SHADOW) m.layers.mask = on;
    if (!M.lod.hiOn && M.lod.lo.layers.mask !== MASK_SHADOW) M.lod.lo.layers.mask = M.lod.far ? on : MASK_SCREEN;
  }
};

/* ---------- The riot shield ---------- */
/* Fourteen boxes in four materials: one piece per material */
const efcSceneShieldBase = efcShwBuild;
efcShwBuild = function () { // eslint-disable-line no-func-assign
  const g = efcSceneShieldBase(), by = new Map();
  for (const m of g.children.slice()) { if (!m.isMesh || m.castShadow || m.layers.mask === MASK_SHADOW) continue; m.updateMatrix(); const l = by.get(m.material); if (l) l.push(m); else by.set(m.material, [m]); }
  for (const [mat, l] of by) {
    if (l.length < 2) continue;
    const m = new THREE.Mesh(mergeGunParts(l.map((o) => ({ geo: o.geometry, m: o.matrix }))), mat); m.layers.mask = l[0].layers.mask; m.userData = Object.assign({}, l[0].userData);
    for (const o of l) g.remove(o); g.add(m);
  }
  return g;
};
