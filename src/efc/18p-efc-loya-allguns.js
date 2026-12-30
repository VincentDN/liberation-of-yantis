/* LoYa (Vincent, 25 Dec 2026: "make sure you can mod all weapons" on the firing range): the workbench parts of every gun that 18g to 18m
   left as it came. Same slots, saved shape and catalogue path as the first eight guns (18i): a part is an ATT entry, a mesh and a stash item.
   Three kinds of gun:
   - the engine's own (MP5 to SPAS-12): they already had places for sights and parts, and models for a long barrel, a stock or a magazine;
   - Partisan's rifles (AK-74M to SIG MCX) and the RPK Custom: Partisan's parts for them that do something, and places measured on the model;
   - the guns that had no part at all (both vz. 58, IA2, M4A1 Carbine, G3 Modernized, CZ 805, Honey Badger, Mosin, PKM): places measured on
     the model, with a short clamp-on rail where the gun has none.
   The revolver joins at its own file (83b), which is read after the parts' tables. No outside model: every new mesh is built in code. */

/* Where parts go, gun metres. x: the bore and the middle of the gun, where it is not 0. o: optic { x, y, z, D eye distance, rail: length of the
   rail this gun needs for it, len: how much rail there is }, m: muzzle { y, z, r }, u: underside { y, z, rail, len }, s: left flank { x, y, z, rail }.
   cut: boxes of the model [min, max] that make room for a part, by slot; drop: Partisan mesh slots likewise. */
const EFC_XG = {
  // the engine's
  mp5: { o: { len: 0.18 }, u: { len: 0.1 }, side: 20 }, scarh: { o: { len: 0.4 }, u: { len: 0.18 }, side: 30 }, famas: { o: { len: 0.16 }, u: { len: 0.1 }, side: 20 },
  mp7: { o: { len: 0.3 }, u: { len: 0.08 }, side: 10 }, ump45: { o: { len: 0.3 }, u: { len: 0.1 }, side: 20 }, vector: { o: { len: 0.28 }, side: 10 },
  aa12: { o: { len: 0.148 }, u: { len: 0.1 }, side: 20 }, m1014: { o: { len: 0.115 } }, rem870: { o: { len: 0.155 } }, spas12: { o: { len: 0.13 } },
  l96: {}, svd: {}, m82: {}, m9: {}, usp: {}, glock18: {}, deagle: {},
  // Partisan's
  ak74m: { x: -0.0044, o: { y: 0.0975, z: 0.13, rail: 0.13 }, m: { y: 0.0638, z: -0.399, r: 0.0085 }, u: { y: 0.0405, z: -0.19, len: 0.1 }, side: 40 },
  ak15k: { x: -0.0091, o: { y: 0.1205, z: 0, len: 0.2 }, m: { y: 0.079, z: -0.362, r: 0.0085 }, u: { y: 0.052, z: -0.19, len: 0.1 }, side: 30 },
  g3: { x: 0.001, o: { y: 0.0845, z: 0.06, rail: 0.13 }, m: { y: 0.0495, z: -0.461, r: 0.0085 }, u: { y: 0.029, z: -0.22, rail: 0.1 }, s: { x: -0.0145, y: 0.055, z: -0.24, rail: 0.07 }, drop: { muzzle: 'muzzle' } },
  m16: { o: { y: 0.1125, z: 0.115, rail: 0.1 }, m: { y: 0.0435, z: -0.456, r: 0.0085 }, u: { y: 0.0225, z: -0.215, rail: 0.1 }, s: { x: -0.0265, y: 0.045, z: -0.23, rail: 0.07 } },
  mk14: { x: -0.0078, o: { y: 0.082, z: -0.075, len: 0.2 }, m: { y: 0.06, z: -0.402, r: 0.0085 }, u: { y: 0.0165, z: -0.17, len: 0.09 }, s: { x: -0.031, y: 0.05, z: -0.17 } },
  ppsh41: { o: { y: 0.0975, z: -0.03, rail: 0.1 }, m: { y: 0.076, z: -0.522, r: 0.0098 }, u: { y: 0.065, z: -0.34, rail: 0.09 }, s: { x: -0.0165, y: 0.076, z: -0.34, rail: 0.07 } },
  bren: { x: -0.0036, o: { x: -0.066, y: -0.012, z: 0.03, rail: 0.1, arm: true }, m: { y: -0.0245, z: -0.51, r: 0.011 }, u: { y: -0.079, z: -0.235, rail: 0.08 }, s: { x: -0.0225, y: -0.03, z: 0, rail: 0.07 } },
  chauchat: { x: -0.0075, o: { y: 0.074, z: 0.03, rail: 0.13, lift: 0.009 }, m: { y: 0.0555, z: -0.545, r: 0.0125 }, u: { y: 0.0395, z: -0.32, rail: 0.09 }, s: { x: -0.0225, y: 0.055, z: -0.28, rail: 0.07 } },
  spearretro: { x: -0.0043, o: { y: 0.0885, z: 0.075, len: 0.24 }, m: { y: 0.037, z: -0.3393, r: 0.0095 }, u: { y: 0.0025, z: -0.2, rail: 0.1 }, s: { x: -0.0268, y: 0.037, z: -0.215, rail: 0.07 },
    drop: { always: 'muzzle', optic: 'optic' }, cut: { grip: [[[-1, -1, 0.2], [1, -0.1, 1]]] } },
  rpkc: { x: -0.0098, o: { y: 0.1435, z: -0.05, len: 0.1 }, m: { y: 0.095, z: -0.516, r: 0.0095 }, u: { y: 0.0591, z: -0.2, rail: 0.1 }, s: { x: -0.0409, y: 0.0905, z: -0.21, rail: 0.07 },
    cut: { optic: [[[-1, 0.1428, -0.13], [1, 1, 0.03]]], muzzle: [[[-1, -1, -1], [1, 1, -0.5165]]] } },
  // the test table (18d), and the two of our own files
  vz58a: { o: { y: 0.0525, z: 0.03, rail: 0.11 }, m: { y: 0.0225, z: -0.517, r: 0.0085 }, u: { y: -0.0055, z: -0.25, rail: 0.09 }, s: { x: -0.0155, y: 0.02, z: -0.25, rail: 0.07 } },
  vz58b: { o: { y: 0.0635, z: 0.05, rail: 0.11 }, m: { y: 0.0335, z: -0.466, r: 0.0085 }, u: { y: 0.0065, z: -0.21, rail: 0.09 }, s: { x: -0.0195, y: 0.034, z: -0.21, rail: 0.07 } },
  ia2: { o: { y: 0.0725, z: -0.01, len: 0.3 }, m: { y: 0.033, z: -0.5, r: 0.0085 }, u: { y: 0.003, z: -0.29, len: 0.09 }, s: { x: -0.0235, y: 0.035, z: -0.27 }, cut: { under: [[[-0.05, -0.2, -0.36], [0.05, 0.0015, -0.27]]] } },
  m4a1lp: { o: { y: 0.0925, z: -0.04, rail: 0.1 }, m: { y: 0.028, z: -0.532, r: 0.0085 }, u: { y: 0.005, z: -0.25, rail: 0.09 }, s: { x: -0.026, y: 0.033, z: -0.25, rail: 0.07 } },
  g3m: { o: { y: 0.0895, z: -0.02, len: 0.13 }, m: { y: 0.0425, z: -0.613, r: 0.0085 }, u: { y: 0.0225, z: -0.29, rail: 0.1 }, s: { x: -0.0205, y: 0.05, z: -0.3, rail: 0.07 } },
  bren805: { cut: { optic: [[[-0.03, 0.0882, 0.085], [0.03, 0.2, 0.16]], [[-0.03, 0.0882, -0.3], [0.03, 0.2, -0.23]]] }, o: { y: 0.0875, z: -0.05, len: 0.24 }, m: { y: 0.037, z: -0.528, r: 0.0085 }, u: { y: 0.007, z: -0.2, len: 0.1 }, s: { x: -0.0235, y: 0.045, z: -0.2 } },
  qhb: { o: { y: 0.0715, z: -0.03, rail: 0.11 }, m: { y: 0.039, z: -0.39, r: 0.0085 }, u: { y: 0.0185, z: -0.24, rail: 0.1 }, s: { x: -0.0195, y: 0.045, z: -0.25, rail: 0.07 }, cut: { muzzle: [[[-1, -1, -1], [1, 1, -0.388]]], optic: [[[-0.03, 0.0725, 0.03], [0.03, 0.2, 0.09]], [[-0.03, 0.0725, -0.385], [0.03, 0.2, -0.32]]] } },
  mosin: { o: { y: 0.0655, z: -0.33, rail: 0.12, D: 0.36 }, m: { y: 0.05, z: -0.889, r: 0.0085 }, u: { y: 0.0225, z: -0.6, rail: 0.07 }, s: { x: -0.0115, y: 0.042, z: -0.52, rail: 0.07 } },
  pkm: { o: { y: 0.1055, z: -0.06, rail: 0.1 }, m: { y: 0.058, z: -0.73, r: 0.0095 }, s: { x: -0.0125, y: 0.045, z: -0.4, rail: 0.07 }, cut: { muzzle: [[[-1, 0.03, -1], [1, 0.0855, -0.735]]] } },
};
const EFC_XG_ENGINE = ['mp5', 'scarh', 'famas', 'mp7', 'ump45', 'vector', 'aa12', 'm1014', 'rem870', 'spas12', 'l96', 'svd', 'm82', 'm9', 'usp', 'glock18', 'deagle'];
const EFC_XG_PARTISAN = ['ak74m', 'ak15k', 'g3', 'm16', 'mk14', 'ppsh41', 'bren', 'chauchat', 'spearretro'];
for (const id of Object.keys(EFC_XG)) if (!WEAPONS[id]) delete EFC_XG[id]; // a gun whose file is not in this build
const efcXgHas = (list) => list.filter((id) => EFC_XG[id]);
EFC_LOYA_MOD_GUNS.push(...Object.keys(EFC_XG));

/* ---------- Slots ---------- */
{
  const T = EFC_XG, add = (ids, slots) => { for (const id of ids) if (T[id]) WEAPONS[id].slots = slots.slice(); };
  add(['mp5', 'scarh', 'mp7', 'ump45', 'vector'], ['optic', 'muzzle', 'handguard', 'under', 'side', 'stock', 'mag']);
  add(['famas'], ['optic', 'muzzle', 'handguard', 'under', 'side', 'mag']);
  add(['aa12', 'g3', 'm16', 'ppsh41', 'mk14', 'vz58a', 'vz58b', 'ia2', 'm4a1lp', 'g3m', 'bren805', 'qhb', 'rpkc'], ['optic', 'muzzle', 'under', 'side', 'mag']);
  add(['m1014', 'rem870', 'spas12', 'm9', 'usp', 'glock18', 'deagle', 'pkm'], ['optic', 'muzzle', 'side', 'mag']);
  add(['l96', 'svd', 'm82'], ['muzzle', 'under', 'stock', 'mag']);
  add(['ak74m', 'ak15k', 'spearretro'], ['optic', 'muzzle', 'under', 'side', 'grip', 'stock', 'mag']);
  add(['bren', 'chauchat', 'mosin'], ['optic', 'muzzle', 'under', 'side']);
  // a sniper's long fore-end takes a bipod, not a hand grip; the 4x scope is too long for the Mosin's front rail
  for (const id of efcXgHas(['l96', 'svd', 'm82', 'mosin'])) WEAPONS[id].noAtt = ['vgrip', 'agrip', 'acog'];
  for (const id of efcXgHas(['mosin', 'pkm'])) WEAPONS[id].noAtt = [...(WEAPONS[id].noAtt || []), 'sil']; // as on the island's kit screen (island/loya/gear.js)
}
for (const k of ['red', 'holo', 'acog', 'vgrip', 'agrip', 'laser', 'laser_old', 'scout']) if (ATT[k] && !ATT[k].fam.includes('sniper')) ATT[k].fam = ATT[k].fam.concat('sniper'); // the Mk 14 and the Mosin

/* ---------- Parts ---------- */
/* As efcGunsParts (18i), for guns of any kind */
function efcXgParts(rows) {
  const open = rows.map((r) => [...r.slice(0, 3), efcXgHas(r[3]), ...r.slice(4)]).filter((r) => r[3].length);
  efcGunsParts(open);
  for (const [key] of open) ATT[key].fam = ['rifle', 'smg', 'sniper', 'shotgun', 'pistol'];
}
{ // the muzzle devices of 18i, each with a list of its own from here on
  const long = Object.keys(EFC_XG).filter((id) => !['pistol', 'shotgun'].includes(WEAPONS[id].fam)), pistols = efcXgHas(['m9', 'usp', 'glock18', 'deagle']);
  for (const [key, more] of [['gun_comp', [...long, ...pistols]], ['gun_brake', long], ['gun_prong', long]]) {
    const def = EFC_EXT_ITEM_PARTS.find(([id]) => id === 'part_' + key)[1];
    ATT[key].models = def.part.weapons = ATT[key].models.concat(more);
    ATT[key].fam = ['rifle', 'smg', 'sniper', 'pistol'];
  }
}
const EFC_XG_XMAG = { magx: 1.5, reload: 1.12, mob: 0.97 };
const EFC_XG_BOX = ['famas', 'scarh', 'g3', 'm16', 'mk14', 'ak74m', 'ak15k', 'vz58a', 'vz58b', 'ia2', 'm4a1lp', 'g3m', 'bren805', 'qhb', 'spearretro', 'rpkc'];
efcXgParts([
  ['gun_choke', 'muzzle', 'Tight choke', ['m1014', 'rem870', 'spas12'], { ...ATT.choke.mods }, 0.12, 900, [1, 1]],
  ['gun_short', 'handguard', 'Short barrel', ['mp5', 'scarh', 'famas', 'mp7', 'ump45', 'vector'], EFC_GUNS_SHORT, 0.5, 2000, [2, 1]],
  ['gun_long', 'handguard', 'Long barrel', ['mp5', 'scarh', 'famas', 'mp7', 'ump45', 'vector'], EFC_GUNS_LONG, 0.9, 2400, [3, 1]],
  ['gun_hstock', 'stock', 'Reinforced stock', ['mp5', 'scarh', 'mp7', 'ump45', 'vector', 'l96', 'svd', 'm82'], { ...ATT.hstock.mods }, 0.6, 2300, [2, 1]],
  ['gun_nostock', 'stock', 'Stock end cap', ['mp5', 'scarh', 'mp7', 'ump45', 'vector'], { ...ATT.nostock.mods }, 0.1, 300, [1, 1]],
  ['gun_loop', 'mag', 'Magazine pull loop', [...EFC_XG_BOX, 'mp5', 'mp7', 'ump45', 'vector', 'l96', 'svd', 'm82', 'm9', 'usp', 'glock18', 'deagle'], { ...ATT.fmag.mods }, 0.05, 700, [1, 1]],
  ['rifle_xmag', 'mag', 'Rifle extended magazine', EFC_XG_BOX.filter((id) => !['ak74m', 'ak15k', 'spearretro', 'rpkc'].includes(id)), EFC_XG_XMAG, 0.35, 1900, [1, 2]],
  ['smg_xmag', 'mag', 'SMG extended magazine', ['mp5', 'mp7', 'ump45', 'vector'], EFC_XG_XMAG, 0.3, 1500, [1, 2]],
  ['sniper_xmag', 'mag', 'Sniper extended magazine', ['l96', 'svd', 'm82'], EFC_XG_XMAG, 0.4, 2100, [1, 2]],
  ['pistol_xmag', 'mag', 'Pistol extended magazine', ['m9', 'usp', 'glock18', 'deagle'], EFC_XG_XMAG, 0.15, 900, [1, 1]],
  ['gun_tube', 'mag', 'Shotgun tube extension', ['m1014', 'rem870', 'spas12'], { tubeAdd: 2, reload: 1.12, mob: 0.97 }, 0.25, 1300, [2, 1]],
  ['aa12_drum', 'mag', 'AA-12 drum magazine', ['aa12'], { reload: 1.3, ads: 1.1, mob: 0.95 }, 1.4, 5200, [2, 2], { rounds: 20 }],
  ['ppsh_35', 'mag', 'PPSh 35-round magazine', ['ppsh41'], { reload: 0.8, ads: 0.92, mob: 1.03 }, 0.3, 600, [1, 2], { rounds: 35 }],
  ['pkm_200', 'mag', 'PKM 200-round box', ['pkm'], { reload: 1.12, ads: 1.08, mob: 0.95 }, 3.2, 6200, [2, 2], { rounds: 200 }],
]);
{ // the pull loop is no use to a gun with one of the SIG Spear's own magazines: those two share the Spear's
  const share = (key, ids) => { const def = EFC_EXT_ITEM_PARTS.find(([id]) => id === 'part_' + key); if (def) ATT[key].models = def[1].part.weapons = ATT[key].models.concat(efcXgHas(ids)); };
  share('spear_25', ['spearretro']); share('spear_slx', ['spearretro']); share('rpk_30', ['rpkc']);
}
ATT_BUILD.gun_choke = ATT_BUILD.choke;
/* A band round the magazine a little above its foot and a loop under it. The engine's own (06p fmag) goes by the whole magazine's box, which
   hung beside a curved one: this one measures the magazine where the band sits. */
ATT_BUILD.gun_loop = (c) => {
  const { M, info } = c, raw = info.buildMag;
  if (!raw) return;
  info.buildMag = (parent, ext) => {
    raw(parent, ext);
    const low = new THREE.Box3().setFromObject(parent).min.y - parent.getWorldPosition(new V3()).y, at = efcXgSlice(parent, low + 0.03), foot = efcXgSlice(parent, low + 0.006);
    if (!at.isEmpty()) rb(parent, M.rubber, (at.min.x + at.max.x) / 2, low + 0.03, (at.min.z + at.max.z) / 2, at.max.x - at.min.x + 0.003, 0.009, at.max.z - at.min.z + 0.003, 0.001);
    if (foot.isEmpty()) return;
    const x = (foot.min.x + foot.max.x) / 2, z = (foot.min.z + foot.max.z) / 2;
    for (const s of [-1, 1]) rb(parent, M.rubber, x, low - 0.007, z + s * 0.011, 0.012, 0.018, 0.003, 0.001);
    rb(parent, M.rubber, x, low - 0.0165, z, 0.012, 0.003, 0.025, 0.001);
  };
};
/* The box, in x and z, of what lies at height y of a group standing at the origin */
function efcXgSlice(group, y) {
  const out = new THREE.Box3(), v = [new V3(), new V3(), new V3()], q = new V3(), back = group.matrixWorld.clone();
  group.updateWorldMatrix(true, true); back.copy(group.matrixWorld).invert();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, T = back.clone().multiply(o.matrixWorld);
    for (let t = 0; t < n; t += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(t + k) : t + k).applyMatrix4(T);
      for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if ((a.y < y) !== (b.y < y)) out.expandByPoint(q.lerpVectors(a, b, (y - a.y) / (b.y - a.y))); }
    }
  });
  return out;
}
for (const k of ['rifle_xmag', 'smg_xmag', 'sniper_xmag', 'pistol_xmag', 'gun_tube', 'aa12_drum']) ATT_BUILD[k] = ATT_BUILD.xmag;

/* Partisan's spare parts for its own rifles (18a), as 18j does for the Spear and the RPK: magazines, pistol grips and the folding stock stay.
   The rest have a better twin (optics with a real reticle, grips the hand closes on) or do nothing in a raid. */
const EFC_XG_SPARES = { // key: [name, stat factors, guns, rounds]
  p7aa29dd6b: [null, null, ['ak74m', 'ak15k', 'spearretro']], p16c8d98ec: [null, null, ['ak74m', 'ak15k', 'spearretro']], p1e608bca9: [null, null, ['ak74m', 'ak15k', 'spearretro']],
  p4e8ac8ec9: ['AK translucent 30-round magazine', { reload: 0.94 }, ['ak74m', 'ak15k']], p6745857a5: ['AK-74 45-round magazine', { reload: 1.1, mob: 0.98 }, ['ak74m']],
  p8bf7c160c: ['AK 60-round magazine', { reload: 1.25, ads: 1.08, mob: 0.97 }, ['ak74m', 'ak15k']], pc7b6bd1c9: ['AK-74 95-round drum', { reload: 1.45, ads: 1.15, hip: 1.05, mob: 0.95 }, ['ak74m']],
  pf051afab5: [null, null, ['ak15k']], pcc3ce2a13: [null, null, ['ak15k']], p25fdf3123: ['G3 translucent 20-round magazine', { reload: 0.94 }, ['g3']],
  p1b607c424: [null, null, ['g3', 'm16', 'mk14', 'spearretro']], p34fe4bdb1: [null, null, ['m16', 'mk14', 'spearretro']], p2325e530f: ['PPSh translucent drum', { reload: 0.94 }, ['ppsh41']],
};
for (const [, def] of EFC_EXT_ITEM_PARTS) {
  const a = ATT[def.part.key]; if (!a || !a.extPart) continue;
  const keep = EFC_XG_SPARES[a.id], list = def.part.weapons;
  for (const id of EFC_XG_PARTISAN) if (list.includes(id) && !(keep && keep[2].includes(id))) list.splice(list.indexOf(id), 1);
  if (keep && keep[0]) { def.name = a.name = keep[0]; a.mods = keep[1]; }
}

/* ---------- The models ---------- */
/* Takes the triangles inside a box (gun space) off the model, so a part has room: a built-in grip, brake or sight */
const EFC_XG_CUTS = new WeakMap();
function efcXgCut(info, [min, max]) {
  const g = info.group, v = new V3(), q = new V3(), box = new THREE.Box3(new V3(...min), new V3(...max)), whole = new THREE.Box3(), gone = [];
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!whole.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(box)) return;
    if (box.containsBox(whole)) return void gone.push(o);
    const byKey = EFC_XG_CUTS.get(o.geometry) || new Map(), key = min + '|' + max + '|' + o.matrixWorld.elements.map((n) => n.toFixed(4));
    EFC_XG_CUTS.set(o.geometry, byKey);
    if (!byKey.has(key)) {
      const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, rest = [];
      for (let t = 0; t < n; t += 3) {
        const at = [0, 1, 2].map((k) => (I ? I.getX(t + k) : t + k));
        q.set(0, 0, 0); for (const i of at) q.add(v.fromBufferAttribute(P, i));
        if (!box.containsPoint(q.multiplyScalar(1 / 3).applyMatrix4(o.matrixWorld))) rest.push(...at);
      }
      const left = o.geometry.clone(); left.setIndex(rest); left.userData = o.geometry.userData; byKey.set(key, left);
    }
    o.geometry = byKey.get(key);
  });
  for (const o of gone) if (o.parent) o.parent.remove(o);
}
/* A rail on feet over a rounded or bare top, from the surface y up; lift: longer feet, to look over a sight; arm: reaching across to the
   receiver, for sights that stand beside it (the Bren) */
function efcXgTopRail(p, M, { y, z, rail: len, arm, lift = 0 }) {
  rail(p, M, 0, y + lift + 0.0065, z, len);
  for (const s of [-1, 1]) rb(p, M.dark, 0, y + lift / 2 + 0.001, z + s * (len / 2 - 0.014), 0.024, 0.009 + lift, 0.02, 0.002);
  if (arm) for (const s of [-1, 1]) rb(p, M.dark, 0.026, y - 0.004, z + s * (len / 2 - 0.014), 0.06, 0.008, 0.018, 0.002);
}
/* Hand shapes for the guns that came without any: a grip under the barrel needs them (06p underGrip); the right hand keeps its own place (76k) */
function efcXgHandShapes(info, X) {
  const r = info.gripR, l = info.gripL;
  return { R: [{ c: [X, r.y - 0.02, r.z + 0.006], h: [0.0145, 0.045, 0.02], r: 0.01, rx: -0.33 }], L: [{ c: [X, l.y + 0.022, l.z], h: [0.02, 0.024, 0.07], r: 0.01 }] };
}
const EFC_XG_ALIAS = { gun_tube: 'xmag', rifle_xmag: 'xmag', smg_xmag: 'xmag', sniper_xmag: 'xmag', pistol_xmag: 'xmag', aa12_drum: 'xmag' };
const efcXgFile = { mosin: () => EFC_MOSIN.parts, pkm: () => EFC_PKM.parts }; // the guns that borrow another's model until their file is read
function efcXgReady(id) { return efcXgFile[id] ? !!efcXgFile[id]() : typeof EFC_GLBGUNS === 'undefined' || !EFC_GLBGUNS[id] || !!EFC_GLBGUN.parts[id]; }
function efcXgBuild(id, base, c) {
  const { g, M, info, A } = c, R = EFC_XG[id], X = R.x || 0;
  if (A.handguard === 'gun_short') c.bl = -0.07;
  if (A.handguard === 'gun_long') c.bl = 0.07;
  if (A.stock === 'gun_hstock') c.stock = 'heavy';
  if (A.stock === 'gun_nostock') c.stock = 'none';
  c.A = EFC_XG_ALIAS[A.mag] ? { ...A, mag: EFC_XG_ALIAS[A.mag] } : A; // the engine's models know these pieces under its own names
  const model = EFC_XG_PARTISAN.includes(id) && EFC_EXT_WEAPON_MODELS.get(id), key = model && model.name.toLowerCase(), fix = model && EFC_PARTISAN_SIGHTS[key];
  if (model && R.drop) EFC_PARTISAN_SIGHTS[key] = { ...fix, drop: ((fix && fix.drop) || []).concat(Object.entries(R.drop).filter(([slot]) => slot === 'always' || A[slot]).map(([, mesh]) => mesh)) };
  const glb = typeof EFC_GLBGUNS !== 'undefined' && EFC_GLBGUNS[id], native = glb && glb.native;
  if (A.optic && native) glb.native = false; // our rear aperture on the G3 stands where the optic looks
  try { base(c); } finally { c.A = A; if (model && R.drop) { if (fix) EFC_PARTISAN_SIGHTS[key] = fix; else delete EFC_PARTISAN_SIGHTS[key]; } if (native) glb.native = native; }
  if (EFC_XG_ENGINE.includes(id) || !efcXgReady(id)) return;
  for (const slot in R.cut) if (A[slot]) for (const box of R.cut[slot]) efcXgCut(info, box);
  const mid = new THREE.Group(); mid.position.x = X; g.add(mid);
  const { o, m, u, s } = R, mt = info.mount;
  if (id === 'spearretro') efcXgMcxMuzzle(c, mid, m);
  if (m && A.muzzle) { mt.muzzle = { x: X, y: m.y, z: m.z, r: m.r }; info.muzzle.position.x = X; info.muzzle.position.y = m.y; }
  if (id === 'qhb' && A.muzzle) cy(mid, M.metal, 0, m.y, m.z + 0.02, m.r, 0.06); // the bare barrel under its suppressor
  if (o) {
    mt.optic = { y: o.rail ? o.y + 0.0115 + (o.lift || 0) : o.y + 0.001, z: o.z, len: o.len || o.rail, D: o.D || 0.22 };
    if (A.optic && o.rail) {
      const top = new THREE.Group(), cover = id === 'pkm' && info.efcPkm.cover; // the PKM's sits on its feed cover and opens with it (76l)
      top.position.x = o.x !== undefined ? o.x : X; efcXgTopRail(top, M, o);
      if (cover) { top.position.sub(cover.position); cover.add(top); } else g.add(top);
    }
  }
  if (u) {
    mt.under = { y: u.rail ? u.y - 0.006 : u.y, z: u.z, len: u.len || u.rail };
    if (A.under && u.rail) rail(mid, M, 0, u.y - 0.001, efcGunsRailZ(c, 'under', u.z), u.rail);
    if (A.under && !info.gripDef) info.gripDef = efcXgHandShapes(info, X);
  }
  if (s) {
    mt.side = { x: s.rail ? s.x - 0.0045 : s.x, y: s.y, z: s.z };
    if (A.side && s.rail) rail(g, M, s.x - 0.001, s.y, efcGunsRailZ(c, 'side', s.z), s.rail, true);
  }
  if (model) {
    const at = model.mount, grip = { ak74m: [0.0175, 0.217], ak15k: [0.031, 0.131], spearretro: [-0.03, 0.238] }[id], cnc = { ak74m: [0.031, 0.208], ak15k: [0.044, 0.12], spearretro: [-0.012, 0.224] }[id];
    const stock = { ak74m: [0.062, 0.455], ak15k: [0.053, 0.372], spearretro: [0.045, 0.535] }[id], mag = at.magazine.slice(1);
    info.efcGunsFit = { ...(grip && { 'grip classic': grip, 'grip cnc': [...cnc, 'metal'], 'stock cnc': stock }), 'magazine clear': [...({ spearretro: [-0.064, 0.101], mk14: [-0.045, 0.02] }[id] || mag), 'clear'],
      'magazine drum': { spearretro: [0.0156, 0.113], m16: [0.006, 0.1046], mk14: [0.022, 0.02] }[id] || mag };
  }
  if (id === 'm16' && A.mag === 'p1b607c424') info.efcMagDepth = 0.8; // the drum's neck is made for the longer 7.62 well: at full depth it stood out in front of the M16's
  if (A.mag === 'ppsh_35') { info.buildMag = (p) => curvedMag(p, M, 7, 0.19, 0.022, 0.042, 0.3, M.metal); info.magGrip = new V3(0, -0.09, -0.01); }
  if (A.mag === 'spear_25') info.magExt = 1.22;
  if (A.mag === 'rpk_30') info.magExt = 0.78;
  if (A.mag === 'rifle_xmag' && glb) { const box = info.buildMag; info.buildMag = (p) => { box(p); for (const k of p.children) k.scale.y = 1.28; }; } // the file's magazine has one length
  if (A.mag === 'pkm_200') { const box = info.buildMag; info.buildMag = (p) => { box(p); for (const k of p.children) { k.scale.set(1.18, 1.22, 1.12); k.position.y *= 1.22; k.position.z *= 1.12; k.position.x *= 1.18; } }; }
}
/* The SIG MCX's file has its suppressor drawn apart, ahead of the brake, as the Spear's (18j): the brake is what the gun comes with, the
   suppressor goes onto the barrel as the SLX */
function efcXgMcxMuzzle(c, mid, m) {
  const { info, A, spec, M } = c, S = EFC_SPEAR;
  let end = m.z;
  for (const p of efcPartisanGeometry(EFC_EXT_WEAPON_MODELS.get('spearretro')).meshes) {
    if (p.slot !== 'muzzle' || (A.muzzle && A.muzzle !== 'spear_slx')) continue;
    const [front, rear] = efcPartisanSplit(p.geometry, { min: [-1, -1, S.cutBrake], max: [1, 1, 1] }), mat = spec.camo ? M.metal : p.material;
    if (rear.index.count) { efcGunsMeshAt(mid, rear, mat, -S.x); end = Math.min(end, m.z - 0.052); }
    if (front.index.count && A.muzzle) { efcGunsMeshAt(mid, front, mat, -S.x, 0, S.can.shift); end = -0.6047 + S.can.shift; }
  }
  info.muzzle.position.set(mid.position.x, m.y, end - 0.006);
}
for (const id of Object.keys(EFC_XG)) {
  const { fam, build } = GUN_MODELS[id];
  defineGun(id, fam, (c) => efcXgBuild(id, build, c));
}
/* The RPK Custom without its own red dot, when another sight takes the place */
const efcXgRpkcDotBase = efcRpkcRedDot;
efcRpkcRedDot = function (c, u, K, glb) { if (c.spec.model !== EFC_RPKC.id || !c.A.optic) efcXgRpkcDotBase(c, u, K, glb); }; // eslint-disable-line no-func-assign

/* Parts are drawn about x = 0. On a gun whose bore lies beside it they go into a group on that line, with their aim point, muzzle and hand shapes */
function efcXgShift(slot, build) {
  return (c) => {
    const R = c.spec.model === 'ak47' ? EFC_LOYA_AK.zen : Object.hasOwn(EFC_XG, c.spec.model) && EFC_XG[c.spec.model], { g, info } = c;
    if (!R || !efcXgReady(c.spec.model)) return build(c);
    const X = slot === 'optic' && R.o && R.o.x !== undefined ? R.o.x : R.x || 0, cover = slot === 'optic' && info.efcPkm && info.efcPkm.cover;
    if (!X && !cover) return build(c);
    const sub = new THREE.Group(), shapes = info.gripDef ? info.gripDef.L.length : 0, hand = info.gripL.clone();
    sub.position.x = X; g.add(sub);
    build({ ...c, g: sub });
    if (slot === 'optic') info.sightX = X;
    if (slot === 'muzzle') info.muzzle.position.x = X;
    if (slot === 'mag') info.magHome.x = X;
    if (slot === 'under') {
      if (info.gripDef) info.gripDef.L = info.gripDef.L.map((q, i) => (i < shapes ? q : { ...q, c: [q.c[0] + X, q.c[1], q.c[2]] }));
      if (!hand.equals(info.gripL)) info.gripL.x += X;
    }
    if (cover) { sub.position.sub(cover.position); cover.add(sub); info.efcOwnParts = { ...info.efcOwnParts, optic: [sub] }; }
  };
}
for (const [key, a] of Object.entries(ATT)) {
  if (!ATT_BUILD[key] || !['optic', 'muzzle', 'under', 'grip', 'stock', 'mag'].includes(a.slot) || (a.extPart && !EFC_XG_SPARES[key]) || (a.loyaAk && a.slot === 'optic')) continue; // the tube sight is drawn on the AK's own line
  if (a.slot === 'mag' && !a.extPart) continue; // magazines of our own hang from the gun's magazine place already
  const build = ATT_BUILD[key], fitted = a.extPart && a.extPart.slot + ' ' + a.extPart.option, moved = efcXgShift(a.slot, build);
  ATT_BUILD[key] = !a.extPart ? moved : (c) => (c.info.efcGunsFit && c.info.efcGunsFit[fitted] ? moved : build)(c); // Partisan's parts without a fit of ours sit on its own mount points
}

/* ---------- Numbers ---------- */
/* A rifle that comes with a scope aims like any rifle once another sight is on it */
const efcXgDeriveBase = deriveDef;
deriveDef = function (base, att, camo, key) { // eslint-disable-line no-func-assign
  const d = efcXgDeriveBase(base, att, camo, key);
  if (base.scope && Object.hasOwn(EFC_XG, base.id) && att.some((id) => ATT[id].slot === 'optic')) { d.scope = false; d.adsFov = clamp(WEAPONS.m4.adsFov / d.mods.zoom, 0.12, 1); }
  return d;
};
/* Rail sliders (18h): as far as the rail under the part goes */
const EFC_XG_LEN = { red: 0.07, holo: 0.1, acog: 0.15, vgrip: 0.046, agrip: 0.06 };
for (const [id, R] of Object.entries(EFC_XG)) {
  const reach = (len, part) => { const mm = Math.min(60, Math.floor((len - EFC_XG_LEN[part]) * 50) * EFC_RAIL_STEP); return mm > 0 ? [-mm, mm] : null; };
  const spots = (EFC_RAILS[id] = {}), side = R.side || (R.s ? 30 : 0);
  if (R.o && id !== 'pkm') spots.optic = (part) => (EFC_XG_LEN[part] ? reach(R.o.len || R.o.rail, part) : null);
  if (R.u) spots.under = (part) => (EFC_XG_LEN[part] ? reach(R.u.len || R.u.rail, part) : null);
  if (side) spots.side = () => [-side, side];
}
