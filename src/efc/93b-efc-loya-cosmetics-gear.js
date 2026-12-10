/* LoYa militia cosmetic pieces (P0-1), built in the soldier's rest frame like the Warden outfit pieces (81-efc-warden-outfits.js):
   neck scarf (the engine's dScarf), head wrap (the face bandana is the engine's own cloth mask, skinMask), knit beanie (the Harbour Guard's watch cap,
   efcBeanie) and a boonie hat. Plain fabric tiles, vertex colours from the look (93-efc-loya-cosmetics.js), few segments. */
function efcLoyaMilModel(B, skin, hi) {
  const look = SKINS[skin].loya;
  efcLoyaNeckPiece(B, skin, hi); // always covers the neck-to-head seam (scarf or tactical gaiter)
  if (look.bandana.shape === 'wrap' && look.hat.shape !== 'beanie') efcLoyaHeadWrap(B, skin, hi); // (a beanie covers the wrap)
  if (look.hat.shape === 'beanie') efcBeanie(B, skin, hi);
  if (look.hat.shape === 'boonie') efcLoyaBoonie(B, skin, hi);
}
/* Recognition band: round the beanie cuff or the boonie crown; none on a bare head or a wrap (the arm bands stay) */
function efcLoyaTagHead(B, skin, hi) {
  const hat = SKINS[skin].loya.hat.shape;
  if (hat === 'beanie') efcBeanieTag(B, skin, hi);
  if (hat !== 'boonie') return;
  const hm = soldierRest().mats[SB.HEA], WH = new THREE.Color(1, 1, 1), seg = hi ? 28 : 16, S = [], c = new V3(...EFC_BEANIE.c).applyMatrix4(hm);
  for (let i = 0; i <= seg; i++) S.push(efcBeaniePt((i / seg - 0.5) * TAU, 0.9, 0.016, new V3()).applyMatrix4(hm));
  gBand(B, S, 0.02, 0.004, (p) => p.clone().sub(c), SB.HEA, WH, () => GEAR_TILE.tag, 4);
}

/* Neck item class (always worn): rolled shemagh/knit scarf or snug tactical neck gaiter, extending up to the jawline
   so the neck-to-head seam is always covered cleanly across all head pitch and ADS poses. */
function efcLoyaNeckPiece(B, skin, hi) {
  const look = SKINS[skin].loya, neck = look && look.neck;
  const col = skinGear(skin).neck || skinGear(skin).mask;
  const shape = (neck && neck.shape) || 'scarf';
  const edge = col.clone().multiplyScalar(0.76);
  const seg = hi ? 16 : 8;
  const neckWeight = (p) => (p.y > 1.54 ? [[SB.NEC, 0.65], [SB.HEA, 0.35]] : p.y > 1.495 ? [[SB.NEC, 0.72], [SB.CHE, 0.28]] : torsoW(p));
  if (shape === 'gaiter') {
    const rings = [
      [1.460, 0.082, 0.074, 0.078, 0.004],
      [1.488, 0.075, 0.070, 0.074, 0.003],
      [1.518, 0.072, 0.068, 0.072, 0.001],
      [1.546, 0.071, 0.068, 0.071, -0.002],
      [1.570, 0.068, 0.065, 0.068, -0.005],
    ];
    const S = rings.map(([y, w, f, bk, zc]) => ({ c: new V3(0, y, zc), X: new V3(1, 0, 0), Y: new V3(0, 0, -1), r: [w, w, f, bk], n: 2.1, v: y }));
    skinLoft(B, S, seg, {
      wp: neckWeight,
      col: (a, kk) => (kk === 0 || kk === 4 ? edge : col),
      uv: () => GEAR_TILE.fab,
      bump: (a, kk) => (0.004 * Math.sin(a * 6 + kk * 1.6) + 0.002 * Math.sin(kk * 4.2)) * (kk > 0 && kk < 4 ? 1 : 0.25),
    });
    return;
  }
  // Rolled shemagh / knit scarf (dScarf) plus a snug upper-neck inner fold reaching y = 1.568 so pitch/ADS never opens a seam
  dScarf(B, col, hi, 1.06, 'fab', 0.1);
  const cuff = [
    [1.522, 0.078, 0.074, 0.077, 0.002],
    [1.546, 0.073, 0.070, 0.073, -0.001],
    [1.568, 0.068, 0.065, 0.068, -0.005],
  ].map(([y, w, f, bk, zc]) => ({ c: new V3(0, y, zc), X: new V3(1, 0, 0), Y: new V3(0, 0, -1), r: [w, w, f, bk], n: 2.1, v: y }));
  skinLoft(B, cuff, seg, {
    wp: neckWeight,
    col: (a, kk) => (kk === 2 ? edge : col),
    uv: () => GEAR_TILE.fab,
    bump: (a, kk) => 0.004 * Math.sin(a * 5 + kk * 2.1),
  });
}

/* Head wrap: cloth pulled over the skull from the brow, lower at the nape, knotted at the back with two short tails */
function efcLoyaHeadWrap(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), C = G.mask, tile = GEAR_TILE.fab, v3 = new V3();
  skinSurf(B, hi ? 28 : 12, hi ? 8 : 3, (u, v, o) => {
    const ph = (u - 0.5) * TAU, end = lerp(1.3, 1.78, smoothstep(1.3, 2.9, Math.abs(ph)));
    headPt(0.02 + v * (end - 0.02), ph, v3, 0.006).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA; o.col = C; o.U = tile[0]; o.V = tile[1];
  }, { out: true });
  const knot = hm.clone().multiply(gMat(0, -0.03, 0.112));
  gBox(B, 0.04, 0.03, 0.024, 0.008, knot, SB.HEA, C, 'fab');
  for (const s of [-1, 1]) gBox(B, 0.026, 0.085, 0.006, 0.003, hm.clone().multiply(gMat(s * 0.012, -0.075, 0.118, 0.25, 0, s * 0.18)), SB.HEA, C, 'fab');
}

/* Boonie: a soft round crown over the skull and a drooping brim all round (a thin closed ring, so both faces show) */
function efcLoyaBoonie(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), C = G.beanie, D = C.clone().multiplyScalar(0.82), tile = GEAR_TILE.fab, v3 = new V3();
  skinSurf(B, hi ? 28 : 12, hi ? 8 : 3, (u, v, o) => {
    const ph = (u - 0.5) * TAU;
    efcBeaniePt(ph, v * 0.93, 0.014 + 0.004 * Math.sin(v * Math.PI), v3);
    v3.y += 0.012 * (1 - v); // a taller, flatter-topped crown than the cap
    v3.applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA; o.col = C; o.U = tile[0]; o.V = tile[1];
  }, { out: true });
  const rim = new V3();
  skinSurf(B, hi ? 32 : 14, hi ? 8 : 4, (u, v, o) => {
    const ph = (u - 0.5) * TAU, t = v * TAU, W = 0.062, r = W * (0.5 - 0.5 * Math.cos(t));
    efcBeaniePt(ph, 0.93, 0.016, rim);
    const dx = Math.sin(ph), dz = -Math.cos(ph), droop = 0.026 * (r / W) ** 1.4 + (hi ? 0.004 * Math.sin(ph * 3) * (r / W) : 0);
    v3.set(rim.x + dx * r, rim.y - droop + 0.0035 * Math.sin(t), rim.z + dz * r).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA; o.col = Math.sin(t) < 0 ? D : C; o.U = tile[0]; o.V = tile[1];
  });
}
