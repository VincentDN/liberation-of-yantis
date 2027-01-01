/* LoYa (Vincent, 21 Dec 2026): the workbench parts of the SIG Spear and the RPK. Both guns are Partisan models built by
   efcPartisanBuild (18); like the AKMS (18g) each build says which pieces of the model stay, and our parts take the place of the rest.
   Part meshes: the RPK Custom's own furniture (18c, made for this game as the look target of weapon modding), Partisan's part meshes that
   were authored for these two rifles (18a), and shapes built in code. No outside model.
   A gun is built on its own centre line (x = 0), so Claudov's optics, suppressor and rails sit on the bore; the hand frame follows, so
   nothing moves on screen. Barrel lengths stretch or shorten the plain stretch of barrel, everything ahead of it moves along. */
efcGunsParts([
  ['spear_short', 'handguard', 'Spear short barrel', ['spear'], EFC_GUNS_SHORT, 0.8, 2600, [2, 1]],
  ['spear_long', 'handguard', 'Spear long barrel', ['spear'], EFC_GUNS_LONG, 1.2, 3000, [3, 1]],
  ['spear_slx', 'muzzle', 'SLX suppressor', ['spear'], { silent: true, flash: 0.1, vrec: 0.88, ads: 1.1, rng: 0.92 }, 0.6, 5400, [2, 1]],
  ['spear_prs', 'stock', 'Spear marksman stock', ['spear'], { vrec: 0.85, hrec: 0.88, adsAcc: 0.92, ads: 1.05, mob: 0.98 }, 0.8, 2900, [2, 1]],
  ['spear_none', 'stock', 'Spear without a stock', ['spear'], { ...ATT.nostock.mods }, 0.1, 300, [1, 1]],
  ['spear_25', 'mag', 'Spear 25-round magazine', ['spear'], { reload: 1.05, mob: 0.98 }, 0.3, 1500, [1, 2], { rounds: 25 }],
  ['rpk_short', 'handguard', 'RPK short barrel', ['rpk'], EFC_GUNS_SHORT, 0.9, 1700, [2, 1]],
  ['rpk_rail', 'handguard', 'RPK long railed handguard', ['rpk'], { hip: 0.93, adsAcc: 0.95 }, 0.45, 2400, [2, 1]],
  ['rpk_brake', 'muzzle', 'RPK slotted brake', ['rpk'], { vrec: 0.84, kick: 0.9, flash: 1.2, shake: 1.1 }, 0.16, 1600, [1, 1]],
  ['rpk_dot', 'optic', 'RPK tube red dot', ['rpk'], { ads: 1.04, zoom: 1.15, adsAcc: 0.92 }, 0.3, 2500, [1, 1]],
  ['rpk_bipod', 'under', 'RPK factory bipod', ['rpk'], { ads: 1.05, mob: 0.97, bipod: true }, 0.5, 1300, [2, 1]],
  ['rpk_grip', 'grip', 'RPK textured grip', ['rpk'], { hip: 0.9, ads: 0.96 }, 0.1, 900, [1, 1]],
  ['rpk_fold', 'stock', 'RPK folding skeleton stock', ['rpk'], { vrec: 0.85, hrec: 0.9, ads: 0.94 }, 0.5, 2700, [2, 1]],
  ['rpk_none', 'stock', 'RPK without a stock', ['rpk'], { ...ATT.nostock.mods }, 0.1, 300, [1, 1]],
  ['rpk_waffle', 'mag', 'RPK waffle 40-round magazine', ['rpk'], { reload: 0.92 }, 0.3, 1300, [1, 2], { rounds: 40 }],
  ['rpk_30', 'mag', 'RPK 30-round magazine', ['rpk'], { reload: 0.88, ads: 0.94, mob: 1.02 }, 0.25, 500, [1, 2], { rounds: 30 }],
]);

/* Partisan's spare parts (18a) that these two keep, by option: the rest have a better twin above or in 19 (optics with a real reticle,
   grips the hand closes on), do nothing in a raid (sling, trigger, handle, back-up sight), or are a launcher that cannot fire */
const EFC_GUNS_PARTISAN = { 'grip classic': 'Bakelite pistol grip', 'grip cnc': 'Machined pistol grip', 'stock cnc': 'Machined folding stock',
  'handguard mlok': 'RPK M-LOK handguard', 'magazine clear': null, 'magazine drum': null };
for (const [id, def] of EFC_EXT_ITEM_PARTS) {
  const a = ATT[def.part.key], P = a && a.extPart; if (!P) continue;
  const keep = Object.hasOwn(EFC_GUNS_PARTISAN, P.slot + ' ' + P.option);
  for (const gun of ['spear', 'rpk']) {
    const k = def.part.weapons.indexOf(gun); if (k < 0) continue;
    if (!keep) { def.part.weapons.splice(k, 1); continue; } // the ATT entry shares this list
    const name = EFC_GUNS_PARTISAN[P.slot + ' ' + P.option];
    if (name) def.name = a.name = name;
    if (P.option === 'drum') { a.rounds = gun === 'rpk' ? 75 : 50; def.name = a.name = gun === 'rpk' ? 'RPK 75-round drum' : '7.62 50-round drum'; a.mods = { reload: 1.4, ads: 1.14, hip: 1.05, mob: 0.96 }; def.value = 5800; def.size = [2, 2]; }
    if (P.option === 'clear') { def.name = a.name = gun === 'rpk' ? 'RPK translucent 40-round magazine' : '7.62 translucent 20-round magazine'; a.mods = { reload: 0.94 }; }
    if (P.slot === 'stock') a.mods = { vrec: 0.88, hrec: 0.88, ads: 0.98 };
    if (P.slot === 'grip') a.mods = P.option === 'cnc' ? { hrec: 0.92, ads: 0.98 } : { hip: 0.93 };
    if (P.slot === 'handguard') a.mods = { hip: 0.95, ads: 0.97 };
  }
}
/* The Bakelite grip: Partisan's was a plain slab, so it takes the engine's grip shape in the red-brown of the AK's Bakelite, with its two cheeks */
const EFC_BAKELITE = new THREE.MeshStandardMaterial({ color: 0x2e0c05, roughness: 0.42, metalness: 0.02 });
function efcBakeliteGrip({ g, M, spec }, [y, z]) {
  const mat = spec.camo ? M.metal : EFC_BAKELITE, p = new THREE.Group();
  p.position.set(0, y, z); g.add(p);
  gripProf(p, mat, -0.004, 0.012, 0.029, -0.093, 0.04, 0.029, 0.003);
  for (const s of [-1, 1]) prof(p, spec.camo ? M.dark : M.grip, [[0.002, -0.022, 0.003], [0.024, -0.028, 0.003], [0.04, -0.078, 0.003], [0.016, -0.08, 0.003]], 0.0012, s * 0.0148, 0.0004, 0.003);
  rb(p, mat, 0, -0.094, 0.029, 0.03, 0.006, 0.044, 0.002, -0.28);
}
/* Partisan parts were drawn around mount points of their own: info.efcGunsFit (set by the two builders below) says where each one meets
   these guns, [y, z] or [y, z, material name] by slot and option */
for (const part of Object.values(EFC_PARTISAN_PARTS)) {
  const base = ATT_BUILD[part.id];
  if (!base || !Object.hasOwn(EFC_GUNS_PARTISAN, part.slot + ' ' + part.option)) continue;
  ATT_BUILD[part.id] = (c) => {
    const fit = c.info.efcGunsFit && c.info.efcGunsFit[part.slot + ' ' + part.option];
    if (part.slot === 'grip' && part.option === 'classic') return efcBakeliteGrip(c, fit || c.info.efcPartisanMount.grip.slice(1));
    if (!fit) return base(c);
    c.info.efcPartisanMount[part.slot] = [0, fit[0], fit[1]];
    const mat = c.spec.camo ? c.M.metal : fit[2] === 'clear' ? efcRpkcMaterials().clear : c.M[fit[2] || 'dark'];
    base({ ...c, M: { ...c.M, dark: mat } });
  };
}
for (const gun of ['spear', 'rpk']) WEAPONS[gun].slots = WEAPONS[gun === 'rpk' ? 'sks' : 'm4'].slots.slice();

/* A copy of a Partisan model with every mesh passed through fn(slot index, geometry) -> geometry or null (cached until the meshes reload) */
const EFC_GUNS_VARIANTS = new Map();
function efcGunsVariant(src, key, name, fn) {
  let m = EFC_GUNS_VARIANTS.get(key);
  if (!m) EFC_GUNS_VARIANTS.set(key, (m = { ...src, name }));
  if (!EFC_PARTISAN_GEOMETRY.has(m)) {
    const set = efcPartisanGeometry(src);
    EFC_PARTISAN_GEOMETRY.set(m, { ...set, meshes: set.meshes.map((p, i) => ({ ...p, geometry: fn(p, i) || p.geometry })) });
  }
  return m;
}
/* Everything ahead of z0 moves by d, what lies between z0 and z1 stretches in proportion */
function efcGunsStretchZ(z, z0, z1, d) { return z <= z0 ? z + d : z >= z1 ? z : z + d * (z1 - z) / (z1 - z0); }
function efcGunsStretch(geometry, z0, z1, d) {
  geometry.computeBoundingBox();
  if (geometry.boundingBox.min.z >= z1) return null;
  const out = geometry.clone(), p = out.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, efcGunsStretchZ(p.getZ(i), z0, z1, d));
  out.computeVertexNormals(); out.computeBoundingBox(); out.computeBoundingSphere();
  out.userData = { efcExtLow: efcPartisanLowGeometry };
  return out;
}
/* The Partisan build of a model whose bore is at x = X, put on x = 0 with its hands, sights and mounts */
function efcGunsCentred(model, c, X, template) {
  const { g, info } = c, body = new THREE.Group();
  body.position.x = -X; g.add(body);
  efcPartisanBuild(model, { ...c, g: body }, template);
  for (const v of [info.magHome, info.gripR, info.gripL]) v.x -= X;
  info.eject.position.x -= X;
  if (!c.A.optic) info.sightX -= X;
  if (info.efcIron && info.efcIron.center != null) info.efcIron.center -= X;
  if (info.efcReticle) info.efcReticle = [info.efcReticle[0] - X, ...info.efcReticle.slice(1)];
  if (info.gripDef) for (const s of [...info.gripDef.R, ...info.gripDef.L]) s.c = [s.c[0] - X, s.c[1], s.c[2]];
  info.mount.side.x -= X;
  info.efcPartisanMount = Object.fromEntries(Object.entries(model.mount).map(([k, p]) => [k, p && [p[0] - X, p[1], p[2]]]));
  efcPartisanViewGrip(info, template === 'ak47' ? 'ak47engine' : template);
  return body;
}
function efcGunsMeshAt(p, geometry, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geometry, mat); m.position.set(x, y, z); p.add(m); return m; }

/* Rail sliders (18h), [back, forward] in mm: the RPK's wooden handguard has no room under it, the 4x scope fills its dust cover rail */
EFC_RAILS.spear = {
  optic: (part) => (part === 'acog' ? [-40, 60] : [-60, 100]),
  under: (part, att) => (att.includes('spear_short') ? [-40, 40] : [-50, 60]),
  side: (part, att) => (att.includes('spear_short') ? [-60, 20] : [-100, 20]),
};
EFC_RAILS.rpk = {
  optic: (part) => ({ red: [-20, 40], holo: [-20, 0], rpk_dot: [-10, 0] }[part] || null),
  under: (part, att) => (part !== 'rpk_bipod' && att.includes('rpk_rail') ? [-60, 40] : null),
  side: (part, att) => (att.includes('rpk_rail') ? [-100, 20] : [-60, 0]),
};

/* ---------- SIG Spear ---------- */
const EFC_SPEAR = {
  x: -0.0043, bore: 0.0372, port: [0.019, 0.035, 0.074], tan: 0x80613e, bare: -0.3393, // bore x and height, where the cases leave, furniture colour, bare barrel end
  can: { min: -0.4793, shift: 0.09 }, // the file has its suppressor drawn apart, ahead of the brake: this brings it onto the barrel
  barrel: { spear_short: [-0.25, -0.05, 0.055], spear_long: [-0.335, -0.283, -0.1] }, // stretch: z0, z1, d
  cutBrake: -0.41, // mesh 10 holds both the brake (behind this z) and the suppressor's collar (ahead of it)
};
EFC_PARTISAN_SIGHTS['loya spear'] = { window: EFC_PARTISAN_SIGHTS['sig spear'].window };
function efcSpearModel(barrel, grip) { // grip: the factory one is replaced, so its base plate, drawn in a receiver mesh, goes too
  const B = EFC_SPEAR.barrel[barrel];
  return efcGunsVariant(EFC_PARTISAN_MODELS.spear, 'spear ' + (B ? barrel : '') + (grip ? ' grip' : ''), 'LoYa Spear', (p) => {
    const geometry = B && p.slot !== 'muzzle' ? efcGunsStretch(p.geometry, ...B) : null;
    return grip && !p.slot ? efcPartisanSplit(geometry || p.geometry, { min: [-1, -1, 0.2], max: [1, -0.1, 1] })[0] : geometry;
  });
}
/* The model's muzzle meshes apart: [brake, can] as [geometry, material] lists */
function efcSpearMuzzle() {
  const brake = [], can = [];
  for (const p of efcPartisanGeometry(EFC_PARTISAN_MODELS.spear).meshes) {
    if (p.slot !== 'muzzle') continue;
    const [front, rear] = efcPartisanSplit(p.geometry, { min: [-1, -1, EFC_SPEAR.cutBrake], max: [1, 1, 1] });
    if (rear.index.count) brake.push([rear, p.material]);
    if (front.index.count) can.push([front, p.material]);
  }
  return { brake, can };
}
defineGun('spear', 'rifle', (c) => {
  const { g, M, info, A, spec } = c, S = EFC_SPEAR, B = S.barrel[A.handguard], d = B ? B[2] : 0, model = efcSpearModel(A.handguard, A.grip);
  const fix = EFC_PARTISAN_SIGHTS['loya spear'];
  fix.drop = ['muzzle']; if (A.optic) fix.drop.push('optic'); if (A.stock) fix.drop.push('stock');
  efcGunsCentred(model, c, S.x, 'scarh');
  const by = S.bore, tip = S.bare + d, tan = spec.camo ? M.metal : efcPartisanMaterial(S.tan);
  const mz = efcSpearMuzzle(), put = ([geo, mat], dz) => efcGunsMeshAt(g, geo, spec.camo ? M.metal : mat, -S.x, 0, d + dz);
  let end = tip;
  if (!A.muzzle || A.muzzle === 'spear_slx') { for (const m of mz.brake) put(m, 0); end = tip - 0.052; }
  if (A.muzzle === 'spear_slx') { for (const m of mz.can) put(m, S.can.shift); end = -0.6047 + S.can.shift + d; }
  info.muzzle.position.set(0, by, end - 0.006); info.eject.position.set(...S.port);
  info.mount.muzzle = { x: 0, y: by, z: tip, r: 0.0095 };
  if (A.optic) info.mount.optic = { y: 0.0885, z: 0.075, len: 0.13, D: 0.22 };
  // underside and left flank of the handguard, with short rails for what clamps there
  const u = info.mount.under;
  info.mount.under = { y: 0.004, z: A.handguard === 'spear_short' ? -0.135 : -0.165, len: 0.1 };
  if (A.under) rail(g, M, 0, 0.008, efcGunsRailZ(c, 'under', info.mount.under.z), 0.1);
  info.mount.side = { x: -0.0275, y: 0.037, z: A.handguard === 'spear_short' ? -0.17 : -0.215 };
  if (A.side) rail(g, M, -0.0235, 0.037, efcGunsRailZ(c, 'side', info.mount.side.z), 0.07, true);
  info.gripDef = {
    R: [{ c: [0, -0.066, 0.251], h: [0.0145, 0.055, 0.021], r: 0.01, rx: -0.33 }],
    L: [{ c: [0, 0.042, u.z], h: [0.0235, 0.036, 0.085], r: 0.012 }],
  };
  if (A.stock === 'spear_prs') {
    rb(g, M.dark, 0, 0.045, 0.326, 0.03, 0.05, 0.022, 0.004);
    efcGunsPrsStock(g, M, tan, 0.335, 0.592, 0.045, 0.122); info.butt = [0, 0.03, 0.6];
  } else if (A.stock === 'spear_none') { rb(g, M.dark, 0, 0.04, 0.326, 0.03, 0.055, 0.014, 0.004); info.butt = [0, 0.03, 0.335]; }
  if (A.mag === 'spear_25') info.magExt = 1.22;
  if (A.mag === 'p34fe4bdb1') info.efcMagDepth = 1.28; // the 7.62 well is longer than this magazine
  info.efcGunsFit = { 'grip classic': [-0.03, 0.238], 'magazine drum': [0.0156, 0.113], 'grip cnc': [-0.021, 0.224, 'metal'], 'stock cnc': [0.045, 0.535], 'magazine clear': [-0.064, 0.101, 'clear'] };
});

/* ---------- RPK ---------- */
const EFC_RPK = {
  x: -0.0098, short: [-0.44, -0.27, 0.13], post: [-0.506, 0.1454], tip: [0.0945, -0.5262], // centre, short barrel stretch, front post, muzzle
  bore: 0.0985, port: [0.02, 0.089, 0.146], // the bore's height once the model is levelled, and where the cases leave
};
EFC_PARTISAN_SIGHTS['loya rpk'] = { ...EFC_PARTISAN_SIGHTS['rpk (7.62×39)'], recolor: { 9: 0x1b1b1b, 13: EFC_RPKC.bolt } }; // as on the RPK Custom (18c)
/* Which pieces of the file are the sight and not the handguard under it. By height alone the cut went through the sight's foot and the top of
   the rail riser, which reach past each other: the riser lost its top plate and the sight sank into it (Vincent, 1 Jan 2027). A piece belongs
   to the sight when it starts above the riser's top edge, or is the sight's foot */
function efcRpkSightPieces(flat) {
  const root = efcLoyaAkPieces(flat), p = flat.attributes.position, low = new Map(), high = new Map();
  for (let i = 0; i < p.count; i++) { const r = root[i], y = p.getY(i); low.set(r, Math.min(low.get(r) ?? 9, y)); high.set(r, Math.max(high.get(r) ?? -9, y)); }
  const sight = (i) => low.get(root[i]) > 0.1453 || (low.get(root[i]) > 0.14 && high.get(root[i]) > 0.16);
  return (i) => (sight(i) ? 'optic' : low.get(root[i]) > 0.12 ? 'riser' : 'handguard'); // the riser: the block on the handguard that only the tube dot stands on
}
const EFC_RPK_DOT_SEAT = 0.0028; // on any other rail: its foot ends this far above the rail it is drawn for
const EFC_RPK_DOT_LIFT = 0.0043; // the foot stands on the riser's top, 4 mm higher than the file drew it
/* The RPK Custom's file (18c) cut into its furniture by where each triangle lies: { handguard, stock, grip } -> [role, geometry] */
const EFC_RPK_CUSTOM = { from: null, parts: null };
function efcRpkCustom() {
  const src = EFC_RPKC_GLB.parts;
  if (!src) return null;
  if (EFC_RPK_CUSTOM.from === src) return EFC_RPK_CUSTOM.parts;
  const out = { handguard: [], stock: [], grip: [], optic: [], riser: [] }, v = new V3(), k = new V3();
  for (const { role, geo } of src) {
    const flat = geo.index ? geo.toNonIndexed() : geo, p = flat.attributes.position, n = flat.attributes.normal, piece = efcRpkSightPieces(flat), bins = {};
    for (let t = 0; t < p.count; t += 3) {
      k.set(0, 0, 0); for (let i = 0; i < 3; i++) k.add(v.fromBufferAttribute(p, t + i)); k.multiplyScalar(1 / 3);
      const slot = k.z > 0.314 && (k.y > 0.012 || k.z > 0.36) ? 'stock' : k.z > 0.1 ? 'grip' : piece(t), b = (bins[slot] = bins[slot] || [[], []]);
      for (let i = 0; i < 3; i++) { b[0].push(p.getX(t + i), p.getY(t + i), p.getZ(t + i)); if (n) b[1].push(n.getX(t + i), n.getY(t + i), n.getZ(t + i)); }
    }
    for (const [slot, [pos, nor]] of Object.entries(bins)) {
      const cut = new THREE.BufferGeometry();
      cut.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      if (nor.length) cut.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else cut.computeVertexNormals();
      cut.computeBoundingSphere(); out[slot].push([role, cut]);
    }
  }
  EFC_RPK_CUSTOM.from = src; EFC_RPK_CUSTOM.parts = out;
  return out;
}
function efcRpkModel(short) {
  return efcGunsVariant(EFC_PARTISAN_MODELS.rpk, short ? 'rpk short' : 'rpk', 'LoYa RPK', (p) => (short && p.slot !== 'magazine' ? efcGunsStretch(p.geometry, ...EFC_RPK.short) : null));
}
const efcGunsWood = (m) => m === GM.wood || m === GM.woodR || (m.color && !m.userData.camo && m.color.r - m.color.b > 0.05 && m.color.r > 2 * m.color.g); // warm brown: wood and bakelite
defineGun('rpk', 'rifle', (c) => {
  const { g, M, info, A, spec } = c, R = EFC_RPK, short = A.handguard === 'rpk_short', d = short ? R.short[2] : 0;
  const K0 = efcRpkcMaterials(), K = spec.camo ? Object.fromEntries(Object.keys(K0).map((k) => [k, k === 'rubber' || k === 'black' ? M.dark : M.metal])) : K0;
  const fix = EFC_PARTISAN_SIGHTS['loya rpk'], custom = efcRpkCustom();
  fix.own = { y: 0.149, rear: 0.063, front: [R.post[0] + d, R.post[1]] };
  fix.drop = A.under === 'rpk_bipod' ? [] : ['foregrip'];
  if (A.handguard && !short) fix.drop.push('handguard');
  if (A.stock) fix.drop.push('stock');
  if (A.grip) fix.drop.push('grip');
  if (A.muzzle) fix.drop.push('muzzle');
  const model = efcRpkModel(short), body = efcGunsCentred(model, c, R.x, 'ak47');
  if (A.furniture) { // before our own parts go on: only the factory wood
    const wood = new Set(efcPartisanGeometry(model).meshes.filter((p) => efcGunsWood(p.material)).map((p) => p.geometry));
    efcPaintMeshes(body, efcPaintOf(A), (o) => wood.has(o.geometry));
  }
  const ours = body.children[0]?.isGroup ? body.children[0].children[0] : body; // inside the model's tilt, so the parts line up with it
  const at = new THREE.Group(); at.position.x = R.x; ours.add(at);
  const put = (slot, build) => { if (custom && custom[slot].length) for (const [role, geo] of custom[slot]) at.add(new THREE.Mesh(geo, K[role] || K.tan)); else build(at, K); };
  if (A.handguard === 'rpk_rail') {
    put('handguard', efcRpkcHandguard);
    const dot = A.optic === 'rpk_dot'; efcRpkcRiser(at, K, M, !!custom || !dot); if (custom && dot) put('riser'); // without the dot the riser would stand in the iron sights
  }
  if (A.stock === 'rpk_fold') { put('stock', efcRpkcStock); info.butt = [0, 0.05, 0.55]; }
  if (A.stock === 'rpk_none') { rb(at, M.dark, 0, 0.0705, 0.323, 0.034, 0.057, 0.034, 0.004); info.butt = [0, 0.06, 0.348]; }
  if (A.grip === 'rpk_grip') { put('grip', efcRpkcGrip); info.gripDef = info.gripDef || null; }
  const y = R.tip[0], z = R.tip[1] + d;
  info.muzzle.position.set(0, R.bore, z - 0.006); info.eject.position.set(...R.port);
  info.mount.muzzle = { x: 0, y: R.bore, z, r: 0.0085 };
  if (A.muzzle === 'rpk_brake') {
    const b = new THREE.Group(); b.position.set(0, y - EFC_RPKC.bore, z - EFC_RPKC.brake[0] + 0.008); at.add(b);
    efcRpkcBrake(b, K, M); info.muzzle.position.z = z - 0.05;
  }
  // rail on the dust cover, under Claudov's optics; the custom tube dot has a bracket of its own
  if (A.optic === 'rpk_dot' && A.handguard === 'rpk_rail') info.mount.optic = { y: EFC_RPKC.rail + EFC_RPK_DOT_LIFT, z: EFC_RPKC.dot.z, len: 0.11, D: 0.26 }; // its own place, on the handguard's riser
  else if (A.optic || A.rail) {
    rail(g, M, 0, 0.1315, 0.1405, 0.139);
    for (const zz of [0.085, 0.195]) rb(g, M.dark, 0, 0.1245, zz, 0.03, 0.011, 0.018, 0.002);
    const long = A.optic === 'acog' || A.optic === 'rpk_dot'; // these two stand further back, clear of the rear sight's base
    info.mount.optic = { y: 0.1365, z: long ? 0.151 : 0.13, len: 0.12, D: long ? 0.199 : 0.22 };
  }
  const railed = A.handguard === 'rpk_rail', wide = railed ? 0.0311 : 0.0195, bottom = railed ? EFC_RPKC.hg.yB : A.handguard ? 0.0605 : 0.0585, zu = railed ? -0.205 : -0.085;
  info.mount.under = { y: bottom - 0.004, z: zu, len: 0.09 };
  info.mount.side = { x: -(wide + 0.005), y: 0.09, z: zu - 0.01 };
  if (A.under && A.under !== 'rpk_bipod') rail(g, M, 0, bottom, efcGunsRailZ(c, 'under', zu), 0.09);
  if (A.side) rail(g, M, -(wide + 0.001), 0.09, efcGunsRailZ(c, 'side', zu - 0.01), 0.06, true);
  info.gripDef = {
    R: [{ c: [0, EFC_RPKC.grip[1], 0.264], h: [A.grip === 'rpk_grip' ? 0.0165 : 0.0125, 0.05, 0.02], r: 0.01, rx: -0.3 }],
    L: railed ? [{ c: [0, 0.091, -0.18], h: [EFC_RPKC.hg.hw, 0.033, 0.07], r: 0.012 }] : [{ c: [0, 0.083, -0.055], h: [0.0185, 0.0255, 0.06], r: 0.011 }],
  };
  if (railed) info.gripL.set(0, 0.074, -0.18);
  if (A.mag === 'rpk_waffle') { const magAt = EFC_PARTISAN_MODELS.rpk.mount.magazine; info.buildMag = (p, ext) => { const m = new THREE.Group(); p.add(m); efcRpkcMag(m, ext, magAt); }; }
  else efcAkMagFit(c, A.mag === 'rpk_30' ? 'steel30' : 'steel40'); // 18gd
  info.efcGunsFit = { 'stock cnc': [0.07, 0.535], 'handguard mlok': [0.09, -0.052], 'magazine clear': [EFC_PARTISAN_MODELS.rpk.mount.magazine[1], EFC_PARTISAN_MODELS.rpk.mount.magazine[2], 'clear'] };
});
ATT_BUILD.rpk_dot = (c) => {
  const u = new THREE.Group(), D = EFC_RPKC.dot, o = c.info.mount.optic, dy = o.y - EFC_RPKC.rail - (c.A.handguard === 'rpk_rail' ? 0 : EFC_RPK_DOT_SEAT), dz = o.z - D.z, custom = efcRpkCustom(), K = efcRpkcMaterials();
  u.position.set(0, dy, dz); c.g.add(u);
  if (custom) for (const [role, geo] of custom.optic) u.add(new THREE.Mesh(geo, c.spec.camo ? c.M.metal : K[role] || K.tan));
  efcRpkcRedDot(c, u, K, !!custom);
  c.info.sightX = 0; c.info.sightY += dy; c.info.adsZ = o.z + D.len / 2 + 0.2;
  c.info.efcIron.y = c.info.sightY;
};
efcOn('glbguns:ready', (id) => { if (id === EFC_RPKC.id) efcGlbGunReady('rpk'); }); // the custom furniture has arrived: the RPKs wearing it are rebuilt
