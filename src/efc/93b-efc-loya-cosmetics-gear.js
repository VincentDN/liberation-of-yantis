/* LoYa militia cosmetic pieces (P0-1), fitted directly to the approved Tripo P2 low-poly militia head (0.235 m, crown +0.1175,
   forehead hairline +0.068, brow +0.035, skull temples ±0.072, front -0.086, back +0.098):
   - Always-on Neck item class (rolled shemagh/knit scarf or snug tactical neck gaiter covering the neck-to-head seam)
   - Green wrap headband (folded forehead wrap knotted at back), refitted red face bandana (below eyes), black head wrap
   - Refitted knit beanie and boonie hat seated snugly on the hairline with no floating gap. */
const EFC_LOYA_HAT = { c: [0, -0.004, 0.004], r: [0.080, 0.126, 0.104] };
function efcLoyaHatRimY(ph) {
  const a = Math.abs(ph);
  return a < 1 ? lerp(0.034, 0.016, smoothstep(0, 1, a)) : lerp(0.016, -0.026, smoothstep(1.1, 2.5, a));
}
function efcLoyaHatPt(ph, f, grow, out) {
  const [cx, cy, cz] = EFC_LOYA_HAT.c, [rx, ry, rz] = EFC_LOYA_HAT.r;
  const th = f * Math.acos(clamp((efcLoyaHatRimY(ph) - cy) / ry, -1, 1));
  return out.set(
    cx + Math.sin(th) * Math.sin(ph) * (rx + grow),
    cy + Math.cos(th) * (ry + grow),
    cz - Math.sin(th) * Math.cos(ph) * (rz + grow),
  );
}

function efcLoyaMilModel(B, skin, hi) {
  const look = SKINS[skin].loya;
  efcLoyaNeckPiece(B, skin, hi); // always covers the neck-to-head seam (scarf or tactical gaiter)
  if (look.bandana.shape === 'headband') efcLoyaHeadband(B, skin, hi);
  if (look.bandana.shape === 'face') efcLoyaFaceBandana(B, skin, hi);
  if (look.bandana.shape === 'wrap' && look.hat.shape !== 'beanie') efcLoyaHeadWrap(B, skin, hi);
  if (look.hat.shape === 'beanie') efcLoyaBeanie(B, skin, hi);
  if (look.hat.shape === 'boonie') efcLoyaBoonie(B, skin, hi);
}

/* Recognition band: round the fitted beanie cuff or boonie crown; none on a bare head or wrap */
function efcLoyaTagHead(B, skin, hi) {
  const hat = SKINS[skin].loya.hat.shape;
  if (hat !== 'beanie' && hat !== 'boonie') return;
  const hm = soldierRest().mats[SB.HEA], WH = new THREE.Color(1, 1, 1), seg = hi ? 28 : 16, S = [];
  const c = new V3(...EFC_LOYA_HAT.c).applyMatrix4(hm);
  const grow = hat === 'boonie' ? 0.011 : 0.008;
  for (let i = 0; i <= seg; i++) S.push(efcLoyaHatPt((i / seg - 0.5) * TAU, 0.9, grow, new V3()).applyMatrix4(hm));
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

/* Folded wrap headband: snug across the forehead right above the eyebrows, dipping slightly at the back with a knot and tails */
function efcLoyaHeadband(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], C = skinGear(skin).mask, D = C.clone().multiplyScalar(0.78), tile = GEAR_TILE.fab, v3 = new V3();
  const seg = hi ? 28 : 14, rows = hi ? 5 : 3;
  skinSurf(B, seg, rows, (u, v, o) => {
    const ph = (u - 0.5) * TAU, ap = Math.abs(ph);
    // Band sits squarely across the forehead (y = 0.026..0.056 in front, right above eyebrows), dipping to 0.006..0.036 at back
    const backDip = smoothstep(0.9, 2.6, ap) * 0.020;
    const y = lerp(0.056, 0.026, v) - backDip;
    const bulge = 0.0045 * Math.sin(v * Math.PI) + 0.0015 * Math.sin(ph * 4 + v * 5);
    const rx = 0.076 + bulge, rz = (ph > -1.5 && ph < 1.5 ? 0.093 : 0.100) + bulge;
    v3.set(Math.sin(ph) * rx, y, 0.004 - Math.cos(ph) * rz).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA;
    o.col = (v < 0.12 || v > 0.88) ? D : C; o.U = tile[0]; o.V = tile[1];
  }, { out: true });
  // Neat knot + two short tails at the back of the head
  gBox(B, 0.034, 0.024, 0.020, 0.006, hm.clone().multiply(gMat(0, 0.018, 0.105)), SB.HEA, D, 'fab');
  for (const s of [-1, 1]) {
    gBox(B, 0.020, 0.072, 0.005, 0.002, hm.clone().multiply(gMat(s * 0.011, -0.020, 0.111, 0.22, 0, s * 0.18)), SB.HEA, C, 'fab');
  }
}

/* Refitted lower-face bandana: sits cleanly below the eyes (nose bridge y = -0.006 down to chin y = -0.122), clearing the Tripo nose and jaw */
function efcLoyaFaceBandana(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], C = skinGear(skin).mask, D = C.clone().multiplyScalar(0.76), tile = GEAR_TILE.fab, v3 = new V3();
  skinSurf(B, hi ? 20 : 10, hi ? 6 : 3, (u, v, o) => {
    const ph = (u - 0.5) * 3.5, ap = Math.abs(ph);
    // Top edge sits cleanly across the lower nose bridge (-0.024) to cheekbones (-0.034) so eyes stay 100% clear
    const yTop = lerp(-0.024, -0.034, smoothstep(0.2, 1.4, ap));
    const yBot = lerp(-0.132, -0.078, smoothstep(0.5, 1.75, ap));
    const y = lerp(yTop, yBot, v);
    // Outward contour matching Tripo nose (-0.125) and jaw (±0.078)
    const noseBump = Math.exp(-((ph / 0.32) ** 2)) * Math.sin(clamp((1 - v) * Math.PI, 0, Math.PI)) * 0.022;
    const rx = lerp(0.079, 0.066, v * 0.75);
    const rz = lerp(0.106, 0.094, v * 0.65) + noseBump;
    v3.set(Math.sin(ph) * rx, y, 0.004 - Math.cos(ph) * rz).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z;
    o.w = v > 0.85 ? [[SB.HEA, 0.82], [SB.NEC, 0.18]] : SB.HEA;
    o.col = (v < 0.12 || v > 0.88) ? D : C; o.U = tile[0]; o.V = tile[1];
  }, { out: true });
}

/* Head wrap: cloth pulled snugly over the Tripo skull from the upper brow, lower at the nape, knotted at the back */
function efcLoyaHeadWrap(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], C = skinGear(skin).mask, tile = GEAR_TILE.fab, v3 = new V3();
  skinSurf(B, hi ? 28 : 12, hi ? 8 : 3, (u, v, o) => {
    const ph = (u - 0.5) * TAU;
    efcLoyaHatPt(ph, v, 0.003, v3).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA; o.col = C; o.U = tile[0]; o.V = tile[1];
  }, { out: true });
  gBox(B, 0.036, 0.026, 0.022, 0.007, hm.clone().multiply(gMat(0, -0.010, 0.104)), SB.HEA, C, 'fab');
  for (const s of [-1, 1]) gBox(B, 0.024, 0.075, 0.006, 0.003, hm.clone().multiply(gMat(s * 0.011, -0.052, 0.109, 0.25, 0, s * 0.18)), SB.HEA, C, 'fab');
}

/* Knit beanie: fitted tightly to the Tripo skull with a turned-up cuff right at the hairline */
function efcLoyaBeanie(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), v = new V3(), C = G.beanie, CUFF = G.beanie.clone().multiplyScalar(0.8);
  skinSurf(B, hi ? 32 : 12, hi ? 10 : 4, (u, vv, o) => {
    const ph = (u - 0.5) * TAU, cuff = vv > 0.72;
    efcLoyaHatPt(ph, vv, cuff ? 0.005 * smoothstep(0.72, 0.80, vv) : 0.002, v).applyMatrix4(hm);
    o.x = v.x; o.y = v.y; o.z = v.z; o.w = SB.HEA; o.col = cuff ? CUFF : C;
    const t = atlasUV('glove', 0.5 + ph / TAU * 0.7, vv * 0.5); o.U = t[0]; o.V = t[1];
  }, { out: true });
}

/* Boonie hat: fitted round crown seated on the Tripo skull and a drooping brim all round */
function efcLoyaBoonie(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), C = G.beanie, D = C.clone().multiplyScalar(0.82), tile = GEAR_TILE.fab, v3 = new V3();
  skinSurf(B, hi ? 28 : 12, hi ? 8 : 3, (u, v, o) => {
    const ph = (u - 0.5) * TAU;
    efcLoyaHatPt(ph, v * 0.96, 0.006 + 0.003 * Math.sin(v * Math.PI), v3);
    v3.y += 0.010 * (1 - v); // slightly taller flat-topped boonie crown
    v3.applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA; o.col = C; o.U = tile[0]; o.V = tile[1];
  }, { out: true });
  const rim = new V3();
  skinSurf(B, hi ? 32 : 14, hi ? 8 : 4, (u, v, o) => {
    const ph = (u - 0.5) * TAU, t = v * TAU, W = 0.058, r = W * (0.5 - 0.5 * Math.cos(t));
    efcLoyaHatPt(ph, 0.96, 0.007, rim);
    const dx = Math.sin(ph), dz = -Math.cos(ph), droop = 0.024 * (r / W) ** 1.4 + (hi ? 0.004 * Math.sin(ph * 3) * (r / W) : 0);
    v3.set(rim.x + dx * r, rim.y - droop + 0.0035 * Math.sin(t), rim.z + dz * r).applyMatrix4(hm);
    o.x = v3.x; o.y = v3.y; o.z = v3.z; o.w = SB.HEA; o.col = Math.sin(t) < 0 ? D : C; o.U = tile[0]; o.V = tile[1];
  });
}
