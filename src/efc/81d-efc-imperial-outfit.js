/* S49 Empire OPFOR set (Vincent, 11 Dec; the reference still is mood only, this is our own design): the Imperial Trooper Warden outfit.
   Faceless and identical, red on factory grey (docs/loya/YANTIS.md, "The Invader"). Procedural and low-poly like the other Warden
   outfits (81-efc-warden-outfits.js): same skeleton, clips and hit volumes, heavy build, light or dark tone by relation.
   - Steel helmet: a faceted eight-sided pot with a flat crown, a raised comb front to back and a flared neck guard; a small red badge on
     the front.
   - Iron face mask: an angular riveted plate from brow to chin with one dark eye slit and a grille of breathing slots.
   - Two leather ammo belts crossed over the chest (cartridge loops in front), no plate carrier.
   Joins the normal Warden rotation (EFC_WARDEN_OUTFITS). Head frame: +x his left, +y up, -z forward. */

/* Helmet section: half-widths (x, z) and height of each ring, crown down to the rim; the rim drops at the sides and back */
const EFC_IMP_HELM = { c: [0, 0.0, 0.01], rings: [[0.05, 0.06, 0.142], [0.088, 0.1, 0.128], [0.108, 0.122, 0.094], [0.116, 0.13, 0.056]], facets: 8 };
function efcImpRimY(ph) { const a = Math.abs(ph); return a < 0.7 ? 0.05 : a < 1.9 ? lerp(0.05, 0.0, smoothstep(0.7, 1.9, a)) : lerp(0.0, -0.022, smoothstep(1.9, 2.8, a)); }
function efcImpHelmPt(ph, j, grow, out) {
  const H = EFC_IMP_HELM, R = H.rings, n = R.length, [cx, cy, cz] = H.c;
  // faceted: the bearing snaps to the facet corners' straight lines (chord), so the pot reads as flat plates
  const f = H.facets, k = Math.floor(((ph / TAU) * f + f) % f), a0 = (k / f) * TAU, a1 = ((k + 1) / f) * TAU, t = ((((ph % TAU) + TAU) % TAU) - a0) / (a1 - a0);
  const ring = (r) => {
    const p0 = [Math.sin(a0) * r[0], -Math.cos(a0) * r[1]], p1 = [Math.sin(a1) * r[0], -Math.cos(a1) * r[1]];
    return [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)];
  };
  let x, y, z;
  if (j < n) { const r = R[j], [px, pz] = ring(r); x = px; z = pz; y = r[2]; }
  else { // skirt: from the last ring down to the rim, flaring out by up to 18 mm (more at the back)
    const r = R[n - 1], [px, pz] = ring(r), s = Math.min(1, j - n + 1), back = smoothstep(1.2, 2.8, Math.abs(ph)), fl = 1 + s * (0.04 + 0.11 * back);
    x = px * fl; z = pz * fl; y = lerp(r[2], efcImpRimY(ph), s);
  }
  const l = Math.hypot(x, z) || 1;
  return out.set(cx + x + (x / l) * grow, cy + y + (j === 0 ? grow : 0), cz + z + (z / l) * grow);
}
function efcImpHelmet(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), H = SB.HEA, v = new V3(), C = G.helm, RIM = G.helm.clone().multiplyScalar(0.72);
  const nu = EFC_IMP_HELM.facets * (hi ? 3 : 1), rows = EFC_IMP_HELM.rings.length + 1;
  // shell (crown cap is the first ring pulled in to the centre), then a turned rim
  skinSurf(B, nu, rows + 1, (u, vv, o) => {
    const ph = (u - 0.5) * TAU, j = Math.round(vv * (rows + 1));
    if (j === 0) { const [cx, cy, cz] = EFC_IMP_HELM.c; v.set(cx, cy + EFC_IMP_HELM.rings[0][2] + 0.004, cz); }
    else if (j <= rows) efcImpHelmPt(ph, j - 1, 0, v);
    else { efcImpHelmPt(ph, rows - 1, -0.008, v); v.y -= 0.002; }
    v.applyMatrix4(hm); o.x = v.x; o.y = v.y; o.z = v.z; o.w = H; o.col = j > rows ? RIM : C; o.U = GEAR_TILE.paint[0]; o.V = GEAR_TILE.paint[1];
  }, { out: true });
  // comb: a raised ridge from the front of the crown to the neck guard
  const comb = [];
  // (on the shell's own front and back lines, from above the badge over the crown to the neck guard, lifted 6 mm)
  const R = EFC_IMP_HELM.rings.length;
  for (let j = R - 3; j >= 0; j--) comb.push(efcImpHelmPt(0, j, 0.006, new V3()));
  comb.push(new V3(EFC_IMP_HELM.c[0], EFC_IMP_HELM.c[1] + EFC_IMP_HELM.rings[0][2] + 0.01, EFC_IMP_HELM.c[2]));
  for (let j = 0; j < R; j++) comb.push(efcImpHelmPt(Math.PI, j, 0.006, new V3()));
  const [cx, cy, cz] = EFC_IMP_HELM.c;
  for (const p of comb) p.applyMatrix4(hm);
  gBand(B, comb, 0.018, 0.009, (p) => p.clone().sub(new V3(cx, cy + 0.05, cz).applyMatrix4(hm)), H, RIM, () => GEAR_TILE.paint, hi ? 6 : 4);
  // red badge on the front, and side vent studs
  gBox(B, 0.026, 0.03, 0.006, 0.002, hm.clone().multiply(gMat(0, 0.092, -0.125, -0.5)), H, G.badge, 'paint');
  if (hi) for (const s of [-1, 1]) gCyl(B, 0.007, 0.007, 0.008, 6, hm.clone().multiply(gMat(s * 0.112, 0.07, 0.012, 0, 0, s * Math.PI / 2)), H, RIM, 'paint');
}
/* Recognition band round the helmet, under the comb's foot (in place of the engine's helmet band, skinTags) */
function efcImpHelmTag(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], WH = new THREE.Color(1, 1, 1), seg = hi ? 32 : 16, S = [], v = new V3(), c = new V3(...EFC_IMP_HELM.c).applyMatrix4(hm);
  for (let i = 0; i <= seg; i++) {
    const ph = (i / seg - 0.5) * TAU; efcImpHelmPt(ph, 2, 0.004, v); v.y = EFC_IMP_HELM.c[1] + 0.08; S.push(v.clone().applyMatrix4(hm));
  }
  gBand(B, S, 0.022, 0.004, (p) => p.clone().sub(c), SB.HEA, WH, () => GEAR_TILE.tag, 4);
}
/* Iron mask: angular plate from brow to chin (few facets on purpose), a dark slit at the eyes, breathing slots, rivets */
function efcImpMask(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), H = SB.HEA, v = new V3(), IRON = G.mask, DARK = G.poly, T = GEAR_TILE.poly;
  const slit = [0.004, 0.016]; // y range of the eye slit (head frame)
  const plate = (y0, y1, nv, grow) => skinSurf(B, hi ? 6 : 4, nv, (u, vv, o) => {
    const ph = (u - 0.5) * 2.5, y = lerp(y0, y1, vv), th = Math.acos(clamp(y / 0.12, -1, 1));
    headPt(th, ph, v, grow + 0.006 * Math.cos(ph)); v.z = Math.min(v.z, -0.03 + v.z * 0.6); // flatter than the face: a plate, not a skin
    v.applyMatrix4(hm); o.x = v.x; o.y = v.y; o.z = v.z; o.w = y < -0.1 ? [[SB.HEA, 0.85], [SB.NEC, 0.15]] : H; o.col = IRON; o.U = T[0]; o.V = T[1];
  }, { out: true });
  plate(0.05, slit[1], 1, 0.014); // brow plate
  plate(slit[0], -0.118, hi ? 3 : 2, 0.014); // cheeks, nose and chin
  // dark backing behind the slit (the eyes are never seen)
  skinSurf(B, hi ? 6 : 4, 1, (u, vv, o) => {
    const ph = (u - 0.5) * 2.3, y = lerp(slit[1] + 0.003, slit[0] - 0.003, vv), th = Math.acos(clamp(y / 0.12, -1, 1));
    headPt(th, ph, v, 0.008); v.z = Math.min(v.z, -0.03 + v.z * 0.6) + 0.004; v.applyMatrix4(hm);
    o.x = v.x; o.y = v.y; o.z = v.z; o.w = H; o.col = DARK; o.U = T[0]; o.V = T[1];
  }, { out: true });
  if (!hi) return;
  // breathing grille: short horizontal slots either side of the mouth line, and a row of rivets along the brow and jaw
  const on = (ph, y, grow) => { const th = Math.acos(clamp(y / 0.12, -1, 1)); headPt(th, ph, v, grow + 0.006 * Math.cos(ph)); v.z = Math.min(v.z, -0.03 + v.z * 0.6); return v.clone(); };
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) {
    const p = on(s * 0.32, -0.058 - r * 0.012, 0.016);
    gBox(B, 0.024, 0.0045, 0.004, 0.001, hm.clone().multiply(gMat(p.x, p.y, p.z, 0, -s * 0.32)), H, DARK, 'poly');
  }
  for (const [ph, y] of [[-0.9, 0.038], [-0.45, 0.042], [0, 0.044], [0.45, 0.042], [0.9, 0.038], [-0.95, -0.07], [0.95, -0.07], [-0.55, -0.1], [0.55, -0.1]]) {
    const p = on(ph, y, 0.016);
    gCyl(B, 0.0035, 0.0035, 0.004, 5, hm.clone().multiply(gMat(p.x, p.y, p.z, Math.PI / 2, -ph, 0)), H, IRON.clone().multiplyScalar(1.25), 'poly');
  }
}
/* Ammo belt round the trunk, over one shoulder and under the other arm (sx: shoulder it crosses, -1 his right... +1 his left) */
function efcImpBelt(B, skin, hi, sx) {
  const G = skinGear(skin), sh = new V3(sx * 0.1, 1.5, 0.0), hip = new V3(-sx * 0.165, 1.02, 0.0), C = sh.clone().add(hip).multiplyScalar(0.5);
  const U = sh.clone().sub(hip).multiplyScalar(0.5), n = hi ? 28 : 14, pts = [];
  // torso cross-section (base build, before the heavy build inflates it): half-width and front/back depth by height
  const rx = (y) => lerp(0.15, 0.17, smoothstep(1.0, 1.3, y)), rzF = (y) => lerp(0.118, 0.135, smoothstep(1.05, 1.32, y)), rzB = () => 0.12;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, p = C.clone().addScaledVector(U, Math.cos(a)), side = Math.sin(a); // side > 0: in front
    const y = p.y, ex = Math.min(0.98, Math.abs(p.x) / rx(y)), depth = Math.sqrt(1 - ex * ex) * (side > 0 ? rzF(y) : rzB(y)) + 0.012;
    p.z = side > 0 ? -depth * Math.min(1, Math.abs(side) * 3) : depth * Math.min(1, Math.abs(side) * 3);
    if (Math.abs(side) < 0.34) { const k = Math.abs(side) / 0.34; p.z = (side > 0 ? -1 : 1) * lerp(0.02, depth, k); } // over the shoulder top / round the hip side
    pts.push(p);
  }
  gBand(B, pts, 0.052, 0.009, (p) => new V3(p.x, 0, p.z).normalize(), (p) => torsoW(p), G.belt, () => GEAR_TILE.nyl, hi ? 6 : 3);
  if (!hi) return;
  // cartridge loops on the front run: a brass tip in each
  for (let i = 1; i < n; i++) {
    const a = (i / n) * TAU; if (Math.sin(a) < 0.45 || i % 2) continue;
    const p = pts[i], q = pts[i + 1], d = q.clone().sub(p).normalize(), o = new V3(p.x, 0, p.z).normalize();
    const m = new THREE.Matrix4().makeBasis(new V3().crossVectors(d, o).normalize(), d, o).setPosition(p.clone().addScaledVector(o, 0.008));
    gBox(B, 0.02, 0.036, 0.012, 0.003, m, torsoW(p), G.pouch, 'nyl');
    gCyl(B, 0.005, 0.005, 0.012, 5, m.clone().multiply(gMat(0, 0.022, 0, 0, 0, 0)), torsoW(p), G.brass, 'poly');
  }
}
function efcImpModel(B, skin, hi) {
  const G = skinGear(skin);
  efcImpHelmet(B, skin, hi);
  efcImpMask(B, skin, hi);
  efcImpBelt(B, skin, hi, -1);
  efcImpBelt(B, skin, hi, 1);
}

Object.assign(SKINS, {
  imperial: {
    name: 'Imperial Trooper', role: 'Line trooper, steel and iron', seed: 1453, sym: 'L', efcBot: true,
    camo: { style: 'poly', base: '#46494c', soft: ['#4b4e51', '#424548', '#484b4e'], mid: ['#3c3f42', '#53565a', '#36393c'], n: [30, 24, 14], branch: ['#3a3c3e'], hi: '#8e9092' },
    gear: { vest: '#3d3f41', pouch: '#4a4844', helm: '#5f6366', glove: '#2b2c2d', boot: '#262628', sole: '#141415', belt: '#5a4a36', poly: '#121314', cup: '#2b2c2d',
      knee: '#45474a', knit: '#3a3c3e', mask: '#77726a', lens: '#0c0e10', patch: '#3a3c3e', symc: '#b8bcc0', badge: '#8f1d18', brass: '#a8874a' },
    parts: { carrier: false, glasses: false, pouches: 'ar' },
    tone: [[0.82, 0.82, 0.84], [0.44, 0.44, 0.46]], model: efcImpModel, tagHead: efcImpHelmTag, bulk: EFC_BULK_HEAVY, plates: 2,
  },
});
EFC_WARDEN_OUTFITS.push('imperial');
