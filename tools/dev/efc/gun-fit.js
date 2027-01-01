/* Page side of test-loya-gun-combos.mjs: a gun build as 1.5 mm cells, one bit per slot that has a surface in the cell. FIT.loose finds pieces that touch
   nothing, FIT.shared how far two parts run through each other */
window.FIT = (() => {
  const V = 0.0015, N = 4096, H = 2048, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), cache = new Map();
  function vox(m) {
    const id = m.geometry.uuid + m.matrixWorld.elements.map((n) => Math.round(n * 1e5)).join();
    let s = cache.get(id); if (s) return s; s = new Set();
    const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, e = m.matrixWorld.elements, q = [];
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); q.push((e[0] * a.x + e[4] * a.y + e[8] * a.z + e[12]) / V + H, (e[1] * a.x + e[5] * a.y + e[9] * a.z + e[13]) / V + H, (e[2] * a.x + e[6] * a.y + e[10] * a.z + e[14]) / V + H); }
    for (let t = 0; t < n; t += 3) {
      const [i, j, k] = [0, 1, 2].map((o) => (ix ? ix.getX(t + o) : t + o) * 3), ax = q[i], ay = q[i + 1], az = q[i + 2], ux = q[j] - ax, uy = q[j + 1] - ay, uz = q[j + 2] - az, vx = q[k] - ax, vy = q[k + 1] - ay, vz = q[k + 2] - az;
      const L = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)); if (L < 1e-6) continue;
      const st = Math.min(600, Math.ceil(L / 0.8));
      for (let i = 0; i <= st; i++) for (let j = 0; j <= st - i; j++) { const u = i / st, v = j / st; s.add(Math.floor(ax + ux * u + vx * v) + Math.floor(ay + uy * u + vy * v) * N + Math.floor(az + uz * u + vz * v) * N * N); }
    }
    s = Float64Array.from(s); if (cache.size > 3000) cache.clear(); cache.set(id, s); return s;
  }
  function meshes(I) {
    const own = new Map(), out = {}; I.group.updateMatrixWorld(true);
    for (const s of Object.keys({ ...I.spec.A, ...(I.spec.own || I.spec).A })) { if (s === 'mag' || s === 'furniture') continue; for (const o of efcRailParts(I, s) || []) o && o.traverse((m) => m.isMesh && own.set(m, s)); }
    if (I.mag) I.mag.traverse((m) => m.isMesh && own.set(m, 'mag'));
    I.group.traverse((m) => { if (m.isMesh && !I.keep.includes(m)) { let v = m; while (v && v.visible) v = v.parent; if (!v) (out[own.get(m) || 'body'] ||= []).push(m); } });
    return out;
  }
  function grid(I) {
    const out = meshes(I), slots = Object.keys(out), lists = slots.map((s) => out[s].map(vox)), lo = [1e9, 1e9, 1e9], hi = [0, 0, 0];
    for (const m of slots.flatMap((s) => out[s])) { const B = new THREE.Box3().setFromObject(m); ['x', 'y', 'z'].forEach((c, i) => { lo[i] = Math.min(lo[i], Math.floor(B.min[c] / V) + H - 3); hi[i] = Math.max(hi[i], Math.floor(B.max[c] / V) + H + 3); }); }
    const X = hi[0] - lo[0] + 1, Y = hi[1] - lo[1] + 1, Z = hi[2] - lo[2] + 1, G = new Uint16Array(X * Y * Z), used = [];
    lists.forEach((l, i) => { for (const s of l) for (const k of s) { const z = Math.floor(k / (N * N)), r = k - z * N * N, y = Math.floor(r / N), x = r - y * N, c = (x - lo[0]) + X * ((y - lo[1]) + Y * (z - lo[2])); if (!G[c]) used.push(c); G[c] |= 1 << i; } });
    return { G, X, Y, Z, lo, used, slots, at: (c) => { const z = Math.floor(c / (X * Y)), r = c - z * X * Y, y = Math.floor(r / X); return [(r - y * X + lo[0] - H + .5) * V, (y + lo[1] - H + .5) * V, (z + lo[2] - H + .5) * V]; } };
  }
  const near = (g, R) => { const o = []; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) o.push(x + g.X * (y + g.Y * z)); return o; };
  function loose(I, g = grid(I)) { // pieces that touch nothing of the largest one
    const seen = new Uint8Array(g.G.length), comps = [], nb = near(g, 1), st = [];
    for (const c0 of g.used) { if (seen[c0]) continue; const c = []; st.push(c0); seen[c0] = 1;
      while (st.length) { const k = st.pop(); c.push(k); for (const o of nb) { const q = k + o; if (g.G[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
      comps.push(c); }
    comps.sort((p, q) => q.length - p.length); const main = comps[0], in0 = new Uint8Array(g.G.length); for (const k of main || []) in0[k] = 1;
    const wide = near(g, 2);
    return comps.slice(1).map((c) => { const m = [0, 0, 0], S = {}; for (const k of c) { g.at(k).forEach((v, i) => m[i] += v / c.length); g.slots.forEach((s, i) => { if (g.G[k] >> i & 1) S[s] = (S[s] || 0) + 1; }); } return { n: c.length, near: c.some((k) => wide.some((o) => in0[k + o])), at: m.map((v) => +v.toFixed(3)), S }; });
  }
  function shared(I, g = grid(I)) { const r = {}; for (const k of g.used) { const v = g.G[k]; if (v & (v - 1)) for (let i = 0; i < g.slots.length; i++) if (v >> i & 1) for (let j = i + 1; j < g.slots.length; j++) if (v >> j & 1) { const n = [g.slots[i], g.slots[j]].sort().join('+'); r[n] = (r[n] || 0) + 1; } } return r; }
  return { grid, loose, shared, meshes };
})();
