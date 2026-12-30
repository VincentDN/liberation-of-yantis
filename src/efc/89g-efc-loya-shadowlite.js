/* LoYa: what soldiers and their guns cost to draw in a big fight (roadmap: smooth frames). In the heaviest raids two thirds of all the
   drawing was the sun's or moon's shadow, three maps of it, and imported guns had no light version: a man 70 m away carried up to 19,000
   triangles in four pieces, drawn once on screen and up to three times in the shadows.
   - Guns: the light level (men small on screen: lodPx, 01-core.js) is thinned to half a pixel at the size where it takes over, and again
     once the man is under EFC_LITE.farPx tall. Its shadow is one thinned piece, plus the magazine, which the hands move by themselves.
   - Bodies: only the shadow maps draw a thinned body, in the same two steps; the screen keeps the engine's own.
   - The map: its heavy pieces are thinned for the two far shadow maps only.
   - Rigid things of many pieces (riot shield, gunship wreck): one shadow piece, efcShadowJoin(group).
   Thinning joins the points that share a small cube, a side of the surface (guns) and a bone (bodies), and drops what falls flat. */
const EFC_LITE = {
  farPx: 55, // height of a man on screen, in pixels, under which the second step serves
  gun: [0.008, [0.013, 0.028]], gunShadow: [0.014, 0.03], body: [0.028, 0.055], // metres: near, far ([across, along the barrel]: a barrel is thinner than a cube of the far step and would vanish)
  map: 0.05, mapMin: 1500, // the map's pieces in the two far shadow maps
  small: 300, guns: new WeakMap(), shadows: new WeakMap(), whole: new WeakMap(), bodies: new WeakMap(),
};

/* geo thinned to `cell` metres. by: 'side' gives surfaces that face different ways normals of
   their own (their points still move together: apart, every edge of the gun opened and its triangles came loose), 'bone' keeps bones apart. geo itself when it is
   small already, or its points are only on the graphics card any more */
function efcThin(geo, cell, by, least = EFC_LITE.small) {
  const P = geo && geo.attributes.position, I = geo && geo.index;
  if (!P || !P.array || !P.array.length || (I && !I.array.length)) return geo;
  const nI = I ? I.count : P.count; if (nI / 3 <= least || P.count > 2097151) return geo;
  const N = geo.attributes.normal, long = cell[1] || cell, wide = cell[0] || cell, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, ids = new Map(), to = new Uint32Array(P.count), cube = [], sum = [], first = [], whole = by === 'side' ? new Map() : null;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), c = ((Math.round(x / wide) + 16384) * 32768 + Math.round(y / wide) + 16384) * 32768 + Math.round(z / long) + 16384; // (with the part, just what a number holds: 16384 cells each way, 1.3 km on a map)
    let part = 0;
    if (by === 'side' && N) { const a = N.getX(i), b = N.getY(i), d = N.getZ(i), A = Math.abs(a), B = Math.abs(b), D = Math.abs(d); part = A >= B && A >= D ? (a > 0 ? 1 : 2) : B >= D ? (b > 0 ? 3 : 4) : d > 0 ? 5 : 6; }
    if (by === 'bone' && SI) { let w = -1; for (let k = 0; k < SI.itemSize; k++) { const v = SW.array[i * SW.itemSize + k]; if (v > w) { w = v; part = SI.array[i * SI.itemSize + k]; } } }
    const key = c * 256 + part; let id = ids.get(key);
    if (id === undefined) { id = sum.length; ids.set(key, id); sum.push([0, 0, 0, 0, 0, 0, 0]); cube.push(c); first.push(i); }
    const s = sum[id]; s[0] += x; s[1] += y; s[2] += z; s[6]++; if (N) { s[3] += N.getX(i); s[4] += N.getY(i); s[5] += N.getZ(i); }
    to[i] = id;
    if (whole) { let w = whole.get(c); if (!w) whole.set(c, (w = [0, 0, 0, 0])); w[0] += x; w[1] += y; w[2] += z; w[3]++; }
  }
  const idx = [], seen = new Set();
  for (let i = 0; i < nI; i += 3) {
    const a = to[I ? I.array[i] : i], b = to[I ? I.array[i + 1] : i + 1], c = to[I ? I.array[i + 2] : i + 2];
    if (cube[a] === cube[b] || cube[b] === cube[c] || cube[a] === cube[c]) continue;
    if (sum.length > 131071) { idx.push(a, b, c); continue; } // (too many points to number a triangle in one figure: a double one is harmless)
    const M = 131072, k = a < b && a < c ? (a * M + b) * M + c : b < c ? (b * M + c) * M + a : (c * M + a) * M + b; if (seen.has(k)) continue; seen.add(k); // the same triangle once
    idx.push(a, b, c);
  }
  const n = sum.length, out = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
  sum.forEach((s, i) => { const w = whole && whole.get(cube[i]), n = w ? w[3] : s[6]; for (let k = 0; k < 3; k++) pos[i * 3 + k] = (w || s)[k] / n; });
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (N) { const nor = new Float32Array(n * 3); sum.forEach((s, i) => { const l = Math.hypot(s[3], s[4], s[5]) || 1; nor[i * 3] = s[3] / l; nor[i * 3 + 1] = s[4] / l; nor[i * 3 + 2] = s[5] / l; }); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); }
  for (const [name, A] of [['skinIndex', SI], ['skinWeight', SW]]) if (A) {
    const S = A.itemSize, a = new A.array.constructor(n * S); first.forEach((f, i) => { for (let k = 0; k < S; k++) a[i * S + k] = A.array[f * S + k]; });
    out.setAttribute(name, new THREE.BufferAttribute(a, S, A.normalized));
  }
  out.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  geo.boundingSphere || geo.computeBoundingSphere(); out.boundingSphere = geo.boundingSphere.clone();
  return out;
}

/* The thinned versions of `geo` (make() builds them once), freed with it */
function efcLiteOf(map, geo, make) {
  let g = map.get(geo);
  if (!g) { g = make(); map.set(geo, g); geo.addEventListener('dispose', () => { for (const x of map.get(geo) || []) if (x !== geo) x.dispose(); map.delete(geo); }); }
  return g;
}

/* ---------- Guns ---------- */
/* [near, far] of a light piece; of the shadow of a set of pieces, kept under the first one's geometry */
function efcGunLite(geo) {
  return efcLiteOf(EFC_LITE.guns, geo, () => EFC_LITE.gun.map((c) => efcThin(geo, c, 'side')));
}
function efcGunLiteShadow(meshes) {
  return efcLiteOf(EFC_LITE.shadows, meshes[0].geometry, () => { const all = mergeGunParts(meshes.map((m) => ({ geo: m.geometry, m: m.matrix }))); return EFC_LITE.gunShadow.map((c) => efcThin(all, c, null, 100)); });
}
function efcGunLiteWhole(meshes) {
  return efcLiteOf(EFC_LITE.whole, meshes[0].geometry, () => [efcThin(mergeGunParts(meshes.map((m) => ({ geo: m.geometry, m: m.matrix }))), EFC_LITE.gunShadow[1], null)])[0];
}
const efcLiteGunBase = buildWorldGun;
buildWorldGun = function (key) { // eslint-disable-line no-func-assign
  const G = efcLiteGunBase(key), lo = G.group.children.filter((m) => m.isMesh && m.userData.gunLod === 'lo'), mag = G.magParts || (G.magParts = []);
  if (!lo.length || lo.some((m) => !m.geometry.attributes.position.array.length)) return G;
  for (const part of [lo.filter((m) => !mag.includes(m)), lo.filter((m) => mag.includes(m))]) {
    if (!part.length) continue;
    const two = efcGunLiteShadow(part), sh = new THREE.Mesh(two[0], WORLD_GUN_MATS.dark);
    sh.castShadow = true; sh.userData.noPrepass = true; sh.userData.gunLod = 'sh'; sh.userData.lite = two; sh.layers.mask = MASK_SHADOW; sh.name = 'gun shadow';
    // far away the magazine is in the first piece (89i): null = left out then
    const first = !G.group.children.some((m) => m.userData.gunWhole); sh.userData.gunWhole = first ? efcGunLiteWhole(lo) : null;
    G.group.add(sh); if (mag.includes(part[0])) mag.push(sh);
  }
  for (const m of lo) { m.userData.lite = efcGunLite(m.geometry); m.geometry = m.userData.lite[0]; m.castShadow = false; }
  return G;
};
/* Thinned on the loading screen with the rest of the gun, not when a man picks it up */
const efcLitePrebuild = gunPrebuild;
gunPrebuild = function (def) { // eslint-disable-line no-func-assign
  efcLitePrebuild(def); const lo = Object.values(worldGunGeometry(def.key).lo).find(Boolean); if (lo && !EFC_LITE.guns.has(lo)) buildWorldGun(def.key);
};
/* The step each man is at, chosen with his level of detail */
const efcLiteLods = updateSoldierLods;
updateSoldierLods = function () { // eslint-disable-line no-func-assign
  efcLiteLods();
  const k = 1.8 * VIEW.h / (2 * Math.tan(camera.fov * Math.PI / 360));
  for (const e of entities) {
    const S = e.model; if (!S || !S.gun || !S.lod || !S.root.visible) continue;
    const px = k / (camera.position.distanceTo(S.P.pelvis.position) + 0.01), far = +(S.lod.far ? px < EFC_LITE.farPx * 1.15 : px < EFC_LITE.farPx);
    if (S.lod.far === far && S.lod.farGun === S.gun) continue;
    S.lod.far = far; S.lod.farGun = S.gun;
    for (const m of S.gun.children) if (m.userData.lite) m.geometry = m.userData.lite[far];
  }
};

/* ---------- The map: a thinned version for the two far shadow maps ---------- */
/* Their texels are several centimetres wide. Made here, before the engine lets go of the points (freeArray, 02a-kit.js) */
const efcLiteFinalize = finalizeWorld;
finalizeWorld = function () { // eslint-disable-line no-func-assign
  const r = efcLiteFinalize();
  for (const m of WORLD.meshes) {
    const g = m.geometry, M = m.material;
    if (!m.castShadow || m.userData.lite || m.isInstancedMesh || M.alphaTest || M.alphaMap || LIVING.has(m.name.split(':')[1]) || m.customDepthMaterial) continue;
    const n = (g.index || g.attributes.position).count / 3; if (n < EFC_LITE.mapMin) continue;
    const t = efcThin(g, EFC_LITE.map, null); if (t.index.count / 3 > n * 0.75) { t.dispose(); continue; }
    t.deleteAttribute('normal'); m.userData.lite = t; g.addEventListener('dispose', () => t.dispose());
    t.attributes.position.onUpload(freeArray); t.index.onUpload(freeArray);
  }
  return r;
};

/* ---------- Bodies and map: swapped while the shadow maps are drawn ---------- */
function efcBodyShadowGeo(geo, far) {
  return efcLiteOf(EFC_LITE.bodies, geo, () => EFC_LITE.body.map((c) => efcThin(geo, c, 'bone')))[far ? 1 : 0];
}
{
  const sm = renderer.shadowMap, render = sm.render, was = [], put = (m, g) => { was.push(m, m.geometry); m.geometry = g; };
  const back = () => { for (let i = was.length - 2; i >= 0; i -= 2) was[i].geometry = was[i + 1]; was.length = 0; };
  const body = (S, far) => { const m = S && S.lod && S.lod.lo; if (m && m.castShadow && S.root.visible) put(m, efcBodyShadowGeo(m.geometry, far || S.lod.far)); };
  const pass = (self, lights, sc, cam, far) => {
    for (const e of entities) body(e.model, far);
    if (KC.body) body(KC.body, far);
    if (far) for (const m of WORLD.meshes) if (m.userData.lite) put(m, m.userData.lite);
    try { render.call(self, lights, EFC_SCENE.off ? sc : efcSceneShadow(far, put), cam); } finally { back(); }
  };
  sm.render = function (lights, sc, cam) {
    const due = sc === scene && csm && sm.enabled ? lights.filter((l) => l.shadow.needsUpdate || l.shadow.autoUpdate) : [];
    if (!due.length || EFC_LITE.off) return render.call(this, lights, sc, cam);
    // the near map (the first cascade) with the fine versions, the two far ones with the coarse
    const near = due.filter((l) => l === csm.lights[0] || !csm.lights.includes(l)), far = due.filter((l) => !near.includes(l));
    const asked = sm.needsUpdate; if (!sm.autoUpdate && !asked) return undefined; // the maps are drawn once a picture (renderFrame)
    if (near.length) pass(this, near, sc, cam, false);
    // small objects stay out of the farthest map (at Low, of both far ones): 01-core sees to it only when it is given the near and far maps together
    const bare = far.filter((l) => RQ.q.lean || l === SHADOW_FAR.light), some = far.filter((l) => !bare.includes(l));
    if (some.length) { sm.needsUpdate = asked; pass(this, some, sc, cam, true); } // the pass before has taken the request
    if (bare.length) { const mask = cam.layers.mask; sm.needsUpdate = asked; cam.layers.disable(LAYER_NEAR); try { pass(this, bare, sc, cam, true); } finally { cam.layers.mask = mask; } }
    return undefined;
  };
}

/* ---------- Rigid things of many pieces ---------- */
/* One shadow piece for the group; its own pieces stop casting. Pieces whose points are only on the graphics card any more stay as they are */
function efcShadowJoin(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), parts = [];
  group.traverse((o) => { if (o.isMesh && o.castShadow && !o.isSkinnedMesh && !o.isInstancedMesh && o.geometry.attributes.normal && o.geometry.attributes.position.array.length && (!o.geometry.index || o.geometry.index.array.length)) parts.push(o); });
  if (parts.length < 2) return null;
  const sh = new THREE.Mesh(mergeGunParts(parts.map((o) => ({ geo: o.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }))), parts[0].material);
  for (const o of parts) o.castShadow = false;
  sh.castShadow = true; sh.userData.noPrepass = true; sh.layers.mask = MASK_SHADOW; sh.name = 'joined shadow'; group.add(sh);
  return sh;
}
const efcLiteShieldBase = efcShwBuild;
efcShwBuild = function () { const g = efcLiteShieldBase(); efcShadowJoin(g); return g; }; // eslint-disable-line no-func-assign
const efcLiteWreckBase = efcGunshipWreck;
efcGunshipWreck = function (spot) { const w = efcLiteWreckBase(spot); if (w && w.group) efcShadowJoin(w.group); return w; }; // eslint-disable-line no-func-assign
