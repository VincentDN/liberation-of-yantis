/* Hands that close on the gun that is drawn (Vincent, 22 Dec 2026: "weird grips and thumbs sticking out on many guns and animations").
   The engine closed the fingers on a few rough boxes per gun, or on nothing at all for the guns that came without them, and on about
   fifteen guns the right hand was aimed beside the pistol grip. Now:
   - each gun held gets a distance field of its real mesh round both hands and round its magazine (efcGripField, about 5 mm cells);
   - the right hand is put on the real grip (EFC_GRIP_AT) and backed off until the palm rests on it, as the support hand already was;
   - every finger and the thumb look for the angles that lay them on that surface, within what a hand can do (efcGripSolve);
   - the same is done once for the magazine in the left hand, and for the trigger finger resting along the receiver.
   First-person hands only: the soldiers' frozen hands keep the engine's grasp. */

/* Where the right hand goes: r [y, z] middle of the grip under the web of the thumb, rake its lean (rad), turn how far the palm comes round
   behind it (rad), t [y, z] where the trigger finger's axis passes, in front of the blade (engine guns have their own, trigDef).
   Gun metres, fitted gun by gun with tools/dev/loya/fit-grips.mjs: the least that fingers, thumb and trigger finger miss the gun or enter it. */
const EFC_GRIP_AT = {
  m4: { r: [-0.0509, 0.0668], rake: 0.33, turn: 0.25 },
  mp5: { r: [-0.0851, 0.0592], rake: 0.33, turn: 0.5 },
  l96: { r: [-0.0559, 0.0953], rake: 0.33, turn: 0.5 },
  m1014: { r: [-0.0378, 0.0579], rake: 0.33, turn: 0.25 },
  ak47: { r: [-0.0269, 0.2511], rake: 0.28, turn: 0, t: [0.0072, 0.1539] },
  scarh: { r: [-0.0865, 0.0681], rake: 0.33, turn: 0 },
  famas: { r: [-0.036, 0.043], rake: 0.33, turn: 0.5 },
  mp7: { r: [-0.0498, 0.0266], rake: 0.33, turn: 0 },
  ump45: { r: [-0.0572, 0.051], rake: 0.33, turn: 0.25 },
  vector: { r: [-0.0725, 0.0668], rake: 0.33, turn: 0.25 },
  svd: { r: [-0.0358, 0.0671], rake: 0.33, turn: 0.25 },
  m82: { r: [-0.0751, 0.1242], rake: 0.33, turn: 0.25 },
  rem870: { r: [-0.0256, 0.0787], rake: 0.33, turn: 0.25 },
  aa12: { r: [-0.0599, 0.0619], rake: 0.33, turn: 0.25 },
  sks: { r: [-0.0358, 0.0671], rake: 0.33, turn: 0.25 },
  ak74m: { r: [-0.0171, 0.2399], rake: 0.3, turn: 0, t: [0.0062, 0.1509] },
  ak15k: { r: [-0.0067, 0.1531], rake: 0.33, turn: 0, t: [0.017, 0.0628] },
  draco: { r: [-0.0067, 0.1531], rake: 0.33, turn: 0.25, t: [0.017, 0.0628] },
  sak21: { r: [-0.0448, 0.092], rake: 0.2, turn: 0, t: [-0.012, -0.006] },
  pkm: { r: [-0.05, 0.068], rake: 0.3, turn: 0.25, t: [-0.025, -0.022] },
  spas12: { r: [-0.0405, 0.0708], rake: 0.33, turn: 0 },
  g3: { r: [-0.0482, 0.2024], rake: 0.42, turn: 0, t: [-0.0326, 0.1047] },
  m16: { r: [-0.0408, 0.223], rake: 0.42, turn: 0, t: [-0.0318, 0.15] },
  mk14: { r: [-0.0261, 0.2374], rake: 0.35, turn: 0, t: [-0.0077, 0.167] },
  spear: { r: [-0.0694, 0.2742], rake: 0.27, turn: 0, t: [-0.033, 0.1739] },
  ppsh41: { r: [0.0111, 0.2333], rake: 0.55, turn: 0.5, t: [-0.0061, 0.0975] },
  bren: { r: [-0.158, 0.2628], rake: 0.05, turn: 0, t: [-0.113, 0.187] },
  chauchat: { r: [-0.0565, 0.2537], rake: 0.12, turn: 0, t: [-0.0173, 0.1899] },
  rpk: { r: [0.0199, 0.2823], rake: 0.3, turn: 0, t: [0.0446, 0.1947] },
  rpkc: { r: [0.0174, 0.2983], rake: 0.4, turn: 0, t: [0.047, 0.202] },
  vz58a: { r: [-0.051, 0.0783], rake: 0.3, turn: 0, t: [-0.023, -0.011] },
  vz58b: { r: [-0.0459, 0.1123], rake: 0.33, turn: 0, t: [-0.021, 0.023] },
  spearretro: { r: [-0.0694, 0.2742], rake: 0.27, turn: 0, t: [-0.033, 0.1739] },
  ia2: { r: [-0.05, 0.1296], rake: 0.36, turn: 0, t: [-0.025, 0.041] },
  m4a1lp: { r: [-0.042, 0.0528], rake: 0.5, turn: 0, t: [-0.029, -0.025] },
  g3m: { r: [-0.0497, 0.0967], rake: 0.4, turn: 0, t: [-0.031, 0.005] },
  bren805: { r: [-0.0389, 0.1174], rake: 0.42, turn: 0, t: [-0.024, 0.023] },
  qhb: { r: [-0.0564, 0.0934], rake: 0.28, turn: 0, t: [-0.025, 0.007] },
  m9: { r: [-0.05, 0.027], rake: 0.22, turn: 0 },
  usp: { r: [-0.0402, 0.0368], rake: 0.22, turn: 0 },
  glock18: { r: [-0.0402, 0.0248], rake: 0.22, turn: 0 },
  deagle: { r: [-0.0402, 0.0248], rake: 0.22, turn: 0 },
  revolver: { r: [-0.05, 0.027], rake: 0.22, turn: 0 },
  stg44: { r: [-0.0525, 0.0702], rake: 0.33, turn: 0 },
  mosin: { r: [-0.0356, 0.0846], rake: 0.33, turn: 0.25 },
};

const EFC_GRIPS = {
  cell: 0.005, half: 0.115, r: [0.0112, 0.0098, 0.0084], thumbR: [0.0128, 0.0118, 0.0092], // the glove's half thickness on the palm side, by phalange
  // limits of each joint, [min, max]; fingers: base, middle, tip; thumb: as HAND_POSES t, the fifth being the whole turn of the thumb
  lim: [[-0.2, 1.5], [0.05, 1.75], [0.05, 1.1]], limT: [[-0.05, 0.9], [-0.05, 1.05], [-0.5, 1.25], [-0.25, 1.35], [-2, 2]],
  turn: 0.35, palm: null, count: 0, fields: new WeakMap(), frames: new WeakMap(), mags: new WeakMap(), on: true, turns: null, known: new Map(), // turns: digits that may still search in full this picture (null: all)
};

/* ---------- The distance field ---------- */
/* Unsigned distance to the nearest point of the surface, negative in the closed inside, on a cube of cells centred on c */
function efcGripField(points, c, half = EFC_GRIPS.half) {
  const s = EFC_GRIPS.cell, n = Math.ceil(half * 2 / s) + 1, N = n * n * n, near = new Int32Array(N).fill(-1), d2 = new Float32Array(N).fill(1e9);
  const ox = c.x - half, oy = c.y - half, oz = c.z - half, P = points;
  const tryAt = (i, x, y, z, p) => {
    const dx = ox + x * s - P[p], dy = oy + y * s - P[p + 1], dz = oz + z * s - P[p + 2], d = dx * dx + dy * dy + dz * dz;
    if (d < d2[i]) { d2[i] = d; near[i] = p; }
  };
  for (let p = 0; p < P.length; p += 3) {
    const x = Math.floor((P[p] - ox) / s), y = Math.floor((P[p + 1] - oy) / s), z = Math.floor((P[p + 2] - oz) / s);
    if (x < 0 || y < 0 || z < 0 || x >= n - 1 || y >= n - 1 || z >= n - 1) continue;
    for (let k = 0; k < 8; k++) { const a = x + (k & 1), b = y + (k >> 1 & 1), e = z + (k >> 2); tryAt((e * n + b) * n + a, a, b, e, p); }
  }
  // the nearest point handed on from cell to cell, forwards then backwards
  // (written flat, this loop is most of the cost of a gun held for the first time: 0.1 to 0.2 s a field before, half of that now, same result)
  const nx = [], ny = [], nz = []; for (let z = -1; z <= 0; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (z < 0 || y < 0 || (y === 0 && x < 0)) { nx.push(x); ny.push(y); nz.push(z); }
  const nc = nx.length, nn = n * n;
  for (let pass = 0; pass < 4; pass++) {
    const f = pass % 2 ? -1 : 1, st = nx.map((x, q) => (nz[q] * nn + ny[q] * n + x) * f);
    for (let kz = 0; kz < n; kz++) for (let ky = 0; ky < n; ky++) for (let kx = 0; kx < n; kx++) {
      const x = f > 0 ? kx : n - 1 - kx, y = f > 0 ? ky : n - 1 - ky, z = f > 0 ? kz : n - 1 - kz, i = z * nn + y * n + x;
      const edge = !kx || !ky || !kz || kx === n - 1 || ky === n - 1, wx = ox + x * s, wy = oy + y * s, wz = oz + z * s;
      let own = near[i], best = d2[i];
      for (let q = 0; q < nc; q++) {
        if (edge) { const a = x + nx[q] * f, b = y + ny[q] * f, e = z + nz[q] * f; if (a < 0 || b < 0 || e < 0 || a >= n || b >= n || e >= n) continue; }
        const p = near[i + st[q]]; if (p < 0 || p === own) continue;
        const dx = wx - P[p], dy = wy - P[p + 1], dz = wz - P[p + 2], d = dx * dx + dy * dy + dz * dz;
        if (d < best) { d2[i] = d; best = d2[i]; own = near[i] = p; }
      }
    }
  }
  // inside: surface on both sides and above and below, or all round and on one of those (the models have open ends and holes, so a flood would leak in)
  const skin = (s * 0.9) ** 2, side = new Uint8Array(N), step = [1, n, n * n];
  for (let ax = 0; ax < 3; ax++) {
    const u = step[ax], v1 = step[(ax + 1) % 3], v2 = step[(ax + 2) % 3];
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let f = 0; f < 2; f++) {
      const i0 = a * v1 + b * v2; let hit = 0;
      for (let k = 0; k < n; k++) { const i = i0 + (f ? n - 1 - k : k) * u; if (d2[i] <= skin) hit = 1; else if (hit) side[i] |= 1 << (ax * 2 + f); }
    }
  }
  const inside = (i) => { const b = side[i]; return (b & 3) === 3 && ((b & 12) === 12 || ((b & 48) === 48 && (b & 12) > 0)); };
  const v = new Int16Array(N);
  for (let i = 0; i < N; i++) { const d = Math.min(0.3, Math.sqrt(d2[i])); v[i] = Math.round((d2[i] > skin && inside(i) ? -d : d) * 1e5); }
  return { v, n, s, o: new V3(ox, oy, oz) };
}
function efcGripFieldAt(F, p) {
  const n = F.n, m = n - 1.001, x0 = (p.x - F.o.x) / F.s, y0 = (p.y - F.o.y) / F.s, z0 = (p.z - F.o.z) / F.s, x = clamp(x0, 0, m), y = clamp(y0, 0, m), z = clamp(z0, 0, m);
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, q = (k * n + j) * n + i, V = F.v, u = n * n;
  const lo = (V[q] * (1 - a) + V[q + 1] * a) * (1 - b) + (V[q + n] * (1 - a) + V[q + n + 1] * a) * b;
  const hi = (V[q + u] * (1 - a) + V[q + u + 1] * a) * (1 - b) + (V[q + u + n] * (1 - a) + V[q + u + n + 1] * a) * b;
  return (lo * (1 - c) + hi * c) * 1e-5 + F.s * (Math.abs(x0 - x) + Math.abs(y0 - y) + Math.abs(z0 - z)); // outside the cube: further with the way back
}
/* Points every 2.5 mm on the faces near c, in the frame of root; skip: a group left out. Read at rest */
function efcGripPoints(root, c, skip, half = EFC_GRIPS.half + 0.03) {
  const out = [], M = new THREE.Matrix4(), inv = new THREE.Matrix4(), a = new V3(), b = new V3(), d = new V3(), lo = new V3(), hi = new V3();
  const shown = (p) => { for (; p && p !== root; p = p.parent) if (p === skip || !p.visible) return false; return true; };
  root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position || (o.material.transparent && o.material.opacity < 0.6) || !shown(o)) return;
    const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, W = new Float32Array(P.count * 3), J = o.isSkinnedMesh ? o.geometry.attributes.skinIndex : null;
    // a merged gun (bakeRig, 06a-rig.js) keeps each vertex in the frame of the part it moves with
    const mats = J ? o.skeleton.bones.map((k) => (shown(k) ? new THREE.Matrix4().multiplyMatrices(inv, k.matrixWorld) : null)) : null; M.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < P.count; i++) { const T = J ? mats[J.getX(i)] : M; if (T) a.fromBufferAttribute(P, i).applyMatrix4(T).toArray(W, i * 3); else W[i * 3] = 1e3; }
    for (let t = 0; t < n; t += 3) {
      a.fromArray(W, (I ? I.getX(t) : t) * 3); b.fromArray(W, (I ? I.getX(t + 1) : t + 1) * 3); d.fromArray(W, (I ? I.getX(t + 2) : t + 2) * 3);
      lo.copy(a).min(b).min(d); hi.copy(a).max(b).max(d);
      if (lo.x > c.x + half || hi.x < c.x - half || lo.y > c.y + half || hi.y < c.y - half || lo.z > c.z + half || hi.z < c.z - half) continue;
      triSamples(a, b, d, 0.0025, (p) => { if (Math.abs(p.x - c.x) < half && Math.abs(p.y - c.y) < half && Math.abs(p.z - c.z) < half) out.push(p.x, p.y, p.z); });
    }
  });
  return out;
}
const efcGripSdfBase = gripSdf, _efcGripOne = [null];
// eslint-disable-next-line no-global-assign
gripSdf = function (shapes, p) {
  const f = shapes.length ? shapes[shapes.length - 1].field : null; // the field stands last (a pistol's support hand puts the other hand's fingers first)
  if (!f) return efcGripSdfBase(shapes, p);
  let d = efcGripFieldAt(f, p);
  for (let k = shapes.length - 2; k >= 0; k--) { _efcGripOne[0] = shapes[k]; d = Math.min(d, efcGripSdfBase(_efcGripOne, p)); }
  return d;
};

/* ---------- The palm ---------- */
/* Points of the glove's palm (side +1), away from the thumb's own flesh, which follows the thumb */
function efcGripPalm() {
  if (EFC_GRIPS.palm) return EFC_GRIPS.palm;
  const g = efcHandGeometry(1), P = g.attributes.position, I = g.attributes.skinIndex, seen = new Set(), out = [], a = new V3(), b = new V3(), c = new V3();
  for (let i = 0; i < P.count; i += 3) { // the faces of the hand itself (bone 0), every 3 mm: they are large and flat, their corners alone say little
    if (I.array[i * 4] || I.array[i * 4 + 4] || I.array[i * 4 + 8] || g.attributes.skinWeight.getX(i + 2) < 1 || g.attributes.skinWeight.getX(i + 1) < 1) continue;
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    triSamples(a, b, c, 0.003, (p) => {
      const k = Math.round(p.x * 250) + ',' + Math.round(p.z * 250);
      if (p.y > -0.008 || p.z > 0.05 || p.z < -0.052 || seen.has(k)) return;
      seen.add(k); out.push(p.x, p.y, p.z);
    });
  }
  return (EFC_GRIPS.palm = out);
}
/* How far the hand stands off its grip point for each roll psi: closing in from 7 cm until the palm touches (soft: the glove gives a little) */
function efcGripLift(field, G, F, n = 9, soft = 0.0025) {
  const P = efcGripPalm(), Q = new THREE.Quaternion(), r = new THREE.Quaternion(), p = new V3(), v = new Float32Array(n), S = F.side;
  for (let k = 0; k < n; k++) {
    Q.copy(F.q).multiply(r.setFromAxisAngle(F.axis, (k / (n - 1) * 2 - 1) * F.range));
    let d = 0.07;
    for (; d > 0.02; d -= 0.001) {
      let hit = 0;
      for (let i = 0; i < P.length; i += 3) { p.set(P[i] * S - F.off.x, P[i + 1] + d, P[i + 2] - F.off.z).applyQuaternion(Q).add(G); const g = efcGripFieldAt(field, p); if (g < 0.0015) hit += g < -0.001 ? 3 : 1; }
      if (hit > 2) break;
    }
    v[k] = d - soft;
  }
  return { v, range: F.range, lo: Math.min(...v) };
}

/* ---------- Fingers and thumb ---------- */
const _egP = [new V3(), new V3(), new V3(), new V3()], _egW = new V3(), _egA = [0, 0, 0, 0, 0], _egQ = new THREE.Quaternion(), _egN = new V3(), _egB = [0, 0, 0, 0, 0];
const EFC_GRIP_T = [0.35, 0.7, 1];
/* What is wrong with these angles: into the gun, off the gun, away from the pose A0 a hand takes by itself */
function efcGripCost(u, f, a, A0, shapes, M, wA) {
  const th = f === 4, R = th ? EFC_GRIPS.thumbR : EFC_GRIPS.r;
  if (th) { for (let j = 0; j < 4; j++) _egB[j] = a[j]; _egB[4] = a[4] - 0.5 * a[2] - 0.3 * a[3]; digitFK(u, 4, _egB, _egP); } else digitFK(u, f, a, _egP);
  let c = 0;
  for (let l = 1; l <= 3; l++) for (let i = 0; i < 3; i++) {
    if (l === 1 && (i === 0 || (th && i === 1))) continue; // the root of each digit is in the palm's flesh
    _egW.lerpVectors(_egP[l - 1], _egP[l], EFC_GRIP_T[i]).applyMatrix4(M);
    const small = f === 3 ? 0.0012 : 0, g = gripSdf(shapes, _egW) - (th ? R[l - 1] : R[l - 1] - small) + (i === 2 && l === 3 ? 0.002 : 0);
    if (g < 0) c += Math.min(4, g * g * (l === 1 ? 6e4 : th ? 3e5 : 1.6e5)); else { const h = Math.min(g, 0.03); c += h * h * (l === 1 ? 300 : l === 2 ? 1500 : 2600); }
  }
  if (th) { // the pad of the thumb to the gun, not its side or its nail
    thumbQ(u.side, _egB, u.tq, _egQ); _egN.set(0, -1, 0).applyQuaternion(_egQ);
    _egW.lerpVectors(_egP[2], _egP[3], 0.6); const p0 = gripSdf(shapes, _egW.applyMatrix4(M));
    _egW.lerpVectors(_egP[2], _egP[3], 0.6).addScaledVector(_egN, 0.006); const p1 = gripSdf(shapes, _egW.applyMatrix4(M));
    c += 0.5 * (1 - clamp((p0 - p1) / 0.006, -1, 1));
  }
  // a pistol: both thumbs lie forward along the left side of the frame, not across the back of the grip
  const E = shapes[shapes.length - 1], over = E.over;
  if (th && E.ahead != null) {
    _egN.copy(_egP[0]).applyMatrix4(M); const z0 = _egN.z; _egW.copy(_egP[3]).applyMatrix4(M);
    c += Math.max(0, _egW.z - z0 + E.ahead) ** 2 * 4000 + Math.max(0, _egW.x - E.side) ** 2 * 5000;
    c += Math.max(0, _egW.y - _egN.y - 0.022) ** 2 * 5000;
  }
  if (th && E.along) { // the support thumb lies forward along the handguard, it does not stand up its side
    _egW.copy(_egP[0]).applyMatrix4(M); const y0 = _egW.y, z0 = _egW.z; _egW.copy(_egP[3]).applyMatrix4(M);
    c += Math.max(0, _egW.y - y0 - 0.035) ** 2 * 2500 + Math.max(0, _egW.z - z0 + 0.045) ** 2 * 1500;
  }
  // the right thumb goes round or lies forward along the gun, it does not stand up behind it
  if (th && (over != null || shapes[shapes.length - 1].low)) { const y0 = _egW.copy(_egP[0]).applyMatrix4(M).y; c += Math.max(0, _egW.copy(_egP[3]).applyMatrix4(M).y - y0 - 0.012) ** 2 * (over == null ? 9000 : 4000); }
  // round the grip: tips of thumb and fingers end on its far side
  if (E.right != null) c += Math.max(0, E.right - _egW.copy(_egP[3]).applyMatrix4(M).x) ** 2 * 2e4; // but the finger at rest stays on its own side
  else if (over != null) c += Math.min(0.03, Math.max(0, _egW.copy(_egP[3]).applyMatrix4(M).x - over)) ** 2 * (th ? 5000 : 3000);
  for (let j = 0; j < a.length; j++) c += wA[j] * (a[j] - A0[j]) ** 2;
  if (!th) c += 0.25 * (a[2] - 0.62 * a[1]) ** 2; // the last joint bends with the middle one
  return c;
}
const EFC_GRIP_H = [0.12, 0.05, 0.02];
function efcGripDescend(u, f, a, A0, shapes, M, wA, lim, steps = EFC_GRIP_H, rounds = 2) {
  let c0 = efcGripCost(u, f, a, A0, shapes, M, wA);
  for (const h of steps) for (let it = 0; it < rounds; it++) {
    let moved = false;
    for (let j = 0; j < a.length; j++) for (let sg = 1; sg >= -1; sg -= 2) {
      const v = a[j]; a[j] = clamp(v + sg * h, lim[j][0], lim[j][1]); if (a[j] === v) continue;
      const c = efcGripCost(u, f, a, A0, shapes, M, wA); if (c < c0 - 1e-6) { c0 = c; moved = true; } else a[j] = v;
    }
    if (!moved) break;
  }
  return c0;
}
/* Angles of one digit on the gun. First time for a grip: from a spread of starting poses; after that it follows from where it was */
function efcGripSolve(u, f, A0, shapes, M, S) {
  const th = f === 4, lim = th ? EFC_GRIPS.limT : EFC_GRIPS.lim, wA = th ? [0.25, 0.25, 0.25, 0.2, 0.1] : [0.12, 0.12, 0.12];
  // a gun just taken in hand: searching all ten fingers at once was one long picture (10 to 20 ms). Two a picture; the others start from the hand's rest pose
  if (EFC_GRIPS.turns !== null && (!S.a || S.cold)) { if (EFC_GRIPS.turns > 0) EFC_GRIPS.turns--; else { if (!S.a) { S.a = A0.slice(); S.cold = true; } efcGripDescend(u, f, S.a, A0, shapes, M, wA, lim, [0.12], 1); return S.a; } }
  let had = 1e9;
  if (S.a && !S.cold) { // a finger left in a poor place as the hand settled looks round afresh, now and then
    const c = efcGripDescend(u, f, S.a, A0, shapes, M, wA, lim, [0.05, 0.015], 2);
    S.n = c > 0.3 ? (S.n || 0) + 1 : 0; if (S.n < Math.min(S.wait || 10, c > 1.2 ? 40 : 600)) return S.a; // one that is in the gun does not wait long
    S.n = 0; S.wait = Math.min(600, (S.wait || 10) * 2); had = c; // and keeps the better of the two
  }
  const tries = [], a = _egA; a.length = th ? 5 : 3;
  if (th) for (const x of [0.05, 0.45]) for (const y of [-0.3, 0.1, 0.5, 0.9]) for (const z of [-0.1, 0.35, 0.8, 1.1]) for (const w of [-1.4, -0.7, 0, 0.7, 1.4]) tries.push([x, x * 0.8, y, z, w]);
  else for (const x of [-0.1, 0.25, 0.6, 0.95, 1.3]) for (const y of [0.15, 0.6, 1.05, 1.5]) tries.push([x, y, y * 0.62]);
  tries.push(A0.slice());
  const T = tries.map((t) => [efcGripCost(u, f, t, A0, shapes, M, wA), t]).sort((x, y) => x[0] - y[0]).slice(0, th ? 8 : 4);
  let best = had - 0.01;
  for (const [, t] of T) { const c = efcGripDescend(u, f, t, A0, shapes, M, wA, lim, [0.12, 0.05, 0.02], 5); if (c < best) { best = c; S.a = t; } }
  S.c = best; S.cold = false;
  return S.a;
}
/* The pose each hand would take in the air: what the search is drawn to. t: the fifth angle is the thumb's whole turn */
const EFC_GRIP_REST = {
  support: { i: [0.7, 0.85, 0.5], m: [0.8, 0.95, 0.6], r: [0.85, 1, 0.6], p: [0.85, 0.95, 0.6], t: [0.15, 0.15, 0, 0.75, 0.2] },
  cclamp: { i: [0.7, 0.85, 0.5], m: [0.8, 0.95, 0.6], r: [0.85, 1, 0.6], p: [0.85, 0.95, 0.6], t: [0.15, 0.15, 0.1, 0.4, 0.2] },
  fgrip: { i: [0.95, 1.25, 0.8], m: [1.05, 1.3, 0.8], r: [1.05, 1.3, 0.8], p: [1.05, 1.25, 0.8], t: [0.4, 0.5, 0.6, 0.8, 0.4] },
  trigger: { m: [1.05, 1.3, 0.8], r: [1.05, 1.3, 0.8], p: [1.05, 1.25, 0.8], t: [0.35, 0.45, 0.6, 0.8, 0.4] },
  psup: { i: [1, 1.1, 0.7], m: [1.05, 1.15, 0.7], r: [1.05, 1.15, 0.7], p: [1.05, 1.1, 0.7], t: [0.1, 0.1, -0.2, 0.1, 0] },
  ptrig: { m: [1.1, 1.35, 0.8], r: [1.1, 1.35, 0.8], p: [1.1, 1.3, 0.8], t: [0.2, 0.2, 0.1, 0.8, 0.3] },
  mag: { i: [0.85, 1, 0.6], m: [0.9, 1.05, 0.65], r: [0.9, 1.05, 0.65], p: [0.9, 1, 0.6], t: [0.25, 0.3, 0.3, 0.7, 0.3] },
};
const efcGripGraspBase = handGrasp;
// eslint-disable-next-line no-global-assign
handGrasp = function (u, P, shapes, M, G) {
  const last = shapes.length ? shapes[shapes.length - 1] : null;
  if (!last?.field || !EFC_GRIPS.on) return efcGripGraspBase(u, P, shapes, M, G);
  let name = null; for (const k in EFC_GRIP_REST) if (HAND_POSES[k] === P) name = k;
  if (name === 'support' && G.t && G.p && VM.cur?.pump && Math.abs(VM.cur.pump.position.z) > 0.002) return G; // on a pump on its way: the hold travels with it
  const A = EFC_GRIP_REST[name || 'mag'], key = last.key + '|' + name;
  if (G.key !== key) { G.key = key; G.S = EFC_GRIPS.turns === null ? {} : EFC_GRIPS.known.get(key) || {}; if (EFC_GRIPS.turns !== null) EFC_GRIPS.known.set(key, G.S); } // back to a gun held before: its fingers are known
  for (let f = 0; f < 5; f++) {
    const k = f < 4 ? GRASP_KEYS[f] : 't';
    if (f === 0 && P.free) {
      if (shapes.trig) { if (!G.i || G.tk !== shapes.trig) { G.i = [0.3, 0.6, 0.4]; G.tk = shapes.trig; G.S.trig = 0; } efcGripTrigger(u, G.i, shapes, M, G.S); G.up = G.S.up; } else G.i = P.i.slice();
      G.rest = efcGripAlong(u, shapes, M, G.S.rest || (G.S.rest = {}));
      continue;
    }
    const a = efcGripSolve(u, f, A[k], shapes, M, G.S[k] || (G.S[k] = {}));
    if (f < 4) G[k] = a; else { G.t = G.t && G.t.length === 5 ? G.t : [0, 0, 0, 0, 0]; for (let j = 0; j < 4; j++) G.t[j] = a[j]; G.t[4] = a[4] - 0.5 * a[2] - 0.3 * a[3]; }
  }
  return G;
};
/* The trigger finger on the blade: its pad where the gun's trigger is, clear of the guard as far as a gloved finger can be */
function efcGripTrigCost(u, a, shapes, M) {
  const T = shapes.trig, R = EFC_GRIPS.r; let c = 0;
  digitFK(u, 0, a, _egP);
  for (let l = 1; l <= 3; l++) for (let i = 0; i < 3; i++) {
    if (l === 1 && i === 0) continue;
    const g = gripSdf(shapes, _egW.lerpVectors(_egP[l - 1], _egP[l], EFC_GRIP_T[i]).applyMatrix4(M)) - R[l - 1] + 0.001; if (g < 0) c += g * g * 7e4;
  }
  c += _egW.lerpVectors(_egP[2], _egP[3], 0.6).applyMatrix4(M).distanceToSquared(T.at) * 1.6e4;
  c += Math.max(0, T.xTip - _egW.copy(_egP[3]).applyMatrix4(M).x) ** 2 * 1e4;
  return c + 0.15 * (a[2] - 0.62 * a[1]) ** 2 + 0.1 * (a[1] - 0.6) ** 2;
}
function efcGripTrigger(u, a, shapes, M, S) {
  const L = TRIG_LIM, go = (x, steps, rounds) => {
    let c0 = efcGripTrigCost(u, x, shapes, M);
    for (const h of steps) for (let it = 0; it < rounds; it++) for (let j = 0; j < 3; j++) for (let sg = 1; sg >= -1; sg -= 2) {
      const v = x[j]; x[j] = clamp(v + sg * h, L[j][0], L[j][1]); const c = efcGripTrigCost(u, x, shapes, M); if (c < c0) c0 = c; else x[j] = v;
    }
    return c0;
  };
  // up: the finger lifted away from the others, so that they fit under the guard
  const keep = u.cur.spread;
  if (S.trig) { u.cur.spread = S.up / 1.5; const c = go(a, [0.05, 0.015], 1); u.cur.spread = keep; return c; }
  S.trig = 1; let best = 1e9, bx = null;
  for (const up of [0, 0.12, 0.24, 0.36]) {
    u.cur.spread = up / 1.5;
    for (const x of [-0.3, 0, 0.3, 0.6, 0.9]) for (const y of [0.1, 0.6, 1.1, 1.5]) { const t = [x, y, y * 0.62], c = go(t, [0.12, 0.05, 0.02], 3) + 0.4 * up; if (c < best) { best = c; bx = t; S.up = up; } }
  }
  u.cur.spread = keep;
  for (let j = 0; j < 3; j++) a[j] = bx[j];
  return (S.trigC = best);
}
/* The trigger finger at rest: nearly straight, lifted above the guard, its length lying on the side of the receiver */
function efcGripAlong(u, shapes, M, S) {
  const E = shapes[shapes.length - 1], keep = u.cur.spread, A0 = [0.05, 0.12, 0.08], w = [0.02, 0.6, 0.6], lim = [[-0.35, 0.7], [0.03, 0.5], [0.03, 0.35]];
  E.right = E.over != null ? E.over + 0.012 : null;
  if (!S.a) {
    let best = 1e9;
    for (const y of [0.05, 0.15, 0.25, 0.35]) { u.cur.spread = y / 1.5; const a = A0.slice(), c = efcGripDescend(u, 0, a, A0, shapes, M, w, lim, [0.12, 0.05, 0.02], 5) + 0.6 * y; if (c < best) { best = c; S.a = a; S.y = y; } }
  } else { u.cur.spread = S.y / 1.5; efcGripDescend(u, 0, S.a, A0, shapes, M, w, lim, [0.04, 0.015], 1); }
  u.cur.spread = keep; E.right = null;
  return S;
}

/* ---------- Per gun ---------- */
const efcGripShapesBase = gripShapes;
// eslint-disable-next-line no-global-assign
gripShapes = function (m) {
  const E = EFC_GRIPS;
  if (!E.on || !m.group || !m.gripR) return efcGripShapesBase(m);
  const had = E.fields.get(m); if (had) return had;
  const id = m.key + '#' + ++E.count, field = (G, tag) => [{ field: efcGripField(efcGripPoints(m.group, G), G), key: id + tag }];
  const mag = [m.mag.position.clone(), m.mag.quaternion.clone(), m.mag.visible]; m.mag.visible = !m.tubeFed; m.mag.position.copy(m.magHome); m.mag.quaternion.identity(); // measured with the magazine in and the pump forward, whatever is going on
  const pump = m.pump ? m.pump.position.z : 0; if (m.pump) m.pump.position.z = 0;
  const out = { R: field(m.gripR, 'R'), L: m.kind === 'pistol' ? null : field(m.gripL, 'L') };
  out.R[0].over = m.gripR.x - 0.004;
  if (!out.L) { out.L = [{ field: out.R[0].field, key: id + 'L', ahead: 0.04, side: m.gripR.x - 0.012 }]; out.R[0].ahead = 0.03; out.R[0].side = m.gripR.x - 0.01; }
  else if (m.lFrame !== 'Lv' && m.lFrame !== 'La') out.L[0].along = true; else out.L[0].low = true;
  m.mag.position.copy(mag[0]); m.mag.quaternion.copy(mag[1]); m.mag.visible = mag[2]; if (m.pump) m.pump.position.z = pump;
  const at = EFC_GRIP_AT[m.model]?.t, T = m.trigDef;
  if (at) out.R.trig = { at: new V3(m.gripR.x + 0.004, at[0], at[1]), xTip: m.gripR.x - 0.006, shapes: out.R };
  else if (T) out.R.trig = { at: new V3(...T.at), xTip: T.xTip, shapes: out.R };
  E.fields.set(m, out);
  if (VM.arms) { efcGripMag(m); if (m.bolt || m.boltHome) efcGripKnob(EFC_RELOADS.Rb, 'R'); efcGripKnob(EFC_RIGHT_HOOK, 'R'); } // now, with the gun, and not in the middle of its first reload
  return out;
};
/* The right hand's frame on this gun: leaning with the grip, the palm resting on it */
function efcGripRight(m) {
  const E = EFC_GRIPS; let F = E.frames.get(m); if (F) return F;
  const n = m.kind === 'pistol' ? 'Rp' : 'R', D = EFC_GRIP_AT[m.model], B = HAND_FRAMES[n].base || HAND_FRAMES[n], S = gripShapes(m).R;
  F = Object.assign({}, B, { base: B, range: 0.3, off: B.off.clone() }); if (F.range2) F.range2 = 0.12;
  if (D?.rake != null) F.q = frameQ([0, -Math.cos(D.rake), Math.sin(D.rake)], [1, 0, 0]);
  F.q = F.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -(D?.turn ?? E.turn)));
  F.lift = efcGripLift(S[0].field, m.gripR, F); F.off.y = -liftAt(F.lift, 0);
  E.frames.set(m, F);
  return F;
}
/* A pistol's support hand: canted forward, so that the fingers go round under the trigger guard and the thumb points at the target */
function efcGripPistolLeft(a = 0.75, off = [-0.004, -0.028, -0.022]) {
  return Object.assign({}, HAND_FRAMES.Lp, { q: frameQ([0, Math.cos(a), -Math.sin(a)], [-1, 0, 0]), off: new V3(...off), range: 0.2, range2: 0.3 });
}
/* The support hand's frame, one per gun as before (L_FRAMES): its height now read from the same field as the fingers */
const efcGripLeftFrameBase = lHandFrame;
// eslint-disable-next-line no-global-assign
lHandFrame = function (m, G = m.gripL, tag = '', soft = PG.soft) {
  if (EFC_GRIPS.on && m.kind === 'pistol' && G === m.gripL && !tag) { if (m.group) gripShapes(m); return EFC_GRIPS.pistol || (EFC_GRIPS.pistol = efcGripPistolLeft()); }
  if (!EFC_GRIPS.on || soft !== PG.soft || tag || G !== m.gripL || m.kind === 'pistol' || !m.group || VM.models[m.key] !== m) return efcGripLeftFrameBase(m, G, tag, soft);
  const had = L_FRAMES[m.key]; if (had?.efcOf === m) return had;
  const B = HAND_FRAMES[m.lFrame || 'L'], F = Object.assign({}, B, { off: B.off.clone(), efcOf: m });
  if (m.lFrame === 'La') { F.range = 0.35; F.range2 = 0.2; } // an angled grip: the fist keeps to its lean, aiming too, or the little finger comes off it
  F.lift = efcGripLift(gripShapes(m).L[0].field, G, F); F.off.y = -liftAt(F.lift, 0);
  return (L_FRAMES[m.key] = F);
};
/* The magazine in the left hand: how far the palm stands off it, and the fingers' angles round it */
function efcGripMag(m) {
  const E = EFC_GRIPS; let X = E.mags.get(m); if (X) return X;
  X = { F: null, pose: null }; E.mags.set(m, X);
  const B = HAND_FRAMES.Lp.base || HAND_FRAMES.Lp, own = new THREE.Group(); if (!m.buildMag || m.tubeFed) return X;
  m.buildMag(own);
  const G = vmSetMag(m).clone().sub(m.magHome), F = Object.assign({}, B, { base: B, off: B.off.clone() }), up = new V3(0, 0.01, 0).applyQuaternion(B.q);
  let P = efcGripPoints(own, G), field, L, lo = 9, hi = -9;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - G.y) < 0.012) { lo = Math.min(lo, P[i + 2]); hi = Math.max(hi, P[i + 2]); }
  if (m.kind !== 'pistol' && hi > lo && hi - lo < 0.09 && Math.abs((lo + hi) / 2 - G.z) > 0.012) G.z = (lo + hi) / 2; // the hold was before the magazine (Mk 14)
  for (let k = 0; k < 12; k++) { // a drum is wider than the hand is deep: the hold moves out to the side of it, a centimetre at a time
    P = efcGripPoints(own, G); if (P.length < 90) return X;
    field = efcGripField(P, G); L = efcGripLift(field, G, F, 3); if (L.v[1] < 0.06) break;
    G.add(up);
  }
  m.magGrip = G.clone();
  F.off.y = -L.v[1]; X.F = F;
  const u = VM.arms.L.hand.userData, M = new THREE.Matrix4().compose(G.clone().sub(F.off.clone().applyQuaternion(F.q)), F.q, new V3(1, 1, 1));
  const R = handGrasp(u, HAND_POSES.mag, [{ field, key: m.key + '#' + ++E.count + 'mag' }], M, {});
  X.pose = { i: R.i.slice(), m: R.m.slice(), r: R.r.slice(), p: R.p.slice(), t: R.t.slice(), spread: 0 };
  return X;
}
/* ---------- Placing them ---------- */
/* The hands between two holds. The engine's open hand was flat and splayed, its thumb square to it: a hand on its way to something is half
   closed, each finger a little more than the one before, the thumb beside the first finger. Changed in place: the names stay the engine's */
Object.assign(HAND_POSES.open, { f: [0.36, 0.5, 0.34], i: [0.22, 0.4, 0.28], m: [0.32, 0.5, 0.34], r: [0.42, 0.56, 0.38], p: [0.5, 0.6, 0.4], t: [0.3, 0.35, 0.35, 0.35], spread: 0.06 });
Object.assign(HAND_POSES.relaxed, { i: [0.42, 0.62, 0.42], m: [0.54, 0.72, 0.48], r: [0.62, 0.78, 0.5], p: [0.68, 0.8, 0.5], t: [0.32, 0.4, 0.5, 0.45], spread: 0.04 });
Object.assign(HAND_POSES.slap, { f: [0.14, 0.24, 0.18], i: [0.1, 0.2, 0.15], p: [0.2, 0.28, 0.2], t: [0.25, 0.3, 0.3, 0.6], spread: 0.02 });
HAND_POSES.efcMag = HAND_POSES.mag; // the magazine in hand, set per gun
/* Aiming, a grip close to the eye left no room for the arm: the wrist hit its stop and turned the hand off the grip (up to 70 degrees on the
   modern RPK). The shoulder, out of sight, stays this far behind the grip */
const EFC_GRIP_BACK = 0.42, _egS = new V3();
const efcGripPlaceBase = placeHands;
// eslint-disable-next-line no-global-assign
placeHands = function (m, gR, gL) {
  const E = EFC_GRIPS, n = m.kind === 'pistol' ? 'Rp' : 'R', keepR = HAND_FRAMES[n], keepL = HAND_FRAMES.Lp;
  if (!E.on) return efcGripPlaceBase(m, gR, gL);
  HAND_FRAMES[n] = efcGripRight(m);
  const X = VM.rlT ? efcGripMag(m) : null; if (X?.F) { HAND_FRAMES.Lp = X.F; HAND_POSES.efcMag = X.pose; } else HAND_POSES.efcMag = HAND_POSES.mag;
  if (VM.rlD?.spare && m.spare && !m.spare.visible) VM.arms.L.hand.userData.init = false; // out of the pouch, the fingers are round the fresh magazine already
  const RA = VM_BODY.RA, z = RA.z;
  if (m.kind !== 'pistol' && VM.ads > 0) { VM.holder.updateMatrix(); RA.z = Math.max(z, _egS.copy(gR).applyMatrix4(VM.holder.matrix).z + EFC_GRIP_BACK); }
  E.turns = 2; try { return efcGripPlaceBase(m, gR, gL); } finally { RA.z = z; E.turns = null; HAND_FRAMES[n] = keepR; HAND_FRAMES.Lp = keepL; }
};
/* A bolt knob or charging handle, taken as a ball where the hand's frame F holds things: the fingers' angles, worked out once per frame */
function efcGripKnob(F, side) {
  if (F.efcKnob) return F.efcKnob;
  const P = [], r = 0.0085, c = new V3(), n = 260;
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, w = Math.sqrt(1 - y * y), a = i * 2.39996; P.push(w * Math.cos(a) * r, y * r, w * Math.sin(a) * r); }
  const u = VM.arms[side].hand.userData, M = new THREE.Matrix4().makeTranslation(-F.off.x, -F.off.y, -F.off.z);
  const R = handGrasp(u, HAND_POSES.fgrip, [{ field: efcGripField(P, c, 0.06), key: 'knob' + ++EFC_GRIPS.count }], M, {});
  return (F.efcKnob = { i: R.i.slice(), m: R.m.slice(), r: R.r.slice(), p: R.p.slice(), t: R.t.slice(), spread: 0 });
}
const efcGripRightBase = vmRightHand;
// eslint-disable-next-line no-global-assign
vmRightHand = function (m) {
  const h = efcGripRightBase(m);
  if (h && EFC_GRIPS.on && ['pinch', 'mag', 'grip'].includes(h.pose) && h.fb > 0.7) { HAND_POSES.efcKnobR = efcGripKnob(HAND_FRAMES.Rb, 'R'); h.pose = 'efcKnobR'; }
  return h;
};
const efcGripLeftBase = vmLeftHand;
// eslint-disable-next-line no-global-assign
vmLeftHand = function (m, toGun) {
  const h = efcGripLeftBase(m, toGun);
  if (h && VM.action === 'raidCheck' && VM.actionData?.kind === 'pump' && !m.pump) h.G.copy(m.gripL); // a self-loading shotgun's forend does not slide
  const check = VM.action === 'raidCheck' && /^mag/.test(VM.actionData?.kind || ''); // the magazine check's own tables (10-efc-weapon-check.js)
  if (h && EFC_GRIPS.on && (check || (VM.rlT?.efc && !VM.rlT.item)) && (h.pose === 'grip' || h.pose === 'mag') && h.fb > 0.8 || h && EFC_GRIPS.on && VM.rlT && !VM.rlT.item && h.carry && /^(grip|mag)$/.test(h.pose) && h.fb > 0.8) h.pose = 'efcMag';
  return h;
};
for (const r of EFC_WEAPON_CHECK_TIMELINES.pump.lh) r[5] = 0; // checking a pump gun, the hand keeps its hold on the pump instead of turning to a fist beside it
/* A gun's grip point is put right as it is built, after its resting place in view has been worked out from the old one */
const efcGripModelBase = vmGunModel;
// eslint-disable-next-line no-global-assign
vmGunModel = function (key) {
  const m = efcGripModelBase(key), D = EFC_GRIP_AT[m.model];
  if (D?.r) { if (m.kind === 'pistol') { m.gripL.y += D.r[0] - m.gripR.y; m.gripL.z += D.r[1] - m.gripR.z; } m.gripR.set(m.gripR.x, D.r[0], D.r[1]); }
  if (m.lFrame === 'Lcc') m.lFrame = null; // the AKs' flat hand on the side of the handguard: held from below like every other rifle
  const u = m.mount?.under; // a bipod or a hand stop is no handle: the hand goes behind it, on the handguard, as far as the magazine leaves room
  if (u && !m.lFrame && /bipod|handstop/.test(m.key)) {
    const at = /at_(?:[a-z]+\d+)*?u([bf])(\d+)/.exec(m.key), z = u.z + (at ? (at[1] === 'b' ? 1 : -1) * at[2] * EFC_RAIL_STEP / 1000 : 0), room = m.magHome.z - 0.075;
    if (z + 0.05 > room && /handstop/.test(m.key)) m.gripL.z = Math.min(m.gripL.z, z - 0.05); // slid back against the magazine: the hand goes before it
    else if (Math.abs(m.gripL.z - z) < 0.12) m.gripL.z = Math.max(m.gripL.z, Math.min(z + 0.06, room));
  }
  return m;
};
