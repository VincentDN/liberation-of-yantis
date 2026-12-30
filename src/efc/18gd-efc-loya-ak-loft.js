/* AK magazines, wooden handguards and wooden stock drawn in code (Vincent, 30 Dec 2026: "the extended mag should curve more like this real
   example banana mag. The magazines themselves also show face and polygon errors ... your front furniture also"). The files' meshes had
   open seams, slivers and faces wound the wrong way; the extended magazine was the factory one pulled longer, which straightened it.
   Everything here is a loft: a row of outlines joined by flat faces, closed at both ends, one shade per face. A light version for soldiers
   and guns on the ground comes from the same numbers, so nothing tears at a distance. */

/* One closed skin over rings of points ([x, y, z], the same number in each): a list of [a, b, c, normal] triangles facing outwards */
function efcLoft(rings) {
  const tris = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const face = (pts, n) => { const l = Math.hypot(...n); if (l < 1e-12) return; const u = n.map((v) => v / l); for (let k = 1; k + 1 < pts.length; k++) tris.push([pts[0], pts[k], pts[k + 1], u]); };
  const n = rings[0].length;
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
    face([a, b, c, d], cross(sub(c, a), sub(d, b)));
  }
  for (const [ring, back] of [[rings[0], true], [rings[rings.length - 1], false]]) { // the ends: a fan round the middle
    const mid = [0, 1, 2].map((j) => ring.reduce((s, p) => s + p[j], 0) / n), pts = back ? ring.slice().reverse() : ring, sum = [0, 0, 0];
    pts.forEach((p, k) => cross(sub(p, mid), sub(pts[(k + 1) % n], mid)).forEach((v, j) => { sum[j] += v; }));
    pts.forEach((p, k) => face([mid, p, pts[(k + 1) % n]], sum));
  }
  let volume = 0; for (const [a, b, c] of tris) { const x = cross(b, c); volume += a[0] * x[0] + a[1] * x[1] + a[2] * x[2]; }
  return volume >= 0 ? tris : tris.map(([a, b, c, u]) => [a, c, b, u.map((v) => -v)]);
}
function efcLoftGeometry(lofts, light) {
  const tris = lofts.flat(), pos = new Float32Array(tris.length * 9), nor = new Float32Array(tris.length * 9);
  tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { pos.set(t[k], i * 9 + k * 3); nor.set(t[3], i * 9 + k * 3); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.computeBoundingBox(); g.computeBoundingSphere();
  if (light) g.userData.efcExtLow = () => light;
  return g;
}
/* Half an outline ([half width, other], from one end to the other) made whole */
const efcLoftRing = (half, at) => half.map(([u, v]) => at(u, v)).concat(half.slice().reverse().map(([u, v]) => at(-u, v)));

/* ---------- Magazines ---------- */
/* The body follows an arc of radius R from the receiver's underside, leaning a0 there, L metres long; d deep, w half wide.
   ribs: pressed along each side; bars: across the narrow front; bands: across the sides at the foot; wide: a four-row body under its neck.
   7.62 magazines have the short radius of the real one, 5.45 the long */
const EFC_AK_MAG = {
  steel30: { R: 0.246, a0: 0.175, L: 0.176, d: 0.064, w: 0.0134, ribs: [-0.018, -0.0055, 0.007], bands: 2 },
  banana: { R: 0.265, a0: 0.175, L: 0.242, d: 0.064, w: 0.0134, ribs: [-0.018, -0.0055, 0.007], bands: 2 }, // the extended one: 52 degrees of curve, as on the real 40-rounder
  steel40: { R: 0.246, a0: 0.175, L: 0.225, d: 0.064, w: 0.0134, ribs: [-0.018, -0.0055, 0.007], bands: 2 },
  bakelite: { R: 0.246, a0: 0.175, L: 0.176, d: 0.064, w: 0.0138, ribs: [-0.013, 0.004], rib: 0.004 },
  polymer: { R: 0.246, a0: 0.175, L: 0.176, d: 0.064, w: 0.0138, ribs: [-0.02, 0.009], rib: 0.0022, rungs: 6 },
  poly40: { R: 0.246, a0: 0.175, L: 0.231, d: 0.064, w: 0.0138, ribs: [-0.02, 0.009], rib: 0.0022, rungs: 8 },
  plum30: { R: 0.42, a0: 0.11, L: 0.184, d: 0.064, w: 0.0132, ribs: [0.0125], rib: 0.0014, bars: 11 },
  plum45: { R: 0.42, a0: 0.11, L: 0.262, d: 0.064, w: 0.0132, ribs: [0.0125], rib: 0.0014, bars: 16 },
  quad60: { R: 0.42, a0: 0.11, L: 0.225, d: 0.066, w: 0.0132, ribs: [0.0125], rib: 0.0014, bars: 9, wide: 1.75 },
};
const EFC_AK_MAG_UP = 0.02; // how far the body reaches up into the receiver
/* Where the arc starts on each gun (gun metres: middle of the well at the receiver's underside) */
const EFC_AK_WELL = { ak47: [-0.0044, 0.038, 0.0712], ak74m: [-0.0044, 0.038, 0.0712], ak15k: [-0.0091, 0.051, -0.009], draco: [0, 0.049, -0.009], rpk: [0, 0.059, 0.113] };
const EFC_AK_MAG_MADE = new Map();
function efcAkMagGeometry(kind) {
  if (EFC_AK_MAG_MADE.has(kind)) return EFC_AK_MAG_MADE.get(kind);
  const K = EFC_AK_MAG[kind], h = K.d / 2, { R, a0, L } = K, up = EFC_AK_MAG_UP;
  const at = (s, u, v) => { // s down the arc, u across, v towards the front
    const a = a0 + Math.max(0, s) / R, y = s < 0 ? -s * Math.cos(a0) : -R * (Math.sin(a) - Math.sin(a0)), z = s < 0 ? -s * Math.sin(a0) : -R * (Math.cos(a0) - Math.cos(a));
    return [u, y + v * Math.sin(a), z - v * Math.cos(a)];
  };
  const wide = (s) => 1 + ((K.wide || 1) - 1) * clamp((s / L - 0.08) / 0.14, 0, 1);
  const outline = (s, out = 0) => { const w = (K.w + out) * wide(s), f = (K.w * 0.78 + out) * wide(s); return efcLoftRing([[f, h + out], [f, h - 0.011], [w, h - 0.014], [w, -h + 0.0045], [w - 0.004, -h - out]], (u, v) => at(s, u, v)); };
  const row = (a, b, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(a + (b - a) * i / n));
  const body = (n) => {
    const stops = [-up, ...(K.wide ? [0, L * 0.08, L * 0.22] : [0])], from = stops[stops.length - 1];
    return [efcLoft(stops.slice(0, -1).map((s) => outline(s)).concat(row(from, L, n, (s) => outline(s)))),
      efcLoft([outline(L - 0.0015, 0.0012), outline(L + 0.004, 0.0012), outline(L + 0.0055, -0.0008)])]; // the floor plate
  };
  const steps = Math.max(6, Math.round(L / 0.021)), parts = body(steps);
  const box = (s0, s1, u0, u1, v0, v1) => efcLoft([s0, s1].map((s) => [at(s, u0, v0), at(s, u1, v0), at(s, u1, v1), at(s, u0, v1)]));
  parts.push(efcLoft([[0.002, 0.0055], [0.011, 0.0055], [0.016, 0.001]].map(([s, out]) => [at(s, -0.006, -h + 0.002), at(s, 0.006, -h + 0.002), at(s, 0.006, -h - out), at(s, -0.006, -h - out)]))); // the lug the catch holds
  for (const side of [-1, 1]) {
    const w = (s) => side * K.w * wide(s), rib = K.rib || 0.0019, end = K.bands ? 0.86 : 0.93, start = K.wide ? 0.24 : 0.09;
    for (const v of K.ribs) parts.push(efcLoft(row(L * start, L * end, steps, (s) => [at(s, w(s) - side * 0.001, v - rib - 0.0014), at(s, w(s) + side * 0.0011, v - rib), at(s, w(s) + side * 0.0011, v + rib), at(s, w(s) - side * 0.001, v + rib + 0.0014)])));
    for (let i = 0; i < (K.bands || 0); i++) { const s = L * 0.9 + i * 0.0085; parts.push(box(s, s + 0.004, w(s) - side * 0.001, w(s) + side * 0.0018, -h + 0.006, h - 0.016)); }
    for (let i = 0; i < (K.rungs || 0); i++) { const s = L * (0.09 + 0.84 * (i + 0.5) / K.rungs); parts.push(box(s - 0.0016, s + 0.0016, w(s) - side * 0.001, w(s) + side * 0.0009, K.ribs[0], K.ribs[1])); }
  }
  for (let i = 0; i < (K.bars || 0); i++) { const s = L * (0.1 + 0.84 * i / K.bars), f = K.w * 0.78 * wide(s) + 0.0009; parts.push(box(s, s + 0.0042, -f, f, h - 0.0085, h + 0.0009)); }
  const round = (rows) => efcLoft(rows.map(([v, r]) => Array.from({ length: 8 }, (_, k) => { const a = (k + 0.5) * TAU / 8; return at(-up - 0.0035 - r * Math.cos(a), 0.0035 + r * Math.sin(a), v); }))); // the top cartridge
  const made = { body: efcLoftGeometry(parts, efcLoftGeometry(body(Math.max(5, Math.round(L / 0.035))))), round: efcLoftGeometry([round([[-0.026, 0.0054], [0.009, 0.005], [0.013, 0.0036], [0.019, 0.0036], [0.029, 0.0008]])]) };
  EFC_AK_MAG_MADE.set(kind, made);
  return made;
}
/* The gun's magazine becomes one of ours. mat: its material, or nothing for the gun's blued steel */
const EFC_AK_MAG_BLACK = 0x232425;
function efcAkMagFit(c, kind, mat) {
  const { info, spec, M } = c, well = EFC_AK_WELL[spec.model]; if (!well) return;
  info.buildMag = (parent) => {
    const { body, round } = efcAkMagGeometry(kind), home = info.magHome;
    for (const [geo, m] of [[body, spec.camo ? M.dark : mat || efcPartisanMaterial(EFC_AK_MAG_BLACK)], [round, efcPartisanMaterial(0xb87333)]]) {
      const o = new THREE.Mesh(geo, m); o.position.set(well[0] - home.x, well[1] - home.y, well[2] - home.z); parent.add(o);
    }
  };
}
/* The 75-round drum, in the gun file's place: a stepped drum lying along the gun, and the tower that goes up the well */
function efcAkDrumGeometry() {
  const X = -0.0046, Y = -0.0742, half = [[-0.0065, 0.041], [-0.0045, 0.0435], [0, 0.0435], [0, 0.067], [0.003, 0.0715], [0.003, 0.0915], [0.0085, 0.0985]];
  const drum = (rows, n) => efcLoft(rows.concat(rows.slice().reverse().map(([z, r]) => [0.0945 - z, r])).map(([z, r]) => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) * TAU / n; return [X + r * Math.sin(a), Y + r * Math.cos(a), z]; })));
  const tower = efcLoft([[0.012, 0.0125], [0.066, 0.0125], [0.07, 0.0095]].map(([y, w]) => [[X - w, y, 0.019], [X - w + 0.003, y, 0.0155], [X + w - 0.003, y, 0.0155], [X + w, y, 0.019], [X + w, y, 0.065], [X + w - 0.003, y, 0.0685], [X - w + 0.003, y, 0.0685], [X - w, y, 0.065]]));
  return efcLoftGeometry([drum(half, 24), tower], efcLoftGeometry([drum(half.slice(5), 14), tower]));
}

/* ---------- Wood ---------- */
/* Lower handguard, from the receiver forward: z, half widths at the top edge, the swell and the lower corner, height of that corner, underside (mm) */
const EFC_AK_LOWER = [[-9.4, 17.4, 17.8, 17.5, 34, 28.6], [-27, 17.4, 17.9, 17.2, 33, 27.4], [-47, 17.4, 21.4, 16, 36.5, 33], [-61, 17.5, 22.6, 15.4, 39, 36], [-171, 16.9, 17.6, 12, 40, 36.6]];
/* Stock, from the receiver back: z, top, underside, half width, flat of the top (mm) */
const EFC_AK_STOCK = [[246, 68.2, 23.6, 16.9, 10.5], [262, 65.4, 18.8, 16.2, 9], [290, 57.6, 11.6, 14, 7], [306, 56, 8, 13.8, 7], [322, 60, 4, 14.8, 7.5], [338, 65.2, 0.2, 15.5, 8], [474, 65.6, -32, 16.7, 9]];
/* The two halves with a dark line between them; sx, sy widen the lower half round the bore, guard: how far it goes forward (18ga) */
function efcAkWoodGuard(mat, { sx = 1, sy = 1, guard = 0, tongue = true }) {
  const { x: X, bore } = EFC_LOYA_AK.zen, mm = 0.001, go = (z) => efcLoyaAkBarrelZ(z, guard, guard);
  const lower = efcLoft(EFC_AK_LOWER.map(([z, top, mid, low, yl, yb]) => efcLoftRing([[top, 72.8], [(top + mid) / 2, 64], [mid, 56.5], [mid, 47], [low, yl], [5.5, yb]],
    (u, v) => (v > 70 ? [X + u * mm, v * mm, go(z * mm)] : [X + u * mm * sx, bore + (v * mm - bore) * sy, go(z * mm)]))));
  const upperRing = (z, top, k = 1) => efcLoftRing([[18.1 * k, 74.6], [18.4 * k, 85], [15.4 * k, 85 + (top - 85) * 0.58 * k], [9 * k, 85 + (top - 85) * 0.92 * k], [3 * k, 85 + (top - 85) * k]], (u, v) => [X + u * mm, v * mm, go(z * mm)]);
  const upper = efcLoft([upperRing(-63.9, 102.8), upperRing(-167.9, 101.6)]);
  const block = (z0, z1, w, y0, y1) => efcLoft([z0, z1].map((z) => [[X - w * mm, y0 * mm, go(z * mm)], [X + w * mm, y0 * mm, go(z * mm)], [X + w * mm, y1 * mm, go(z * mm)], [X - w * mm, y1 * mm, go(z * mm)]]));
  const sleeve = efcLoft([upperRing(-59.5, 102.6, 0.84), upperRing(-169, 101.6, 0.84)]); // what the wood sits on, seen at its ends
  const wood = [{ geo: efcLoftGeometry([lower, upper, ...(tongue ? [block(-11, -3.2, 15.2, 36.6, 45.2)] : [])]), mat }];
  return [...wood, { geo: efcLoftGeometry([block(-62, -165.5, 15.6, 70, 77), sleeve]), mat: efcPartisanMaterial(EFC_LOYA_AK_FIT.black), metal: true }, efcLoyaAkGuardCap(wood)];
}
function efcAkWoodStock(mat) {
  const X = EFC_LOYA_AK.zen.x, mm = 0.001;
  const ring = ([z, top, low, w, flat], out = 0) => efcLoftRing([[flat, top + out], [w * 0.9 + out, top - 4.5], [w + out, top - 13], [w + out, low + 13], [w * 0.86 + out, low + 4.5], [7, low - out]], (u, v) => [X + u * mm, v * mm, z * mm]);
  const end = EFC_AK_STOCK[EFC_AK_STOCK.length - 1], at = (z) => [z, ...end.slice(1)];
  return [{ geo: efcLoftGeometry([efcLoft(EFC_AK_STOCK.map((r) => ring(r)))]), mat }, { geo: efcLoftGeometry([efcLoft([ring(at(467), 0.5), ring(at(475), 0.5), ring(at(477), -1)])]), mat: efcPartisanMaterial(EFC_LOYA_AK_FIT.black), metal: true }];
}
