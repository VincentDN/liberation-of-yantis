/* Trees hide you on every map, and hide others from you (W85). The engine's sight goes through leaves, so the Occupier saw through a crown
   the player cannot see through. When a map is built, the leaves of everything on it (crowns, tall bushes) are counted into a grid of
   small cells, from the drawn geometry itself: a new map or a new tree needs no list. A look is stopped once it has passed enough leaves
   (smokeBlocks: guards, allies, vehicles, drones, aim help, both ways); shots still go through. Low plants, under `from`, do not count: a
   flower bed is no hiding place. The two forests (Elatos, forest road) keep their own rule for firs (efcElCrownBlocks, 94e3). */
const EFC_LEAF = {
  cell: 0.75, tile: 4, // m; cells in a tile (tiles without leaves are stepped over)
  from: 1.1, up: 16, // m above the ground: the leaves that count
  cover: 0.42, solid: 1.5, // how much of a leaf card is leaf; the plain faceted crowns (efcLeaf) are closed surfaces
  stop: 2, // leaves passed (optical depth) at which nobody is made out any more: a fifth of him still shows between the leaves (tools/dev/efc/loya-leaf-truth.mjs)
  near: 0.8, // m: leaves right at either end do not count
  map: null, nx: 0, ny: 0, nz: 0, x0: 0, y0: 0, z0: 0, d: null, lo: null, hi: null, tx: 0,
  skip: { elatos: true, forest: true }, mats: /^(leaf[AB]|cyfol|foliage|efcLeaf)$/,
};
function efcLeafBuild() {
  const L = EFC_LEAF, B = MAP_DEFS[MAPL.id] && MAP_DEFS[MAPL.id].bounds; L.map = null; L.d = null; if (!B || L.skip[MAPL.id]) return;
  const c = L.cell, pad = 6, nx = Math.ceil((B.x1 - B.x0 + 2 * pad) / c), nz = Math.ceil((B.z1 - B.z0 + 2 * pad) / c), x0 = B.x0 - pad, z0 = B.z0 - pad, ground = new Float32Array(nx * nz);
  let y0 = 1e9, y1 = -1e9; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const y = ground[k * nx + i] = gy0(x0 + (i + 0.5) * c, z0 + (k + 0.5) * c); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ny = Math.ceil((y1 - y0 + L.up) / c), F = new Float32Array(nx * ny * nz); let any = false;
  for (const b of WORLD.bufs.values()) {
    if (!L.mats.test(b.mat) || b.cls === 3) continue; // (3: the scatter, which is not drawn past 30 m)
    const { P, I, ni } = b.g, solid = b.mat === 'efcLeaf', w = (solid ? L.solid : /^leaf/.test(b.mat) ? L.cover : L.cover / 2) * 0.5 / (c * c * c); // (cyfol and foliage cards are drawn once for each side; half a card's area faces a look on average)
    for (let t = 0; t < ni; t += 3) {
      const a = I[t] * 3, q = I[t + 1] * 3, r = I[t + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2]; if (ax < x0 - 3 || az < z0 - 3 || ax > x0 + nx * c + 3 || az > z0 + nz * c + 3) continue;
      const ux = P[q] - ax, uy = P[q + 1] - ay, uz = P[q + 2] - az, vx = P[r] - ax, vy = P[r + 1] - ay, vz = P[r + 2] - az, area = hyp3(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2, n = Math.min(64, Math.ceil(area / 0.12));
      for (let s = 0; s < n; s++) { // points spread evenly over the triangle
        let p = (s + 0.5) / n, e = (s * 0.618034 + 0.31) % 1; const m = Math.sqrt(p); p = 1 - m; e *= m;
        const i = Math.floor((ax + ux * p + vx * e - x0) / c), k = Math.floor((az + uz * p + vz * e - z0) / c); if (i < 0 || k < 0 || i >= nx || k >= nz) continue;
        const y = ay + uy * p + vy * e, h = y - ground[k * nx + i]; if (h < L.from || h >= L.up) continue;
        const j = Math.floor((y - y0) / c); if (j >= 0 && j < ny) { F[(k * nx + i) * ny + j] += (area / n) * w; any = true; }
      }
    }
  }
  if (!any) return;
  const T = L.tile, tx = Math.ceil(nx / T), tz = Math.ceil(nz / T), d = new Uint8Array(F.length), lo = new Float32Array(tx * tz).fill(1e9), hi = new Float32Array(tx * tz).fill(-1e9);
  for (let k = 0, o = 0; k < nz; k++) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++, o++) {
    if (!F[o]) continue; d[o] = Math.min(255, Math.round(F[o] * 64)); if (!d[o]) continue; // 1/64 a metre
    const t = Math.floor(k / T) * tx + Math.floor(i / T); lo[t] = Math.min(lo[t], y0 + j * c); hi[t] = Math.max(hi[t], y0 + (j + 1) * c);
  }
  Object.assign(L, { map: MAPL.id, nx, ny, nz, x0, y0, z0, d, lo, hi, tx });
}
/* The leaves between a and b, as optical depth; stops counting at `stop` */
function efcLeafDepth(a, b, stop = 1e9) {
  if (b.x < a.x || (b.x === a.x && b.z < a.z)) { const q = a; a = b; b = q; } // the same count from either end
  const L = EFC_LEAF, c = L.cell, T = c * L.tile, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, D = hyp3(dx, dy, dz), end = D - L.near, step = 0.45; let sum = 0;
  if (D < 2 * L.near) return 0;
  const ux = dx / D, uy = dy / D, uz = dz / D;
  for (let s = L.near + step / 2; s < end;) {
    const px = a.x + ux * s - L.x0, pz = a.z + uz * s - L.z0, y = a.y + uy * s, i = Math.floor(px / c), k = Math.floor(pz / c);
    if (i >= 0 && k >= 0 && i < L.nx && k < L.nz) {
      const ti = Math.floor(px / T), tk = Math.floor(pz / T), t = tk * L.tx + ti;
      const out = Math.min(ux > 1e-6 ? ((ti + 1) * T - px) / ux : ux < -1e-6 ? (ti * T - px) / ux : 1e9, uz > 1e-6 ? ((tk + 1) * T - pz) / uz : uz < -1e-6 ? (tk * T - pz) / uz : 1e9); // m to the tile's edge
      const y2 = y + uy * Math.min(out, end - s);
      if (Math.max(y, y2) < L.lo[t] || Math.min(y, y2) > L.hi[t]) { s += Math.max(step, out + 0.01); continue; }
      const j = Math.floor((y - L.y0) / c); if (j >= 0 && j < L.ny) { sum += (L.d[(k * L.nx + i) * L.ny + j] / 64) * step; if (sum >= stop) return sum; }
    }
    s += step;
  }
  return sum;
}
{
  const f0 = finalizeWorld, s0 = smokeBlocks, u0 = mapUnload;
  finalizeWorld = function () { efcLeafBuild(); return f0(); }; // while the geometry is still in WORLD.bufs
  mapUnload = function () { EFC_LEAF.map = null; EFC_LEAF.d = EFC_LEAF.lo = EFC_LEAF.hi = null; return u0(); };
  smokeBlocks = function (a, b) { return s0(a, b) || (EFC_LEAF.d !== null && efcLeafDepth(a, b, EFC_LEAF.stop) >= EFC_LEAF.stop); };
}
