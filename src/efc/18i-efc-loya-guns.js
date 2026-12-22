/* LoYa (Vincent, 21 Dec 2026: "make the M4, SIG spear, SKS, and RPK all fully moddable"): the workbench parts of the M4A1 and the SKS,
   and the parts all four guns share. The SIG Spear and the RPK are in 18j. Same slots, same saved shape (mods.parts, finish) and same
   catalogue path as the AKMS (18g): a part is an ATT entry (stat factors, read by 06p deriveDef), an ATT_BUILD function or a branch of
   the gun's own model function (its mesh), and a stash item (EFC_EXT_ITEM_PARTS, read by 19-efc-weaponmods.js).
   The optics, suppressor, grips, bipod, lasers and light are Claudov's own parts (19), which fit every moddable gun. All meshes here are
   built in code with the engine's own shapes: no outside model. The 'handguard' slot is the Barrel slot (S26): handguard and barrel. */
const EFC_LOYA_MOD_GUNS = ['ak47', 'm4', 'spear', 'sks', 'rpk']; // every moddable gun (22-efc-stash-mods.js, the workbench screens)
const EFC_GUNS_ALL = ['m4', 'spear', 'sks', 'rpk'];

/* Registers parts: [key, slot, name, guns, stat factors, weight kg, value, stash size, { rounds, box }] */
function efcGunsParts(rows) {
  for (const [key, slot, name, models, mods, w, value, size, extra = {}] of rows) {
    ATT[key] = { id: key, slot, name, lvl: 1, fam: ['rifle'], models, mods, rounds: extra.rounds, box: extra.box };
    EFC_EXT_ITEM_PARTS.push(['part_' + key, { id: 'part_' + key, name, kind: 'attachment', w, value, size, part: { key, bench: key, weapons: models } }]);
  }
}
const EFC_GUNS_SHORT = { rng: 0.82, ads: 0.88, mob: 1.04, hip: 0.9, vrec: 1.08 }, EFC_GUNS_LONG = { rng: 1.2, adsAcc: 0.88, ads: 1.08, mob: 0.96 }; // the engine's own short and long barrels
efcGunsParts([
  // all four
  ['gun_comp', 'muzzle', 'Compensator', EFC_GUNS_ALL, { ...ATT.comp.mods }, 0.1, 1200, [1, 1]],
  ['gun_brake', 'muzzle', 'Muzzle brake', EFC_GUNS_ALL, { ...ATT.brake.mods }, 0.15, 1500, [1, 1]],
  ['gun_prong', 'muzzle', 'Three-prong flash hider', EFC_GUNS_ALL, { flash: 0.3 }, 0.09, 700, [1, 1]],
  // M4A1
  ['m4_short', 'handguard', 'M4 short barrel', ['m4'], EFC_GUNS_SHORT, 0.6, 2100, [2, 1]],
  ['m4_long', 'handguard', 'M4 long barrel', ['m4'], EFC_GUNS_LONG, 1, 2500, [3, 1]],
  ['m4_quad', 'handguard', 'M4 quad-rail handguard', ['m4'], { hip: 0.95, vrec: 0.96 }, 0.4, 1700, [2, 1]],
  ['m4_mlok', 'handguard', 'M4 free-float handguard', ['m4'], { adsAcc: 0.92, ads: 0.97 }, 0.28, 2300, [2, 1]],
  ['m4_erg', 'grip', 'M4 rubber grip', ['m4'], { hip: 0.9, ads: 0.96 }, 0.09, 700, [1, 1]],
  ['m4_cnc', 'grip', 'M4 machined grip', ['m4'], { hrec: 0.92, ads: 0.98 }, 0.12, 1000, [1, 1]],
  ['m4_prs', 'stock', 'M4 marksman stock', ['m4'], { vrec: 0.85, hrec: 0.88, adsAcc: 0.92, ads: 1.05, mob: 0.98 }, 0.8, 2800, [2, 1]],
  ['m4_skel', 'stock', 'M4 skeleton stock', ['m4'], { ads: 0.93, mob: 1.02, vrec: 0.97 }, 0.3, 1900, [2, 1]],
  ['m4_tube', 'stock', 'M4 bare buffer tube', ['m4'], { ...ATT.nostock.mods }, 0.1, 300, [1, 1]],
  ['m4_20', 'mag', 'M4 20-round magazine', ['m4'], { reload: 0.88, ads: 0.95, mob: 1.01 }, 0.18, 400, [1, 1], { rounds: 20 }],
  ['m4_40', 'mag', 'M4 40-round magazine', ['m4'], { reload: 1.08, mob: 0.98 }, 0.3, 1500, [1, 2], { rounds: 40 }],
  ['m4_drum', 'mag', 'M4 60-round drum', ['m4'], { reload: 1.35, ads: 1.13, hip: 1.05, mob: 0.96 }, 1.1, 5600, [2, 2], { rounds: 60 }],
  // SKS
  ['sks_short', 'handguard', 'SKS short barrel', ['sks'], EFC_GUNS_SHORT, 0.7, 1200, [2, 1]],
  ['sks_rail', 'handguard', 'SKS railed handguard', ['sks'], { hip: 0.93, vrec: 0.95 }, 0.45, 1500, [2, 1]],
  ['sks_pistol', 'grip', 'SKS pistol grip', ['sks'], { hip: 0.88, ads: 0.94 }, 0.12, 700, [1, 1]],
  ['sks_fold', 'stock', 'SKS skeleton stock', ['sks'], { vrec: 0.86, hrec: 0.9, ads: 0.94 }, 0.5, 1700, [2, 1]],
  ['sks_sawn', 'stock', 'SKS sawn-off stock', ['sks'], { ...ATT.nostock.mods }, 0.1, 300, [1, 1]],
  ['sks_20', 'mag', 'SKS 20-round fixed magazine', ['sks'], { tubeAdd: 10, mob: 0.98 }, 0.25, 900, [1, 1]],
  ['sks_30', 'mag', 'SKS 30-round detachable magazine', ['sks'], { mob: 0.97, ads: 1.04 }, 0.35, 1900, [1, 2], { box: 30 }],
]);
/* Our items use the engine's compensator and brake meshes, under names of their own (18g's AKMS leaves the engine's out) */
ATT_BUILD.gun_comp = ATT_BUILD.comp;
ATT_BUILD.gun_brake = ATT_BUILD.brake;
ATT_BUILD.gun_prong = (c) => {
  const { g, M, info } = c, mz = info.mount.muzzle, r = Math.max(mz.r * 1.45, 0.0115), len = 0.056;
  cy(g, M.dark, 0, mz.y, mz.z - 0.006, r, 0.02);
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3;
    rb(g, M.dark, Math.sin(a) * r * 0.72, mz.y + Math.cos(a) * r * 0.72, mz.z - 0.015 - (len - 0.02) / 2, 0.0095, 0.005, len - 0.018, 0.0012, 0, 0, -a);
  }
  info.muzzle.position.z = mz.z - len - 0.004;
};

/* A tube-fed gun fitted with a detachable magazine (ATT.box: its rounds) reloads like any rifle: the engine reads def.tube */
const efcGunsDeriveBase = deriveDef;
deriveDef = function (base, att, camo, key) { // eslint-disable-line no-func-assign
  const d = efcGunsDeriveBase(base, att, camo, key), box = base.tube && att.map((id) => ATT[id].box).find(Boolean);
  if (box) {
    d.tube = false; d.mag = box;
    d.reload = WEAPONS.ak47.reload * 1.1 * d.mods.reload; d.reloadEmpty = WEAPONS.ak47.reloadEmpty * 1.1 * d.mods.reload;
  }
  return d;
};

/* ---------- Shapes used by several guns ---------- */
/* Skeleton stock: a tube or arm at the top, a strut to the toe, an open triangle between; z0 front, z1 butt, y the arm's axis */
function efcGunsSkelStock(p, mat, pad, z0, z1, y, drop = 0.11, w = 0.026) {
  const t = 0.017, yB = y - drop;
  prof(p, mat, [[z0, y + 0.014, 0.003], [z1 - 0.004, y + 0.018, 0.004], [z1 - 0.004, yB, 0.004], [z1 - 0.034, yB, 0.006], [z0 + 0.03, y - 0.016, 0.01], [z0, y - 0.014, 0.003]], w, 0, 0.003, 0.004,
    [[[z0 + 0.052, y - 0.002, 0.004], [z1 - 0.004 - t, y + 0.001, 0.004], [z1 - 0.004 - t, yB + 0.022, 0.005]]]);
  rb(p, pad, 0, (y + 0.02 + yB) / 2, z1, w + 0.008, y + 0.024 - yB, 0.012, 0.004);
}
/* Marksman stock: a full body with a cheek riser on two posts, a thick pad and a length wheel */
function efcGunsPrsStock(p, M, mat, z0, z1, y, drop = 0.115) {
  const yB = y - drop;
  prof(p, mat, [[z0, y + 0.016, 0.003], [z1 - 0.006, y + 0.016, 0.003], [z1 - 0.006, yB, 0.005], [z1 - 0.05, yB, 0.008], [z1 - 0.075, y - 0.056, 0.02], [z0 + 0.02, y - 0.034, 0.012], [z0, y - 0.02, 0.003]], 0.034, 0, 0.004, 0.005,
    [[[z1 - 0.062, y - 0.05, 0.006], [z1 - 0.026, y - 0.05, 0.006], [z1 - 0.026, yB + 0.016, 0.006], [z1 - 0.04, yB + 0.016, 0.006]]]);
  for (const z of [z0 + 0.045, z1 - 0.05]) cy(p, M.metal, 0, y + 0.02, z, 0.004, 0.018, 0);
  prof(p, mat, [[z0 + 0.025, y + 0.024, 0.003], [z0 + 0.032, y + 0.037, 0.005], [z1 - 0.03, y + 0.037, 0.005], [z1 - 0.024, y + 0.024, 0.003]], 0.03, 0, 0.005, 0.004);
  cy(p, M.metal, 0, y - 0.034, z1 - 0.014, 0.0105, 0.038, 0, 0, Math.PI / 2);
  rb(p, M.rubber, 0, (y + 0.018 + yB) / 2, z1, 0.038, y + 0.024 - yB, 0.016, 0.005);
}
/* Square aluminium handguard with rails on its four sides, from zF (front) to zR, around the axis y */
function efcGunsQuad(p, M, zF, zR, y, hw = 0.022, hh = hw) {
  const len = zR - zF, zc = (zF + zR) / 2;
  zSection(p, M.dark, [[-hw, y - hh, 0.004], [hw, y - hh, 0.004], [hw, y + hh, 0.004], [-hw, y + hh, 0.004]], zF, zR, 0.0012);
  rail(p, M, 0, y + hh + 0.001, zc, len - 0.012);
  rb(p, M.dark, 0, y - hh - 0.002, zc, 0.022, 0.007, len - 0.012, 0.0015);
  for (let z = zF + 0.014; z < zR - 0.01; z += 0.012) bx(p, M.dark, 0, y - hh - 0.0065, z, 0.024, 0.004, 0.006);
  for (const sx of [-1, 1]) rail(p, M, sx * (hw + 0.001), y, zc, len - 0.012, true);
}
/* Pistol grips on the hand's place (the hand frame stays the gun's own): zT, yT top; a rubber one with finger swells, a machined one */
function efcGunsGrip(p, M, kind, zT, yT, zB, yB, d) {
  if (kind === 'cnc') {
    const dz = zB - zT, dy = yB - yT;
    gripProf(p, M.metal, zT, yT, zB, yB, d, 0.026, 0.001);
    for (const sx of [-1, 1]) for (let i = 1; i < 6; i++) rb(p, M.dark, sx * 0.013, yT + dy * (0.12 + i * 0.14), zT + dz * (0.12 + i * 0.14), 0.002, 0.005, d * 0.72, 0.0008, -0.28);
    return;
  }
  const a = Math.atan2(zB - zT, yT - yB);
  gripProf(p, M.grip, zT, yT, zB, yB, d, 0.034, 0.005);
  for (let i = 1; i < 4; i++) rb(p, M.grip, 0, yT + (yB - yT) * i * 0.22, zT + (zB - zT) * i * 0.22 - d / 2 / Math.cos(a), 0.03, 0.013, 0.01, 0.0045, -a);
  rb(p, M.dark, 0, yB, zB, 0.035, 0.007, d + 0.006, 0.0025, -a);
}
/* Drum: feed tower and a round body along the bore, ribs on its front */
function efcGunsDrum(p, M, r, depth, y, tower) {
  rb(p, M.poly, 0, y * 0.5 + 0.008, 0, tower[0], Math.abs(y) + 0.016, tower[1], 0.004);
  cz(p, M.poly, 0, y - r * 0.55, 0, r, depth);
  for (const s of [-1, 1]) cz(p, M.dark, 0, y - r * 0.55, s * depth / 2, r * 0.82, 0.004);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; bx(p, M.poly, Math.sin(a) * r * 0.55, y - r * 0.55 + Math.cos(a) * r * 0.55, -depth / 2 - 0.002, 0.006, r * 0.75, 0.004, 0, 0, -a); }
  cz(p, M.metal, 0, y - r * 0.55, depth / 2 + 0.003, 0.008, 0.006);
}

/* ---------- M4A1 (engine model, 06k-modeles-base.js) ---------- */
const efcGunsM4Base = GUN_MODELS.m4.build;
defineGun('m4', 'rifle', (c) => {
  const { g, M, info, A } = c, by = 0.037, hg = A.handguard, ris = hg === 'm4_quad' || hg === 'm4_mlok';
  if (hg === 'm4_short') c.bl = -0.07;
  if (hg === 'm4_long') c.bl = 0.07;
  c.ownHandguard = ris;
  if (A.stock === 'm4_tube') c.stock = 'none';
  else c.ownStock = !!A.stock;
  efcGunsM4Base(c);
  if (hg === 'm4_quad') {
    efcGunsQuad(g, M, -0.338, -0.181, by, 0.0235);
    info.mount.under = { y: by - 0.0325, z: -0.27, len: 0.13 };
    info.mount.side = { x: -0.0285, y: by, z: -0.3 };
    info.gripDef.L = [{ c: [0, by, -0.26], h: [0.0285, 0.0305, 0.078], r: 0.007 }];
  } else if (hg === 'm4_mlok') { // a slim octagon that runs on to the front sight, slots along its flanks
    const r = 0.0262, k = r * 0.414, oct = [[-k, -r], [k, -r], [r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k]].map(([x, y]) => [x, by + y, 0.002]);
    zSection(g, M.dark, oct, -0.362, -0.176, 0.0012);
    rail(g, M, 0, by + r + 0.0012, -0.269, 0.184);
    for (let z = -0.343; z < -0.19; z += 0.034) {
      for (const sx of [-1, 1]) rb(g, M.rubber, sx * r, by, z + 0.008, 0.0012, 0.007, 0.024, 0.0005);
      rb(g, M.rubber, 0, by - r, z + 0.008, 0.007, 0.0012, 0.024, 0.0005);
      for (const sx of [-1, 1]) rb(g, M.rubber, sx * r * 0.707, by - r * 0.707, z + 0.008, 0.0012, 0.0055, 0.02, 0.0005, 0, 0, sx * Math.PI / 4);
    }
    info.mount.under = { y: by - r - 0.0005, z: -0.27, len: 0.13 };
    info.mount.side = { x: -(r + 0.0006), y: by, z: -0.3 };
    info.gripDef.L = [{ c: [0, by, -0.265], h: [r, r, 0.092], r: 0.013 }];
  }
  if (A.grip) efcGunsGrip(g, M, A.grip === 'm4_cnc' ? 'cnc' : 'rubber', 0.047, -0.006, 0.082, -0.108, 0.04);
  if (c.ownStock) {
    cz(g, M.metal, 0, by, 0.175, 0.0149, 0.146); // buffer tube
    const z1 = A.stock === 'm4_prs' ? 0.292 : 0.278;
    if (A.stock === 'm4_prs') efcGunsPrsStock(g, M, M.poly, 0.128, z1, by, 0.122);
    else efcGunsSkelStock(g, M.dark, M.rubber, 0.135, z1, by, 0.112, 0.034);
    info.butt = [0, 0.01, z1 + 0.008];
  }
  if (A.mag === 'm4_20') info.buildMag = (p) => curvedMag(p, M, 3, 0.072, 0.026, 0.062, 0.06, M.gray);
  if (A.mag === 'm4_40') info.buildMag = (p) => curvedMag(p, M, 7, 0.152, 0.027, 0.062, 0.42, M.poly);
  if (A.mag === 'm4_drum') info.buildMag = (p) => efcGunsDrum(p, M, 0.05, 0.062, -0.062, [0.027, 0.062]);
});
WEAPONS.m4.slots = ['optic', 'muzzle', 'handguard', 'under', 'side', 'grip', 'stock', 'mag'];

/* Rail sliders (18h): [back, forward] in mm, as far as each gun's rails go. The short rail a clamp-on part brings along on the SKS, the Spear
   and the RPK travels with it (efcGunsRailZ) */
EFC_RAILS.m4 = { optic: (part) => (part === 'acog' ? [-40, 30] : [-50, 50]), under: () => [-30, 30], side: () => [-60, 0] };
EFC_RAILS.sks = { optic: (part) => ({ red: [-20, 60], holo: [-10, 20] }[part] || null), under: () => [-30, 40], side: () => [-30, 40] };
function efcGunsRailZ(c, slot, z) { return z - ((c.spec.pos || {})[slot] || 0) / 1000; }

/* ---------- SKS (06la-modeles-sks.js calls these when a part changes that piece) ---------- */
function efcSksRail(c) { // rail over the receiver cover: feet at both ends, the optic clamps on its top
  const { g, M, info } = c;
  rail(g, M, 0, 0.0735, -0.045, 0.15);
  for (const z of [-0.108, 0.018]) rb(g, M.dark, 0, 0.066, z, 0.036, 0.012, 0.022, 0.002);
  info.mount.optic = { y: 0.0785, z: -0.04, len: 0.13, D: 0.22 };
}
/* The one-piece stock cut into fore-end, bed, wrist and butt, the replaced ones left out */
function efcSksStock(c) {
  const { g, M, A } = c, wood = M.wood, railed = A.handguard === 'sks_rail';
  const front = railed ? [[-0.262, 0.03, 0.002], [-0.262, -0.0125, 0.003]] : [[-0.43, 0.03, 0.006], [-0.27, -0.012, 0.01], [-0.43, 0.002, 0.008]];
  const rear = A.grip // the wood ends behind the trigger group, or runs on into the half pistol grip
    ? [[0.075, 0.018, 0.006], [0.112, 0.02, 0.004], [0.112, -0.03, 0.006], [0.066, -0.03, 0.006], [0.024, -0.026, 0.004]]
    : [[0.075, 0.018, 0.008], [0.128, 0.023, 0.004], [0.128, -0.05, 0.01], [0.09, -0.078, 0.012], [0.048, -0.066, 0.008], [0.024, -0.026, 0.004]];
  prof(g, wood, [front[0], [-0.262, 0.03, 0.002], [-0.262, 0.004, 0.002], [0.058, 0.004, 0.004], ...rear, [-0.19, -0.016, 0.004], ...front.slice(1)]
    .filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1e-6), 0.04, 0, 0.005, 0.005);
  if (A.grip) efcGunsGrip(g, M, 'rubber', 0.052, -0.02, 0.092, -0.118, 0.042);
  const z0 = A.grip ? 0.108 : 0.124;
  if (!A.stock) {
    prof(g, wood, [[z0, 0.0205, 0.002], [0.16, 0.027, 0.012], [0.31, 0.026, 0.004], [0.31, -0.098, 0.004], [0.15, -0.048, 0.014], [z0, A.grip ? -0.03 : -0.048, 0.002]], 0.04, 0, 0.005, 0.005);
  } else if (A.stock === 'sks_fold') {
    rb(g, M.dark, 0, -0.004, z0 + 0.006, 0.036, 0.044, 0.018, 0.004); // hinge block
    efcGunsSkelStock(g, M.dark, M.rubber, z0 + 0.012, 0.31, 0.004, 0.106, 0.026);
  } else rb(g, wood, 0, -0.012, z0 + 0.004, 0.038, 0.05, 0.008, 0.003); // sawn end
  if (railed) { // square rails round barrel and gas tube
    efcGunsQuad(g, M, -0.44, -0.262, 0.031, 0.022, 0.031);
    c.info.mount.efcRail = true;
  }
}
/* Hands, butt and mounts after efcSksStock */
function efcSksHands(c) {
  const { info, A } = c;
  if (A.stock) info.butt = [0, -0.02, A.stock === 'sks_sawn' ? 0.135 : 0.318];
  if (A.grip) info.gripDef.R = [{ c: [0, -0.069, 0.072], h: [0.017, 0.05, 0.0215], r: 0.01, rx: -0.38 }, { c: [0, 0.01, -0.02], h: [0.02, 0.03, 0.1], r: 0.006 }];
  if (A.handguard === 'sks_rail') info.gripDef.L = [{ c: [0, 0.031, -0.35], h: [0.027, 0.038, 0.09], r: 0.008 }];
}
function efcSksFixedMag(c) { // twenty rounds: the same box, twice as deep, following the rounds' curve
  const { g, M } = c;
  prof(g, M.metal, [[-0.19, -0.012, 0.002], [-0.193, -0.06, 0.006], [-0.202, -0.108, 0.012], [-0.112, -0.1, 0.01], [-0.09, -0.05, 0.02], [-0.084, -0.012, 0.002]], 0.03, 0, 0.003, 0.003);
  for (const y of [-0.045, -0.07]) rb(g, M.dark, 0, y, -0.14 + (y + 0.045) * 0.2, 0.0315, 0.004, 0.08, 0.0012, -0.08);
}
function efcSksBoxMag(c) { // detachable thirty: the AK's curve, a catch behind it
  const { g, M, info } = c;
  info.magHome.set(0, -0.012, -0.137);
  info.buildMag = (p, ext) => curvedMag(p, M, 9, 0.17 * ext, 0.026, 0.07, 0.62, M.dark);
  info.magAxis = new V3(0, -0.97, -0.24); info.magGrip = new V3(0, -0.07, -0.014);
  rb(g, M.metal, 0, -0.024, -0.088, 0.016, 0.022, 0.007, 0.002);
}
const efcGunsSksBase = GUN_MODELS.sks.build;
defineGun('sks', 'rifle', (c) => {
  const { g, M, info, A } = c;
  efcGunsSksBase(c);
  if (A.furniture && !c.spec.camo) efcGunsKhaki(g);
  if (A.handguard === 'sks_rail') { info.mount.under = { y: -0.0095, z: -0.35, len: 0.13 }; info.mount.side = { x: -0.027, y: 0.031, z: -0.36 }; return; }
  info.mount.under = { y: -0.0125, z: -0.335, len: 0.1 };
  if (A.under) rail(g, M, 0, -0.008, efcGunsRailZ(c, 'under', -0.335), 0.11);
  if (A.side) rail(g, M, -0.0205, 0.018, efcGunsRailZ(c, 'side', -0.33), 0.07, true);
});
WEAPONS.sks.slots = WEAPONS.m4.slots.slice();

/* ---------- Khaki furniture and the world model ---------- */
/* The AK's khaki set (18g, 18ga) also paints the SKS's and the RPK's wood */
for (const gun of ['sks', 'rpk']) if (!ATT.ak_khaki.models.includes(gun)) ATT.ak_khaki.models.push(gun); // the stash item shares this list
for (const gun of ['sks', 'rpk']) WEAPONS[gun].slots.push('furniture');
const efcGunsWood = (m) => m === GM.wood || m === GM.woodR || (m.color && !m.userData.camo && m.color.r - m.color.b > 0.05 && m.color.r > 2 * m.color.g);
function efcGunsKhaki(root) { root.traverse((o) => { if (o.isMesh && efcGunsWood(o.material)) o.material = efcLoyaAkKhaki(o.material); }); }
/* World models of the Partisan pair and of a khaki SKS (see efcLoyaAkWorldWood, 18g): wood as red wood, tan as tan instead of olive, a
   translucent magazine solid, as the engine leaves see-through meshes out of a world gun */
let efcGunsWorld = false;
const efcGunsWorldGeoBase = worldGunGeometry, efcGunsGunModelBase = buildGunModel;
worldGunGeometry = function (key) { // eslint-disable-line no-func-assign
  if (WORLD_GUN_GEO[key] || !['spear', 'rpk', 'sks'].includes(gunSpec(key).model)) return efcGunsWorldGeoBase(key);
  efcGunsWorld = true;
  try { return efcGunsWorldGeoBase(key); } finally { efcGunsWorld = false; }
};
buildGunModel = function (key) { // eslint-disable-line no-func-assign
  const info = efcGunsGunModelBase(key);
  if (!efcGunsWorld) return info;
  const engine = new Set(Object.values(GM));
  if (info.mag) info.mag.traverse((o) => { if (o.isMesh && o.material.transparent) o.material = GM.fde; });
  info.group.traverse((o) => {
    const m = o.isMesh && o.material;
    if (!m || !m.color || m.transparent || m.isMeshBasicMaterial || m.userData.camo) return;
    if (m.userData.khaki) o.material = GM.drab;
    else if (!engine.has(m) && m.color.r - m.color.b > 0.025) o.material = efcGunsWood(m) ? GM.woodR : GM.fde;
  });
  return info;
};
/* How far a gun's front post stands back with its short barrel (metres; the sight table's line, 18f) */
function efcGunsPostShift(s) { return { rpk_short: EFC_RPK.short[2], sks_short: 0.115 }[s.A.handguard] || 0; }
