/* LoYa mission map "River checkpoint" (id 'river'): an Occupier customs post on a road bridge over a gorge, for the campaign's checkpoint
   operations. 128 m square (x, z in -64..64; x east, z south). The banks and the road are at y 5, the riverbed at y 0.6 and the shallow
   stream below it, so nothing lies under y 0 (the baked light volume starts there). Three ways across: the road bridge, the footbridge and
   the riverbed; the customs hall also has a tunnel from the riverbed to its cellar.
   This file: the terrain, the gorge, the crossings and the tunnel. 94e2: the building kit and the eight enterable buildings. 94e3: the
   checkpoint, the yard, trees and set dressing. 94e4: raid data and map definition. */
const EFC_RV = { bank: 5, bed: 0.6, water: 0.3, N: null, R: null,
  tint: { cliff: [0.86, 0.82, 0.76], rim: [0.86, 0.76, 0.62], wall: [0.9, 0.85, 0.76], ashlar: [0.84, 0.78, 0.68], conc: [0.62, 0.62, 0.6], olive: [0.36, 0.38, 0.32], chair: [0.42, 0.29, 0.19] },
  // gorge outline between the walls: [x0, x1, z0, z1]
  gorge: [[-10, 14, -88, -20], [-12, 12, -20, 20], [-15, 10, 20, 88]],
  // level ground under the raid starts and other loose builds: [x0, x1, z0, z1]
  flats: [[49, 58, 47.4, 53], [55, 61, -57, -45], [-59, -53, -61, -49], [-61, -55, 51, 63]],
};
/* Smooth noise, 0 to 1: one cell per unit of u and v, oct octaves (4 at most) */
function efcRvNoise(seed) { const n = makeNoise(seed); return (u, v, oct) => n.fbm(u / 32, v / 32, 32, 32, oct); }
/* Side shift of the river past the map's ends: it bends out of sight behind the hills */
function efcRvBend(z) { const a = Math.max(0, Math.abs(z) - 66); return Math.min(a * a * 0.012, a * 0.9) * (z > 0 ? -1 : 1); }
/* Height of the banks (no gorge): level by the road, a rise in the olive grove, two terraces in the south-east, hills past the edge */
function efcRvBankRaw(x, z) {
  const N = EFC_RV.N || (EFC_RV.N = efcRvNoise(9421));
  let y = EFC_RV.bank;
  y += 1.7 * smoothstep(-22, -44, x) * smoothstep(-30, -46, z);
  const gap = clamp(1 - Math.abs(x - 41.5) / 2, 0, 1) > 0 ? 3.5 : 1, up = smoothstep(16, 23, x);
  y += up * 0.95 * (clamp((z - 36 + gap) / gap, 0, 1) + clamp((z - 47 + gap) / gap, 0, 1));
  const out = Math.max(Math.abs(x), Math.abs(z)) - 63;
  if (out > 0) {
    const r = hyp(x, z), n = N(x * 0.012 + 40, z * 0.012 + 40, 4), road = smoothstep(7, 34, Math.abs(z + Math.max(0, Math.abs(x) - 110) * 0.35));
    y += (smoothstep(0, 60, out) * (4 + 16 * n) + smoothstep(90, 330, r) * (12 + 62 * n)) * (0.06 + 0.94 * Math.max(road, smoothstep(150, 260, Math.abs(x))));
  }
  return y;
}
function efcRvBank(x, z) {
  let y = efcRvBankRaw(x, z);
  for (const [a, b, c, d] of EFC_RV.flats) { const o = hyp(Math.max(0, a - x, x - b), Math.max(0, c - z, z - d)); if (o < 3) y = lerp(efcRvBankRaw((a + b) / 2, (c + d) / 2), y, smoothstep(0, 3, o)); }
  return y;
}
/* The riverbed: the stream channel at x -3..4, gravel banks beside it */
function efcRvBed(x, z) {
  const N = EFC_RV.N, w = Math.sin(z * 0.11) * 0.7 + Math.sin(z * 0.047 + 2) * 0.8, d = Math.max(-3 + w - x, x - 4 - w * 0.5), n = N(x * 0.21 + 9, z * 0.21 + 9, 2) - 0.5;
  if (x < -4.4 && z > 43 && z < 59) return EFC_RV.bed; // the mill's yard
  return clamp(smoothstep(0, 1.6, d) * EFC_RV.bed + (d > 0 ? n * 0.3 * smoothstep(0.6, 3, d) : 0), 0, 0.85);
}
const efcRvIn = (x, z, r) => Math.min(x - r[0], r[1] - x, z - r[2], r[3] - z);
/* Ground height. A cut goes down over one metre around its outline; solid walls stand on that metre (efcRvWalls), so nobody sees the slope */
function efcRvH(x, z) {
  const X = x - efcRvBend(z), top = efcRvBank(x, z);
  let d = -9; for (const r of EFC_RV.gorge) d = Math.max(d, efcRvIn(X, z, r));
  let y = top;
  if (d > -1) y = lerp(top, efcRvBed(X, z), clamp(d + 1, 0, 1));
  if (x > 8 && x < 15 && z > -59 && z < -41) { // the cart track down the east wall, level with the bank at its top
    const t = lerp(EFC_RV.bed, EFC_RV.bank, clamp((z + 58) / 11, 0, 1)), k = clamp(x - 8, 0, 1) * clamp(-41 - z, 0, 1);
    y = x >= 14 && z > -47 && z < -42 ? top : Math.max(y, lerp(y, t, k));
  }
  // the tunnel (its floor climbs to the cellar) and the cellar of the customs hall
  for (const [r, f] of [[[-19.5, -11, 15, 17], lerp(1.6, EFC_RV.bed, clamp((x + 19) / 7, 0, 1))], [[-27, -19, 12, 21], 1.6]]) { const q = efcRvIn(x, z, r); if (q > -1) y = Math.min(y, lerp(top, f, clamp(q + 1, 0, 1))); }
  return y;
}

/* Builds at y 0 with the map kits (they all start from flat ground at 0), then lifts everything that was made to height y: drawn parts,
   collisions, ramps, lamps, cloth, physics props and low-poly parts. The relief reads 0 meanwhile, as on a flat map. */
function efcRvLift(y, fn) {
  const nv = new Map(); for (const [k, b] of WORLD.bufs) nv.set(k, b.g.nv);
  const lists = [COL, OCC, RAMPS, LAMPS, FABRICS, PHYS.bodies, PHYS.pcols, EFC_LM.parts, MAPL.root.children], n = lists.map((l) => l.length), on = RELIEF.on;
  RELIEF.on = false;
  let out; try { out = fn(); } finally { RELIEF.on = on; }
  if (!y) return out;
  for (const [k, b] of WORLD.bufs) for (let i = nv.get(k) || 0; i < b.g.nv; i++) b.g.P[i * 3 + 1] += y;
  const each = (i, f) => { for (let k = n[i]; k < lists[i].length; k++) f(lists[i][k]); }, bb = (c) => { c.y0 += y; c.y1 += y; if (c.o) { c.o[2] += y; c.o[3] += y; } };
  each(0, bb); each(1, bb); each(6, bb);
  each(2, (r) => { r.h0 += y; r.h1 += y; });
  each(3, (l) => { l.y += y; });
  each(4, (f) => { for (const p of f.P) p[1] += y; });
  each(5, (b) => { b.p.y += y; b.origin.y += y; });
  each(7, (p) => { p[2] = new THREE.Matrix4().makeTranslation(0, y, 0).multiply(p[2]); });
  each(8, (o) => { o.position.y += y; if (!o.matrixAutoUpdate) o.updateMatrix(); });
  return out;
}
/* The same at the ground height of (x, z): a tree, a rock, a bench */
function efcRvOn(x, z, fn) { return efcRvLift(reliefAt(x, z), fn); }

/* ---------- The gorge ---------- */
/* One stretch of rock face from (ax, az) to (bx, bz), foot to rim, the gorge on its (nx, nz) side; the rim covers the metre of solid wall */
function efcRvFace(ax, az, bx, bz, nx, nz, seed, o = {}) {
  const M = DECOR, N = EFC_RV.N, L = hyp(bx - ax, bz - az), nu = Math.max(2, Math.round(L / 0.9)), rim = o.rim || 1.15, bend = (z) => (o.bend ? efcRvBend(z) : 0);
  const f = (u, v) => {
    const x = lerp(ax, bx, u), z = lerp(az, bz, u), s = u * L + seed * 7, top = o.top ? o.top(u) : Math.max(...[-1.3, 0, 1.3].map((k) => reliefAt(x + bend(z) - nx * 1.2 + nz * k, z - nz * 1.2 + nx * k))) + 0.06;
    const h = Math.min(1, v / 0.8), y = lerp(-0.1, top, h), edge = Math.min(1, u * L, (1 - u) * L);
    const ledge = N(s * 0.16, Math.floor(h * 4.99) * 0.7 + seed, 2), grain = N(s * 0.5 + 20, h * 3 + seed, 2);
    const out = v > 0.8 ? lerp(0.12, -rim, (v - 0.8) / 0.2) : (0.12 + (1 - h) * 0.35 + ledge * 0.55 * (1 - h * 0.6) + (grain - 0.5) * 0.3) * edge;
    return [x + nx * out + bend(z), y + (v > 0.8 ? 0.02 : 0), z + nz * out];
  };
  // flipN turns the normal towards the gorge and up, whichever way the stretch runs
  const e = 0.01, p = f(0.5, 0.4), a = f(0.5 + e, 0.4), b = f(0.5, 0.4 + e), n0 = (a[1] - p[1]) * (b[2] - p[2]) - (a[2] - p[2]) * (b[1] - p[1]), n2 = (a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0]);
  M.save().color(EFC_RV.tint.cliff).world(1); M.aoFn = (x, y) => lerp(0.62, 1, smoothstep(0, 3.5, y));
  const flipN = n0 * nx + n2 * nz < 0;
  M.surf('rvcliff', nu, 12, (u, v) => f(u, v * 0.8), { flipN, uL: L, vL: 5 });
  M.color(EFC_RV.tint.rim); M.surf('dirt', nu, 3, (u, v) => f(u, 0.8 + v * 0.2), { flipN, uL: L, vL: 1.2 });
  M.restore(); M.aoFn = null;
}
/* Solid metre around the gorge, the tunnel and the cart track; [x0, x1, z0, z1, top] */
function efcRvWalls() {
  const B = EFC_RV.bank, col = (x0, x1, z0, z1, y1 = B, y0 = -0.5) => WORLD.col({ x0, x1, y0, y1, z0, z1 }, 'concrete');
  col(-11, -10, -70, -20); col(-13, -10, -21, -20); col(-13, -12, -20, 15); col(-13, -12, 17, 20); col(-16, -12, 19, 20); col(-16, -15, 20, 70);
  col(14, 15, -70, -47); col(14, 15, -42, -19); col(12, 15, -20, -19); col(12, 13, -19, 21); col(10, 13, 20, 21); col(10, 11, 21, 70);
  // the cart track: its outer edge steps up with it (a low kerb), the end of its landing is a wall
  for (let z = -58; z < -41; z++) { const t = reliefAt(9.5, z + 0.5); col(8, 9, z, z + 1, t + 0.4); }
  col(8, 14, -42, -41);
  const F = (...a) => efcRvFace(...a), far = { bend: true, rim: 2.4 };
  F(-10, -87, -10, -64, 1, 0, 1, far); F(-10, -64, -10, -20, 1, 0, 2); F(-10, -20, -12, -20, 0, 1, 3);
  F(-12, -20, -12, -5.2, 1, 0, 4); F(-12, 5.2, -12, 13.4, 1, 0, 5); F(-12, 18.6, -12, 20, 1, 0, 6); F(-12, 20, -15, 20, 0, 1, 7); F(-15, 20, -15, 64, 1, 0, 8); F(-15, 64, -15, 87, 1, 0, 9, far);
  F(14, -87, 14, -64, -1, 0, 10, far); F(14, -64, 14, -47.5, -1, 0, 11); F(14, -41.5, 14, -20, -1, 0, 12); F(14, -20, 12, -20, 0, -1, 13); // (the wall turns to the bridge)
  F(12, -20, 12, -5.2, -1, 0, 14); F(12, 5.2, 12, 20, -1, 0, 15); F(12, 20, 10, 20, 0, -1, 16); F(10, 20, 10, 64, -1, 0, 17); F(10, 64, 10, 87, -1, 0, 18, far);
  // the side of the cart track
  F(8, -58, 8, -41, -1, 0, 19, { rim: 1.1, top: (u) => reliefAt(9.5, lerp(-58, -41.6, u)) + 0.4 }); F(8, -41, 14, -41, 0, 1, 20, { rim: 1.1, top: () => B + 0.05 });
}
/* Dry-stone wall: cover along the rim and between the terraces; follows the ground in steps of 4 m */
function efcRvDry(x0, x1, z0, z1, h = 0.95, o = {}) {
  const alongX = x1 - x0 >= z1 - z0, L = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 4)), M = DECOR, R = EFC_RV.R;
  for (let i = 0; i < n; i++) {
    const a = (alongX ? x0 : z0) + (L * i) / n, b = (alongX ? x0 : z0) + (L * (i + 1)) / n, q = alongX ? [a, b, z0, z1] : [x0, x1, a, b];
    const y = o.y !== undefined ? o.y : Math.min(reliefAt(q[0], q[2]), reliefAt(q[1], q[3]), reliefAt((q[0] + q[1]) / 2, (q[2] + q[3]) / 2)), top = y + h + (o.y !== undefined ? 0 : R.range(-0.07, 0.07));
    box('drystone', q[0], q[1], y - 0.4, top, q[2], q[3], { tint: EFC_RV.tint.wall, aoBase: y, m: 'concrete' });
    // the coping: flat stones laid across the top
    M.save().color([0.82, 0.77, 0.68]).local(1);
    for (let s = a; s < b - 0.2;) { const w = Math.min(R.range(0.4, 0.75), b - s), y1 = top + R.range(0.07, 0.12); if (alongX) M.boxB('stone', s, s + w - 0.03, top - 0.01, y1, z0 - 0.05, z1 + 0.05, { bevel: 0.02 }); else M.boxB('stone', x0 - 0.05, x1 + 0.05, top - 0.01, y1, s, s + w - 0.03, { bevel: 0.02 }); s += w; }
    M.restore();
  }
}
/* Walls along both rims, open where a way down, a bridge or a door meets the bank */
function efcRvRims() {
  const w = (x, dir, runs) => { for (const [a, b] of runs) efcRvDry(Math.min(x, x + dir * 0.45), Math.max(x, x + dir * 0.45), a, b); };
  w(-10.35, -1, [[-64, -46], [-42, -25], [-22.4, -20.6]]); w(-12.35, -1, [[-20, -4.6], [4.6, 19.4]]); w(-15.35, -1, [[20.4, 38.6], [41.4, 46], [56, 64]]);
  w(14.35, 1, [[-64, -47.4], [-41.6, -34], [-30, -20.4]]); w(12.35, 1, [[-19.4, -4.6], [4.6, 20.4]]); w(10.35, 1, [[25, 38.6], [41.4, 64]]);
}

/* ---------- The crossings ---------- */
/* Road bridge: three stone vaults on two piers, the road on top, stone parapets */
function efcRvBridge() {
  const M = DECOR, T = EFC_RV.tint.ashlar, B = EFC_RV.bank, hz = 4.4, base = B - 0.75, spring = 2.3, spans = [[-12, -5.6], [-4.4, 4.9], [6.1, 12]];
  WORLD.col({ x0: -13, x1: 13, y0: base, y1: B, z0: -hz, z1: hz }, 'concrete');
  for (const [x0, x1] of [[-5.6, -4.4], [4.9, 6.1]]) {
    box('ashlar', x0, x1, -0.4, base, -hz, hz, { tint: T, m: 'concrete' });
    for (const s of [-1, 1]) { // cutwaters
      M.save().color(T).world(1); const xc = (x0 + x1) / 2, z = s * hz, zt = s * (hz + 0.8);
      M.quad('ashlar', [x0, -0.4, z], [xc, -0.4, zt], [xc, 2.4, zt], [x0, 2.4, z], [-0.8, 0, s * 0.6]); M.quad('ashlar', [xc, -0.4, zt], [x1, -0.4, z], [x1, 2.4, z], [xc, 2.4, zt], [0.8, 0, s * 0.6]);
      M.quad('ashlar', [x0, 2.4, z], [xc, 2.4, zt], [x1, 2.4, z], [xc, 3.1, z], [0, 0.8, s * 0.6]);
      M.restore(); WORLD.col({ x0, x1, y0: -0.4, y1: 2.4, z0: Math.min(z, zt), z1: Math.max(z, zt) }, 'concrete');
    }
  }
  const arch = (x0, x1, t) => { const a = Math.PI * (1 - t); return [(x0 + x1) / 2 + Math.cos(a) * (x1 - x0) / 2, spring + Math.sin(a) * (base - 0.12 - spring)]; };
  for (const [x0, x1] of spans) for (let i = 0; i < 14; i++) {
    const [xa, ya] = arch(x0, x1, i / 14), [xb, yb] = arch(x0, x1, (i + 1) / 14), nx = (x0 + x1) / 2 - (xa + xb) / 2, l = hyp(nx, 2);
    M.save().color(T).world(1);
    for (const s of [-1, 1]) M.quad('ashlar', [xa, ya, s * hz], [xb, yb, s * hz], [xb, B, s * hz], [xa, B, s * hz], [0, 0, s]);
    M.color([0.66, 0.61, 0.53]); M.quad('ashlar', [xa, ya, -hz], [xb, yb, -hz], [xb, yb, hz], [xa, ya, hz], [nx / l, -2 / l, 0]);
    // the ring of arch stones
    M.color(i % 2 ? [0.92, 0.87, 0.77] : [0.8, 0.74, 0.65]).local(1);
    for (const s of [-1, 1]) { const u = (x, y) => { const cx = (x0 + x1) / 2, dx = x - cx, dy = y - spring, q = hyp(dx, dy) || 1; return [x + (dx / q) * 0.38, Math.min(B - 0.05, y + (dy / q) * 0.38)]; }, [xc, yc] = u(xb, yb), [xd, yd] = u(xa, ya); M.quad('ashlar', [xa, ya, s * (hz + 0.04)], [xb, yb, s * (hz + 0.04)], [xc, yc, s * (hz + 0.04)], [xd, yd, s * (hz + 0.04)], [0, 0, s]); }
    M.restore();
  }
  // abutments: dressed stone against the rock on both banks
  for (const s of [-1, 1]) { const f = s * 12; box('ashlar', Math.min(f, f + s * 1.1), Math.max(f, f + s * 1.1), -0.4, B, -5.6, 5.6, { tint: T, m: 'concrete' }); }
  // spandrel course and parapets
  for (const s of [-1, 1]) {
    M.save().color([0.88, 0.83, 0.73]).world(1); M.boxB('ashlar', -13, 13, B - 0.22, B - 0.02, Math.min(s * hz, s * (hz + 0.12)), Math.max(s * hz, s * (hz + 0.12)), { bevel: 0.03 }); M.restore();
    box('ashlar', -13.4, 13.4, B, B + 0.9, Math.min(s * 3.95, s * hz), Math.max(s * 3.95, s * hz), { tint: T, aoBase: B, m: 'concrete' });
    M.save().color([0.9, 0.85, 0.76]).world(1); M.boxB('ashlar', -13.5, 13.5, B + 0.9, B + 1.02, s * 4.17 - 0.3, s * 4.17 + 0.3, { bevel: 0.03 }); M.restore();
    for (const x of [-13.4, 13.4]) { box('ashlar', x - 0.35, x + 0.35, B, B + 1.35, s * 4.17 - 0.35, s * 4.17 + 0.35, { tint: T, aoBase: B, m: 'concrete' }); }
  }
  M.save().color([0.5, 0.5, 0.5]).world(1); M.quad('asphalt', [-13.2, B + 0.02, -3.95], [13.2, B + 0.02, -3.95], [13.2, B + 0.02, 3.95], [-13.2, B + 0.02, 3.95], [0, 1, 0]);
  M.color([0.8, 0.78, 0.7]); M.cls = 1; for (let x = -11.5; x < 12; x += 4) M.quad('paint', [x, B + 0.03, -0.06], [x + 2, B + 0.03, -0.06], [x + 2, B + 0.03, 0.06], [x, B + 0.03, 0.06], [0, 1, 0]);
  M.restore();
}
/* A flight of stone steps down the gorge wall along z with its stone parapet on side sx, and the landing at the top */
function efcRvSteps(x0, x1, zTop, zFoot, sx) {
  const B = EFC_RV.bank, z0 = Math.min(zTop, zFoot), z1 = Math.max(zTop, zFoot), up = zTop > zFoot, T = [0.84, 0.79, 0.7], x = sx > 0 ? x1 : x0;
  ramp(x0, x1, z0, z1, 'z', up ? EFC_RV.bed : B, up ? B : EFC_RV.bed, 'stone', T, { mat: 'stone' });
  const la = up ? zTop : zTop - 2.6, lb = up ? zTop + 2.6 : zTop;
  box('stone', x0, x1, -0.2, B, la, lb, { tint: T, m: 'concrete' });
  for (let z = z0; z < z1 - 0.01; z += 1.1) { const zm = Math.min(z1, z + 1.1), h = lerp(up ? EFC_RV.bed : B, up ? B : EFC_RV.bed, clamp(((z + zm) / 2 - z0) / (z1 - z0), 0, 1)); box('drystone', x - 0.18, x + 0.18, -0.2, h + 0.95, z, zm, { tint: EFC_RV.tint.wall, m: 'concrete' }); }
  box('drystone', x - 0.18, x + 0.18, -0.2, B + 0.95, la, lb, { tint: EFC_RV.tint.wall, m: 'concrete' });
  const ze = up ? lb : la; box('drystone', x0, x1, -0.2, B + 0.95, ze - 0.18, ze + 0.18, { tint: EFC_RV.tint.wall, m: 'concrete' });
}
/* Timber footbridge on two trestles */
function efcRvFootbridge() {
  const M = DECOR, B = EFC_RV.bank, x0 = -16, x1 = 11, W = [0.56, 0.45, 0.34], R = EFC_RV.R;
  WORLD.col({ x0, x1, y0: B - 0.2, y1: B + 0.02, z0: 39, z1: 41 }, 'wood');
  M.save().local(1);
  for (let x = x0; x < x1 - 0.05; x += 0.27) { const k = R.range(0.82, 1.08); M.color(W.map((c) => c * k)); M.boxB('timber', x, x + 0.25, B - 0.05, B + 0.02 + R() * 0.012, 38.95 + R() * 0.08, 41.05 - R() * 0.08); }
  M.color([0.42, 0.33, 0.25]); for (const z of [39.2, 40.8]) M.boxB('timber', x0, x1, B - 0.35, B - 0.05, z - 0.1, z + 0.1);
  M.restore();
  for (const x of [-8.5, 5.5]) {
    for (const z of [39.15, 40.85]) box('timber', x - 0.14, x + 0.14, -0.3, B - 0.35, z - 0.14, z + 0.14, { tint: [0.42, 0.33, 0.25], m: 'wood' });
    M.save().color([0.4, 0.31, 0.24]).local(1); M.boxB('timber', x - 0.12, x + 0.12, B - 0.55, B - 0.33, 38.8, 41.2); M.boxB('timber', x - 0.08, x + 0.08, 1.9, 2.1, 39.0, 41.0);
    for (const s of [-1, 1]) { M.save().move(x, 3.3, 40).rotX(s * 0.62); M.boxB('timber', -0.05, 0.05, -1.35, 1.35, -0.06, 0.06); M.restore(); }
    M.restore();
  }
  efcRvLift(B, () => { for (const z of [39.05, 40.95]) efcRvRail(x0 + 0.6, x1 - 0.6, z - 0.04, z + 0.04, 0, W); });
}
/* Wooden or steel guard rail: posts, two bars, and an invisible box that stops soldiers, not bullets */
function efcRvRail(x0, x1, z0, z1, y, tint, mat = 'timber') {
  const M = DECOR, alongX = x1 - x0 > z1 - z0, L = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 1.6)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = mat === 'timber' ? 0.045 : 0.025;
  glassWall(x0, x1, y, y + 1.05, z0, z1);
  M.save().color(tint).local(1); M.cls = 1;
  for (const h of [0.5, 0.98]) M.boxB(mat, alongX ? x0 : cx - r, alongX ? x1 : cx + r, y + h - r, y + h + r, alongX ? cz - r : z0, alongX ? cz + r : z1);
  for (let i = 0; i <= n; i++) { const px = alongX ? lerp(x0, x1, i / n) : cx, pz = alongX ? cz : lerp(z0, z1, i / n); M.boxB(mat, px - r * 1.2, px + r * 1.2, y - 0.05, y + 1.05, pz - r * 1.2, pz + r * 1.2); }
  M.restore();
}
/* Tunnel from the riverbed to the cellar of the customs hall, its stone portal and grille gate; the cellar's walls */
function efcRvTunnel() {
  const M = DECOR, B = EFC_RV.bank, T = [0.74, 0.69, 0.6], S = { tint: T, m: 'concrete' };
  for (const [z0, z1] of [[13.9, 15], [17, 18.1]]) box('stone', -18, -11.9, 0, B + 0.02, z0, z1, S);
  box('stone', -18, -11.9, 3.75, B + 0.02, 15, 17, S); box('stone', -19, -18, 3.75, B - 0.14, 15, 17, S);
  // portal: dressed jambs, lintel and a grille gate left open
  const A = { tint: EFC_RV.tint.ashlar, m: 'concrete' };
  for (const [z0, z1] of [[13.3, 15], [17, 18.7]]) box('ashlar', -12, -11.65, -0.2, 4.4, z0, z1, A);
  box('ashlar', -12, -11.6, 3.3, 4.4, 14.9, 17.1, A); box('ashlar', -12, -11.5, 4.4, 4.62, 13.2, 18.8, A);
  M.save().move(-11.75, 0.62, 15.05).rotY(-0.5).color([0.2, 0.17, 0.15]).local(1); M.cls = 1;
  for (let i = 0; i <= 8; i++) M.boxB('rust', 0.04 + i * 0.2, 0.07 + i * 0.2, 0, 2.6, -0.015, 0.015); for (const y of [0.1, 1.3, 2.5]) M.boxB('rust', 0.02, 1.7, y, y + 0.05, -0.02, 0.02);
  M.restore();
  // cellar walls
  box('stone', -28, -27, 1, B - 0.14, 11, 22, S); box('stone', -27, -19, 1, B - 0.14, 11, 12, S); box('stone', -27, -19, 1, B - 0.14, 21, 22, S);
  box('stone', -19, -18, 1, B - 0.14, 11, 15, S); box('stone', -19, -18, 1, B - 0.14, 17, 22, S);
  M.save().color([0.62, 0.58, 0.52]).world(1); M.quad('pavers', [-27, 1.63, 12], [-19, 1.63, 12], [-19, 1.63, 21], [-27, 1.63, 21], [0, 1, 0]); M.restore();
  for (const [x, z, y] of [[-14.5, 16, 3.7], [-22.5, 14.2, 4.8], [-22.5, 18.8, 4.8]]) { M.save().move(x, y, z).color([0.3, 0.3, 0.28]).local(1); M.cls = 1; M.boxB('steel', -0.1, 0.1, -0.08, 0, -0.1, 0.1); M.color([1, 0.86, 0.6]); M.cyl('bulb', 0.05, 0.12, 8); M.restore(); M.lamp(x, y - 0.25, z, [1, 0.78, 0.5], 1.5, 7, 0.3); }
}

/* ---------- Ground and water ---------- */
/* Past the map's ends an old stone dam with three arches closes the gorge: the river comes and goes through its dark openings */
function efcRvDam(z, s) {
  const M = DECOR, g = EFC_RV.gorge[z < 0 ? 0 : 2], b = efcRvBend(z), x0 = g[0] + b - 2.5, x1 = g[1] + b + 2.5, top = EFC_RV.bank + 1.4, z0 = z - 0.8, z1 = z + 0.8, S = { tint: EFC_RV.tint.wall, collide: false }, c = b + 0.5, wall = (a, e, y0, y1) => box('stone', a, e, y0, y1, z0, z1, S);
  let cur = x0; for (const k of [-6, 0, 6]) { wall(cur, c + k - 1.9, -0.3, 3.2); cur = c + k + 1.9; } wall(cur, x1, -0.3, 3.2); wall(x0, x1, 3.2, top);
  box('ashlar', x0, x1, top, top + 0.25, z0 - 0.15, z1 + 0.15, { tint: EFC_RV.tint.ashlar, collide: false });
  M.save().color([0.05, 0.05, 0.05]).local(1); M.cls = 1; M.boxB('dark', c - 8.2, c + 8.2, -0.3, 3.3, Math.min(z + s * 0.7, z + s * 0.8), Math.max(z + s * 0.7, z + s * 0.8)); M.restore();
  M.save().color(EFC_RV.tint.ashlar).local(1); M.cls = 1; for (const k of [-6, 0, 6]) for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI; M.save().move(c + k + Math.cos(a) * 1.95, 1.75 + Math.sin(a) * 1.5, z - s * 0.84).rotZ(a - Math.PI / 2); M.boxB('ashlar', -0.33, 0.33, -0.2, 0.45, -0.06, 0.06); M.restore(); } M.restore();
}
function efcRvGround() {
  const sp = new Splat();
  sp.rect(0, -90, 90, -3.6, 3.6, 0.35, 1, 0.5); // the road
  for (const [a, b, s] of [[-90, -13.5, 1], [13.5, 90, 1]]) for (const z of [-5.2, 5.2]) sp.rect(1, a, b, z - 1.4, z + 1.4, 0.5, 0.7 * s, 1); // gravel shoulders
  sp.poly(1, [[-9.6, -90], [13.6, -90], [13.6, -20], [11.6, -20], [11.6, 20], [9.6, 20], [9.6, 90], [-14.6, 90], [-14.6, 20], [-11.6, 20], [-11.6, -20], [-9.6, -20]], 0.5, 0.85, 1); // riverbed
  // tracks: to the yard, the cells, the starts, the barn, the footbridge, the terraces
  const P = (pts, r = 1.5, k = 0.85) => sp.path(1, pts, r, 0.7, k, 1.2);
  P([[-51, 4], [-51, 12]], 2); P([[-41, 21], [-38, 27], [-28, 28], [-18, 40], [-16, 40]]); P([[-58, 60], [-46, 48], [-30, 42], [-18, 40]], 1.1); P([[-33, -4], [-33, -14]], 1.8); P([[-26, -17], [-17, -20], [-12, -24]], 1.1);
  P([[-56, -58], [-46, -30], [-42, -12], [-42, -4]], 1.1); P([[11, 40], [20, 33], [38, 27], [38, 4]], 1.2); P([[41.5, 28], [41.5, 50], [57, 50]], 1.1); P([[14, -45], [26, -40], [40, -47]], 1.6); P([[40, -47], [39, -30], [40, -4]], 1.6); P([[58, -55], [56, -40], [40, -34]], 1.1);
  sp.rect(1, 19, 39, -10, -3.6, 0.6, 0.9, 0.8); sp.rect(1, -60, -42, 10, 34, 0.8, 0.9, 1); sp.rect(1, 18, 33, 5, 9, 0.6, 0.8, 0.8); sp.rect(1, -39, -17, 3.5, 8, 0.6, 0.9, 0.6);
  // dry grass
  for (const [x, z, r] of [[-44, -46, 15], [-26, -40, 10], [-52, -26, 9], [-34, 44, 13], [-50, 44, 10], [-24, 56, 9], [34, 42, 13], [52, 40, 10], [28, 56, 10], [24, -38, 9], [32, -54, 12], [58, -30, 8], [36, 26, 7], [58, 22, 7], [22, 28, 6]]) sp.disc(2, x, z, r, 4, 0.75, 4);
  EFC_LM.splat = sp;
  MAT.ground = groundMat(sp.finish(0.2), [SPLAT.x0, SPLAT.z0, SPLAT.w, SPLAT.d], EFC_LM_GROUND);
  const N = EFC_RV.N;
  reliefMesh(96, 520, { tint: [0.62, 0.62, 0.62], seg: 160, tintAt: (x, z, h) => {
    const r = Math.max(Math.abs(x), Math.abs(z)), n = N(x * 0.05 + 7, z * 0.05 + 7, 3), g = smoothstep(66, 110, r) * smoothstep(0.4, 0.62, n + smoothstep(80, 300, hyp(x, z)) * 0.12), wet = 1 - smoothstep(0.1, 0.5, h);
    const b = 0.3 * (0.85 + n * 0.3) * (1 - wet * 0.45);
    return [lerp(b, 0.12, g), lerp(b, 0.17, g), lerp(b * 0.98, 0.085, g)];
  } });
  const poly = [], wob = (z) => Math.sin(z * 0.11) * 0.7 + Math.sin(z * 0.047 + 2) * 0.8;
  for (let z = -88; z <= 88; z += 4) poly.push([-3.75 + wob(z) + efcRvBend(z), z]);
  for (let z = 88; z >= -88; z -= 4) poly.push([4.75 + wob(z) * 0.5 + efcRvBend(z), z]);
  pondAdd({ shape: 'poly', poly, y: EFC_RV.water, wade: 0, slope: 0.5, vis: 1.1, calm: 1.2, flow: [0, -0.5], probe: false, deep: [0.02, 0.05, 0.045], shallow: [0.05, 0.1, 0.08], scatter: [0.02, 0.05, 0.04], tone: 0.3, shore: 0.15 });
}
