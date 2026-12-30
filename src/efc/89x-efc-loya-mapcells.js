/* LoYa: only the part of the map that can reach the picture is drawn (roadmap: 60 pictures a second everywhere). The map was one piece per
   material, or a piece per material and per 32 m square where a material is heavy: many draws, and most pieces were drawn whole when one
   corner of them was in view. The picture is the same; what is handed over is less:
   - Every material is one piece again (finalizeWorld, 02a-kit.js, asks efcCellsWhole), whose triangles are sorted by square of the map (EFC_CELLS.size
     metres; far scenery by direction). A draw takes only the squares in view, in one go (WEBGL_multi_draw, or one call per run without it).
     A piece with nothing in view is not handed over at all.
   - Shadow maps: a square also stays out when its shadow cannot reach the picture: it is outside the view and so is the way its shadow falls. A far shadow
     map can be a picture or two old, so the view is taken a little wider by the turn and the step 01-core, 89m and 89n allow before they draw it again.
   - The depth pre-pass takes the large opaque surfaces as one piece: it writes depth only, the material does not matter.
   Faces of one material that lie on each other keep their order (efcCellsTies).
   Loose gravel and debris (class 3) keep their own squares and still end at their distance (updateMapDetail).
   EFC_CELLS.off = true draws every square and the pre-pass piece by piece (for comparing); split = true, set before a map loads, builds it the old way. */
const EFC_CELLS = { slot: 0, looks: 0,
  off: false, split: false, dry: 0, size: 10, rays: 24, least: 200, gap: 384, thick: 0.15, // least: triangles under which a piece stays whole; gap: points out of view worth drawing rather than starting a new run
  grid: null, views: [], pre: [], loose: [], P: { n: 0, count: new Int32Array(512), at: new Int32Array(512) }, geos: new WeakMap(),
  sun: { F: new THREE.Frustum(), key: new Float64Array(32), n: 0 },
};

/* ---------- The pieces ---------- */
/* Asked by finalizeWorld for each material and class: one piece for all of it? Glass and the like keep the old pieces: they are drawn in order of distance */
function efcCellsWhole(b) { const M = MAT[b.mat]; return !EFC_CELLS.split && !!M && !M.transparent && b.cls !== 2; }

function efcCellsGrid() {
  const B = MAP, s = EFC_CELLS.size, x0 = B.x0 - 20, z0 = B.z0 - 20, nx = Math.ceil((B.x1 - B.x0 + 40) / s), nz = Math.ceil((B.z1 - B.z0 + 40) / s), n = nx * nz + 2 * EFC_CELLS.rays + 1; // the last one: what is too large for a square, always drawn
  const box = new Float32Array(n * 6); for (let i = 0; i < n; i++) { box.fill(1e9, i * 6, i * 6 + 3); box.fill(-1e9, i * 6 + 3, i * 6 + 6); }
  return { x0, z0, nx, nz, n, s, box, cx: (B.x0 + B.x1) / 2, cz: (B.z0 + B.z1) / 2, far: Math.max(B.x1 - B.x0, B.z1 - B.z0) / 2 + 90, low: 0 };
}
/* Two faces of one material that look the same way, one over the other and hardly apart (the stripes on an aeroplane's tail, stones laid through each other):
   the picture's depth has 16 bits, steps of 20 cm at 44 m, so there they are equally far and the one drawn last is the one seen. They must keep their order,
   so they go into the same square. EFC_CELLS.thick: how far apart (metres). id: the square of each triangle, X: the box of each (6 numbers) */
function efcCellsTies(P, I, id, X) {
  const nt = id.length, size = 1 << Math.max(10, Math.ceil(Math.log2(nt * 2))), head = new Int32Array(size).fill(-1), next = [], who = [], hash = [], up = new Int32Array(nt), step = 3, wide = 48, thick = EFC_CELLS.thick;
  for (let t = 0; t < nt; t++) up[t] = t;
  const root = (t) => { while (up[t] !== t) t = up[t] = up[up[t]]; return t; };
  const mix = (h, v) => Math.imul(h ^ v, 0x9e3779b1) ^ (h >>> 15);
  let ux = 0, uy = 0, any = false; // the two axes the plane is looked at along
  // do two triangles, seen along their plane's axis, cover each other by more than a millimetre?
  const apart = (s, t) => {
    for (let e = 0; e < 3; e++) {
      const a = I[s * 3 + e] * 3, b = I[s * 3 + (e + 1) % 3] * 3; let nx = P[b + uy] - P[a + uy], ny = P[a + ux] - P[b + ux]; const l = Math.sqrt(nx * nx + ny * ny); if (l < 1e-6) continue; nx /= l; ny /= l;
      let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
      for (let k = 0; k < 3; k++) { const i = I[s * 3 + k] * 3, j = I[t * 3 + k] * 3, v = nx * P[i + ux] + ny * P[i + uy], w = nx * P[j + ux] + ny * P[j + uy]; if (v < s0) s0 = v; if (v > s1) s1 = v; if (w < t0) t0 = w; if (w > t1) t1 = w; }
      if (s1 - t0 < 1e-3 || t1 - s0 < 1e-3) return true;
    }
    return false;
  };
  const look = (h, t) => {
    for (let i = head[h & (size - 1)]; i >= 0; i = next[i]) {
      if (hash[i] !== h) continue; const s = who[i], a = s * 6, b = t * 6; if (s === t || X[a] > X[b + 3] || X[a + 3] < X[b] || X[a + 1] > X[b + 4] || X[a + 4] < X[b + 1] || X[a + 2] > X[b + 5] || X[a + 5] < X[b + 2]) continue;
      const r = root(s), q = root(t); if (r === q || apart(s, t) || apart(t, s)) continue; if (r < q) up[q] = r; else up[r] = q; if (id[s] !== id[t]) any = true;
    }
  };
  const put = (h, t) => { const k = h & (size - 1); next.push(head[k]); who.push(t); hash.push(h); head[k] = who.length - 1; };
  // each triangle's plane, and the planes that have triangles in more than one square: the others are in order already
  const H = new Int32Array(nt * 2), axis = new Uint8Array(nt), one = new Int32Array(size).fill(-1), mark = (h, q) => { const k = h & (size - 1); if (one[k] === -1) one[k] = q; else if (one[k] !== q) one[k] = -2; };
  for (let t = 0; t < nt; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-8) { axis[t] = 9; continue; } nx /= l; ny /= l; nz /= l;
    const A = Math.abs(nx), B = Math.abs(ny), D = Math.abs(nz); axis[t] = A >= B && A >= D ? 0 : B >= D ? 1 : 2;
    const n = mix(mix(Math.round(nx * 50) + 7, Math.round(ny * 50)), Math.round(nz * 50)), d = (nx * P[a] + ny * P[a + 1] + nz * P[a + 2]) / thick, d0 = Math.floor(d); H[t * 2] = mix(n, d0); H[t * 2 + 1] = mix(n, d - d0 < 0.5 ? d0 - 1 : d0 + 1);
    mark(H[t * 2], id[t]); mark(H[t * 2 + 1], id[t]);
  }
  for (let pass = 0; pass < 2; pass++) for (let t = 0; t < nt; t++) { // the wide ones first: they are looked for by their plane alone
    const h0 = H[t * 2], h1 = H[t * 2 + 1]; if (axis[t] === 9 || (one[h0 & (size - 1)] !== -2 && one[h1 & (size - 1)] !== -2)) continue;
    const o = t * 6, x0 = Math.floor(X[o] / step), y0 = Math.floor(X[o + 1] / step), z0 = Math.floor(X[o + 2] / step), x1 = Math.floor(X[o + 3] / step), y1 = Math.floor(X[o + 4] / step), z1 = Math.floor(X[o + 5] / step);
    const big = (x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > wide; if (big !== !pass) continue;
    ux = axis[t] ? 0 : 1; uy = axis[t] === 2 ? 1 : 2;
    look(h0, t); look(h1, t); if (big) { put(h0, t); continue; }
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const k = mix(mix(x, y), z), g = mix(h0, k); look(g, t); look(mix(h1, k), t); put(g, t); }
  }
  if (!any) return;
  const best = new Map(); // each set goes where its largest triangle is
  const wideOf = (t) => { const o = t * 6; return Math.max(X[o + 3] - X[o], X[o + 4] - X[o + 1], X[o + 5] - X[o + 2]); };
  for (let t = 0; t < nt; t++) { const r = root(t); if (r !== t && wideOf(t) > wideOf(best.has(r) ? best.get(r) : r)) best.set(r, t); else if (r !== t && !best.has(r)) best.set(r, r); }
  const to = id.slice(); for (let t = 0; t < nt; t++) { const r = root(t); if (best.has(r)) to[t] = id[best.get(r)]; } id.set(to);
}
/* Sorts the triangles of geo by square and keeps where each square's run starts. pad: how far its shader moves points up and down; seen: it is drawn on screen */
function efcCellsSort(geo, pad = 0, seen = false) {
  const G = EFC_CELLS.grid, P = geo.attributes.position.array, I = geo.index && geo.index.array; if (!I || !P || EFC_CELLS.geos.has(geo)) return;
  const nt = I.length / 3; if (nt < EFC_CELLS.least) return;
  const id = new Uint16Array(nt), X = new Float32Array(nt * 6), num = new Uint32Array(G.n + 1), R = EFC_CELLS.rays, B = G.box, inside = G.nx * G.nz;
  for (let t = 0, o = 0; t < nt; t++, o += 6) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    for (let k = 0; k < 3; k++) { X[o + k] = Math.min(P[a + k], P[b + k], P[c + k]); X[o + 3 + k] = Math.max(P[a + k], P[b + k], P[c + k]); }
    const x = (X[o] + X[o + 3]) / 2, z = (X[o + 2] + X[o + 5]) / 2, i = Math.floor((x - G.x0) / G.s), k = Math.floor((z - G.z0) / G.s), wide = Math.max(X[o + 3] - X[o], X[o + 5] - X[o + 2]);
    if (i >= 0 && k >= 0 && i < G.nx && k < G.nz) id[t] = wide > G.s * 1.6 ? G.n - 1 : k * G.nx + i;
    else { const d = hyp(x - G.cx, z - G.cz); id[t] = wide > d ? G.n - 1 : inside + (d > G.far ? R : 0) + Math.min(R - 1, Math.floor((Math.atan2(z - G.cz, x - G.cx) / TAU + 0.5) * R)); }
  }
  if (seen) efcCellsTies(P, I, id, X);
  for (let t = 0, i = 0; t < nt; t++, i += 6) {
    const o = id[t] * 6; num[id[t] + 1]++;
    for (let k = 0; k < 3; k++) { const p = k === 1 ? pad : 0; if (X[i + k] - p < B[o + k]) B[o + k] = X[i + k] - p; if (X[i + 3 + k] + p > B[o + 3 + k]) B[o + 3 + k] = X[i + 3 + k] + p; }
  }
  const cell = [], from = []; for (let q = 0; q < G.n; q++) { if (num[q + 1]) { cell.push(q); from.push(num[q] * 3); } num[q + 1] += num[q]; }
  from.push(nt * 3);
  const out = new I.constructor(I.length), at = num.slice(0, G.n);
  for (let t = 0; t < nt; t++) { const o = at[id[t]]++ * 3; out[o] = I[t * 3]; out[o + 1] = I[t * 3 + 1]; out[o + 2] = I[t * 3 + 2]; }
  I.set(out); EFC_CELLS.geos.set(geo, { cell: Uint16Array.from(cell), from: Uint32Array.from(from), show: null, bytes: I.BYTES_PER_ELEMENT });
}
/* Class 3: the squares it was built in, each with its own ball and its own end of sight. updateMapDetail finds them in WORLD.scatter like the meshes they replace */
function efcCellsScatter(mesh, parts) {
  const P = mesh.geometry.attributes.position.array, from = [], show = []; let o = 0;
  for (const p of parts) {
    const pos = new THREE.BufferAttribute(P.subarray(p.v * 3, (p.v + p.nv) * 3), 3), box = new THREE.Box3().setFromBufferAttribute(pos), g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.computeBoundingSphere();
    const c = box.getCenter(new V3());
    show.push({ geometry: { boundingSphere: g.boundingSphere }, visible: true, x: c.x, y: c.y, z: c.z, hx: box.max.x - c.x, hy: box.max.y - c.y, hz: box.max.z - c.z }); from.push(o); o += p.ni;
  }
  from.push(o); EFC_CELLS.geos.set(mesh.geometry, { cell: null, from: Uint32Array.from(from), show, bytes: mesh.geometry.index.array.BYTES_PER_ELEMENT });
  const i = WORLD.scatter.indexOf(mesh); WORLD.scatter.splice(i, 1, ...show);
}
const efcCellsFinalize0 = finalizeWorld;
finalizeWorld = function () { // eslint-disable-line no-func-assign
  const E = EFC_CELLS, r = efcCellsFinalize0(); E.views.length = 0; E.pre.length = 0; E.grid = null; E.later = null; if (E.split) return r;
  if (efcKitSlow()) E.later = efcCellsSteps(); else for (const s of efcCellsSteps()) void s; // (behind the kit screen the loading takes them one at a time: 09a, 99zzb)
  return r;
};
function* efcCellsSteps() {
  const E = EFC_CELLS;
  const G = E.grid = efcCellsGrid(), geos = new Set(), seen = new Set();
  for (const m of WORLD.meshes) {
    if (m.userData.efcParts) { efcCellsScatter(m, m.userData.efcParts); m.userData.efcParts = null; continue; }
    if (m.material.transparent || m.isInstancedMesh) continue;
    geos.add(m.geometry); seen.add(m.geometry); if (m.userData.lite) geos.add(m.userData.lite);
  }
  for (const J of EFC_SCENE.map) { geos.add(J.near.geometry); geos.add(J.far.geometry); }
  for (const g of geos) { yield; efcCellsSort(g, 0, seen.has(g)); }
  yield;
  for (let i = 0; i < G.nx * G.nz; i++) if (G.box[i * 6 + 1] < G.low) G.low = G.box[i * 6 + 1];
  const W = WATER.mesh; if (W && W.parent === MAPL.root && W.matrixWorld.equals(new THREE.Matrix4())) efcCellsSort(W.geometry, 2); // the sea: a fine sheet all round the map
  if (!NO_PREPASS) {
    for (const J of EFC_SCENE.map) if (J.of.every((m) => prepassEligible(m))) efcCellsPreAdd(J.of, J.near.geometry, MAPL.root, J);
    for (const f of WATER.floats) { // a boat: six or seven materials
      const of = f.g.children.filter((m) => prepassEligible(m) && !m.layers.isEnabled(LAYER_SHADOW) && m.material.side === THREE.FrontSide); if (of.length < 2) continue;
      const g = efcSceneMerge(of.map((m) => m.geometry)); g.computeBoundingSphere(); efcCellsPreAdd(of, g, f.g, null);
    }
  }
}
function efcCellsPreAdd(of, geo, parent, J) {
  const m = new THREE.Mesh(geo, prePass.mat); m.name = 'map depth'; m.matrixAutoUpdate = false; m.userData.noPrepass = m.userData.noAO = true; m.layers.set(LAYER_PREPASS); parent.add(m);
  EFC_CELLS.pre.push({ of, m, J, on: null });
}
/* The pre-pass: the joined piece, or its parts one by one when the group was taken apart (89i) or for comparing */
function efcCellsPre() {
  for (const p of EFC_CELLS.pre) {
    const on = !EFC_CELLS.off && !EFC_SCENE.off && (!p.J || EFC_SCENE.map.includes(p.J)); if (on === p.on) continue;
    p.on = on; p.m.visible = on;
    for (const m of p.of) { m.userData.noPrepass = on; if (on) m.layers.disable(LAYER_PREPASS); else m.layers.enable(LAYER_PREPASS); }
  }
}

/* ---------- What is in view ---------- */
/* A test: six planes, and how far outside one of them a thing may still be (pad metres, and turn more for each metre away). With a direction it is about
   shadows: a thing is out only if the way its shadow falls, down to the lowest ground, is outside too */
function efcCellsTest(T, x, y, z, hx, hy, hz) {
  const d = T.d, p = T.p; let len = 0, room = T.pad;
  if (d) len = T.slope ? Math.min(600, Math.max(0, y + hy - EFC_CELLS.grid.low + 1) * T.slope) : 600;
  if (T.turn) { const cp = camera.position, dx = x - cp.x, dy = y - cp.y, dz = z - cp.z; room += T.turn * (Math.sqrt(dx * dx + dy * dy + dz * dz) + len); }
  for (let i = 0; i < 48; i += 8) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] + p[i + 4] * hx + p[i + 5] * hy + p[i + 6] * hz + p[i + 7] * len < -room) return false;
  return true;
}
/* The same for box o of a list (its low corner, its high corner). It works the box out itself: handed over as seven numbers, each became an object, for every cell and view */
function efcCellsTestBox(T, B, o) {
  const d = T.d, p = T.p, x = (B[o] + B[o + 3]) / 2, y = (B[o + 1] + B[o + 4]) / 2, z = (B[o + 2] + B[o + 5]) / 2, hx = B[o + 3] - x, hy = B[o + 4] - y, hz = B[o + 5] - z; let len = 0, room = T.pad;
  if (d) len = T.slope ? Math.min(600, Math.max(0, y + hy - EFC_CELLS.grid.low + 1) * T.slope) : 600;
  if (T.turn) { const cp = camera.position, dx = x - cp.x, dy = y - cp.y, dz = z - cp.z; room += T.turn * (Math.sqrt(dx * dx + dy * dy + dz * dz) + len); }
  for (let i = 0; i < 48; i += 8) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] + p[i + 4] * hx + p[i + 5] * hy + p[i + 6] * hz + p[i + 7] * len < -room) return false;
  return true;
}
/* The six planes of a view as plain numbers: direction, distance, the direction without its sign, and how fast a shadow moves in through it */
function efcCellsPlanes(T, m) {
  const d = T.d; T.F.setFromProjectionMatrix(m); if (!T.p) T.p = new Float64Array(48); let i = 0;
  for (const { normal: n, constant } of T.F.planes) { T.p.set([n.x, n.y, n.z, constant, Math.abs(n.x), Math.abs(n.y), Math.abs(n.z), d ? Math.max(0, n.x * d.x + n.y * d.y + n.z * d.z) : 0], i); i += 8; }
}
/* Easing off (89n) lets a shadow map last longer, so it must have been drawn with that much room: all of them once more at a new step */
efcOn('ease', () => { for (const p of SHADOW_STAGGER.p) if (p) p.set(1e9, 0, 0); });
function efcCellsKey(k, at, e) { let same = true; for (let i = 0; i < 16; i++) if (k[at + i] !== e[i]) { k[at + i] = e[i]; same = false; } return same; }
const _clM = new THREE.Matrix4(), _clP = new THREE.Matrix4();
/* Things whose shadow can reach the player's picture; null: all of them (killcam, another kind of camera) */
function efcCellsSun() {
  const E = EFC_CELLS, S = E.sun, L = SHADOW_STAGGER, ease = EFC_EASE.now; if (!csm || !camera.isPerspectiveCamera || KC.active || E.off || EFC_SCENE.noCull) return null;
  const fov = Math.max(camera.fov, Settings.fov || 0), k = S.key, a = efcCellsKey(k, 0, camera.matrixWorldInverse.elements), b = efcCellsKey(k, 16, camera.projectionMatrix.elements);
  const turn = 1.2 * Math.max(2 * Math.acos(Math.min(1, L.maxTurn)), ease.turn || 0), pad = 0.6 + Math.max(L.maxMove, ease.move || 0, 0.6), d = csm.lightDirection, slope = -d.y > 0.02 ? 1 / -d.y : 0;
  if (a && b && S.fov === fov && S.turn === turn && S.pad === pad && S.slope === slope && S.d === d && S.sx === d.x && S.sz === d.z) return S;
  // the player's view at its widest: looking down a sight narrows it, and a far map may outlast the way back
  const w = Math.tan(camera.fov * Math.PI / 360) / Math.tan(fov * Math.PI / 360); _clP.copy(camera.projectionMatrix); _clP.elements[0] *= w; _clP.elements[5] *= w;
  S.fov = fov; S.turn = turn; S.pad = pad; S.slope = slope; S.d = d; S.sx = d.x; S.sz = d.z; S.n++; efcCellsPlanes(S, _clM.multiplyMatrices(_clP, camera.matrixWorldInverse));
  return S;
}
/* What one camera takes, kept while it (and, for a shadow map, the player's too) has not moved: vis, the squares; bodies, the loose things, on demand */
function efcCellsView(cam) {
  const E = EFC_CELLS, G = E.grid, B = G.box; let far = false, V = null;
  if (csm) for (let i = 0; i < csm.lights.length; i++) if (csm.lights[i].shadow.camera === cam) { far = true; break; }
  const sun = far ? efcCellsSun() : null; for (let i = 0; i < E.views.length; i++) if (E.views[i].cam === cam) { V = E.views[i]; break; }
  if (!V) { V = { cam, key: new Float64Array(32), vis: new Uint8Array(G.n), T: { F: new THREE.Frustum(), pad: 0.6 }, sun: null, n: -1, slot: E.slot = (E.slot + 1) % 8, at: 0, moved: -1 }; if (E.views.length > 7) E.views.shift(); E.views.push(V); V.key[0] = NaN; }
  const a = efcCellsKey(V.key, 0, cam.matrixWorldInverse.elements), b = efcCellsKey(V.key, 16, cam.projectionMatrix.elements), n = sun ? sun.n : 0;
  if (a && b && V.sun === sun && V.n === n) return V;
  V.sun = sun; V.n = n; V.at = ++E.looks; efcCellsPlanes(V.T, _clM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (let q = 0, o = 0; q < G.n; q++, o += 6) {
    if (q === G.n - 1) { V.vis[q] = 1; break; } if (B[o] > B[o + 3]) { V.vis[q] = 0; continue; }
    V.vis[q] = efcCellsTestBox(V.T, B, o) && (!V.sun || efcCellsTestBox(V.sun, B, o)) ? 1 : 0;
  }
  return V;
}
function efcCellsIn(V, x, y, z, hx, hy, hz) { return efcCellsTest(V.T, x, y, z, hx, hy, hz) && (!V.sun || efcCellsTest(V.sun, x, y, z, hx, hy, hz)); }
/* A loose thing (89j), where it is now */
function efcCellsBody(V, b) {
  const S = b.efcSeen || (b.efcSeen = new Int32Array(8)), s = V.slot; if (S[s] >> 1 === V.at) return (S[s] & 1) === 1; // (looked at since this view last moved: its number, and yes or no)
  const m = b.G.attr.array, o = b.vi * 16, k = Math.sqrt(m[o] * m[o] + m[o + 1] * m[o + 1] + m[o + 2] * m[o + 2]) * b.G.efcReach, r = k > 0 && efcCellsIn(V, m[o + 12], m[o + 13], m[o + 14], k, k, k); S[s] = V.at * 2 + (r ? 1 : 0); return r;
}
function efcCellsBodies(geo, l) {
  for (const b of l.of) if (b.G.efcReach === undefined) { let r = 0; for (const m of b.G.meshes) { const p = m.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 3) r = Math.max(r, hyp3(p[i], p[i + 1], p[i + 2])); } b.G.efcReach = r; }
  if (!EFC_CELLS.split) EFC_CELLS.geos.set(geo, { bodies: l.of, from: Uint32Array.from([...l.from, l.length]), bytes: geo.index.array.BYTES_PER_ELEMENT });
}
/* The runs of a sorted piece that are in view, into P: runs with little between them as one. Returns the points to draw */
function efcCellsRuns(C, cam) {
  const E = EFC_CELLS, P = E.P, from = C.from, n = from.length - 1, V = efcCellsView(cam), vis = V.vis, gap = C.show ? 0 : E.gap; let k = 0, end = -1, sum = 0;
  for (let i = 0; i < n; i++) {
    if (C.cell) { if (!vis[C.cell[i]]) continue; } else if (C.bodies) { if (!efcCellsBody(V, C.bodies[i])) continue; } else { const s = C.show[i]; if (!s.visible || !efcCellsIn(V, s.x, s.y, s.z, s.hx, s.hy, s.hz)) continue; }
    const a = from[i], b = from[i + 1];
    if (k && (a - end <= gap || k === P.count.length)) { P.count[k - 1] += b - end; sum += b - end; } else { P.at[k] = a; P.count[k++] = b - a; sum += b - a; }
    end = b;
  }
  P.n = k; return sum;
}
/* Loose things that are in the hundreds (fish, sandbags, jars: 89j leaves them to the engine) were drawn whole in the shadow maps, whose dots are 5 cm wide in the
   near one and more in the others. They get a lighter shape there: all of them in the two far maps, and what is smaller than a hand in the near one too */
function efcCellsLoose() {
  const E = EFC_CELLS; E.loose.length = 0; if (E.split) return;
  for (const V of PHYS.variants.values()) for (const G of V.groups.values()) for (const m of G.meshes) {
    const g = m.geometry, p = g.attributes.position, n = g.index.count / 3; if (EFC_SMALL.of.has(G) && m.userData.efcJoined || !m.castShadow || G.lazy || n * m.count < 2000 || !p.array) continue;
    if (g.attributes.position.efcLite === undefined) {
      let r = 0; for (let i = 0; i < p.array.length; i += 3) r = Math.max(r, hyp3(p.array[i], p.array[i + 1], p.array[i + 2]));
      const cell = clamp(r * 0.12, 0.02, 0.05), t = efcThin(g, cell, null, 24); p.efcLite = null;
      if (t !== g) { if (t.index.count / 3 < n * 0.75) p.efcLite = { index: t.index, position: t.attributes.position, near: cell < 0.026 }; else t.dispose(); }
    }
    const L = p.efcLite; if (!L) continue;
    const t = new THREE.BufferGeometry(); t.setAttribute('position', L.position); t.setIndex(L.index); t.boundingSphere = g.boundingSphere; // (the group's own ball, which follows its things)
    g.addEventListener('dispose', () => t.dispose()); m.userData.efcFar = t; m.userData.efcNear = L.near ? t : null; E.loose.push(m);
  }
}
const efcCellsShade0 = shadeMaterials;
shadeMaterials = function () { const r = efcCellsShade0(); efcCellsLoose(); return r; }; // eslint-disable-line no-func-assign
/* The shadow maps' list: single things whose shadow cannot reach the picture stay out (men: 89i) */
const efcCellsShadow0 = efcSceneShadow, _clS = new THREE.Sphere();
efcSceneShadow = function (far, put) { // eslint-disable-line no-func-assign
  const bag = efcCellsShadow0(far, put); if (!EFC_CELLS.off) for (const m of EFC_CELLS.loose) { const g = far ? m.userData.efcFar : m.userData.efcNear; if (g) put(m, g); }
  const T = EFC_CELLS.grid && efcCellsSun(); if (!T) return bag;
  const list = bag.children; let n = 0;
  for (const m of list) {
    const s = m.frustumCulled && !m.isSkinnedMesh && m.geometry.boundingSphere;
    if (s) { _clS.copy(s).applyMatrix4(m.matrixWorld); const c = _clS.center, r = _clS.radius; if (r >= 0 && !efcCellsTest(T, c.x, c.y, c.z, r, r, r)) continue; }
    list[n++] = m;
  }
  list.length = n; return bag;
};

/* ---------- Drawing ---------- */
{
  const gl = renderer.getContext(), draw = gl.drawElements.bind(gl), rb = renderer.renderBufferDirect, P = EFC_CELLS.P; let multi = gl.getExtension('WEBGL_multi_draw');
  canvas.addEventListener('webglcontextrestored', () => { multi = gl.getExtension('WEBGL_multi_draw'); });
  gl.drawElements = function (mode, count, type, at) {
    const n = P.n; if (!n) return draw(mode, count, type, at);
    P.n = 0; if (multi && !EFC_CELLS.single) return multi.multiDrawElementsWEBGL(mode, P.count, 0, type, P.at, 0, n);
    for (let i = 0; i < n; i++) draw(mode, P.count[i], type, P.at[i]);
    return undefined;
  };
  renderer.renderBufferDirect = function (cam, sc, geo, mat, o, group) {
    const C = EFC_CELLS.grid && EFC_CELLS.geos.get(geo); if (!C || group || mat.wireframe || o.isInstancedMesh || EFC_CELLS.dry || (EFC_CELLS.off && !C.show)) return rb.call(this, cam, sc, geo, mat, o, group);
    const all = C.from[C.from.length - 1], sum = efcCellsRuns(C, cam); if (!sum) { P.n = 0; return undefined; }
    const R = geo.drawRange, s0 = R.start, c0 = R.count; R.start = P.n === 1 ? P.at[0] : 0; R.count = sum;
    if (P.n === 1 || sum === all) { if (sum === all) R.start = 0; P.n = 0; } else for (let i = 0; i < P.n; i++) P.at[i] *= C.bytes;
    try { return rb.call(this, cam, sc, geo, mat, o, group); } finally { R.start = s0; R.count = c0; P.n = 0; }
  };
}
/* Programs are made (01a) and points sent (89w) ahead of the first picture with empty draw calls: every piece must pass there, in view or not */
const efcCellsDry0 = gpuDryRun, efcCellsSeen0 = efcFirstSeenDraw;
gpuDryRun = function (f) { EFC_CELLS.dry++; try { return efcCellsDry0(f); } finally { EFC_CELLS.dry--; } }; // eslint-disable-line no-func-assign
efcFirstSeenDraw = function (geos, tex) { EFC_CELLS.dry++; try { return efcCellsSeen0(geos, tex); } finally { EFC_CELLS.dry--; } }; // eslint-disable-line no-func-assign
const efcCellsRender0 = renderFrame;
renderFrame = function (dt) { efcCellsPre(); return efcCellsRender0(dt); }; // eslint-disable-line no-func-assign
const efcCellsUnload0 = mapUnload;
mapUnload = function () { const r = efcCellsUnload0(); EFC_CELLS.grid = null; EFC_CELLS.views.length = EFC_CELLS.pre.length = EFC_CELLS.loose.length = 0; return r; }; // eslint-disable-line no-func-assign
