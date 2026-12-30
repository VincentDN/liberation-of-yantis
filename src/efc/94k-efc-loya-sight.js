/* What looks solid stops a look, on every map (U22). Measured with tools/dev/loya/sight-truth.mjs: the game's rays only know the collision boxes,
   and three kinds of drawn things had none, so guards saw (and shot) through them while the player did not.
   1. Veils: hung cloth, canvas and dark window panes. They stop looks, both ways (smokeBlocks, like the leaves in 94i); shots still go through.
   2. Roof skins: the sloping tiles of every gable roof as thin steps along the drawn slope, overhangs included. They stop looks and shots, nobody
      walks on them (ray boxes): the steps one stands on are still efcRoofCol's.
   3. The parapet round a flat roof, the same way, and the roof of every parked car (its glass still lets looks and shots through). */
const EFC_VEIL = {
  cell: 4, near: 0.25, // m: a veil this close to either end of a look does not count (a man in the washing is no less seen)
  mats: /^(glass|glassLit|canvas|laine)$/, small: 0.04, // m2: smaller triangles are left out
  cloth1: /^burlap$/, // detail class 1 only: camouflage nets (class 0 is sandbags)
  map: null, raw: [], extra: [], T: null, grid: null, stamp: null, n: 0,
};
/* A forklift as it is built (PF.forklift: forks towards -z): body, guard roof, seat back, mast; open between them, so one sees through the cab */
const EFC_FORKLIFT_COL = [[-0.62, 0.62, 0, 1.2, -1, 1.06], [-0.5, 0.5, 2.08, 2.16, -0.78, 0.7], [-0.25, 0.25, 1.2, 1.54, 0.3, 0.5], [-0.45, 0.45, 0, 2.05, -1.22, -1.04]];
function efcVeilAdd(a, b, c) { const x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), l = hyp3(x, y, z); if (l / 2 >= EFC_VEIL.small) EFC_VEIL.raw.push([...a, ...b, ...c, x / l, y / l, z / l]); }
/* The panes and canvas of the map, while the geometry is still in WORLD.bufs */
function efcVeilCollect() {
  const V = EFC_VEIL; V.raw = []; V.map = null; V.T = null;
  for (const b of WORLD.bufs.values()) {
    if (!(V.mats.test(b.mat) || (b.cls === 1 && V.cloth1.test(b.mat))) || b.cls === 3) continue; const { P, I, ni } = b.g, p = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    for (let t = 0; t < ni; t += 3) efcVeilAdd(p(I[t]), p(I[t + 1]), p(I[t + 2]));
  }
}
/* A round crown of leaves that is a map part of its own (the felled trees, 97c): two upright sheets, crossed */
function efcVeilCrown(x, y, z, r, h) { const V = EFC_VEIL, raw = V.raw; V.raw = V.extra; for (const [a, b] of [[r, 0], [0, r]]) { const p = [[x - a, y - h, z - b], [x + a, y - h, z + b], [x + a, y + h, z + b], [x - a, y + h, z - b]]; efcVeilAdd(p[0], p[1], p[2]); efcVeilAdd(p[0], p[2], p[3]); } V.raw = raw; }
/* First look on a map: the cloths (02me) are added, what lies on a wall or outside the map is left out, the rest goes into a grid */
function efcVeilBuild() {
  const V = EFC_VEIL, small = V.small; V.map = MAPL.id; V.small = 0;
  for (const S of TOILES) {
    if (S.T.flap) continue; // a flag hides nobody
    const R = S.T.rest, p = (i) => [R[i * 3], R[i * 3 + 1], R[i * 3 + 2]];
    for (const s of S.T.sheets) for (let j = 0; j + 1 < s.rv; j++) for (let i = 0; i + 1 < s.cu; i++) { const a = s.o + j * s.cu + i; efcVeilAdd(p(a), p(a + 1), p(a + s.cu)); efcVeilAdd(p(a + 1), p(a + s.cu + 1), p(a + s.cu)); }
  }
  V.raw.push(...V.extra); V.small = small;
  const keep = V.raw.filter((t) => {
    const x = (t[0] + t[3] + t[6]) / 3, y = (t[1] + t[4] + t[7]) / 3, z = (t[2] + t[5] + t[8]) / 3; if (x < MAP.x0 || x > MAP.x1 || z < MAP.z0 || z > MAP.z1) return false;
    const e = 0.45; return !rayWorld(x - t[9] * e, y - t[10] * e, z - t[11] * e, t[9], t[10], t[11], 2 * e, 2) && !rayWorld(x + t[9] * e, y + t[10] * e, z + t[11] * e, -t[9], -t[10], -t[11], 2 * e, 2);
  });
  V.raw = []; V.T = new Float32Array(keep.length * 9); V.grid = new Map(); V.stamp = new Uint32Array(keep.length); V.n = 0;
  keep.forEach((t, i) => {
    V.T.set(t.slice(0, 9), i * 9); const c = V.cell;
    for (let x = Math.floor(Math.min(t[0], t[3], t[6]) / c); x <= Math.floor(Math.max(t[0], t[3], t[6]) / c); x++) for (let z = Math.floor(Math.min(t[2], t[5], t[8]) / c); z <= Math.floor(Math.max(t[2], t[5], t[8]) / c); z++) { const k = x * 1000 + z, L = V.grid.get(k); if (L) L.push(i); else V.grid.set(k, [i]); }
  });
}
/* Is there a veil between a and b? */
function efcVeilBlocks(a, b) {
  const V = EFC_VEIL; if (V.map !== MAPL.id) efcVeilBuild(); if (!V.T.length) return false;
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, D = hyp3(dx, dy, dz); if (D < 2 * V.near) return false;
  const T = V.T, t0 = V.near / D, t1 = 1 - t0, c = V.cell, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ex = Math.floor(b.x / c), ez = Math.floor(b.z / c), n = ++V.n;
  let cx = Math.floor(a.x / c), cz = Math.floor(a.z / c), tx = Math.abs(dx) < 1e-9 ? 1e9 : ((dx > 0 ? cx + 1 : cx) * c - a.x) / dx, tz = Math.abs(dz) < 1e-9 ? 1e9 : ((dz > 0 ? cz + 1 : cz) * c - a.z) / dz;
  const ax = Math.abs(dx) < 1e-9 ? 1e9 : c / Math.abs(dx), az = Math.abs(dz) < 1e-9 ? 1e9 : c / Math.abs(dz);
  for (let k = 0; k < 400; k++) {
    const L = V.grid.get(cx * 1000 + cz);
    if (L) for (let q = 0; q < L.length; q++) {
      const i = L[q]; if (V.stamp[i] === n) continue; V.stamp[i] = n; const o = i * 9;
      const e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
      const wx = a.x - T[o], wy = a.y - T[o + 1], wz = a.z - T[o + 2], u = (wx * px + wy * py + wz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = wy * e1z - wz * e1y, qy = wz * e1x - wx * e1z, qz = wx * e1y - wy * e1x, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > t0 && t < t1) return true;
    }
    if ((cx === ex && cz === ez) || Math.min(tx, tz) > 1) return false;
    if (tx < tz) { tx += ax; cx += sx; } else { tz += az; cz += sz; }
  }
  return false;
}
/* The tiles of a gable roof in its own frame (ridge along x, y = 0 at the walls' top): from the eaves (hs out, `drop` down) to the ridge at `top` */
function efcRoofSkin(M, xa, xb, hs, drop, top) {
  const n = Math.max(2, Math.ceil((top + drop) / 0.18)), dh = (top + drop) / n;
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const za = s * hs * (1 - k / n), zb = s * hs * (1 - (k + 1) / n), y = -drop + k * dh; M.col(xa, xb, y - 0.1, y + dh / 2, Math.min(za, zb), Math.max(za, zb), 'concrete', true); }
  M.col(xa, xb, top - 0.05, top + 0.08, -0.12, 0.12, 'concrete', true); // the ridge tiles
}
/* A slope along x, z0 to z1 wide, from height ya at xa to yb at xb, as thin steps under its surface */
function efcSlopeSkin(M, xa, ya, xb, yb, z0, z1, m = 'metal') {
  const n = Math.max(1, Math.ceil(Math.abs(yb - ya) / 0.18)), dh = Math.abs(yb - ya) / n;
  for (let k = 0; k < n; k++) { const p = lerp(xa, xb, k / n), q = lerp(xa, xb, (k + 1) / n), y = lerp(ya, yb, (k + 0.5) / n); M.col(Math.min(p, q), Math.max(p, q), y - dh / 2 - 0.1, y, z0, z1, m, true); }
}
{
  const f0 = finalizeWorld, s0 = smokeBlocks, u0 = mapUnload, p0 = pitchedRoof, a0 = alpineRoof, l0 = slateRoof, d0 = fdRoof, r0 = flatRoof, c0 = colShape;
  finalizeWorld = function () { efcVeilCollect(); return f0(); };
  mapUnload = function () { const V = EFC_VEIL; V.map = null; V.raw = []; V.extra = []; V.T = V.grid = V.stamp = null; return u0(); };
  smokeBlocks = function (a, b) { return s0(a, b) || (MAPL.id !== null && MAPL.state === 'ready' && efcVeilBlocks(a, b)); };
  colShape = function (cx, y, cz, rot, boxes, m) {
    const r = c0(cx, y, cz, rot, boxes, m), M = DECOR; M.save().move(cx, y, cz).rotY(rot);
    for (const b of boxes) if (b[6] === 'vitre') { const lx = b[1] - b[0], lz = b[5] - b[4], ix = lx * (lx > lz ? 0.18 : 0.08), iz = lz * (lx > lz ? 0.08 : 0.18); M.col(b[0] + ix, b[1] - ix, b[3] - 0.1, b[3], b[4] + iz, b[5] - iz, 'metal', true); } // the sheet-metal roof, short of the raked windscreens
    M.restore(); return r;
  };
  const skin = (x0, x1, z0, z1, y, alongX, f) => { const M = DECOR; M.save(); if (alongX) M.move(x0, y, (z0 + z1) / 2); else M.move((x0 + x1) / 2, y, z1).rotY(Math.PI / 2); f(M, alongX ? x1 - x0 : z1 - z0, alongX ? z1 - z0 : x1 - x0); M.restore(); };
  pitchedRoof = function (x0, x1, z0, z1, y, ...o) {
    const r = p0(x0, x1, z0, z1, y, ...o);
    skin(x0, x1, z0, z1, y, x1 - x0 >= z1 - z0, (M, len, span) => { const rise = Math.min(3.2, span * 0.24), ov = 0.4; efcRoofSkin(M, -ov, len + ov, span / 2 + ov, ov * rise / (span / 2), rise); }); return r;
  };
  alpineRoof = function (x0, x1, z0, z1, y, o = {}) {
    const r = a0(x0, x1, z0, z1, y, o), tn = Math.tan(o.pitch || 0.46), ovE = o.ovE !== undefined ? o.ovE : 1.1, ovG = o.ovG !== undefined ? o.ovG : 0.8;
    skin(x0, x1, z0, z1, y, o.alongX !== undefined ? o.alongX : x1 - x0 >= z1 - z0, (M, len, span) => efcRoofSkin(M, -ovG, len + ovG, span / 2 + ovE, ovE * tn - 0.16, (span / 2) * tn + 0.16)); return r;
  };
  slateRoof = function (x0, x1, z0, z1, y, o = {}) {
    const r = l0(x0, x1, z0, z1, y, o), tn = Math.tan(o.pitch || PORT_ROOF.pitch), ov = 0.25;
    skin(x0, x1, z0, z1, y, o.alongX !== undefined ? o.alongX : x1 - x0 >= z1 - z0, (M, len, span) => efcRoofSkin(M, -0.06, len + 0.06, span / 2 + ov, ov * tn, (span / 2) * tn)); return r;
  };
  fdRoof = function (x0, x1, z0, z1, y, o = {}) {
    const r = d0(x0, x1, z0, z1, y, o), tn = Math.tan(o.pitch || 0.65), ov = o.ov !== undefined ? o.ov : 0.4, ovx = o.ovx !== undefined ? o.ovx : 0.3, G = o.gables || [true, true];
    skin(x0, x1, z0, z1, y, true, (M, len, span) => efcRoofSkin(M, G[0] ? -ovx : -0.05, len + (G[1] ? ovx : 0.05), span / 2 + ov, ov * tn, (span / 2) * tn));
    if (o.chimney !== undefined && o.chimney !== null) { const zc = (z0 + z1) / 2, rise = ((z1 - z0) / 2) * tn; DECOR.col(o.chimney - 0.32, o.chimney + 0.32, y + rise * 0.55, y + rise + 0.93, zc - 0.32, zc + 0.32, 'concrete', true); }
    return r;
  };
  flatRoof = function (x0, x1, z0, z1, y, ...o) {
    const r = r0(x0, x1, z0, z1, y, ...o), t = 0.25, h = y + 0.76;
    for (const [a, b, c, d] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1]]) DECOR.col(a, b, y, h, c, d, 'concrete', true); return r;
  };
}
