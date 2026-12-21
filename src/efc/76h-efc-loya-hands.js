/* First-person hands, sleeves and glove straps (Vincent, 21 Dec 2026: "a full rework of the FPS hands", "no more cube hand and cylinder
   fingers"). A sculpted low-poly hand in a leather work glove (76g-efc-loya-hands-data.js, baked by tools/dev/loya/build-hands.py) on the
   engine's own 16 hand bones, so the grasp solver, the poses (HAND_POSES) and every reload drive it unchanged. The arm is a work-jacket
   sleeve with a turned-up cuff over the glove. Third-person soldiers keep their baked hands (lod 'lo' and 'xlo').
   Colours: a rebel wears the brown leather as painted; any other outfit (killcam) tints it with its own glove colour. */
const EFC_LOYA_HANDS = {
  facet: { hand: 0.4, sleeve: 0.6 }, // 0 smooth, 1 flat: how much of each face's own normal shows
  tint: 1.9, // an outfit's glove colour over the painted leather (its mean is about a half)
  tex: null, geo: {}, arm: {},
};

function efcHandBytes(b64, T) { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new T(a.buffer); }

/* Splits every triangle and turns its normals part of the way to the face's own: the low-poly facets read without going hard */
function efcHandFacet(g, k) {
  const f = g.toNonIndexed(), p = f.attributes.position, n = f.attributes.normal, a = new V3(), b = new V3(), c = new V3(), m = new V3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c).normalize();
    for (let j = 0; j < 3; j++) { m.fromBufferAttribute(n, i + j).lerp(b, k).normalize(); n.setXYZ(i + j, m.x, m.y, m.z); }
  }
  f.setIndex(new THREE.BufferAttribute(Uint16Array.from({ length: p.count }, (_, i) => i), 1)); // the palm measure reads an index (palmGrid, 06j-modeles.js)
  f.userData.shared = true;
  return f;
}

/* The glove, side +1 left (as baked) or -1 right (mirrored) */
function efcHandGeometry(side) {
  if (EFC_LOYA_HANDS.geo[side]) return EFC_LOYA_HANDS.geo[side];
  const D = EFC_LOYA_HAND_DATA, n = D.count, P = efcHandBytes(D.p, Int16Array), U = efcHandBytes(D.uv, Uint16Array), ao = efcHandBytes(D.ao, Uint8Array);
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), idx = efcHandBytes(D.idx, Uint16Array);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = P[i * 3] * 1e-5 * side; pos[i * 3 + 1] = P[i * 3 + 1] * 1e-5; pos[i * 3 + 2] = P[i * 3 + 2] * 1e-5;
    uv[i * 2] = U[i * 2] / 65535; uv[i * 2 + 1] = U[i * 2 + 1] / 65535;
    const l = ao[i] / 255; col.fill(l * l, i * 3, i * 3 + 3);
  }
  if (side < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from(efcHandBytes(D.si, Uint8Array)), 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from(efcHandBytes(D.sw, Uint8Array), (v) => v / 255), 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  // the texture's cut splits vertices: one normal per place, or the seam shows as a crease
  const N = g.attributes.normal, at = new Map(), v = new V3();
  for (let i = 0; i < n; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2], l = at.get(k); if (l) l.push(i); else at.set(k, [i]); }
  for (const l of at.values()) if (l.length > 1) { v.set(0, 0, 0); for (const i of l) v.add(_nv(N.getX(i), N.getY(i), N.getZ(i))); v.normalize(); for (const i of l) N.setXYZ(i, v.x, v.y, v.z); }
  return (EFC_LOYA_HANDS.geo[side] = efcHandFacet(g, EFC_LOYA_HANDS.facet.hand));
}
const efcHandGeometryBase = handGeometry;
// eslint-disable-next-line no-global-assign
handGeometry = function (side, u, h, lod) { return lod === 'lo' || lod === 'xlo' || EFC_LOYA_HANDS.soldier ? efcHandGeometryBase(side, u, h, lod) : efcHandGeometry(side); };

/* The soldiers' frozen hand is still the engine's: its palm height is measured on that hand, not on the first-person glove */
const efcHandPalmGridBase = palmGrid;
// eslint-disable-next-line no-global-assign
palmGrid = function (soft = PG.soft) {
  EFC_LOYA_HANDS.soldier = soft !== PG.soft;
  try { return efcHandPalmGridBase(soft); } finally { EFC_LOYA_HANDS.soldier = false; }
};

/* Sleeve and gauntlet. Bones: 0 upper arm, 1 elbow helper, 2 forearm, 3 twist, 4 wrist, 5 hand (armGeometry, 06f-hands.js).
   Rings: [distance from the shoulder, radius], a low-poly jacket sleeve: a few broad folds, the cloth gathered above a turned-up cuff */
// eslint-disable-next-line no-global-assign
armGeometry = function (side, rest) {
  if (EFC_LOYA_HANDS.arm[side]) return EFC_LOYA_HANDS.arm[side];
  const LU = ARM_LU, LF = ARM_LF, dW = LU + LF, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), AX = new V3(0, 0, -1), white = new THREE.Color(1, 1, 1);
  const chain = [{ M: rest[0], L: LU }, { M: rest[2], L: LF }], R = mulberry32(side > 0 ? 11 : 12), ph = [];
  for (let i = 0; i < 6; i++) ph.push(R() * TAU);
  const w = (d, handK = 0) => {
    const te = clamp((d - (LU - 0.07)) / 0.14, 0, 1), t = clamp((d - LU) / LF, 0, 1), g = te * te;
    const l = [[0, (1 - te) * (1 - te)], [1, 2 * te * (1 - te)], [2, g * (1 - t) * (1 - t)], [3, g * 2 * t * (1 - t)], [4, g * t * t * (1 - handK)]];
    if (handK > 0) l.push([5, g * t * t * handK]);
    return l;
  };
  const rings = [[-0.08, 0.073], [0, 0.074], [0.09, 0.07], [0.17, 0.066], [0.24, 0.062], [0.285, 0.0635], [LU - 0.022, 0.059], [LU + 0.004, 0.0625], [LU + 0.034, 0.06], [LU + 0.075, 0.0605],
    [LU + 0.105, 0.0545], [LU + 0.135, 0.0565], [LU + 0.16, 0.0495], [LU + 0.182, 0.0525], [LU + 0.203, 0.0465], [LU + 0.222, 0.0485], [LU + 0.24, 0.0435], [dW - 0.08, 0.0425],
    // the turned-up cuff: a step out, a flat band, rolled in at the glove
    [dW - 0.077, 0.0465, 1], [dW - 0.045, 0.0462, 1], [dW - 0.014, 0.0452, 1], [dW - 0.01, 0.043, 1], [dW - 0.014, 0.0385, 2], [dW - 0.045, 0.036, 2]];
  const B = new SkinBuilder();
  skinSweep(B, chain, [0.035], AX, X, Y, rings.map(([d, r, c]) => ({ d, r: [r, r, r * 0.9, r * 0.95], n: 2.2, c: c || 0 })), 16, {
    a0: side > 0 ? Math.PI : 0,
    w: (d) => w(d),
    bump: (a, k, s) => {
      if (s.c) return 0;
      const fl = Math.cos(a) * side; // 1 on the inside of the elbow
      return 0.0036 * Math.sin(a * 2 + s.v * 26 + ph[0]) + 0.0022 * Math.sin(a * 3 - s.v * 47 + ph[1]) + 0.006 * Math.exp(-(((s.v - LU) / 0.03) ** 2)) * Math.pow(Math.max(0, -fl), 3)
        + (k % 2 ? 0.0025 : -0.0015) * smoothstep(LU + 0.08, LU + 0.15, s.v) * (0.6 + 0.4 * Math.sin(a * 2 + ph[2]));
    },
    col: (a, k, p, s) => { const c = s.c === 2 ? 0.3 : s.c === 1 ? 1.06 : (k % 2 ? 0.98 : 0.86) - (k === 17 ? 0.22 : 0); return new THREE.Color(c, c, c); },
    uv: (u, v) => camoUV(u * 0.34, v, 0.34, side > 0 ? 0.13 : 0.61, 0.07),
  });
  // the glove's gauntlet: a leather tube from under the sleeve to the heel of the hand, so a bent wrist never opens a gap, with the
  // strap and its buckle round it; coloured from the glove's own leather (one point of its texture)
  const C = new SkinBuilder(), dark = new THREE.Color(0.34, 0.31, 0.3), tan = new THREE.Color(0.95, 1.3, 1.2), metal = new THREE.Color(1.15, 1.2, 1.3), leather = [0.15, 0.6];
  const onHand = (d) => smoothstep(dW - 0.03, dW + 0.022, d);
  skinSweep(C, chain, [0.035], AX, X, Y, [[dW - 0.075, 0.031], [dW - 0.04, 0.0325], [dW - 0.018, 0.034], [dW - 0.004, 0.035], [dW - 0.003, 0.0375, 1], [dW + 0.009, 0.0375, 1], [dW + 0.01, 0.0352], [dW + 0.02, 0.0352], [dW + 0.022, 0.029]].map(([d, r, c]) => ({ d, r: [r * 1.04, r * 1.04, r * 0.93, r * 0.95], n: 2.4, c: c || 0 })), 16, {
    w: (d) => w(d, onHand(d)), bump: () => 0, col: (x, k, p, s) => (s.c ? dark : tan), uv: () => leather,
  });
  const buckle = new THREE.Matrix4().compose(new V3(0, 0.0355, -LF - 0.003), new THREE.Quaternion(), new V3(1, 1, 1));
  C.geo(rgeo(0.015, 0.004, 0.018, 0.0012), rest[2].clone().multiply(buckle), [[4, 1 - onHand(dW + 0.004)], [5, onHand(dW + 0.004)]], metal, () => leather);
  const smooth = { sleeve: B.build(), cuff: C.build() }, F = EFC_LOYA_HANDS.facet.sleeve;
  return (EFC_LOYA_HANDS.arm[side] = { sleeve: efcHandFacet(smooth.sleeve, F), cuff: efcHandFacet(smooth.cuff, F), efcBulk: true });
};

/* The glove's own material, in place of the engine's atlas one */
function efcHandMaterial() {
  const t = (EFC_LOYA_HANDS.tex = new THREE.Texture()), im = new Image();
  t.encoding = THREE.sRGBEncoding; t.flipY = false; t.anisotropy = 4;
  im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = EFC_LOYA_HAND_DATA.tex;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: t, roughness: 0.78, metalness: 0, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => envCubeHook(s);
  return m;
}
// eslint-disable-next-line no-global-assign
vmGearMats = function () {
  const s = skinMine();
  if (!VM_LOOK.hand) { VM_LOOK.hand = efcHandMaterial(); VM_LOOK.arm = gearMaterial(s, 'fp'); vmSetLook(s, 0); }
  return VM_LOOK;
};
/* After the engine has set the look (it puts its glove map and colour back): the leather, toned as the arm is (a killer's is darker) */
const efcHandSetLookBase = vmSetLook;
// eslint-disable-next-line no-global-assign
vmSetLook = function (skin, rel) {
  const L = VM_LOOK, before = L.key, H = EFC_LOYA_HANDS;
  efcHandSetLookBase(skin, rel);
  if (L.key === before || !H.tex) return;
  L.hand.map = H.tex;
  if (typeof efcLoyaIsMil === 'function' && efcLoyaIsMil(skin)) L.hand.color.set(0xffffff); else L.hand.color.copy(skinGear(skin).glove).multiplyScalar(H.tint);
  L.hand.color.multiply(L.arm.color);
};

/* The engine's wristwatch was fitted to its thin wrist and cuts through this sleeve: it is under the sleeve now, so not drawn */
// eslint-disable-next-line no-global-assign
placeWatch = function (w) { if (w && w.children.length) w.clear(); };
