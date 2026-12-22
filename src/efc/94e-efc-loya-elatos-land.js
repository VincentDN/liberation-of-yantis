/* Elatos ridge, the land (LoYa raid map: a fir forest on a mountainside, with a small Occupier outpost on a shelf above the valley).
   One height function gives the play area, its slopes and the mountains out to the horizon: the ground rises 20 m from the valley
   (south, -z) to the ridge (north, +z), with a flat shelf under every building, a track that climbs to the outpost gate, a rock band
   behind the outpost and a pond by the sawmill. The outpost's shelf is low (3.6 m) on purpose: the nav grid gives no nodes to floors
   above y = 12 (03-nav.js) and the baked lamps stop at 9 m (02e-light.js). Buildings and props: 94e2; the plan: 94e3; the raid: 94e4. */
const EFC_EL = { N: null, R: null, trees: [], keep: [] };
const efcElN = (x, z, f, oct, o) => smN(EFC_EL.N || (EFC_EL.N = makeNoise(4127)), x, z, f, oct, o);
/* Height of the bare slope along z: a smooth terrace at every knot [z, height] */
const EFC_EL_Z = [[-96, -9], [-76, -6.4], [-58, -3.6], [-42, 0.5], [-22, 1.3], [-4, 2.6], [8, 3.6], [38, 3.6], [52, 6.4], [66, 9.4], [82, 13.4]];
function efcElKnots(K, v) {
  if (v <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (v < K[i][0]) { const a = K[i - 1], b = K[i], t = (v - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], lerp(t, t * t * (3 - 2 * t), 0.7)); }
  return K[K.length - 1][1];
}
/* Ways: [half width, points [x, z]]. The first is the forest track (vehicles), the others footpaths */
const EFC_EL_WAYS = [
  [2.1, [[92, -60], [76, -57], [58, -51], [42, -46], [28, -39], [12, -32], [-4, -26], [-20, -20], [-32, -11], [-37, 0], [-33, 11], [-23, 18], [-12, 20], [4, 20], [20, 20]]],
  [1.8, [[-8, -25], [-10, -32], [-12, -38]]],
  [0.75, [[-6, -34], [-2, -20], [4, -6], [5, 8]]],
  [0.75, [[-36, 6], [-42, 16], [-45, 26], [-45, 33]]],
  [0.75, [[31, 14], [40, 8], [47, 3]]],
  [0.75, [[36, 20], [42, 30], [43, 40], [47, 48]]],
  [0.75, [[47, 48], [38, 60], [26, 70], [18, 76]]],
  [0.75, [[-45, 41], [-34, 52], [-16, 58], [4, 57], [20, 62], [26, 70]]],
  [0.75, [[30, -40], [32, -32], [34, -27]]],
  [0.75, [[39, -20], [48, -10], [51, -1]]],
  [0.75, [[-37, 2], [-50, 4], [-64, 4], [-76, 6]]],
  [0.75, [[-12, -42], [-24, -44], [-34, -40]]],
];
function efcElWay(W, x, z) {
  let best = 1e9, bx = 0, bz = 0;
  for (let i = 1; i < W[1].length; i++) {
    const a = W[1][i - 1], b = W[1][i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t, d = hyp(x - px, z - pz);
    if (d < best) { best = d; bx = px; bz = pz; }
  }
  return [best, bx, bz];
}
/* Shelves: [x, z, half width, half depth, height (null: the slope's own there), fade] */
const EFC_EL_SHELF = [
  [10, 23, 25, 15, 3.6, 9],         // the outpost
  [-13, -43, 12, 8, 0.5, 7],        // the sawmill
  [-46, 37, 6.5, 6, 4.2, 7],        // the hunter's cabin
  [52, 2, 7, 6, 2.6, 7],            // the shepherd's hut and its pen
  [34, -20, 6.5, 6, 1.4, 7],        // the forester's house
  [49, 53, 5.5, 5.5, 8.2, 9],       // the lookout knoll
  [21, 74, 4, 3.5, 11.4, 6],        // the ridge gap
];
const EFC_EL_POND = { x: -46, z: -37, rx: 10.5, rz: 7.5, y: -0.75, bed: -1.55 };
const efcElPondQ = (x, z) => { const P = EFC_EL_POND, a = Math.atan2((z - P.z) / P.rz, (x - P.x) / P.rx); return hyp((x - P.x) / P.rx, (z - P.z) / P.rz) / (1 + 0.1 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a + 2)); };
/* The rock band behind the outpost: a step of 2.6 m that only boulders and two gaps break (x ranges) */
const EFC_EL_BAND = { z: 45, h: 2.6 };
const efcElBandK = (x) => smoothstep(-30, -23, x) * (1 - smoothstep(-13, -8, x)) + smoothstep(0, 5, x) * (1 - smoothstep(29, 34, x));
const efcElBandZ = (x) => EFC_EL_BAND.z + 1.6 * Math.sin(x * 0.21) + 0.9 * Math.sin(x * 0.53 + 1);
function efcElSlope(x, z) {
  let h = efcElKnots(EFC_EL_Z, z + 5 * Math.sin(x * 0.045 + 0.6));
  h += 1.7 * smoothstep(-24, -66, x) * smoothstep(-30, 10, z) + 2.2 * Math.exp(-(((x - 49) / 15) ** 2) - (((z - 53) / 14) ** 2));
  h -= 1.6 * Math.exp(-(((x + 60 - (z + 38) * 0.12) / 6) ** 2)) * smoothstep(-34, -18, z) * (1 - smoothstep(24, 44, z)); // the dry stream above the pond
  const k = efcElBandK(x); if (k > 0) { const s = z - efcElBandZ(x); h += k * EFC_EL_BAND.h * (smoothstep(-1.4, 1.4, s) - smoothstep(4, 17, s)); }
  return h;
}
/* The mountains past the play area: steep above and to the sides, falling away to the valley in the south, a far range across it */
function efcElFar(x, z, h) {
  const d = Math.max(0, hyp(Math.max(0, Math.abs(x) - 78), Math.max(0, Math.abs(z) - 78)));
  if (d <= 0) return h;
  const r = hyp(x, z) || 1, up = z / r, side = Math.abs(x) / r, ridge = 1 - Math.abs(2 * efcElN(x, z, 95, 4, 0.31) - 1), big = efcElN(x, z, 210, 3, 0.7);
  const rise = smoothstep(-0.75, 0.35, up + side * 0.35), t = smoothstep(0, 330, d);
  const near = lerp(-0.16 * Math.min(d, 150), d * 0.34, rise), mount = (30 + 150 * big * ridge) * rise * t, range = smoothstep(260, 560, d) * (1 - rise) * (60 + 170 * ridge * big);
  return h + near * (1 - 0.55 * t) + mount + range + (efcElN(x, z, 26, 3, 0.2) - 0.5) * 9 * smoothstep(4, 50, d);
}
function efcElH(x, z) {
  let h = efcElSlope(clamp(x, -98, 98), clamp(z, -96, 88));
  let calm = 1; // how much of the small ground forms is left
  const W = EFC_EL_WAYS.map((w) => efcElWay(w, x, z));
  for (let i = 0; i < W.length; i++) calm = Math.min(calm, smoothstep(EFC_EL_WAYS[i][0] * 0.7, EFC_EL_WAYS[i][0] + 3.2, W[i][0]));
  for (const S of EFC_EL_SHELF) calm = Math.min(calm, smoothstep(0, S[5], hyp(Math.max(0, Math.abs(x - S[0]) - S[2]), Math.max(0, Math.abs(z - S[1]) - S[3]))));
  h += ((efcElN(x, z, 13, 3) - 0.5) * 4.2 + (efcElN(x, z, 4.5, 2, 0.4) - 0.5) * 0.9) * lerp(0.12, 1, calm);
  // the track sits level across its width
  const w0 = W[0]; if (w0[0] < 6) h = lerp(h, efcElSlope(clamp(w0[1], -98, 98), w0[2]) - 0.12, 1 - smoothstep(2.4, 6, w0[0]));
  for (const S of EFC_EL_SHELF) { const d = hyp(Math.max(0, Math.abs(x - S[0]) - S[2]), Math.max(0, Math.abs(z - S[1]) - S[3])); if (d < S[5]) h = lerp(h, S[4], 1 - smoothstep(0, S[5], d)); }
  const q = efcElPondQ(x, z), P = EFC_EL_POND; if (q < 2) h = lerp(h, q < 1 ? lerp(P.bed, P.y, smoothstep(0.35, 1, q)) : P.y + 0.05 + (q - 1) * 0.8, 1 - smoothstep(1, 2, q));
  return efcElFar(x, z, h);
}

/* ---------- Ground ---------- */
/* Forest floor (needles and leaf mould), mossy grass in the clearings, packed earth on the ways, bare rock on the steep banks */
const EFC_EL_GROUND = { base: 'humus', l1: 'lawn', l2: 'dirt', l3: 'rock', pom: [0, 0, 0, 0.03], dirt: [0.2, 0.17, 0.12], mul: 0, env: 0.3 };
function efcElGroundMat() {
  const S = SPLAT, W = Math.round(S.w * S.ppm), H = Math.round(S.d * S.ppm), out = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = S.x0 + (i + 0.5) / S.ppm, z = S.z0 + (j + 0.5) / S.ppm, o = (j * W + i) * 4;
    const n1 = efcElN(x, z, 5, 3, 0.1), n2 = efcElN(x, z, 1.3, 2, 0.3), n3 = efcElN(x, z, 15, 2, 0.6);
    const sl = hyp(reliefAt(x + 0.7, z) - reliefAt(x - 0.7, z), reliefAt(x, z + 0.7) - reliefAt(x, z - 0.7)) / 1.4;
    let g = smoothstep(0.42, 0.62, n3 + (n1 - 0.5) * 0.6) * 0.85, e = 0, r = smoothstep(0.62, 0.95, sl + (n1 - 0.5) * 0.35) * 0.95;
    for (let k = 0; k < EFC_EL_WAYS.length; k++) {
      const w = EFC_EL_WAYS[k], d = efcElWay(w, x, z)[0], u = 1 - smoothstep(w[0] * 0.75, w[0] + 0.8, d + (n2 - 0.5) * 1.1);
      const crown = k < 2 ? (1 - smoothstep(0.15, 0.55, d + (n2 - 0.5) * 0.5)) * 0.75 : 0; // grass between the wheel ruts
      e = Math.max(e, u * (k < 2 ? 0.95 : 0.75) - crown); if (k < 2) g = Math.max(g, crown * u);
      if (k < 2) g = Math.max(g, (1 - smoothstep(w[0] + 0.6, w[0] + 3, d + (n1 - 0.5) * 2)) * (1 - u) * 0.8);
    }
    for (let k = 0; k < 5; k++) { const q = EFC_EL_SHELF[k], dd = Math.max(Math.abs(x - q[0]) - q[2], Math.abs(z - q[1]) - q[3]), t = 1 - smoothstep(-4, 1.5, dd + (n1 - 0.5) * 7); e = Math.max(e, t * (k < 2 ? 0.85 : 0.5) * smoothstep(0.25, 0.5, n1 + 0.15)); g = Math.max(g, (1 - smoothstep(0, 5, dd)) * 0.55); }
    const q = efcElPondQ(x, z); e = Math.max(e, (1 - smoothstep(1.0, 1.25, q + (n2 - 0.5) * 0.2)) * 0.9); g = Math.max(g, (1 - smoothstep(1.3, 2.1, q)) * 0.9);
    g *= 1 - e; e *= 1 - r; g *= 1 - r;
    const c = (v) => Math.round(clamp(v, 0, 1) * 255);
    out[o] = c(g); out[o + 1] = c(e); out[o + 2] = c(r); out[o + 3] = c(0.05 + n2 * 0.2 + e * 0.15);
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  MAT.ground = groundMat(t, [S.x0, S.z0, S.w, S.d], EFC_EL_GROUND);
}
/* Far slopes: fir green, grey rock on the heights and the steepest faces (linear colours over the forest floor) */
function efcElTint(x, z, h) {
  const d = Math.max(Math.abs(x), Math.abs(z)) - 76; const k0 = 0.5 + 0.22 * efcElN(x, z, 9, 2, 0.8), I = [k0, k0 * 1.02, k0 * 0.98]; if (d <= 0) return I;
  const t = smoothstep(4, 60, d), s = hyp(RELIEF.fn(x + 4, z) - RELIEF.fn(x - 4, z), RELIEF.fn(x, z + 4) - RELIEF.fn(x, z - 4)) / 8;
  const rock = smoothstep(95, 150, h + efcElN(x, z, 40, 2, 0.5) * 50) + smoothstep(0.85, 1.3, s) * 0.8, k = 0.8 + 0.4 * efcElN(x, z, 18, 2, 0.9);
  const g = [0.27 * k, 0.5 * k, 0.3 * k], r = [0.8 * k, 1.25 * k, 2.1 * k], m = clamp(rock, 0, 1);
  return [0, 1, 2].map((i) => lerp(I[i], lerp(g[i], r[i], m), t));
}
