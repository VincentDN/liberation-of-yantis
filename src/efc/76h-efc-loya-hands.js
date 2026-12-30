/* First-person hands and sleeves (Vincent, 21 Dec 2026: "a full rework of the FPS hands"; 30 Dec: "the Ravenfield glove hands"). A plain
   low-poly glove with flat faces, drawn in 76g-efc-loya-glove.js on the engine's own 16 hand bones, so the grasp solver, the poses
   (HAND_POSES) and every reload drive it unchanged. The arm is an eight-sided jacket sleeve with a turned-up cuff over the glove's hem.
   Third-person soldiers keep their baked hands (lod 'lo' and 'xlo').
   Colours: a rebel's glove has one plain colour (EFC_LOYA_HANDS.colour); any other outfit (killcam) wears its own glove colour. */
const EFC_LOYA_HANDS = {
  facet: 1, // the sleeve: 0 smooth, 1 flat, how much of each face's own normal shows
  colour: 0x7c7f86, // a rebel's glove
  tint: 1.15, // an outfit's glove colour
  geo: {}, arm: {},
};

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

/* The glove, side +1 left or -1 right (76g) */
function efcHandGeometry(side) { return EFC_LOYA_HANDS.geo[side] || (EFC_LOYA_HANDS.geo[side] = efcGloveGeometry(side)); }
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

/* Sleeve and hem of the glove. Bones: 0 upper arm, 1 elbow helper, 2 forearm, 3 twist, 4 wrist, 5 hand (armGeometry, 06f-hands.js).
   Rings: distance from the shoulder, radius, kind. Eight flat sides and few rings: broad planes, as on the glove */
// eslint-disable-next-line no-global-assign
armGeometry = function (side, rest) {
  if (EFC_LOYA_HANDS.arm[side]) return EFC_LOYA_HANDS.arm[side];
  const LU = ARM_LU, LF = ARM_LF, dW = LU + LF, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), AX = new V3(0, 0, -1), SEG = 8;
  const chain = [{ M: rest[0], L: LU }, { M: rest[2], L: LF }];
  const w = (d, handK = 0) => {
    const te = clamp((d - (LU - 0.07)) / 0.14, 0, 1), t = clamp((d - LU) / LF, 0, 1), g = te * te;
    const l = [[0, (1 - te) * (1 - te)], [1, 2 * te * (1 - te)], [2, g * (1 - t) * (1 - t)], [3, g * 2 * t * (1 - t)], [4, g * t * t * (1 - handK)]];
    if (handK > 0) l.push([5, g * t * t * handK]);
    return l;
  };
  const rings = [[-0.08, 0.074], [0.1, 0.071], [0.23, 0.064], [LU - 0.02, 0.0605], [LU + 0.03, 0.0635], [LU + 0.1, 0.0555], [LU + 0.175, 0.0515], [dW - 0.075, 0.0435],
    // the turned-up cuff: a step out, a flat band, rolled in at the glove
    [dW - 0.072, 0.0485, 1], [dW - 0.02, 0.0465, 1], [dW - 0.02, 0.039, 2], [dW - 0.045, 0.036, 2]];
  const B = new SkinBuilder();
  skinSweep(B, chain, [0.035], AX, X, Y, rings.map(([d, r, c]) => ({ d, r: [r, r, r * 0.9, r * 0.95], n: 2, c: c || 0 })), SEG, {
    a0: (side > 0 ? Math.PI : 0) + Math.PI / SEG, w: (d) => w(d), bump: () => 0,
    col: (a, k, p, s) => { const c = s.c === 2 ? 0.3 : s.c === 1 ? 1.14 : 0.95; return new THREE.Color(c, c, c); },
    uv: (u, v) => camoUV(u * 0.34, v, 0.34, side > 0 ? 0.13 : 0.61, 0.07),
  });
  // the glove's wrist and hem, from under the sleeve to the heel of the hand, so a bent wrist never opens a gap
  const C = new SkinBuilder(), onHand = (d) => smoothstep(dW - 0.03, dW + 0.022, d);
  skinSweep(C, chain, [0.035], AX, X, Y, [[dW - 0.075, 0.031], [dW - 0.022, 0.0345], [dW - 0.02, 0.0385, 1], [dW + 0.004, 0.0375, 1], [dW + 0.007, 0.034], [dW + 0.024, 0.029]].map(([d, r, c]) => ({ d, r: [r * 1.04, r * 1.04, r * 0.93, r * 0.95], n: 2.2, c: c || 0 })), SEG, {
    a0: Math.PI / SEG, w: (d) => w(d, onHand(d)), bump: () => 0, col: (x, k, p, s) => { const c = s.c ? 0.72 : 0.9; return new THREE.Color(c, c, c); }, uv: () => [0, 0],
  });
  const F = EFC_LOYA_HANDS.facet;
  return (EFC_LOYA_HANDS.arm[side] = { sleeve: efcHandFacet(B.build(), F), cuff: efcHandFacet(C.build(), F), efcBulk: true });
};

/* The glove's own material, in place of the engine's atlas one */
function efcHandMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.9 });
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
  if (L.key === before) return;
  L.hand.map = null;
  if (typeof efcLoyaIsMil === 'function' && efcLoyaIsMil(skin)) L.hand.color.set(H.colour).convertSRGBToLinear(); else L.hand.color.copy(skinGear(skin).glove).multiplyScalar(H.tint);
  L.hand.color.multiply(L.arm.color);
};

/* The engine's wristwatch was fitted to its thin wrist and cuts through this sleeve: it is under the sleeve now, so not drawn */
// eslint-disable-next-line no-global-assign
placeWatch = function (w) { if (w && w.children.length) w.clear(); };
