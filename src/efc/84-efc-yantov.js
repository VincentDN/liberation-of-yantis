/* Yantov, the capital of Yantis (ROADMAP S56): one palette and one skyline that every district map shares, so the city reads the same from each. */
/* The city in its own coordinates (metres, x east, z south): the harbour district (Kervénec, the pilot) is the origin, the sea is west
   of x = -30, the bay's two arms of hills close it north and south (|z| > 250), and the land climbs east to a ridge. On it, from the
   harbour inland: the old town (limewash and terracotta, two to four storeys), the domed cathedral on its low hill, the bell tower, the
   citadel on the north-east hill, then a belt of post-war concrete blocks and the glass towers of the business district. A district map
   calls efcYvSkyline({ origin, rot, clear }) with where its own origin sits in the city and how it is turned: the landmarks then stand
   in the same place from every map. Far scenery only (WORLD.force = 'far'): no collision, low-poly, flat tints on the kit's photos. */
const EFC_YANTOV = {
  // limewash (white, cream, ochre, rose, sand), warm limestone, terracotta, shutters and doors (greens, blues, browns)
  wash: [[0.96, 0.94, 0.88], [0.95, 0.9, 0.78], [0.93, 0.8, 0.6], [0.93, 0.78, 0.7], [0.9, 0.86, 0.74]],
  stone: [[0.9, 0.84, 0.72], [0.86, 0.8, 0.68], [0.93, 0.88, 0.78]],
  roof: [[0.78, 0.42, 0.28], [0.72, 0.38, 0.26], [0.82, 0.5, 0.34], [0.68, 0.34, 0.24]],
  shutter: [[0.24, 0.42, 0.3], [0.2, 0.38, 0.55], [0.42, 0.28, 0.18], [0.3, 0.52, 0.5], [0.85, 0.82, 0.72]],
  door: [[0.24, 0.4, 0.3], [0.42, 0.26, 0.16], [0.2, 0.36, 0.52], [0.55, 0.2, 0.14]],
  concrete: [[0.74, 0.72, 0.68], [0.68, 0.66, 0.62], [0.8, 0.77, 0.7]],
  glass: [[0.36, 0.5, 0.58], [0.3, 0.44, 0.52], [0.46, 0.58, 0.62]],
  dome: [0.46, 0.64, 0.56], // weathered copper
  hill: [0.6, 0.6, 0.44], // dry maquis
  // landmarks, city coordinates: [x, z, ground height]
  cathedral: [150, -30], belltower: [92, 46], citadel: [205, -150], towers: [300, 110],
};
/* Ground height of the city at (x, z), city coordinates: the bay's arms, the citadel and cathedral hills, the east ridge */
function efcYvGround(x, z) {
  const az = Math.abs(z), sz = z < 0 ? 1.3 : 0;
  const arm = smoothstep(250, 320, az) * smoothstep(-460, -380, x) * (12 + 16 * (0.5 + 0.5 * Math.sin(x / 41 + sz)) + 8 * Math.sin(z / 47));
  const ridge = smoothstep(330, 440, x) * (38 + 22 * Math.sin(z / 61 + 0.4) + 9 * Math.sin(z / 17));
  const bump = (c, r, h) => h * (1 - smoothstep(0, r, Math.hypot(x - c[0], z - c[1])));
  return Math.max(arm, ridge, bump(EFC_YANTOV.citadel, 85, 34), bump(EFC_YANTOV.cathedral, 55, 9)) - 0.4;
}
/* ---------- Pieces (built in the current DECOR frame; y = 0 on the ground) ---------- */
/* Hip roof over a w x d block whose eaves are at h (ridge along the longer side) */
function efcYvHipRoof(M, w, d, h, rise, mat = 'rooftiles') {
  const swap = d > w, W = swap ? d : w, D = swap ? w : d, r = Math.min(D / 2, W / 2), P = (x, y, z) => (swap ? [z, y, x] : [x, y, z]);
  const a = W / 2 - r, o = 0.3;
  for (const s of [1, -1]) {
    M.quad(mat, P(-W / 2 - o, h, s * (D / 2 + o)), P(W / 2 + o, h, s * (D / 2 + o)), P(a, h + rise, 0), P(-a, h + rise, 0), swap ? [s * rise, D / 2, 0] : [0, D / 2, s * rise]);
    M.tri3(mat, P(s * (W / 2 + o), h, -D / 2 - o), P(s * (W / 2 + o), h, D / 2 + o), P(s * a, h + rise, 0), swap ? [0, D / 2, s * rise] : [s * rise, D / 2, 0]);
  }
}
/* Dark window rows on the four faces of a w x d block from y0 to h: one strip per floor and bay (k: share of the bay that is window).
   Detail class 1: flush with the wall, they have no shadow of their own and stay out of the shadow maps (they were most of a district) */
function efcYvWindows(M, w, d, y0, h, floor, bay, k = 0.45, tint = [0.08, 0.08, 0.1]) {
  M.save().color(tint).local(1); M.cls = Math.max(M.cls, 1);
  for (const [len, other, ax] of [[w, d, 'x'], [d, w, 'z']]) for (const sd of [-1, 1]) {
    const n = Math.max(1, Math.round(len / bay)), b = len / n, e = sd * (other / 2 + 0.02);
    for (let y = y0 + floor * 0.35; y + floor * 0.5 < h; y += floor) for (let i = 0; i < n; i++) {
      const u0 = -len / 2 + b * (i + 0.5 - k / 2), u1 = u0 + b * k, y1 = y + floor * 0.5;
      const p = ax === 'x' ? (u, yy) => [u, yy, e] : (u, yy) => [e, yy, u];
      M.quad('dark', p(u0, y), p(u1, y), p(u1, y1), p(u0, y1), ax === 'x' ? [0, 0, sd] : [sd, 0, 0]);
    }
  }
  M.restore();
}
/* Old-town house: limewash block, terracotta hip roof, a few windows */
function efcYvHouse(M, R, w, d, h) {
  const P = EFC_YANTOV;
  M.color(R.pick(P.wash)).world(1); M.boxB('plaster', -w / 2, w / 2, -3, h, -d / 2, d / 2, { skip: 'y' });
  efcYvWindows(M, w, d, 0, h, 3, 2.6, 0.35);
  M.color(R.pick(P.roof)).world(1); efcYvHipRoof(M, w, d, h, Math.min(w, d) * 0.22);
}
/* Post-war block: long concrete slab, flat roof with a parapet, ribbon windows */
function efcYvBlock(M, R, w, d, h) {
  M.color(R.pick(EFC_YANTOV.concrete)).world(1); M.boxB('concrete', -w / 2, w / 2, -1.5, h, -d / 2, d / 2);
  M.boxB('concrete', -w / 2 - 0.2, w / 2 + 0.2, h, h + 0.8, -d / 2 - 0.2, d / 2 + 0.2, { skip: 'y' });
  efcYvWindows(M, w, d, 1, h, 3, 3, 0.7, [0.12, 0.13, 0.15]);
}
/* Glass tower: blue-green glass shaft on a stone base, a crown slab and a mast on the tallest */
function efcYvTower(M, R, w, d, h, mast) {
  M.color(R.pick(EFC_YANTOV.concrete)).world(1); M.boxB('concrete', -w / 2 - 0.6, w / 2 + 0.6, -1.5, 8, -d / 2 - 0.6, d / 2 + 0.6, { skip: 'y' });
  M.color(R.pick(EFC_YANTOV.glass)).local(1); M.boxB('glass', -w / 2, w / 2, 8, h, -d / 2, d / 2, { skip: 'y' });
  M.color([0.2, 0.24, 0.27]); for (let y = 8 + 3.6; y < h; y += 3.6) M.boxB('steel', -w / 2 - 0.05, w / 2 + 0.05, y, y + 0.35, -d / 2 - 0.05, d / 2 + 0.05, { skip: 'yY' });
  M.color([0.82, 0.8, 0.76]).world(1); M.boxB('concrete', -w / 2 - 0.3, w / 2 + 0.3, h, h + 2.2, -d / 2 - 0.3, d / 2 + 0.3);
  if (mast) { M.color([0.6, 0.6, 0.6]).local(1); M.save().move(0, h + 2.2, 0); M.cyl('steel', 0.35, mast, 6, { r1: 0.12 }); M.restore(); }
}
/* The cathedral: a square stone church, a drum, the copper dome and its lantern, four corner turrets */
function efcYvCathedral(M) {
  const P = EFC_YANTOV;
  M.color(P.stone[0]).world(1); M.boxB('stone', -14, 14, -2, 15, -14, 14, { skip: 'y' }); M.boxB('stone', -20, 20, -2, 11, -7, 7, { skip: 'y' }); M.boxB('stone', -7, 7, -2, 11, -20, 20, { skip: 'y' });
  M.color(P.roof[1]).world(1); for (const [w, d] of [[40, 14], [14, 40]]) efcYvHipRoof(M, w, d, 11, 3.2);
  M.color(P.stone[2]).local(1); M.save().move(0, 15, 0); M.cyl('stone', 9, 7, 16, { caps: '' }); M.restore();
  M.color(P.dome).local(1); M.save().move(0, 22, 0); M.lathe('steel', [[9.6, 0], [9.2, 3.2], [7.6, 6.4], [4.8, 8.8], [1.6, 10], [0, 10.2]], 16); M.restore();
  M.color(P.stone[2]); M.save().move(0, 32, 0); M.cyl('stone', 1.6, 3.4, 8); M.restore();
  M.color(P.dome); M.save().move(0, 35.4, 0); M.lathe('steel', [[1.9, 0], [1.2, 1.2], [0, 1.9]], 8); M.cyl('steel', 0.12, 4.5, 4); M.restore();
  for (const [x, z] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
    M.color(P.stone[1]).local(1); M.save().move(x, 15, z); M.cyl('stone', 1.8, 6, 8); M.restore();
    M.color(P.dome); M.save().move(x, 21, z); M.lathe('steel', [[2.1, 0], [1.4, 1.6], [0, 2.6]], 8); M.restore();
  }
}
/* The bell tower: tall square stone shaft, open belfry, pyramid cap */
function efcYvBellTower(M) {
  const P = EFC_YANTOV;
  M.color(P.stone[1]).world(1); M.boxB('stone', -3, 3, -2, 26, -3, 3, { skip: 'y' });
  for (const [x, z] of [[-3, -3], [2.2, -3], [-3, 2.2], [2.2, 2.2]]) M.boxB('stone', x, x + 0.8, 26, 31, z, z + 0.8, { skip: 'y' });
  M.color(P.stone[2]); M.boxB('stone', -3.3, 3.3, 31, 32, -3.3, 3.3);
  M.color(P.roof[0]).world(1); efcYvHipRoof(M, 6.6, 6.6, 32, 4.5);
}
/* The citadel on its hill: curtain walls, round corner towers, the keep */
function efcYvCitadel(M) {
  const P = EFC_YANTOV;
  M.color(P.stone[1]).world(1);
  for (const [x0, x1, z0, z1] of [[-30, 30, -24, -21], [-30, 30, 21, 24], [-30, -27, -24, 24], [27, 30, -24, 24]]) M.boxB('stone', x0, x1, -6, 9, z0, z1, { skip: 'y' });
  for (let x = -26; x <= 26; x += 2.6) for (const z of [-24, 21]) M.boxB('stone', x - 0.6, x + 0.6, 9, 10.4, z, z + 3, { skip: 'y' }); // merlons
  for (let z = -20; z <= 20; z += 2.6) for (const x of [-30, 27]) M.boxB('stone', x, x + 3, 9, 10.4, z - 0.6, z + 0.6, { skip: 'y' });
  M.local(1); for (const [x, z] of [[-29, -23], [29, -23], [-29, 23], [29, 23]]) { M.save().move(x, -6, z); M.cyl('stone', 4, 18, 10); M.restore(); }
  M.world(1); M.color(P.stone[0]); M.boxB('stone', -8, 8, -4, 24, -7, 7, { skip: 'y' });
  M.boxB('stone', -8.4, 8.4, 24, 25.2, -7.4, 7.4);
}
/* ---------- What the far scenery costs ----------
   Every district draws the whole city around it, so its far pieces that cast no shadow (class 1: windows, hills) are trimmed once they
   are built. Faces turned away from the play area are dropped: the test is exact against a box wider and taller than anywhere a camera
   can be (EFC_YV_VIEW), so nothing that could be seen goes. A heavy material is then cut into sectors around the map, which the camera
   leaves out when they are behind it (finalizeWorld, 02a-kit.js, keeps a mesh of its own for each of 4000 triangles or more and joins
   the rest). Reads and rewrites only the WORLD buffers of the chunk named ck. */
const EFC_YV_VIEW = { side: 75, y0: -5, y1: 62 }, EFC_YV_SECTORS = 6;
let efcYvSkyMap = null; // the map whose skyline is in the WORLD buffers (finalizeWorld trims it)
function efcYvTrimFar(ck = 'far') {
  if (!MAPL.id || efcYvSkyMap !== MAPL.id) return;
  efcYvSkyMap = null;
  const b = MAP_DEFS[MAPL.id].bounds;
  const S = EFC_YV_VIEW, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, hx = (b.x1 - b.x0) / 2 + S.side, hz = (b.z1 - b.z0) / 2 + S.side, cy = (S.y0 + S.y1) / 2, hy = (S.y1 - S.y0) / 2;
  for (const [key, e] of [...WORLD.bufs]) {
    if (e.ck !== ck || e.cls !== 1 || !e.g.ni || LIVING.has(e.mat)) continue;
    const g = e.g, P = g.P, seen = [], sector = []; let kept = 0;
    for (let i = 0; i < g.ni; i += 3) {
      const a = g.I[i] * 3, q = g.I[i + 1] * 3, r = g.I[i + 2] * 3;
      const ux = P[q] - P[a], uy = P[q + 1] - P[a + 1], uz = P[q + 2] - P[a + 2], vx = P[r] - P[a], vy = P[r + 1] - P[a + 1], vz = P[r + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      // the corner of the view box furthest along the normal is still behind the face: seen from nowhere
      if ((cx - P[a]) * nx + (cy - P[a + 1]) * ny + (cz - P[a + 2]) * nz + hx * Math.abs(nx) + hy * Math.abs(ny) + hz * Math.abs(nz) <= 0) continue;
      const ang = Math.atan2((P[a + 2] + P[r + 2]) / 2 - cz, (P[a] + P[r]) / 2 - cx) / TAU + 0.5;
      seen.push(i); sector.push(Math.min(EFC_YV_SECTORS - 1, Math.floor(ang * EFC_YV_SECTORS))); kept++;
    }
    const split = kept >= 16000, parts = new Map(); // (under that, finalizeWorld makes one mesh of the material anyway)
    for (let k = 0; k < kept; k++) {
      const s = split ? sector[k] : 0; let o = parts.get(s); if (!o) parts.set(s, o = { g: new GeoBuf(1024, 2048), at: new Int32Array(g.nv).fill(-1) });
      for (let j = 0; j < 3; j++) {
        const v = g.I[seen[k] + j]; let n = o.at[v];
        if (n < 0) o.at[v] = n = o.g.vert(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], g.N[v * 3], g.N[v * 3 + 1], g.N[v * 3 + 2], g.U[v * 2], g.U[v * 2 + 1], g.C[v * 3], g.C[v * 3 + 1], g.C[v * 3 + 2], g.A[v]);
        if (o.g.ni + 1 > o.g.ic) o.g.reserve(0, 3);
        o.g.I[o.g.ni++] = n;
      }
    }
    WORLD.bufs.delete(key);
    for (const [s, o] of parts) WORLD.bufs.set(`${e.mat}|1|${ck}${split ? ':' + s : ''}`, { mat: e.mat, cls: 1, ck: ck + (split ? ':' + s : ''), g: o.g });
  }
}
/* ---------- The skyline of one district ----------
   o.origin: the district map's origin in city coordinates; o.rot: angle from map axes to city axes; o.clear(x, z): true where the map
   itself (and its own scenery) stands, in map coordinates: nothing is built there. o.seed varies the houses between districts. */
function efcYvSkyline(o = {}) {
  const M = DECOR, P = EFC_YANTOV, [ox, oz] = o.origin || [0, 0], c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), R = rngOf(o.seed || 7700);
  const toMap = (x, z) => { const dx = x - ox, dz = z - oz; return [dx * c + dz * s, -dx * s + dz * c]; };
  const clear = o.clear || (() => false), yaw = -(o.rot || 0);
  const put = (x, z, fn, rot = 0) => { const [mx, mz] = toMap(x, z); if (clear(mx, mz)) return false; M.save().move(mx, efcYvGround(x, z), mz).rotY(yaw + rot); fn(); M.restore(); return true; };
  WORLD.force = 'far'; efcYvSkyMap = MAPL.id;
  // land: the bay's arms, the east ridge, the two hills (the district's own ground plane covers the flat city)
  M.save().color(P.hill).local(1); M.cls = 1;
  const patch = (x0, x1, z0, z1, nu, nv) => M.surf('rock', nu, nv, (u, v) => { const x = lerp(x0, x1, u), z = lerp(z0, z1, v), [mx, mz] = toMap(x, z); return [mx, efcYvGround(x, z) - 0.6 * (1 - smoothstep(0, 0.04, Math.min(u, 1 - u, v, 1 - v))), mz]; }, { uL: (x1 - x0) / 3, vL: (z1 - z0) / 3, flipN: true }); // (u along x, v along z: flipped to face up)
  patch(-440, 330, -460, -238, 96, 28); patch(-440, 330, 238, 460, 96, 28); patch(320, 600, -460, 460, 20, 60);
  patch(EFC_YANTOV.citadel[0] - 90, EFC_YANTOV.citadel[0] + 90, EFC_YANTOV.citadel[1] - 90, EFC_YANTOV.citadel[1] + 90, 18, 18);
  patch(EFC_YANTOV.cathedral[0] - 58, EFC_YANTOV.cathedral[0] + 58, EFC_YANTOV.cathedral[1] - 58, EFC_YANTOV.cathedral[1] + 58, 12, 12);
  M.restore();
  // landmarks
  const near = (x, z, p, r) => Math.hypot(x - p[0], z - p[1]) < r;
  put(P.cathedral[0], P.cathedral[1], () => efcYvCathedral(M), 0.12);
  put(P.belltower[0], P.belltower[1], () => efcYvBellTower(M), 0.3);
  put(P.citadel[0], P.citadel[1], () => efcYvCitadel(M), -0.2);
  [[0, 0, 9, 104, 18], [22, -14, 11, 82, 0], [-18, 16, 8, 66, 0], [14, 26, 12, 58, 0], [-26, -12, 10, 50, 0], [34, 12, 8, 44, 0], [-8, -30, 9, 72, 0]]
    .forEach(([dx, dz, w, h, mast], i) => put(P.towers[0] + dx, P.towers[1] + dz, () => efcYvTower(M, R, w, w * (0.8 + (i % 3) * 0.15), h, mast), 0.1 * i));
  // the city: a grid of plots, the old town near the harbour and the cathedral, concrete blocks further out (never
  // round the citadel: its hill stays open and only low houses stand below it, so it shows over the roofs); a stretch of the bay's arms
  for (let x = 36; x < 336; x += 13) for (let z = -330; z < 330; z += 12) {
    const jx = x + R.range(-3, 3), jz = z + R.range(-3, 3), arm = Math.abs(jz) > 245, rr = R();
    if (near(jx, jz, P.cathedral, 30) || near(jx, jz, P.belltower, 9) || near(jx, jz, P.citadel, 62) || near(jx, jz, P.towers, 52)) continue;
    if (arm && (rr < 0.55 || jx > 230)) continue;
    const outer = !near(jx, jz, P.citadel, 130) && (jx > 215 || Math.hypot(jx - P.towers[0], jz - P.towers[1]) < 110), rot = R() < 0.5 ? 0 : Math.PI / 2;
    if (outer && R() < 0.55) { const w = R.range(24, 40), d = R.range(10, 13), h = 3 * (5 + Math.floor(R() * 5)); put(jx, jz, () => efcYvBlock(M, R, w, d, h), rot); }
    else { const w = R.range(7, 12), d = R.range(7, 10), h = R.pick([6, 6.5, 9, 9.5, 12]); put(jx, jz, () => efcYvHouse(M, R, w, d, h), rot); }
  }
  // houses on the bay's arms out towards the sea
  for (let i = 0; i < 90; i++) {
    const x = R.range(-330, 36), z = (R() < 0.5 ? 1 : -1) * R.range(262, 340);
    if (efcYvGround(x, z) < 1) continue;
    const w = R.range(7, 11), d = R.range(6, 9); put(x, z, () => efcYvHouse(M, R, w, d, R.pick([6, 6.5, 9])), R() * 0.4);
  }
  WORLD.force = null;
}
/* Collision of a gable roof, in the roof's own frame (ridge along x, eaves at z = -span / 2 and span / 2, y = 0 at the eaves): steps that
   follow both slopes to about 0.2 m. The single box at half height it replaces (slateRoof 02l, alpineRoof 02i) left the Marksman floating
   over the eaves or buried to the chest near the ridge. */
function efcRoofCol(M, len, span, rise, lift = 0) {
  const n = Math.max(1, Math.ceil(rise / 0.42)), dh = rise / n;
  for (let k = 0; k < n; k++) { const hz = (span / 2) * (1 - k / n) - (k ? 0 : 0.3); M.col(0, len, 0, (k + 0.5) * dh + lift, -hz, hz, 'concrete'); }
}
/* Glyph font of the Yantis script (signs, posters, graffiti are written in it): loaded early so the first map that draws it has it */
if (typeof document !== 'undefined' && document.fonts && typeof FontFace !== 'undefined') {
  try { const f = new FontFace('EFC Yantis', 'url("assets/fonts/efc-osd/EFC-Yantis.woff2")'); document.fonts.add(f); f.load().catch(() => null); } catch (e) { /* no font loading (tests without a page) */ }
}
