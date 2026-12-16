/* LoYa militia face pieces fitted to the Tripo head (Vincent, 11 Dec):
   - Stylised eyes and brows as real mesh over the painted ones: flat almond eye whites, round dark pupils, a heavy upper lid
     line and a solid brow wedge (low-poly, no texture), like a hand-painted look but in geometry.
   - Face and neck cover that wraps the whole head: fitted to the head's own outer hull (sampled from the baked Tripo geometry),
     hanging straight down from nose and chin in front, with an upward-facing rim on top so its back face never shows.
   Head frame (soldierRest().mats[SB.HEA]): +x the character's left, +y up, -z forward. Depths below were sampled from the
   approved Tripo P2 head (loya-rebel-head.glb), mirrored and averaged. */
// Front depth (z) of the face: rows y = 0.03 down to -0.015 (step 0.0025), columns |x| = 0 to 0.07 (step 0.005)
const EFC_LOYA_FACE_Z = [
  [-0.0942, -0.0943, -0.0936, -0.0922, -0.0909, -0.0897, -0.0881, -0.0852, -0.0823, -0.0786, -0.074, -0.0693, -0.0558, -0.0345, -0.0157],
  [-0.095, -0.095, -0.0943, -0.0929, -0.0915, -0.0904, -0.0888, -0.0858, -0.0829, -0.0794, -0.0747, -0.07, -0.0562, -0.0349, -0.015],
  [-0.0958, -0.0956, -0.0951, -0.0937, -0.0922, -0.091, -0.0894, -0.0865, -0.0836, -0.0801, -0.0754, -0.0707, -0.0565, -0.0352, -0.0148],
  [-0.0966, -0.0963, -0.0958, -0.0944, -0.093, -0.0916, -0.0901, -0.0872, -0.0843, -0.0809, -0.0764, -0.0706, -0.057, -0.0355, -0.0151],
  [-0.0974, -0.0971, -0.0966, -0.0951, -0.0937, -0.0923, -0.0908, -0.0879, -0.0855, -0.0869, -0.0822, -0.077, -0.0577, -0.0359, -0.0153],
  [-0.0982, -0.0978, -0.0973, -0.0959, -0.0944, -0.093, -0.0915, -0.0929, -0.0902, -0.0874, -0.0828, -0.0778, -0.0579, -0.0372, -0.0153],
  [-0.0983, -0.0979, -0.0975, -0.0964, -0.0955, -0.0977, -0.0959, -0.0935, -0.0908, -0.088, -0.0835, -0.0797, -0.0614, -0.0396, -0.0153],
  [-0.0985, -0.098, -0.0976, -0.1005, -0.0999, -0.0981, -0.0964, -0.0939, -0.0913, -0.0886, -0.0847, -0.0809, -0.0716, -0.0393, -0.0153],
  [-0.0987, -0.0982, -0.0977, -0.1011, -0.1001, -0.0985, -0.0968, -0.0943, -0.0917, -0.0867, -0.0829, -0.079, -0.0713, -0.0377, -0.0153],
  [-0.0988, -0.0984, -0.0978, -0.1012, -0.1004, -0.0988, -0.0972, -0.0935, -0.08, -0.077, -0.0726, -0.0682, -0.062, -0.0363, -0.0153],
  [-0.099, -0.0985, -0.0979, -0.0998, -0.098, -0.0957, -0.084, -0.0815, -0.0789, -0.0757, -0.0711, -0.0666, -0.0619, -0.0361, -0.0153],
  [-0.0988, -0.0985, -0.0977, -0.0874, -0.0848, -0.0822, -0.0815, -0.08, -0.0779, -0.0745, -0.0697, -0.0651, -0.0611, -0.0361, -0.0153],
  [-0.0983, -0.0983, -0.0947, -0.0848, -0.0806, -0.0796, -0.0788, -0.0771, -0.074, -0.0732, -0.0682, -0.0641, -0.0603, -0.0361, -0.015],
  [-0.0989, -0.0989, -0.0926, -0.0834, -0.073, -0.0739, -0.0747, -0.0741, -0.072, -0.0676, -0.0671, -0.0633, -0.0595, -0.0361, -0.0146],
  [-0.0998, -0.0998, -0.0905, -0.0819, -0.0728, -0.0741, -0.0749, -0.0743, -0.0723, -0.0678, -0.0665, -0.0625, -0.0587, -0.0362, -0.0142],
  [-0.1008, -0.1008, -0.091, -0.0804, -0.0724, -0.0739, -0.0747, -0.0743, -0.0719, -0.0675, -0.0659, -0.0618, -0.058, -0.0362, -0.0136],
  [-0.1021, -0.1021, -0.0933, -0.082, -0.0764, -0.0758, -0.0753, -0.0747, -0.0742, -0.0714, -0.0661, -0.0616, -0.0569, -0.0362, -0.0133],
  [-0.1035, -0.1035, -0.0947, -0.0835, -0.0784, -0.0758, -0.0751, -0.0745, -0.074, -0.0713, -0.0666, -0.0622, -0.0576, -0.0367, -0.0145],
  [-0.1048, -0.1048, -0.096, -0.0848, -0.0806, -0.0761, -0.0753, -0.0745, -0.0738, -0.0717, -0.0673, -0.063, -0.0584, -0.0372, -0.0156],
];
function efcLoyaFaceZ(x, y) {
  const fx = clamp(Math.abs(x) / 0.005, 0, 13.999), fy = clamp((0.03 - y) / 0.0025, 0, 17.999), i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, T = EFC_LOYA_FACE_Z;
  return lerp(lerp(T[j][i], T[j][i + 1], a), lerp(T[j + 1][i], T[j + 1][i + 1], a), b);
}
/* Exact front depth from the loaded head (ray along +z against its front triangles); falls back to the table */
const EFC_LOYA_FRONT = { tris: null };
function efcLoyaFrontTris() {
  if (EFC_LOYA_FRONT.tris) return EFC_LOYA_FRONT.tris;
  const V = typeof EFC_LOYA_HEAD !== 'undefined' && EFC_LOYA_HEAD.variants['tripo-remodel'];
  if (!V || !V.ready || !V.geo.userData.restP) return null;
  const P = V.geo.userData.restP, I = V.geo.index, inv = soldierRest().mats[SB.HEA].clone().invert(), out = [], v = new V3();
  const nt = I ? I.count / 3 : P.length / 9, id = (k) => (I ? I.getX(k) : k);
  for (let t = 0; t < nt; t++) {
    const T = [0, 1, 2].map((k) => { const j = id(t * 3 + k); return v.set(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]).applyMatrix4(inv).toArray(); });
    if (T.every((q) => q[2] > -0.02) || T.every((q) => Math.abs(q[0]) > 0.085) || T.every((q) => q[1] < -0.06 || q[1] > 0.07)) continue;
    out.push(T);
  }
  return (EFC_LOYA_FRONT.tris = out);
}
function efcLoyaFaceDepth(x, y) {
  const T = efcLoyaFrontTris();
  if (!T) return efcLoyaFaceZ(x, y);
  let best = Infinity;
  for (const [a, b, c] of T) {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(d) < 1e-12) continue;
    const w0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, w1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, w2 = 1 - w0 - w1;
    if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
    best = Math.min(best, w0 * a[2] + w1 * b[2] + w2 * c[2]);
  }
  return best < Infinity ? best : efcLoyaFaceZ(x, y);
}
const EFC_LOYA_EYE = { cx: 0.0325, cy: -0.0048, w: 0.031, up: 0.0066, dn: 0.0046 };
const EFC_LOYA_EYE_COL = { white: '#d8d4cc', lid: '#2e1d14', iris: '#4a2a18', brow: '#3a2a20' };
/* One flat piece on the face: f(u, v) -> [x, y] in head frame, lifted off the face by 'off' */
function efcLoyaFacePiece(B, nu, nv, f, off, col) {
  const hm = soldierRest().mats[SB.HEA], v3 = new V3(), T = GEAR_TILE.skin;
  skinSurf(B, nu, nv, (u, v, o) => {
    const [x, y] = f(u, v);
    v3.set(x, y, efcLoyaFaceDepth(x, y) - off).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA; o.col = col; o.U = T[0]; o.V = T[1];
  }, { out: true });
}
function efcLoyaEyes(B, skin, hi) {
  if (typeof EFC_LOYA_EYE_MESH !== 'undefined' && EFC_LOYA_EYE_MESH.length) return efcLoyaEyesMesh(B);
  const E = EFC_LOYA_EYE, C = {};
  for (const k in EFC_LOYA_EYE_COL) C[k] = new THREE.Color(EFC_LOYA_EYE_COL[k]).convertSRGBToLinear();
  const n = hi ? 10 : 5;
  for (const sx of [-1, 1]) {
    const X = (t) => sx * (E.cx + (t - 0.5) * E.w); // t 0 inner corner (nose side) .. 1 outer corner
    // eye white: almond, fuller on top
    efcLoyaFacePiece(B, n, 2, (u, v) => {
      const t = sx < 0 ? 1 - u : u, s = Math.sin(Math.PI * t) ** 0.8, top = E.cy + E.up * s, bot = E.cy - E.dn * s;
      return [X(t), lerp(top, bot, v)];
    }, 0.0018, C.white);
    // pupil: round, a little high, its top hidden under the lid
    const pr = 0.0046, py = E.cy + 0.0008;
    efcLoyaFacePiece(B, hi ? 12 : 6, 1, (u, v) => {
      const a = -u * TAU, r = pr * (1 - v); // (clockwise seen from the front: faces the camera)
      return [sx * E.cx + Math.cos(a) * r, py + Math.sin(a) * r];
    }, 0.0028, C.iris);
    // heavy upper lid line, thicker and flicked at the outer corner
    efcLoyaFacePiece(B, n, 1, (u, v) => {
      const t = sx < 0 ? 1 - u : u, s = Math.sin(Math.PI * t) ** 0.8, top = E.cy + E.up * s;
      const th = 0.0016 + 0.0022 * t;
      return [X(t) + sx * 0.0018 * t ** 3, top + th * (1 - v) - 0.0012 * v + 0.0012 * t ** 4];
    }, 0.0034, C.lid);
    // brow: a solid wedge, low and thick at the nose, thinner and higher outside (a stern, stylised read)
    efcLoyaFacePiece(B, n, 1, (u, v) => {
      const t = sx < 0 ? 1 - u : u, x = sx * lerp(0.008, 0.063, t);
      const mid = lerp(0.0075, 0.0165, Math.sin(t * Math.PI * 0.62)), th = lerp(0.0105, 0.0055, t);
      return [x, mid + th * (0.5 - v)];
    }, 0.0034, C.brow);
  }
}

/* S29 (Vincent, 9-10 Dec): slightly smaller eyes, less cartoony, and a determined or neutral look, never sad or angry.
   Applied to his hand-modelled mesh as data: eye parts (white, pupil, lid line) shrink round the eye centre; the brow loses part of
   its steep inner-down slant (a flatter, calmer brow) and sits a little lower over the smaller eye. Each moved vertex keeps its
   own height over the face (front depth re-sampled at its new place), so nothing sinks into the skin or floats off it.
   eye: scale of the eye parts; lid: extra thinning of the lid line (vertical); brow: { tilt: slope removed (m per m outward),
   drop: lowered (m), thin: vertical scale round its centre line } */
const EFC_LOYA_FACE_FIT = { eye: 0.82, lid: 0.85, cx: -0.0318, cy: -0.0025, brow: { tilt: 0.06, drop: -0.0008, thin: 0.72, x0: -0.0068 } };
function efcLoyaFitPart(part, P) {
  const F = EFC_LOYA_FACE_FIT, Q = new Float32Array(P.length), eye = part !== 'Brow';
  let by = 0;
  if (!eye) { for (let i = 1; i < P.length; i += 3) by += P[i]; by /= P.length / 3; }
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    let nx, ny;
    if (eye) {
      const k = F.eye, ky = part === 'Lid_Line' ? k * F.lid : k;
      nx = F.cx + (x - F.cx) * k; ny = F.cy + (y - F.cy) * ky;
    } else {
      const B = F.brow, out = Math.abs(x) - Math.abs(B.x0); // 0 at the inner end, grows outward
      nx = x; ny = by + (y - by) * B.thin - B.tilt * (out - 0.028) - B.drop;
    }
    const lift = z - efcLoyaFaceDepth(x, y); // its own height off the face (negative: in front)
    Q[i] = nx; Q[i + 1] = ny; Q[i + 2] = efcLoyaFaceDepth(nx, ny) + lift;
  }
  return Q;
}
/* Hand-modelled eyes (93f): one side as modelled, mirrored across x for the other, flat colour per part, on the head bone. */
const EFC_LOYA_EYE_FITTED = {};
function efcLoyaEyesMesh(B) {
  const hm = soldierRest().mats[SB.HEA], v = new V3(), T = GEAR_TILE.skin, ready = !!efcLoyaFrontTris();
  for (const part of EFC_LOYA_EYE_MESH) {
    // fitted once the real head is loaded (exact front depth); before that, on the sampled table
    const P = ready ? (EFC_LOYA_EYE_FITTED[part.part] || (EFC_LOYA_EYE_FITTED[part.part] = efcLoyaFitPart(part.part, part.P))) : efcLoyaFitPart(part.part, part.P);
    const col = new THREE.Color(part.col).convertSRGBToLinear(), I = part.I;
    for (const sx of [1, -1]) {
      B.begin();
      const v0 = B.count;
      for (let i = 0; i < P.length; i += 3) { v.set(sx * P[i], P[i + 1], P[i + 2]).applyMatrix4(hm); B.vert(v.x, v.y, v.z, T[0], T[1], col, SB.HEA); }
      for (let i = 0; i < I.length; i += 3) { if (sx > 0) B.tri(v0 + I[i], v0 + I[i + 1], v0 + I[i + 2]); else B.tri(v0 + I[i], v0 + I[i + 2], v0 + I[i + 1]); }
      B.end(false);
    }
  }
}

/* Outer hull of the Tripo head (head frame): max radius round the vertical axis, per height and bearing. null until loaded. */
const EFC_LOYA_HULL = { y0: -0.16, dy: 0.005, ny: 64, np: 48, cz: 0.004, R: null };
function efcLoyaHeadHull() {
  const H = EFC_LOYA_HULL;
  if (H.R) return H;
  const V = typeof EFC_LOYA_HEAD !== 'undefined' && EFC_LOYA_HEAD.variants['tripo-remodel'];
  if (!V || !V.ready) return null;
  const P = new THREE.BufferAttribute(V.geo.userData.restP || V.geo.attributes.position.array, 3), I = V.geo.index, inv = soldierRest().mats[SB.HEA].clone().invert(), v = new V3();
  const R = Array.from({ length: H.ny }, () => new Float32Array(H.np)), A = new V3(), Bv = new V3(), Cv = new V3();
  const add = (p) => {
    const yi = Math.round((p.y - H.y0) / H.dy); if (yi < 0 || yi >= H.ny) return;
    const ph = Math.atan2(p.x, -(p.z - H.cz)), pi = ((Math.round((ph / TAU) * H.np) % H.np) + H.np) % H.np;
    R[yi][pi] = Math.max(R[yi][pi], Math.hypot(p.x, p.z - H.cz));
  };
  // sample every triangle (not only its corners), so no bin is left empty between sparse vertices
  const nt = I ? I.count / 3 : P.count / 3, id = (k) => (I ? I.getX(k) : k), S = 6;
  for (let t = 0; t < nt; t++) {
    A.fromBufferAttribute(P, id(t * 3)).applyMatrix4(inv); Bv.fromBufferAttribute(P, id(t * 3 + 1)).applyMatrix4(inv); Cv.fromBufferAttribute(P, id(t * 3 + 2)).applyMatrix4(inv);
    for (let a = 0; a <= S; a++) for (let b = 0; a + b <= S; b++) {
      const c = S - a - b; v.set(0, 0, 0).addScaledVector(A, a / S).addScaledVector(Bv, b / S).addScaledVector(Cv, c / S); add(v);
    }
  }
  // close gaps: each bin takes the largest of itself and its neighbours (bearing and height)
  H.R = R.map((row, yi) => row.map((_, pi) => {
    let m = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dp = -1; dp <= 1; dp++) { const r = R[yi + dy]; if (r) m = Math.max(m, r[(pi + dp + H.np) % H.np]); }
    return m;
  }));
  return H;
}
function efcLoyaHullR(H, ph, y) {
  const fy = clamp((y - H.y0) / H.dy, 0, H.ny - 1.001), fp = ((ph / TAU) * H.np % H.np + H.np) % H.np;
  const j = Math.floor(fy), i = Math.floor(fp), a = fp - i, b = fy - j, i2 = (i + 1) % H.np;
  return lerp(lerp(H.R[j][i], H.R[j][i2], a), lerp(H.R[j + 1][i], H.R[j + 1][i2], a), b);
}
/* Face and neck cover all round the head. Returns false (caller draws the old front-only bandana) until the head is loaded. */
function efcLoyaFaceWrap(B, skin, hi) {
  const H = efcLoyaHeadHull();
  if (!H) return false;
  const hm = soldierRest().mats[SB.HEA], C = skinGear(skin).mask, D = C.clone().multiplyScalar(0.76), T = GEAR_TILE.fab, v3 = new V3();
  const nu = hi ? 40 : 18, nv = hi ? 8 : 4;
  const front = (ph) => Math.max(0, Math.cos(ph)); // 1 straight ahead, 0 from the ears back
  const yTop = (ph) => lerp(-0.034, -0.017, front(ph) ** 2), yBot = (ph) => lerp(-0.1, -0.128, front(ph));
  // radius: hull plus a cloth gap; in front the cloth hangs straight down from the nose and chin (running max downwards)
  const rad = (ph, y) => {
    let r = efcLoyaHullR(H, ph, y);
    const hang = smoothstep(0.55, 0.95, front(ph));
    if (hang > 0) { let m = r; for (let yy = yTop(ph); yy > y; yy -= 0.005) m = Math.max(m, efcLoyaHullR(H, ph, yy) - 0.25 * (yy - y)); r = lerp(r, m, hang); }
    return r + lerp(0.0025, 0.006, smoothstep(yTop(ph), yBot(ph), y));
  };
  const put = (ph, y, r, o, col) => {
    v3.set(Math.sin(ph) * r, y, H.cz - Math.cos(ph) * r).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = y < -0.105 ? [[SB.HEA, 0.8], [SB.NEC, 0.2]] : SB.HEA; o.col = col; o.U = T[0]; o.V = T[1];
  };
  // one seamless piece: the face part (head frame) runs on down the neck to the collar (rest frame), no separate gaiter
  const ne = hi ? 6 : 3, rows = nv + ne, hb = new V3(), cz = 0.004;
  const collar = (ph) => { const c = Math.cos(ph); return [Math.sin(ph) * 0.084, 1.455, cz - c * (c > 0 ? 0.077 : 0.08)]; };
  const neckW = (y) => (y > 1.54 ? [[SB.HEA, 0.5], [SB.NEC, 0.5]] : y > 1.495 ? [[SB.NEC, 0.72], [SB.CHE, 0.28]] : [[SB.NEC, 0.3], [SB.CHE, 0.7]]);
  skinSurf(B, nu, rows, (u, vv, o) => {
    const ph = (u - 0.5) * TAU, j = vv * rows;
    if (j <= nv) {
      const v = j / nv, y = lerp(yTop(ph), yBot(ph), v);
      put(ph, y, rad(ph, y) + 0.0012 * Math.sin(ph * 7 + v * 4) * v, o, C);
      return;
    }
    // neck: from the face part's bottom edge (rest frame) down to the collar ring, easing in so the profile has no step
    const yb = yBot(ph); hb.set(Math.sin(ph) * rad(ph, yb), yb, H.cz - Math.cos(ph) * rad(ph, yb)).applyMatrix4(hm);
    const t = (j - nv) / ne, [cx, cy, czz] = collar(ph), e = smoothstep(0, 1, t);
    const fr = Math.max(0, Math.cos(ph)), k = e * (1 - 0.85 * fr * fr); // the front drapes straight down from the chin onto the chest
    const rb = Math.hypot(hb.x, hb.z - cz), rc = Math.hypot(cx, czz - cz), r = lerp(rb, rc, k) + 0.004 * Math.sin(Math.PI * t);
    const y = lerp(hb.y, cy - 0.025 * fr * fr, t), a = Math.atan2(lerp(hb.x, cx, k), -(lerp(hb.z, czz, k) - cz));
    o.x = Math.sin(a) * r; o.y = y; o.z = cz - Math.cos(a) * r; o.w = neckW(y); o.col = C; o.U = T[0]; o.V = T[1];
  }, { out: true });
  // closing rim on top, from the cloth's outer edge in to the skin, facing up (both windings: a flat ring has no inside)
  for (const out of [true, false]) {
    skinSurf(B, nu, 1, (u, v, o) => {
      const ph = (u - 0.5) * TAU, y = yTop(ph), r = rad(ph, y);
      put(ph, y - 0.0006 * v, lerp(r, efcLoyaHullR(H, ph, y) - 0.003, v), o, D);
    }, { out });
  }
  return true;
}

/* Pushes a head-frame point out so it clears the head's hull by 'gap' (hats and bands fitted to the real Tripo head) */
function efcLoyaClearHull(p, gap) {
  const H = efcLoyaHeadHull();
  if (!H) return p;
  const dz = p.z - H.cz, r = Math.hypot(p.x, dz), need = efcLoyaHullR(H, Math.atan2(p.x, -dz), p.y) + gap;
  if (r > 1e-6 && r < need) { p.x *= need / r; p.z = H.cz + dz * need / r; }
  return p;
}
/* z of a knot at the back of the head at height y: at least 'min', else just outside the real head by 'gap' */
function efcLoyaBackZ(y, min, gap) {
  const H = efcLoyaHeadHull();
  return H ? Math.max(min, H.cz + efcLoyaHullR(H, Math.PI, y) + gap) : min;
}
