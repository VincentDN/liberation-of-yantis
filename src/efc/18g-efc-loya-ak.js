/* LoYa AKMS (P0-2, owner 8 Dec 2026): Claudov's AK-74M Zenitco (Partisan model, 18-efc-partisan-rifles.js) is the base, its receiver,
   barrel, irons and magazine as they are; its furniture is swapped for the AKMN wood from our gun file (assets/guns/akm.glb). The
   Zenitco's own rail, railed handguard, RK-1, RK-3 grip, PT-1 stock and DTK-1 brake are the workbench parts that put them back;
   the other parts are nodes of the gun file. Until the file has loaded the plain Zenitco stands in.
   The file is in AK units (x forward along the bore, y up, bore at y 0.185); tools: project files liberation-of-yantis/workbench/blender. */
const EFC_LOYA_AK = {
  file: 'akm', U: 0.103763, bore: 0.185, post: 4.67, // AK units: metres per unit, bore height, front post x
  zen: { x: -0.0044, bore: 0.0558, post: -0.375 }, // the Zenitco: bore centre x and y, front post z
  barrel: 4.92, slant: 5.081, // bare barrel end, factory slant brake tip
  fit: { 'handguard-wood': [0, 0, 0.008], 'grip-wood': [0, 0, 0.025], 'stock-wood': [0, 0, -0.017], 'foregrip-stop': [0, 0.001, 0.155] }, // gun metres, per node
  state: '', parts: null, F: null, model: null,
};
/* The workbench parts: [key, slot, name, file node, stat factors, weight kg, value, stash size, extra]. Optics, the suppressor, the vertical
   and angled grips, bipod, laser, light and the 45-round magazine are Claudov's own parts (19-efc-weaponmods.js), kept as they are. */
const EFC_LOYA_AK_PARTS = [
  ['ak_dtk1', 'muzzle', 'DTK-1 muzzle brake', 'muzzle-dtk1', { vrec: 0.82, kick: 0.9, flash: 1.3, shake: 1.1 }, 0.2, 1900, [1, 1], { tip: 5.652 }],
  ['ak_portbrake', 'muzzle', 'Port brake', 'muzzle-brake', { vrec: 0.9, hrec: 0.8 }, 0.15, 1100, [1, 1], { tip: 5.51 }],
  ['ak_flashhider', 'muzzle', 'Birdcage flash hider', 'muzzle-flash-hider', { flash: 0.35 }, 0.1, 700, [1, 1], { tip: 5.76 }],
  ['ak_hex', 'muzzle', 'Hex suppressor', 'muzzle-hex', { silent: true, flash: 0.1, vrec: 0.88, ads: 1.12, rng: 0.9 }, 0.6, 5200, [2, 1], { tip: 6.59 }],
  ['ak_railhg', 'handguard', 'Railed handguard', 'handguard-zenitco', { hip: 0.95 }, 0.3, 1600, [2, 1]],
  ['ak_rk1', 'under', 'RK-1 foregrip', 'foregrip-rk1', { vrec: 0.86, ads: 1.05 }, 0.12, 1200, [1, 1]],
  ['ak_handstop', 'under', 'Hand stop', 'foregrip-stop', { hip: 0.88, ads: 0.96 }, 0.05, 600, [1, 1]],
  ['ak_rk3', 'grip', 'RK-3 pistol grip', 'grip-rk3', { hip: 0.9, ads: 0.96 }, 0.1, 800, [1, 1]],
  ['ak_pt1', 'stock', 'PT-1 adjustable stock', 'stock-pt1', { vrec: 0.85, hrec: 0.9, ads: 0.94 }, 0.4, 2600, [2, 1]],
  ['ak_bakelite', 'mag', 'Bakelite 30-round magazine', 'mag-bakelite', {}, 0.33, 600, [1, 2]],
  ['ak_polymer', 'mag', 'Polymer 30-round magazine', 'mag-polymer', { reload: 0.94 }, 0.25, 750, [1, 2]],
  ['ak_drum', 'mag', '75-round drum', 'mag-drum', { reload: 1.45, ads: 1.15, hip: 1.05, mob: 0.96 }, 1.9, 6400, [2, 2], { rounds: 75 }],
];

/* AK units to the Zenitco's frame (x right, y up, -z forward): bore on its bore, front post on its front post */
function efcLoyaAkFrame() {
  if (EFC_LOYA_AK.F) return EFC_LOYA_AK.F;
  const { U, bore, post, zen } = EFC_LOYA_AK;
  return (EFC_LOYA_AK.F = new THREE.Matrix4().set(0, 0, U, zen.x, 0, U, 0, zen.bore - bore * U, -U, 0, 0, zen.post + post * U, 0, 0, 0, 1));
}
function efcLoyaAkPoint(x, y) { return new V3(x, y, 0).applyMatrix4(efcLoyaAkFrame()); }

/* Every mesh of the file, baked into the gun frame and grouped by part node */
function efcLoyaAkBake(gltf) {
  const F = efcLoyaAkFrame(), out = {}, root = gltf.scene;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    let node = o; while (node.parent && node.parent !== root) node = node.parent;
    const geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(F, o.matrixWorld));
    const fit = EFC_LOYA_AK.fit[node.name]; if (fit) geo.translate(...fit);
    geo.computeBoundingSphere();
    const mat = o.material; mat.envMapIntensity = 1;
    (out[node.name] = out[node.name] || []).push({ geo, mat });
  });
  return out;
}
function efcLoyaAkAdd(parent, name, offset) {
  for (const p of EFC_LOYA_AK.parts[name] || []) {
    const m = new THREE.Mesh(p.geo, p.mat);
    if (offset) m.position.copy(offset);
    parent.add(m);
  }
}
/* Which Zenitco pieces this build keeps (EFC_PARTISAN_SIGHTS.akms.drop is set per build; the rest is the Zenitco's own fix) */
const EFC_LOYA_AK_ZEN = { ak_railhg: 'handguard', ak_rk1: 'foregrip', ak_rk3: 'grip', ak_pt1: 'stock', ak_dtk1: 'muzzle' };
EFC_PARTISAN_SIGHTS.akms = Object.assign({}, EFC_PARTISAN_SIGHTS['ak-74m zenitco']);
/* The gun: the Zenitco through Claudov's Partisan build (hands, irons, mounts, magazine), then the wood and our parts */
function efcLoyaAkBuild(c) {
  const { g, info, A } = c, ready = !!EFC_LOYA_AK.parts;
  const keep = new Set(['receiver', 'barrel', 'magazine']);
  if (!ready) for (const s of ['handguard', 'grip', 'stock']) keep.add(s);
  if (A.optic) keep.add('rail');
  if (A.under) keep.add('handguard'); // underbarrel parts need the rail
  for (const slot of ['handguard', 'under', 'grip', 'stock', 'muzzle']) if (EFC_LOYA_AK_ZEN[A[slot]]) keep.add(EFC_LOYA_AK_ZEN[A[slot]]);
  if (A.stock === 'nostock') keep.delete('stock');
  EFC_PARTISAN_SIGHTS.akms.drop = ['optic', 'rail', 'handguard', 'foregrip', 'grip', 'stock', 'muzzle'].filter(s => !keep.has(s));
  efcPartisanBuild(EFC_LOYA_AK.model, c, 'ak47');
  if (!ready) return;
  const fitted = (slot) => A[slot] && !EFC_LOYA_AK_ZEN[A[slot]] && EFC_LOYA_AK_PARTS.find(p => p[0] === A[slot]);
  const nodes = [];
  if (!keep.has('handguard')) nodes.push('handguard-wood');
  if (!keep.has('grip')) nodes.push('grip-wood');
  if (!keep.has('stock') && A.stock !== 'nostock') nodes.push('stock-wood');
  for (const slot of ['under', 'muzzle']) { const p = fitted(slot); if (p) nodes.push(p[3]); }
  // muzzle: the factory slant brake, one of ours, the Zenitco's DTK-1 (its own tip), or a Claudov part on the bare barrel
  const mz = fitted('muzzle'), bare = efcLoyaAkPoint(EFC_LOYA_AK.barrel, EFC_LOYA_AK.bore);
  if (!A.muzzle) nodes.push('muzzle-slant');
  if (A.muzzle !== 'ak_dtk1') {
    const tip = efcLoyaAkPoint(mz ? mz[8].tip : A.muzzle ? EFC_LOYA_AK.barrel : EFC_LOYA_AK.slant, EFC_LOYA_AK.bore);
    info.muzzle.position.set(0, tip.y, tip.z - 0.004);
    info.mount.muzzle = { x: EFC_LOYA_AK.zen.x, y: bare.y, z: bare.z, r: 0.0085 };
  }
  for (const n of nodes) efcLoyaAkAdd(g, n);
  if (A.under === 'ak_rk1') { // the support hand takes the RK-1 like Claudov's vertical grip (06p underGrip)
    const p = EFC_LOYA_AK.model.mount.foregrip;
    info.gripDef.L = info.gripDef.L.concat([{ c: [p[0], p[1] - 0.04, p[2] + 0.01], h: [0.013, 0.04, 0.016], r: 0.009 }]);
    info.gripL.set(p[0], p[1] - 0.04, p[2] + 0.01); info.lFrame = 'Lv';
  }
  if (A.stock === 'nostock') info.butt = [0, info.butt[1], 0.25];
  // magazine: the Zenitco's own, or one of ours around the magazine home; Claudov's extended magazine stretches the factory one
  const mag = fitted('mag'), home = info.magHome.clone().negate();
  if (mag) info.buildMag = (parent) => efcLoyaAkAdd(parent, mag[3], home);
}
function efcLoyaAkLoad() {
  const url = efcGlbGunUrls()[EFC_LOYA_AK.file];
  if (EFC_LOYA_AK.state || !url || typeof THREE.GLTFLoader !== 'function') return;
  EFC_LOYA_AK.state = 'loading';
  new THREE.GLTFLoader().load(url, (gltf) => {
    try {
      EFC_LOYA_AK.parts = efcLoyaAkBake(gltf); EFC_LOYA_AK.state = 'ready';
      efcGlbGunReady('ak47');
    } catch (e) { EFC_LOYA_AK.state = 'failed'; console.error('[efc] AK-47: could not bake the gun', e); }
  }, undefined, (e) => { EFC_LOYA_AK.state = 'failed'; console.warn('[efc] AK-47: ' + (e && e.message)); });
}

/* The parts in the game's attachment catalogue and as stash items (EFC_EXT_ITEM_PARTS, read by 19-efc-weaponmods.js) */
for (const [key, slot, name, , mods, w, value, size, extra = {}] of EFC_LOYA_AK_PARTS) {
  ATT[key] = { id: key, slot, name, lvl: 1, fam: ['rifle'], models: ['ak47'], mods, rounds: extra.rounds, loyaAk: true };
  EFC_EXT_ITEM_PARTS.push(['part_' + key, { id: 'part_' + key, name, kind: 'attachment', w, value, size, part: { key, bench: key, weapons: ['ak47'] } }]);
}
ATT.nostock = Object.assign({}, ATT.nostock, { name: 'Sawn-off stock' }); // v1's stock-none: the wood stock cut away
EFC_EXT_ITEM_PARTS.push(['part_nostock', { id: 'part_nostock', name: 'Sawn-off stock', kind: 'attachment', w: 0.1, value: 300, size: [1, 1], part: { key: 'nostock', bench: 'nostock', weapons: ['ak47'] } }]);
WEAPONS.ak47.slots = ['optic', 'muzzle', 'handguard', 'under', 'side', 'grip', 'stock', 'mag'];
WEAPONS.ak47.noAtt = ['comp', 'brake', 'fmag', 'hstock', 'long', 'short', 'hp'];
ATT_MAX.primary = Math.max(ATT_MAX.primary, WEAPONS.ak47.slots.length); // one part per slot on the AK; no other primary is moddable
delete EFC_SIGHT_CAL.ak47; // measured on the engine AK (18e); this AK sets its own line from the file's sights (sight-calibrate.mjs cannot read its low-poly notch)
EFC_LOYA_AK.model = Object.assign({}, EFC_PARTISAN_MODELS.ak74m, { name: 'AKMS' }); // its own sight fix entry, akms
defineGun('ak47engine', 'rifle', GUN_MODELS.ak47.build); // the engine AK, kept as the hold template (not a weapon)
delete WEAPON_ID_BY_NAME[WEAPONS.ak47.name];
WEAPONS.ak47.name = 'AKMS'; WEAPONS.ak47.mass = EFC_LOYA_AK.model.weight + 0.6; WEAPON_ID_BY_NAME.AKMS = 'ak47';
defineGun('ak47', 'rifle', efcLoyaAkBuild);
efcLoyaAkLoad();
