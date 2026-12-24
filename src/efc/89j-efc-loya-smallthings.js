/* LoYa: the map's small loose things (chairs, tyres, bins, cartons...) and its cloth, handed to the graphics card in a few pieces (roadmap: smooth
   frames). The engine draws them kind by kind and material by material: fifty pieces of a handful of things each on the Suburbs, and again in
   each shadow map. Here one shared set of points holds them all, in their places: one piece per material on screen, one per layer for the shadows.
   - A thing that is hit still moves: its own points are written again on the pictures where it moved, and only those.
   - A kind that is in the hundreds (fruit, fish) stays as it was: it is one piece already, and its points would weigh more than they save.
   - Leaves and open cloth among the props (cut-outs, two-sided) stay as they were.
   - Cloth keeps its own piece on screen (each is out of sight on its own); its shadows are one piece.
   EFC_SCENE.off = true shows the props the old way again (for comparing). */
const EFC_SMALL = { root: null, max: 6000, geo: null, screen: [], live: [], parts: [], of: new Map(), dirty: new Set(), on: true };

/* Asks for the graphics card's copy of points a to b (not b) again, with what is already waiting */
function efcSmallTouch(at, a, b) {
  const r = at.updateRange; a *= at.itemSize; b *= at.itemSize;
  if (r.count !== -1) { b = Math.max(b, r.offset + r.count); a = Math.min(a, r.offset); }
  r.offset = a; r.count = b - a; at.needsUpdate = true;
}
function efcSmallOpen(M) { return M.side === THREE.FrontSide && M.shadowSide === null && !M.alphaTest && !M.alphaMap && !M.displacementMap && !M.transparent; }
function efcSmallIndex(list) { let hi = 0; for (const i of list) if (i > hi) hi = i; return new THREE.BufferAttribute(hi > 65535 ? new Uint32Array(list) : new Uint16Array(list), 1); }
/* A piece made of the shared points and its own list of triangles */
function efcSmallPiece(attrs, list, names) {
  const g = new THREE.BufferGeometry(); for (const k of names) g.setAttribute(k, attrs[k]);
  g.setIndex(efcSmallIndex(list)); return g;
}
function efcSmallShadow(attrs, list, layers) {
  const g = efcSmallPiece(attrs, list, ['position']), m = efcSceneProxy(g, layers); m.name = 'small shadow';
  if (list.of) efcCellsBodies(g, list);
  EFC_SMALL.live.push(m);
}

/* ---------- Props ---------- */
function efcSmallProps() {
  const S = EFC_SMALL, groups = []; let nv = 0;
  for (const V of PHYS.variants.values()) for (const G of V.groups.values()) {
    if (G.lazy) continue;
    const parts = G.meshes.filter((m) => efcSmallOpen(m.material) && m.count && !m.userData.efcJoined);
    if (!parts.length || parts.reduce((a, m) => a + (m.geometry.index.count / 3) * m.count, 0) > S.max) continue;
    const E = { G, parts, at: nv, n: parts.reduce((a, m) => a + m.geometry.attributes.position.count, 0) };
    nv += E.n * G.bodies.length; groups.push(E);
  }
  if (groups.length < 2) return;
  const A = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), color: new Float32Array(nv * 3), aoc: new Float32Array(nv) };
  const screen = new Map(), shade = new Map(), into = (M, k, v) => { let l = M.get(k); if (!l) M.set(k, l = Object.assign([], v, { of: [], from: [] })); return l; },
    of = (l, b) => { if (l.of[l.of.length - 1] !== b) { l.of.push(b); l.from.push(l.length); } }; // whose triangles start where (89u: only what is in view)
  for (const E of groups) {
    for (let b = 0, v = E.at; b < E.G.bodies.length; b++) for (const m of E.parts) {
      const g = m.geometry.attributes, n = g.position.count, c = m.instanceColor.array, I = m.geometry.index.array, key = m.name.split(':').pop();
      A.uv.set(g.uv.array, v * 2); A.aoc.set(g.aoc.array, v);
      for (let i = 0; i < n * 3; i++) A.color[v * 3 + i] = g.color.array[i] * c[b * 3 + (i % 3)];
      const l = into(screen, [key, m.receiveShadow, !!m.userData.noAO, m.layers.mask].join('|'), { mat: MAT[key], like: m }); of(l, E.G.bodies[b]); for (const i of I) l.push(i + v);
      if (m.castShadow) { const s = into(shade, m.layers.mask); of(s, E.G.bodies[b]); for (const i of I) s.push(i + v); }
      v += n;
    }
    for (const m of E.parts) { m.visible = false; m.userData.efcJoined = true; }
    S.of.set(E.G, E);
  }
  S.geo = {}; for (const k in A) S.geo[k] = new THREE.BufferAttribute(A[k], k === 'uv' ? 2 : k === 'aoc' ? 1 : 3);
  S.geo.position.setUsage(THREE.DynamicDrawUsage); S.geo.normal.setUsage(THREE.DynamicDrawUsage); S.parts = groups;
  for (const E of groups) for (const b of E.G.bodies) efcSmallWrite(E, b);
  for (const l of screen.values()) {
    const m = new THREE.Mesh(efcSmallPiece(S.geo, l, Object.keys(A)), l.mat); m.name = 'small things'; efcCellsBodies(m.geometry, l); m.frustumCulled = false; m.matrixAutoUpdate = false;
    m.receiveShadow = l.like.receiveShadow; m.layers.mask = l.like.layers.mask; m.userData.noPrepass = true; if (l.like.userData.noAO) m.userData.noAO = true;
    MAPL.root.add(m); S.screen.push(m);
  }
  for (const [layers, l] of shade) efcSmallShadow(S.geo, l, layers);
}
/* The points of one thing, from its place in the engine's own list */
function efcSmallWrite(E, b) {
  const S = EFC_SMALL, P = S.geo.position.array, N = S.geo.normal.array, m = E.G.attr.array, o = b.vi * 16, k = 1 / (Math.hypot(m[o], m[o + 1], m[o + 2]) || 1);
  let v = (E.at + E.n * b.vi) * 3;
  for (const part of E.parts) {
    const p = part.geometry.attributes.position.array, q = part.geometry.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3, v += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2], a = q[i] * k, c = q[i + 1] * k, d = q[i + 2] * k;
      for (let j = 0; j < 3; j++) { P[v + j] = m[o + j] * x + m[o + 4 + j] * y + m[o + 8 + j] * z + m[o + 12 + j]; N[v + j] = m[o + j] * a + m[o + 4 + j] * c + m[o + 8 + j] * d; }
    }
  }
}
const efcSmallPropWrite = propWrite;
propWrite = function (b) { efcSmallPropWrite(b); if (EFC_SMALL.of.has(b.G)) EFC_SMALL.dirty.add(b); }; // eslint-disable-line no-func-assign
function efcSmallMoved() {
  const S = EFC_SMALL; if (!S.dirty.size) return;
  for (const b of S.dirty) {
    const E = S.of.get(b.G); if (!E) continue;
    efcSmallWrite(E, b); const a = E.at + E.n * b.vi; efcSmallTouch(S.geo.position, a, a + E.n); efcSmallTouch(S.geo.normal, a, a + E.n);
  }
  S.dirty.clear();
}

/* ---------- Cloth ---------- */
/* Every cloth's points in one shared set, each cloth writing to its own stretch of it; its piece on screen keeps its own triangles */
function efcSmallCloth() {
  const by = new Map(); let nv = 0;
  for (const T of TOILES) {
    const m = T.mesh; if (T.efcAt !== undefined || !efcSmallOpen(m.material) || !m.castShadow || !m.visible || m.parent !== MAPL.root) continue;
    T.efcAt = nv; nv += T.pos.length / 3; const l = by.get(m.layers.mask); if (l) l.push(T); else by.set(m.layers.mask, [T]);
  }
  const all = [...by.values()].flat(); if (!all.length) return;
  const names = ['position', 'normal', 'uv', 'color', 'aoc'], A = {};
  for (const k of names) { const n = all[0].mesh.geometry.attributes[k].itemSize; A[k] = new THREE.BufferAttribute(new Float32Array(nv * n), n); }
  A.position.setUsage(THREE.DynamicDrawUsage); A.normal.setUsage(THREE.DynamicDrawUsage);
  for (const T of all) {
    const g = T.mesh.geometry, list = Array.from(g.index.array, (i) => i + T.efcAt), end = T.efcAt + T.pos.length / 3;
    for (const k of names) { A[k].array.set(g.attributes[k].array, T.efcAt * A[k].itemSize); g.setAttribute(k, A[k]); }
    g.setIndex(efcSmallIndex(list)); T.efcList = list; T.efcEnd = end;
    T.pos = A.position.array.subarray(T.efcAt * 3, end * 3); T.nor = A.normal.array.subarray(T.efcAt * 3, end * 3); T.mesh.userData.efcJoined = true;
  }
  for (const [layers, l] of by) { efcSmallShadow(A, l.flatMap((T) => T.efcList), layers); for (const T of l) T.efcList = null; }
}
const efcSmallToile = toileWrite;
toileWrite = function (T) { // eslint-disable-line no-func-assign
  efcSmallToile(T); if (T.efcAt === undefined) return;
  const g = T.mesh.geometry.attributes; efcSmallTouch(g.position, T.efcAt, T.efcEnd); efcSmallTouch(g.normal, T.efcAt, T.efcEnd);
};

/* ---------- When ---------- */
/* Made while the map is built, once everything stands and before its programs are compiled */
const efcSmallShade = shadeMaterials;
shadeMaterials = function () { // eslint-disable-line no-func-assign
  const S = EFC_SMALL;
  if (MAPL.root && S.root !== MAPL.root) { efcSmallClear(); S.root = MAPL.root; efcSmallProps(); efcSmallCloth(); }
  return efcSmallShade();
};
function efcSmallClear() {
  const S = EFC_SMALL; for (const m of S.live) m.geometry.dispose();
  S.root = S.geo = null; S.screen.length = S.live.length = 0; S.parts = []; S.of.clear(); S.dirty.clear(); S.on = true;
}
/* Before each picture: what moved; the old way when asked; nothing left of a map that is gone */
function efcSmallFrame() {
  const S = EFC_SMALL; if (!S.root) return;
  if (S.root !== MAPL.root) { efcSmallClear(); return; }
  efcSmallMoved(); const on = !EFC_SCENE.off; if (on === S.on) return;
  S.on = on; for (const m of S.screen) m.visible = on;
  for (const E of S.parts) for (const m of E.parts) m.visible = !on;
}
const efcSmallRender = renderFrame;
renderFrame = function (dt) { efcSmallFrame(); return efcSmallRender(dt); }; // eslint-disable-line no-func-assign
