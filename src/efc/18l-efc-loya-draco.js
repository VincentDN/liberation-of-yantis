/* The Draco (roadmap F11, Vincent 8 Dec 2026): a second build path. The gun starts as the pistol-length Draco of Vincent's bodycam reference
   and every step of it can be swapped for the AK-15K's own piece, until the bench holds an AK-15K.
   Receiver, trigger and all AK-15K pieces are the Partisan model (18); the Draco's own pieces (blond wood handguard with its hand scoop,
   short barrel, front sight on the gas block, gas tube rail, ribbed dust cover, rear leaf, plain grip, steel magazine) are built in code
   here. No outside model. Built on its own centre line (x = 0) like the Spear and the RPK (18j).
   The numbers of the base gun are the AK-15K's divided by the AK-15K parts, so the full build shoots like the AK-15K. */
const EFC_DRC = {
  x: -0.0091, bore: 0.0722, // the model's centre line and bore height (m)
  tip: -0.244, block: -0.224, tube: -0.222, // short barrel: bare end, front sight, where the receiver's gas tube is cut
  rail: [-0.256, -0.1, 0.051], // compact railed handguard: the AK-15K's, its front brought back (efcGunsStretch: z0, z1, d)
  brake: -0.33, // the AK-15K's muzzle brake is part of its barrel mesh: cut here when another device goes on
  // sight points in mm, as EFC_SIGHT_READ (18f)
  rear: { leaf: [0, 134, -88], cover: [0, 133.2, 140] }, eye: { leaf: 300, cover: 195 }, post: { micro: [0, 134, -224], ak15: [0, 127.9, -294] },
  wood: null, world: false,
};
const EFC_DRC_AK15 = { drc_ak15: { rng: 1.3, adsAcc: 0.88, vrec: 0.92, ads: 1.1, hip: 1.1, mob: 0.96, flash: 0.75 }, drc_stock: { vrec: 0.78, hrec: 0.8, adsAcc: 0.85, ads: 1.05, mob: 0.97 }, drc_grip: { hip: 0.92, ads: 0.97 }, drc_cover: { adsAcc: 0.92 } };
efcGunsParts([
  ['drc_rail', 'handguard', 'Draco railed handguard', ['draco'], { hip: 0.95, vrec: 0.96 }, 0.35, 1700, [2, 1]],
  ['drc_ak15', 'handguard', 'AK-15K barrel', ['draco'], EFC_DRC_AK15.drc_ak15, 0.9, 3200, [3, 1]],
  ['drc_cover', 'rail', 'AK-15K railed dust cover', ['draco'], EFC_DRC_AK15.drc_cover, 0.3, 1900, [2, 1]],
  ['drc_grip', 'grip', 'AK-15K pistol grip', ['draco'], EFC_DRC_AK15.drc_grip, 0.1, 800, [1, 1]],
  ['drc_stock', 'stock', 'AK-15K stock', ['draco'], EFC_DRC_AK15.drc_stock, 0.45, 2600, [2, 1]],
  ['drc_mag', 'mag', 'AK-15K 30-round magazine', ['draco'], { reload: 0.94 }, 0.25, 750, [1, 2], { rounds: 30 }],
]);
for (const id of ['gun_comp', 'gun_brake', 'gun_prong']) if (!ATT[id].models.includes('draco')) ATT[id].models.push('draco'); // the stash item shares this list
EFC_LOYA_MOD_GUNS.push('draco');
EFC_PAINT_GUNS.push('draco'); // the wood takes the furniture paints (18gb)

/* ---------- The weapon ---------- */
(() => {
  const ak = WEAPONS.ak15k, k = { rng: 1, adsAcc: 1, vrec: 1, hrec: 1, ads: 1, hip: 1, mob: 1, flash: 1 };
  for (const mods of Object.values(EFC_DRC_AK15)) for (const m in mods) k[m] *= mods[m];
  const def = { ...ak, id: 'draco', key: 'draco', model: 'draco', name: 'Draco', mass: 2.5, range: ak.range.map((v) => v / k.rng), spread: [ak.spread[0] / k.hip, ak.spread[1] / k.adsAcc],
    recoil: { ...ak.recoil, v: ak.recoil.v / k.vrec, h: ak.recoil.h / k.hrec }, adsTime: ak.adsTime / k.ads, move: ak.move / k.mob, feel: { ...ak.feel, flash: ak.feel.flash / k.flash },
    stats: { ...ak.stats, acc: ak.stats.acc * 0.72, rng: ak.stats.rng / k.rng, mob: Math.min(1, ak.stats.mob / k.mob) },
    slots: ['optic', 'rail', 'muzzle', 'handguard', 'under', 'side', 'grip', 'stock', 'mag', 'furniture'], noAtt: ['comp', 'brake', 'fmag', 'xmag', 'hstock', 'nostock', 'long', 'short', 'hp'],
    desc: 'Cut-down AK in 7.62×39 mm with no stock and a scooped wooden handguard. Wild on its own; the workbench turns it into an AK-15K, one part at a time.' };
  def.base = def;
  WEAPONS.draco = def; WEAPON_ID_BY_NAME[def.name] = 'draco';
})();
/* Rail sliders (18h), [back, forward] in mm */
EFC_RAILS.draco = {
  optic: (part, att) => (!att.includes('drc_cover') ? null : part === 'acog' ? [-20, 40] : [-40, 60]),
  under: (part, att) => (att.includes('drc_ak15') ? [-30, 30] : null),
  side: (part, att) => (att.includes('drc_ak15') ? [-40, 20] : null),
};

/* ---------- Shapes ---------- */
/* A flat-shaded skin over cross-sections [z, [[x, y], ...]] of the same number of points, counter-clockwise seen from behind, closed at both ends */
function efcDrcLoft(p, mat, stations) {
  const pos = [], tri = (...q) => { for (const v of q) pos.push(...v); }, n = stations[0][1].length, at = (s, i) => [...stations[s][1][i % n], stations[s][0]];
  for (let s = 0; s + 1 < stations.length; s++) for (let i = 0; i < n; i++) { const a = at(s, i), b = at(s, i + 1), c = at(s + 1, i + 1), d = at(s + 1, i); tri(a, b, c); tri(a, c, d); }
  const last = stations.length - 1;
  for (let i = 1; i + 1 < n; i++) { tri(at(0, 0), at(0, i + 1), at(0, i)); tri(at(last, 0), at(last, i), at(last, i + 1)); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex([...Array(pos.length / 3).keys()]);
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  geo.userData.efcExtLow = efcPartisanLowGeometry;
  const m = new THREE.Mesh(geo, mat); p.add(m); return m;
}
/* The AK dust cover: a rounded roof with three pressed ribs, cut away over the bolt on the right, sloping down at the back */
function efcDrcCover(p, M) {
  const S = (z, k, drop, right, grow = 0) => { // k: height of the roof, drop: skirt, right: the right skirt's lower edge
    const w = 0.0188 + grow, y = (v) => drop + (v - drop) * k + (v > drop ? grow : 0);
    return [z, [[w, right], [w, Math.max(right, y(0.0985))], [0.0135 + grow, y(0.1092)], [0.0055, y(0.1138)], [-0.0055, y(0.1138)], [-0.0135 - grow, y(0.1092)], [-w, y(0.0985)], [-w, drop]]];
  };
  efcDrcLoft(p, M.dark, [S(-0.074, 1, 0.079, 0.097), S(0.004, 1, 0.079, 0.097), S(0.012, 1, 0.079, 0.079), S(0.13, 1, 0.079, 0.079), S(0.167, 0.2, 0.079, 0.079)]);
  for (const z of [-0.045, 0.028, 0.092]) { const r = z < 0 ? 0.0985 : 0.084; efcDrcLoft(p, M.dark, [S(z - 0.005, 1, 0.084, r), S(z - 0.0025, 1, 0.084, r, 0.0012), S(z + 0.0025, 1, 0.084, r, 0.0012), S(z + 0.005, 1, 0.084, r)]); }
}
/* Blond wood handguard: one block round barrel and gas tube, scooped out below for the hand, with a lip in front and a heel under the receiver */
function efcDrcWood(p, mat) {
  prof(p, mat, [[-0.2145, 0.1145, 0.006], [-0.1, 0.1145, 0.005], [-0.0955, 0.108, 0.004], [-0.0955, 0.0405, 0.002], [-0.08, 0.0405, 0.003], [-0.08, 0.019, 0.007], [-0.112, 0.0215, 0.012], [-0.139, 0.043, 0.016],
    [-0.166, 0.0555, 0.018], [-0.193, 0.049, 0.014], [-0.206, 0.0205, 0.008], [-0.236, 0.0175, 0.006], [-0.2365, 0.078, 0.008], [-0.222, 0.098, 0.008]], 0.0415, 0, 0.0085, 0.005);
}
/* Gas tube rail: a low bridge with Picatinny teeth */
function efcDrcTubeRail(p, M, sight) {
  const z = sight ? -0.165 : -0.128, len = sight ? 0.095 : 0.06; // under a sight as long as there is room between the leaf and the front sight
  rb(p, M.metal, 0, 0.1155, z, 0.022, 0.006, len + 0.002, 0.0015);
  rail(p, M, 0, 0.1205, z, len);
}
/* Rear leaf on the front of the receiver: a block, the slanted leaf and a U notch between two shoulders */
function efcDrcLeaf(p, c) {
  const { M } = c, y = EFC_DRC.rear.leaf[1] / 1000, z = EFC_DRC.rear.leaf[2] / 1000, w = 0.016, gap = ironW(c, z, 0.0155), h = 0.0062;
  rb(p, M.metal, 0, 0.1175, z, 0.021, 0.006, 0.022, 0.0012);
  prof(p, M.metal, [[z - 0.02, 0.1185, 0.001], [z + 0.003, 0.1185, 0.001], [z + 0.003, y - h, 0.0008], [z - 0.003, y - h, 0.0008]], w, 0, 0.0008, 0.001);
  for (const s of [-1, 1]) bx(p, M.sight, s * (gap / 2 + (w - gap) / 4), y - h / 2, z, (w - gap) / 2, h, 0.003);
}
/* Short barrel, gas block and front sight in one casting, two ears round the post */
function efcDrcBarrel(p, c, device) {
  const { M } = c, D = EFC_DRC, by = D.bore, z = D.block, y = D.post.micro[1] / 1000, w = ironW(c, z, IRON.post);
  cz(p, M.metal, 0, by, (D.tip - 0.09) / 2, 0.0085, -0.09 - D.tip);
  cz(p, M.metal, 0, by, z, 0.0135, 0.022);
  prof(p, M.metal, [[z - 0.0105, by, 0.002], [z + 0.009, by, 0.002], [z + 0.009, 0.1, 0.002], [z + 0.0075, 0.12, 0.002], [z - 0.0085, 0.12, 0.002], [z - 0.0105, 0.096, 0.003]], 0.0165, 0, 0.0015, 0.002);
  cz(p, M.dark, 0, 0.0972, z - 0.002, 0.0098, 0.019); // the end of the gas tube
  bx(p, M.sight, 0, (0.119 + y) / 2, z, w, y - 0.119, 0.002);
  for (const s of [-1, 1]) prof(p, M.metal, [[z - 0.006, 0.118, 0.001], [z + 0.0065, 0.118, 0.001], [z + 0.0055, y + 0.003, 0.002], [z - 0.0045, y + 0.003, 0.002]], 0.0024, s * 0.0094, 0.0006, 0.002);
  cz(p, M.dark, 0, by - 0.0145, z - 0.004, 0.0024, 0.03); // cleaning rod stub
  if (device) return;
  // birdcage flash hider
  const zf = D.tip - 0.0245, r = 0.0112;
  cz(p, M.dark, 0, by, D.tip - 0.005, r + 0.0006, 0.013); cz(p, M.rubber, 0, by, zf, r - 0.0032, 0.04); cz(p, M.dark, 0, by, zf - 0.0195, r, 0.008);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6; rb(p, M.dark, Math.sin(a) * (r - 0.0018), by + Math.cos(a) * (r - 0.0018), zf, 0.0062, 0.0034, 0.034, 0.0008, 0, 0, -a); }
}
/* Plain polymer grip with its nut plate, and the stamped trigger guard (the AK-15K's grip brings its own) */
function efcDrcGrip(p, M) {
  gripProf(p, M.poly, 0.1155, 0.037, 0.1475, -0.066, 0.039, 0.0275, 0.002);
  for (const s of [-1, 1]) prof(p, M.grip, [[0.1125, 0.012, 0.003], [0.1345, 0.006, 0.003], [0.158, -0.052, 0.003], [0.134, -0.056, 0.003]], 0.0012, s * 0.0141, 0.0004, 0.003);
  rb(p, M.poly, 0, -0.067, 0.1475, 0.0285, 0.006, 0.044, 0.002, -0.28);
  prof(p, M.metal, [[0.026, 0.037, 0.001], [0.0285, 0.037, 0.001], [0.031, 0.0035, 0.004], [0.086, 0.0015, 0.01], [0.0995, 0.024, 0.003], [0.102, 0.022, 0.003], [0.089, -0.0015, 0.012], [0.0285, 0.0005, 0.006]], 0.0135, 0, 0.0006, 0.002);
}
/* Steel thirty: the AK curve with the three long pressed ribs on each side */
function efcDrcMag(p, M, ext) {
  const len = 0.187 * ext, curve = 0.62, w = 0.0255;
  curvedMag(p, M, 9, len, w, 0.066, curve, M.dark);
  for (const off of [-0.019, 0, 0.019]) for (const s of [-1, 1]) {
    const a = [], b = [], ds = len / 20; let y = 0, z = 0;
    for (let i = 0; i <= 20; i++) { // the same arc as curvedMag
      const t = curve * i / 20;
      if (i >= 3 && i <= 18) { const k = [z - Math.cos(t) * off, y + Math.sin(t) * off]; a.push([k[0] - 0.0032, k[1], 0]); b.unshift([k[0] + 0.0032, k[1], 0]); }
      y -= Math.cos(t + curve / 40) * ds; z -= Math.sin(t + curve / 40) * ds;
    }
    prof(p, M.dark, a.concat(b), 0.0016, s * (w / 2 + 0.0004), 0.0005, 0.0005);
  }
}
function efcDrcWoodMat(c) {
  const paint = efcPaintOf(c.A);
  if (EFC_DRC.world) return paint ? GM.woodB : c.spec.camo ? c.M.metal : GM.fde; // painted world wood: see efcPaintWorld
  if (c.spec.camo) return paint ? efcPaintMat(paint, c.M.metal) : c.M.metal;
  if (!EFC_DRC.wood) { EFC_DRC.wood = new THREE.MeshStandardMaterial({ roughness: 0.52, metalness: 0 }); EFC_DRC.wood.color.setRGB(0.29, 0.195, 0.08); }
  return paint ? efcPaintMat(paint, EFC_DRC.wood) : EFC_DRC.wood;
}

/* ---------- The gun ---------- */
/* The AK-15K's meshes for this build: gas tube cut at the short front sight, handguard shortened, brake cut off under another device */
function efcDrcCut(geometry, z0) {
  const out = geometry.clone(), p = out.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < z0) p.setZ(i, z0);
  out.computeVertexNormals(); out.computeBoundingBox(); out.computeBoundingSphere();
  out.userData = { efcExtLow: efcPartisanLowGeometry };
  return out;
}
function efcDrcModel(full, device) {
  return efcGunsVariant(EFC_PARTISAN_MODELS.ak15k, 'draco' + (full ? ' full' : '') + (full && device ? ' bare' : ''), 'LoYa Draco', (p) => {
    if (full) return device && p.slot === 'barrel' ? efcDrcCut(p.geometry, EFC_DRC.brake) : null;
    return p.slot === 'receiver' ? efcDrcCut(p.geometry, EFC_DRC.tube) : p.slot === 'handguard' ? efcGunsStretch(p.geometry, ...EFC_DRC.rail) : null;
  });
}
EFC_PARTISAN_SIGHTS['loya draco'] = { recolor: EFC_PARTISAN_SIGHTS['ak-15k'].recolor };
function efcDrcBuild(c) {
  const { g, M, info, A, spec } = c, D = EFC_DRC, full = A.handguard === 'drc_ak15', cover = A.rail === 'drc_cover';
  const railed = full || A.handguard === 'drc_rail' || !!A.under || !!A.side; // what clamps on needs the rail, as on the AKMS
  const rear = cover ? 'cover' : 'leaf', post = full ? 'ak15' : 'micro', fix = EFC_PARTISAN_SIGHTS['loya draco'];
  fix.own = { y: D.rear[rear][1] / 1000, rear: D.rear[rear][2] / 1000 };
  fix.drop = [!railed && 'handguard', !full && 'barrel', !cover && 'rail', !A.grip && 'grip', !A.stock && 'stock'].filter(Boolean);
  const body = efcGunsCentred(efcDrcModel(full, !!A.muzzle), c, D.x, 'ak47');
  info.adsZ = D.rear[rear][2] / 1000 + D.eye[rear] / 1000; // before the irons: their width on screen follows the eye
  const own = (info.efcOwnParts = {}), piece = (slot, build) => { const n = g.children.length; build(); (own[slot] = own[slot] || []).push(...g.children.slice(n)); };
  const meshes = efcPartisanGeometry(efcDrcModel(full, !!A.muzzle)).meshes; // the AK-15K pieces of a slot, for the bench camera (18h)
  body.traverse((o) => { const p = o.isMesh && meshes.find((q) => q.geometry === o.geometry); if (p && p.slot !== 'receiver') { const s = p.slot === 'barrel' ? 'handguard' : p.slot; (own[s] = own[s] || []).push(o); } });
  if (!full) piece('handguard', () => efcDrcBarrel(g, c, !!A.muzzle));
  if (!railed) piece('handguard', () => { efcDrcWood(g, efcDrcWoodMat(c)); efcDrcTubeRail(g, M, !!A.optic); });
  const MC = spec.camo ? { ...M, dark: M.metal } : M; // a camouflage covers the dust cover and the magazine too
  if (!cover) piece('rail', () => { efcDrcCover(g, MC); efcDrcLeaf(g, c); });
  if (!A.grip) piece('grip', () => efcDrcGrip(g, M));
  if (!A.stock) piece('stock', () => { rb(g, M.dark, 0, 0.058, 0.1735, 0.03, 0.044, 0.006, 0.0015); part(g, G_TOR, M.metal, 0, 0.0385, 0.182, 0.0075, 0.0075, 0.0075, 0, Math.PI / 2, 0); });
  if (!A.mag) info.buildMag = (p, ext) => efcDrcMag(p, MC, ext);
  // hands, muzzle, mounts
  info.gripL.set(0, 0.046, full ? -0.18 : railed ? -0.15 : -0.17);
  info.gripDef = {
    R: [{ c: [0, -0.02, 0.132], h: [0.0135, 0.052, 0.0185], r: 0.009, rx: -0.3 }],
    L: railed ? [{ c: [0, 0.08, full ? -0.17 : -0.15], h: [0.0208, 0.034, 0.06], r: 0.008 }] : [{ c: [0, 0.084, -0.168], h: [0.0205, 0.029, 0.045], r: 0.009 }],
  };
  const mz = full ? D.brake : D.tip;
  info.eject.position.set(0.018, 0.084, -0.003); // the port over the magazine (U14)
  info.muzzle.position.set(0, D.bore, full && !A.muzzle ? -0.401 : full ? mz - 0.004 : A.muzzle ? mz - 0.004 : -0.297);
  info.mount.muzzle = { x: 0, y: D.bore, z: mz, r: full ? 0.0092 : 0.0085 };
  const fore = { red: -0.1685, holo: -0.1635, acog: -0.1305 }[A.optic] || -0.135; // no cover rail: a forward sight on the gas tube, between the leaf and the front sight
  info.mount.optic = cover ? { y: 0.1177, z: 0.03, len: 0.13, D: 0.22 } : { y: railed ? 0.1187 : 0.1262, z: fore, len: 0.095, D: 0.205 - fore };
  if (!cover && railed && A.optic) efcXgTopRail(g, M, { y: 0.1072, z: -0.165, rail: 0.095 });
  info.mount.under = { y: 0.0455, z: full ? -0.18 : -0.15, len: 0.09 };
  info.mount.side = { x: -0.0255, y: D.bore, z: full ? -0.205 : -0.165 };
  if (A.side) rail(g, M, -0.0215, D.bore, efcGunsRailZ(c, 'side', info.mount.side.z), 0.06, true);
  info.butt = A.stock ? [0, 0.05, 0.395] : [0, 0.055, 0.18];
  if (!A.optic) {
    const cal = (EFC_SIGHT_CAL[spec.key] = efcSightSolve({ rear: D.rear[rear], post: D.post[post], eye: D.eye[rear] })); // each mix of rear and front sight has its own line (18f)
    info.sightX = 0; info.sightY = cal.y; info.adsZ = cal.z;
  }
}
defineGun('draco', 'rifle', efcDrcBuild);
/* World models (soldiers, pickups, thumbnails) take the engine's plain colours: the blond wood as tan */
const efcDrcWorldGeoBase = worldGunGeometry;
worldGunGeometry = function (key) { // eslint-disable-line no-func-assign
  if (WORLD_GUN_GEO[key] || gunSpec(key).model !== 'draco') return efcDrcWorldGeoBase(key);
  EFC_DRC.world = true;
  try { return efcDrcWorldGeoBase(key); } finally { EFC_DRC.world = false; }
};
