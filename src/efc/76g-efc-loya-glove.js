/* The first-person glove (Vincent, 30 Dec 2026: "the Ravenfield glove hands"; 7 Dec: "the quality of hands and animations that we want").
   Drawn here in code, a few hundred flat faces a hand: big plain planes, no texture, no seams, chunky fingers that close into one block and
   a clearly separate thumb. Our own shape, on the engine's 16 hand bones (handBones, 06f-hands.js), so poses, grips and reloads drive it as before.
   Each part is a tube of rings; a joint has a ring before it, one on it (raised at the back: the knuckle) and one after, so a bent finger
   keeps its corner. All in metres, left hand (side +1), mirrored for the right. */
const EFC_GLOVE = {
  // six-sided section of a digit: x across, y up to the back of the hand
  hex: [[-0.56, 1], [0.56, 1], [1, 0.05], [0.62, -1], [-0.62, -1], [-1, 0.05]],
  // half width, back and palm depth of each finger's three phalanges (the palm depth is what the grips close on: EFC_GRIPS.r)
  w: [0.0109, 0.0112, 0.0109, 0.0101], back: [0.0125, 0.0113, 0.0098], palm: [0.0116, 0.0104, 0.0088],
  thumb: { w: [0.0165, 0.0132, 0.0126], back: [0.0135, 0.0122, 0.0104], palm: [0.0165, 0.0124, 0.0098] },
  // the hand itself, from the wrist to the knuckles (mm): z, little finger's edge, index edge, height of each edge, back (outer, middle, inner), palm (inner, middle, outer)
  hand: [
    [70, -24, 32, 6, 8, 20, 25, 21, -9, -13, -10],
    [46, -28, 33, 2, 5, 19, 25, 21, -15, -17, -16],
    [22, -35, 32, -4, 2, 15, 23.5, 20, -19, -25, -23],
    [-4, -38.5, 32, -6, 0, 13.5, 20.5, 18, -17, -23, -24],
    [-30, -40, 40.5, -7, -1, 11.5, 18.5, 17.5, -18.5, -19, -21.5],
    [-46, -39.5, 41, -7, -2, 9, 16.5, 15, -16, -16.5, -18],
    [-56, -36, 38, -7, -3, 1.5, 6, 5, -9, -8.5, -11],
  ],
  tone: { back: 1, side: 0.86, palm: 0.66, tip: 0.8, joint: 1.08, hand: 1, web: 0.8 }, // how light each kind of face is painted
};

/* Triangles with their own corners (flat), each corner tied to at most four bones; tone per face */
class EfcGloveBuilder {
  constructor(rest) { this.rest = rest; this.p = []; this.c = []; this.si = []; this.sw = []; }
  /* A corner: local place on bone k, or halfway between two bones */
  at(k, x, y, z) { return { p: new V3(x, y, z).applyMatrix4(this.rest[k]), w: [[k, 1]] }; }
  mix(a, b, t = 0.5) {
    const w = new Map(); for (const [k, v] of a.w) w.set(k, v * (1 - t)); for (const [k, v] of b.w) w.set(k, (w.get(k) || 0) + v * t);
    return { p: a.p.clone().lerp(b.p, t), w: [...w] };
  }
  tri(a, b, c, tone) {
    for (const v of [a, b, c]) {
      this.p.push(v.p.x, v.p.y, v.p.z); this.c.push(tone, tone, tone);
      for (let i = 0; i < 4; i++) { this.si.push(v.w[i] ? v.w[i][0] : 0); this.sw.push(v.w[i] ? v.w[i][1] : 0); }
    }
  }
  /* The diagonal that makes the pair of faces bulge outwards */
  quad(a, b, c, d, tone) {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)), out = n.dot(d.p.clone().sub(a.p)) <= 0;
    if (out) { this.tri(a, b, c, tone); this.tri(a, c, d, tone); } else { this.tri(b, c, d, tone); this.tri(b, d, a, tone); }
  }
  /* Rings joined into a tube, closed at both ends; tones[j] for side j, or a function (ring, side) */
  tube(rings, tone) {
    const n = rings[0].length;
    for (let r = 0; r + 1 < rings.length; r++) for (let j = 0; j < n; j++) { const e = (j + 1) % n; this.quad(rings[r][j], rings[r][e], rings[r + 1][e], rings[r + 1][j], tone(r, j)); }
    const a = rings[0], z = rings[rings.length - 1];
    for (let j = 1; j + 1 < n; j++) { this.tri(a[0], a[j + 1], a[j], tone(0, 0) * 0.8); this.tri(z[0], z[j], z[j + 1], tone(rings.length - 2, -1)); }
  }
}

/* A finger (f 0 to 3) or the thumb (f 4) */
function efcGloveDigit(B, f) {
  const D = EFC_GLOVE, T = D.tone, th = f === 4, k = th ? 13 : 1 + f * 3, L = th ? THUMB.L : FINGERS[f].L, s = f === 3 ? 0.92 : 1;
  const W = th ? D.thumb.w : [D.w[f], D.w[f] * 0.97, D.w[f] * 0.93], U = th ? D.thumb.back : D.back, P = th ? D.thumb.palm : D.palm;
  const ring = (b, z, i, kw = 1, ku = 1, kp = 1, dy = 0) => D.hex.map(([x, y]) => B.at(k + b, x * W[i] * kw, y * (y > 0 ? U[i] * ku : P[i] * kp) * s + dy, z));
  const joint = (b, i) => { const a = ring(b, -L[b], i, 1.03, 1.1, 0.9), c = ring(b + 1, 0, i + 1, 1.05, 1.18, 0.9); return a.map((v, j) => B.mix(v, c[j])); };
  const R = [
    ring(0, th ? 0.012 : 0.006, 0, th ? 0.8 : 0.86, 0.75, 0.75), ring(0, th ? -0.012 : -0.013, 0, 1, 1, 1),
    ring(0, -L[0] + 0.009, 0, th ? 0.86 : 0.97, 0.94, th ? 0.86 : 0.96), joint(0, 0), ring(1, -0.0085, 1, 1, 1, 1),
    ring(1, -L[1] + 0.0075, 1, 0.98, 0.94, 0.98), joint(1, 1), ring(2, -0.0075, 2, 1, 1, 1),
    ring(2, -L[2] * 0.72, 2, 0.93, 0.88, 1), ring(2, -L[2] - 0.0025, 2, 0.6, 0.35, 0.62, -0.001),
  ];
  B.tube(R, (r, j) => (r >= 7 ? T.tip : 1) * (j < 0 ? T.back : j === 0 ? (r === 2 || r === 3 || r === 5 || r === 6 ? T.joint : T.back) : j === 3 ? T.palm : j === 2 || j === 4 ? (T.palm + T.side) / 2 : T.side));
}

/* The whole glove, side +1 left or -1 right, as one skinned geometry with flat faces */
function efcGloveGeometry(side) {
  const B = new EfcGloveBuilder(handBones(1).rest), D = EFC_GLOVE, T = D.tone, mm = (x, y, z) => B.at(0, x / 1000, y / 1000, z / 1000);
  // the knuckles are not in line: the front of the hand follows them
  const kz = (x) => { const F = FINGERS; let i = 0; while (i < 2 && x < F[i + 1].x) i++; const t = clamp((F[i].x - x) / (F[i].x - F[i + 1].x), 0, 1); return (lerp(F[i].z, F[i + 1].z, t) + 0.046) * 1000; };
  const hand = D.hand.map(([z, x0, x1, e0, e1, b0, bm, b1, p1, pm, p0]) => {
    const at = (x, y) => mm(x, y, z + (z < -40 ? kz(x / 1000) : z < -20 ? kz(x / 1000) * 0.5 : 0)), m = (x0 + x1) / 2 + 2;
    return [at(x0, e0), at(x0 + 9, b0), at(m, bm), at(x1 - 9, b1), at(x1, e1), at(x1 - 8, p1), at(m, pm), at(x0 + 8, p0)];
  });
  B.tube(hand, (r, j) => (j === 1 || j === 2 ? T.hand * (r === 4 ? T.joint : 1) : j === 0 || j === 3 ? T.side : j < 0 ? T.side : T.palm));
  for (let f = 0; f < 5; f++) efcGloveDigit(B, f);
  // the web from the thumb to the hand: a wedge that stretches with the thumb
  const u = B.mix(B.at(13, -0.004, 0.0105, -0.037), B.at(14, -0.004, 0.0105, -0.004)), d = B.mix(B.at(13, -0.004, -0.0125, -0.037), B.at(14, -0.004, -0.0105, -0.004));
  const a = mm(33, 7, -33), b = mm(33, -14, -31), c = mm(24, 14, 24), e = mm(20, -16, 20);
  B.quad(c, a, u, u, T.web); B.quad(b, e, d, d, T.palm); B.quad(a, b, d, u, T.web); B.quad(e, c, u, d, T.web);
  const n = B.p.length / 3, g = new THREE.BufferGeometry(), idx = new Uint16Array(n);
  for (let i = 0; i < n; i += 3) { idx[i] = i; idx[i + 1] = side < 0 ? i + 2 : i + 1; idx[i + 2] = side < 0 ? i + 1 : i + 2; }
  if (side < 0) for (let i = 0; i < n; i++) B.p[i * 3] *= -1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(B.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(B.sw, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.userData.shared = true;
  return g;
}
