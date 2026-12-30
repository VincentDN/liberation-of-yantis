/* LoYa AKMS (P0-2, owner 8 Dec 2026): Claudov's AK-74M Zenitco (Partisan model, 18-efc-partisan-rifles.js) is the base, its receiver,
   barrel, irons and magazine as they are; its furniture is swapped for the AKMN wood from our gun file (assets/guns/akm.glb). The
   Zenitco's own rail, railed handguard, RK-1, RK-3 grip, PT-1 stock and DTK-1 brake are the workbench parts that put them back;
   the other parts are nodes of the gun file. Until the file has loaded the plain Zenitco stands in.
   The file is in AK units (x forward along the bore, y up, bore at y 0.185); tools: project files liberation-of-yantis/workbench/blender. */
const EFC_LOYA_AK = {
  file: 'akm', U: 0.103763, bore: 0.185, post: 4.67, // AK units: metres per unit, bore height, front post x
  zen: { x: -0.0044, bore: 0.0613, post: -0.375 }, // the Zenitco: bore centre x and y, front post z
  barrel: 4.92, slant: 5.081, // bare barrel end, factory slant brake tip
  /* support hand on the wood handguard (Vincent 20 Dec: the Zenitco's C-clamp, tuned for its taller railed handguard, sat on top of the
     thin wood with the fingers over the gas tube): the same C-clamp, palm on the left flank of the lower handguard, thumb along its top
     under the gas tube, fingers under it. Gun metres; the wood spans x -0.0275..0.0187, y 0.0271..0.106 (bore 0.0613), z -0.172..-0.005 */
  wood: { lFrame: 'Lcc', hand: [-0.008, 0.0503, -0.11], L: { c: [-0.0044, 0.0533, -0.095], h: [0.0215, 0.024, 0.06], r: 0.012 }, rear: -0.005, split: 0.079 },
  fit: { 'handguard-wood': [0, 0, 0.0102], 'grip-wood': [0, 0, 0.025], 'stock-wood': [0, 0, 0.005], 'foregrip-stop': [0, -0.0045, 0.155] }, // gun metres, per node
  // calmer than the file's colours: walnut instead of orange, plum bakelite instead of red, a blued drum instead of a bare grey one
  tone: { 'handguard-wood': 0x643216, 'stock-wood': 0x643216, 'grip-wood': 0x4a1b10, 'mag-bakelite': 0x5a2612, 'mag-drum': 0x232426 },
  state: '', parts: null, world: false, F: null, model: null,
};
/* The workbench parts: [key, slot, name, file node, stat factors, weight kg, value, stash size, extra]. Optics, the suppressor, the vertical
   and angled grips, bipod, laser, light and the 45-round magazine are Claudov's own parts (19-efc-weaponmods.js), kept as they are. */
const EFC_LOYA_AK_PARTS = [
  ['ak_b33', 'rail', 'B-33 top Picatinny rail', null, { adsAcc: 0.98 }, 0.16, 1400, [2, 1], { models: ['ak47', 'ak74m'] }],
  ['ak_tube', 'optic', 'CompM4 tubular red dot', null, { ads: 1.04, zoom: 1.15, adsAcc: 0.92 }, 0.34, 2600, [1, 1], { models: ['ak47', 'ak74m'] }],
  ['ak_dtk1', 'muzzle', 'DTK-1 muzzle brake', 'muzzle-dtk1', { vrec: 0.82, kick: 0.9, flash: 1.3, shake: 1.1 }, 0.2, 1900, [1, 1], { tip: 5.652 }],
  ['ak_portbrake', 'muzzle', 'Port brake', 'muzzle-brake', { vrec: 0.9, hrec: 0.8 }, 0.15, 1100, [1, 1], { tip: 5.51 }],
  ['ak_flashhider', 'muzzle', 'Birdcage flash hider', 'muzzle-flash-hider', { flash: 0.35 }, 0.1, 700, [1, 1], { tip: 5.76 }],
  ['ak_hex', 'muzzle', 'Hex suppressor', 'muzzle-hex', { silent: true, flash: 0.1, vrec: 0.88, ads: 1.12, rng: 0.9 }, 0.6, 5200, [2, 1], { tip: 6.59 }],
  // the "Barrel" slot (18ga-efc-loya-ak-barrel.js): handguard and barrel in one part
  ['ak_railhg', 'handguard', 'Railed barrel', 'handguard-zenitco', { hip: 0.95 }, 0.3, 1600, [2, 1]],
  // S27: Short sits between a submachine gun and a rifle (780 rounds a minute, lighter hits), Heavy hits hard and slowly (430 a minute)
  ['ak_carbine', 'handguard', 'Short railed barrel', 'handguard-zenitco', Object.assign({}, ATT.short.mods, { hip: 0.86, rpm: 1.3, dmg: 0.8, vrec: 0.92 }), 0.15, 1800, [2, 1]],
  ['ak_long', 'handguard', 'Long barrel', 'handguard-long', Object.assign({}, ATT.long.mods), 0.45, 1900, [2, 1]],
  ['ak_heavy', 'handguard', 'Heavy barrel', 'handguard-heavy', { dmg: 1.3, rpm: 0.72, rng: 1.1, adsAcc: 0.9, vrec: 1.15, kick: 1.2, ads: 1.14, mob: 0.94 }, 1.1, 2400, [2, 1]],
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
    if (Object.hasOwn(EFC_LOYA_AK.tone, node.name)) mat.color.setHex(EFC_LOYA_AK.tone[node.name]);
    (out[node.name] = out[node.name] || []).push({ geo, mat });
  });
  return out;
}
function efcLoyaAkAdd(parent, name, offset, paint) {
  for (const p of EFC_LOYA_AK.parts[name] || []) {
    const m = new THREE.Mesh(p.geo, paint && !p.metal ? efcPaintMat(paint, p.mat) : p.mat);
    if (offset) m.position.copy(offset);
    parent.add(m);
  }
}
/* World model (soldiers, pickups, range rack, thumbnails): the engine's worldGunGeometry sorts meshes into flat colour families by
   material identity, and any other warm colour falls in 'light' (olive drab), so the AK's wood, bakelite and magazine read green
   (Vincent 20 Dec). While an AK world model builds, those warm materials take the engine's red wood (GM.woodR -> WORLD_GUN_MATS.woodR);
   the viewmodel keeps the file's colours. */
function efcLoyaAkWorldWood(info) {
  const engine = new Set(Object.values(GM));
  info.group.traverse((o) => {
    const m = o.isMesh && o.material, c = m && m.color;
    if (m && efcPaintWorld(o)) return;
    if (c && !engine.has(m) && !m.transparent && !m.isMeshBasicMaterial && !m.userData.camo && c.r - c.b > 0.025) o.material = GM.woodR;
  });
  return info;
}
const efcLoyaAkWorldGeoBase = worldGunGeometry, efcLoyaAkGunModelBase = buildGunModel;
worldGunGeometry = function (key) { // eslint-disable-line no-func-assign
  if (WORLD_GUN_GEO[key] || gunSpec(key).model !== 'ak47') return efcLoyaAkWorldGeoBase(key);
  EFC_LOYA_AK.world = true;
  try { return efcLoyaAkWorldGeoBase(key); } finally { EFC_LOYA_AK.world = false; }
};
buildGunModel = function (key) { // eslint-disable-line no-func-assign
  const info = efcLoyaAkGunModelBase(key);
  return EFC_LOYA_AK.world ? efcLoyaAkWorldWood(info) : info;
};
/* Which Zenitco pieces this build keeps (EFC_PARTISAN_SIGHTS.akms.drop is set per build; the rest is the Zenitco's own fix) */

const EFC_LOYA_AK_ZEN = { ak_railhg: 'handguard', ak_carbine: 'handguard', ak_rk1: 'foregrip', ak_rk3: 'grip', ak_pt1: 'stock', ak_dtk1: 'muzzle' };
EFC_PARTISAN_SIGHTS.akms = Object.assign({}, EFC_PARTISAN_SIGHTS['ak-74m zenitco'], { recolorBox: null, recolor: { 7: 0x1b1b1b, 14: 0x2a2b2d } }); // the brake in the gun's black, the stock's screws dark
const EFC_LOYA_AK_PAINTED = ['handguard', 'grip', 'stock']; // what a paint (18gb-efc-loya-paint.js) covers
/* The gun: the Zenitco through Claudov's Partisan build (hands, irons, mounts, magazine), then the wood and our parts */
function efcLoyaAkBuild(c) {
  const { g, info, A } = c, ready = !!EFC_LOYA_AK.parts;
  const keep = new Set(['receiver', 'barrel', 'magazine']);
  if (!ready) for (const s of ['handguard', 'grip', 'stock']) keep.add(s);
  if (A.optic && A.rail !== 'ak_b33' && A.optic !== 'ak_tube') keep.add('rail');
  for (const slot of ['handguard', 'under', 'grip', 'stock', 'muzzle']) if (EFC_LOYA_AK_ZEN[A[slot]]) keep.add(EFC_LOYA_AK_ZEN[A[slot]]);
  if (A.stock === 'nostock') keep.delete('stock');
  if (keep.has('stock')) keep.add('hinge');
  EFC_PARTISAN_SIGHTS.akms.drop = ['optic', 'rail', 'handguard', 'foregrip', 'grip', 'stock', 'muzzle', 'hinge'].filter(s => !keep.has(s));
  const shift = efcLoyaAkBarrelShift(A), irons = EFC_PARTISAN_SIGHTS['ak-74m zenitco'].own;
  EFC_PARTISAN_SIGHTS.akms.own = Object.assign({}, irons, { front: [irons.front[0] + shift, irons.front[1]] }); // the front sight goes with the barrel
  const model = efcLoyaAkBarrelModel(A), paint = efcPaintOf(A);
  efcPartisanBuild(model, c, 'ak47');
  const body = info.efcBody, black = c.spec.camo ? c.M.metal : efcPartisanMaterial(EFC_LOYA_AK_FIT.black);
  if (!keep.has('stock')) efcLoyaAkBlock(body, 'end', black);
  if (A.handguard === 'ak_heavy') efcLoyaAkHeavyBarrel(body, black, shift);
  if (paint) { // the Zenitco's own black furniture; its bare metal (rails' screws, stock hinge) stays metal
    const own = new Set(efcPartisanGeometry(model).meshes.filter(p => EFC_LOYA_AK_PAINTED.includes(p.slot) && p.material.color.r < 0.05).map(p => p.geometry));
    efcPaintMeshes(g, paint, (o) => own.has(o.geometry));
  }
  if (!ready) return;
  const fitted = (slot) => A[slot] && !EFC_LOYA_AK_ZEN[A[slot]] && EFC_LOYA_AK_PARTS.find(p => p[0] === A[slot]);
  const nodes = [];
  if (!keep.has('handguard')) { nodes.push((fitted('handguard') || [])[3] || 'handguard-wood'); efcLoyaAkBlock(body, 'front', black); if (A.under) efcLoyaAkWoodRail(body, A, black); }
  if (!keep.has('grip')) nodes.push('grip-wood');
  if (!keep.has('stock')) nodes.push(A.stock === 'nostock' ? 'stock-cut' : 'stock-wood');
  for (const slot of ['under', 'muzzle']) { const p = fitted(slot); if (p) nodes.push(p[3]); }
  // muzzle: the factory slant brake, one of ours, the Zenitco's DTK-1 (its own tip), or a Claudov part on the bare barrel
  const mz = fitted('muzzle'), ahead = new V3(0, 0, shift);
  const onBore = (x) => { const p = efcLoyaAkPoint(x, EFC_LOYA_AK.bore); return efcLoyaAkTilted([p.x, p.y, p.z + shift]); }, bare = onBore(EFC_LOYA_AK.barrel);
  if (!A.muzzle) nodes.push('muzzle-slant');
  info.muzzle.position.x = EFC_LOYA_AK.zen.x; info.eject.position.set(0.01, 0.077, 0.084); // the port over the magazine (U14)
  if (A.muzzle !== 'ak_dtk1') {
    const tip = onBore(mz ? mz[8].tip : A.muzzle ? EFC_LOYA_AK.barrel : EFC_LOYA_AK.slant);
    info.muzzle.position.set(tip[0], tip[1], tip[2] - 0.004);
    info.mount.muzzle = { x: bare[0], y: bare[1], z: bare[2], r: 0.0085 };
  }
  const drop = efcLoyaAkUnderDrop(A), under = new V3(0, -drop, 0), hang = efcLoyaAkTilted([EFC_LOYA_AK.zen.x, EFC_LOYA_AK_FIT.railY - drop, -0.142]);
  info.mount.under = { y: hang[1] + 0.002, z: hang[2], len: 0.09 };
  for (const n of nodes) efcLoyaAkAdd(body, n, n.startsWith('muzzle-') ? ahead : n.startsWith('foregrip-') ? under : null, EFC_LOYA_AK_PAINTED.includes(n.split('-')[0]) && paint);
  if (!keep.has('handguard')) { // the wood handguard: the C-clamp lower, on the wood (EFC_LOYA_AK.wood)
    const w = EFC_LOYA_AK.wood;
    info.gripL.set(...w.hand); info.lFrame = w.lFrame;
    if (info.gripDef) info.gripDef.L = [{ c: w.L.c.slice(), h: w.L.h.slice(), r: w.L.r }];
    if (A.handguard === 'ak_heavy') { info.gripL.x -= 0.0045; info.gripL.y -= 0.003; if (info.gripDef) { info.gripDef.L[0].h[0] *= 1.2; info.gripDef.L[0].h[1] *= 1.12; } } // the wide handguard
  }
  if (A.under === 'ak_rk1') { // the support hand takes the RK-1 like Claudov's vertical grip (06p underGrip)
    const p = EFC_LOYA_AK.model.mount.foregrip.slice(); p[1] -= drop;
    if (drop) for (const o of efcRailParts(info, 'under')) o.position.y -= drop;
    info.gripDef.L = info.gripDef.L.concat([{ c: [p[0], p[1] - 0.04, p[2] + 0.01], h: [0.013, 0.04, 0.016], r: 0.009 }]);
    info.gripL.set(p[0], p[1] - 0.04, p[2] + 0.01); info.lFrame = 'Lv';
  }
  if (A.stock === 'nostock') info.butt = [0, info.butt[1], EFC_LOYA_AK_FIT.cut];
  // magazine: drawn in code (18gd), the file's ones with the file's material; the drum hangs around the magazine home
  const mag = fitted('mag'), home = info.magHome.clone().negate();
  if (A.mag === 'ak_drum') home.z += 0.012; // its neck in the middle of the well
  const curved = { ak_bakelite: 'bakelite', ak_polymer: 'polymer' }[A.mag];
  if (mag && !curved) info.buildMag = (parent) => efcLoyaAkAdd(parent, mag[3], home);
  else efcAkMagFit(c, curved || (A.mag === 'xmag' ? 'banana' : 'steel30'), curved && EFC_LOYA_AK.parts[mag[3]][0].mat);
}
function efcLoyaAkLoad() {
  const url = efcGlbGunUrls()[EFC_LOYA_AK.file];
  if (EFC_LOYA_AK.state || !url || typeof THREE.GLTFLoader !== 'function') return;
  EFC_LOYA_AK.state = 'loading';
  new THREE.GLTFLoader().load(url, (gltf) => {
    try {
      EFC_LOYA_AK.parts = efcLoyaAkGuards(efcLoyaAkBake(gltf)); EFC_LOYA_AK.parts['stock-cut'] = EFC_LOYA_AK.parts['stock-wood'].slice(0, 1).map(({ geo, mat }) => ({ geo: efcLoyaAkSaw(geo, EFC_LOYA_AK_FIT.cut), mat })); EFC_LOYA_AK.state = 'ready';
      efcGlbGunReady('ak47');
    } catch (e) { EFC_LOYA_AK.state = 'failed'; console.error('[efc] AK-47: could not bake the gun', e); }
  }, undefined, (e) => { EFC_LOYA_AK.state = 'failed'; console.warn('[efc] AK-47: ' + (e && e.message)); });
}

/* Low-poly faceted B-33 top Picatinny rail and raised CompM4-style tubular red-dot optic for the AK Zenitco / AKMS. */
function efcAkFlatMat(color, roughness = 0.62, metalness = 0.26) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}
function efcAkFacetPart(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function efcAkHollowTube(rOut, rIn, len, seg = 10) {
  const shape = new THREE.Shape();
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2 + Math.PI / seg;
    const x = Math.cos(a) * rOut, y = Math.sin(a) * rOut;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  const hole = new THREE.Path();
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2 + Math.PI / seg;
    const x = Math.cos(a) * rIn, y = Math.sin(a) * rIn;
    if (i === 0) hole.moveTo(x, y); else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 1 });
  geo.translate(0, 0, -len / 2);
  return geo;
}
function efcBuildAkB33(c) {
  const { g, info, spec, M } = c;
  if (info._efcB33Built) return;
  info._efcB33Built = true;
  const cx = EFC_LOYA_AK.zen.x; // -0.0044 (receiver centreline)
  const yBase = 0.0942, yTop = 0.1060, zFront = 0.036, zRear = 0.204, len = zRear - zFront, zMid = (zFront + zRear) / 2;
  const matBody = spec.camo ? M.metal : efcAkFlatMat(0x1d1e20, 0.56, 0.28);
  const matTeeth = spec.camo ? M.dark : efcAkFlatMat(0x242527, 0.48, 0.3);
  const railGrp = new THREE.Group();
  g.add(railGrp);
  // Lower spine bar seated flush into the dust cover ridge
  efcAkFacetPart(railGrp, new THREE.BoxGeometry(0.017, 0.0082, len), matBody, cx, yBase + 0.003, zMid);
  // Wide dovetail side rails along the upper edge
  efcAkFacetPart(railGrp, new THREE.BoxGeometry(0.0216, 0.0034, len - 0.002), matTeeth, cx, yBase + 0.008, zMid);
  // Crisp notched Picatinny teeth with central sight channel
  const step = 0.0102, toothZ = 0.0052, toothH = 0.0034;
  for (let z = zFront + 0.005; z <= zRear - 0.005; z += step) {
    efcAkFacetPart(railGrp, new THREE.BoxGeometry(0.0074, toothH, toothZ), matTeeth, cx - 0.0071, yTop - toothH / 2, z);
    efcAkFacetPart(railGrp, new THREE.BoxGeometry(0.0074, toothH, toothZ), matTeeth, cx + 0.0071, yTop - toothH / 2, z);
    efcAkFacetPart(railGrp, new THREE.BoxGeometry(0.0072, toothH * 0.45, toothZ), matBody, cx, yTop - toothH * 0.78, z);
  }
  // Sloped rear end-cap ramp terminating the B-33 rail cleanly into the rear dust cover
  const rampW = 0.0212;
  const rampShape = new THREE.Shape();
  rampShape.moveTo(zRear - 0.004, yBase - 0.001);
  rampShape.lineTo(zRear + 0.022, yBase - 0.001);
  rampShape.lineTo(zRear + 0.018, yBase + 0.0045);
  rampShape.lineTo(zRear + 0.002, yTop);
  rampShape.lineTo(zRear - 0.004, yTop);
  rampShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: rampW, bevelEnabled: false, curveSegments: 1 });
  rampGeo.translate(0, 0, -rampW / 2);
  rampGeo.rotateY(-Math.PI / 2); // map shape X -> +Z (rear), shape Y -> +Y (up), extrude depth -> X (width)
  efcAkFacetPart(railGrp, rampGeo, matBody, cx, 0, 0);

  info.mount.optic = { x: cx, y: yTop, z: 0.072, len: 0.16, D: 0.22 };
}
ATT_BUILD.ak_b33 = efcBuildAkB33;

ATT_BUILD.ak_tube = (c) => {
  const { g, M, info, spec } = c;
  efcBuildAkB33(c); // always sits cleanly on the B-33 top rail
  const o = info.mount.optic;
  const cx = o.x ?? EFC_LOYA_AK.zen.x, y0 = o.y, z0 = 0.072; // forward-middle of the dust-cover rail
  const matMount = spec.camo ? M.metal : efcAkFlatMat(0x1d1e20, 0.58, 0.28);
  const matTube = spec.camo ? M.metal : efcAkFlatMat(0x212224, 0.52, 0.26);
  const matCap = spec.camo ? M.dark : efcAkFlatMat(0x18191a, 0.62, 0.22);
  const matInner = new THREE.MeshStandardMaterial({ color: 0x090b0d, roughness: 0.9, metalness: 0.05, flatShading: true, side: THREE.BackSide });
  const grp = new THREE.Group();
  g.add(grp);

  // 1. Picatinny rail clamp base (seated flush on lowered B-33 rail)
  efcAkFacetPart(grp, new THREE.BoxGeometry(0.0265, 0.0075, 0.042), matMount, cx, y0 + 0.0032, z0);
  // Left-side clamp nut
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0044, 0.0044, 0.0045, 6), matCap, cx - 0.015, y0 + 0.0028, z0 + 0.002, 0, 0, Math.PI / 2);

  // 2. Raised skeletonized / bridge riser pedestal (lowered to match 03_ feedback)
  const riserH = 0.0125, yRiserBot = y0 + 0.0068, yRiserTop = yRiserBot + riserH;
  const wallT = 0.0052, wallZ = 0.036, wallX = 0.0096;
  efcAkFacetPart(grp, new THREE.BoxGeometry(wallT, riserH, wallZ), matMount, cx - wallX, yRiserBot + riserH / 2, z0);
  efcAkFacetPart(grp, new THREE.BoxGeometry(wallT, riserH, wallZ), matMount, cx + wallX, yRiserBot + riserH / 2, z0);
  // Upper bridge saddle cradling the optic tube
  efcAkFacetPart(grp, new THREE.BoxGeometry(0.025, 0.0062, 0.040), matMount, cx, yRiserTop + 0.0022, z0);

  // 3. Tubular optic body (CompM2/CompM4 faceted low-poly silhouette, seated tighter on saddle)
  const yA = yRiserTop + 0.0160; // optical axis height
  // Main center tube (open-ended so ADS sees cleanly through the bore!)
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0158, 0.0158, 0.048, 10, 1, true), matTube, cx, yA, z0, Math.PI / 2, 0, 0);
  // Middle mounting ring band
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0176, 0.0176, 0.019, 10, 1, true), matMount, cx, yA, z0, Math.PI / 2, 0, 0);
  // Flared rear ocular bell (hollow faceted ring so the recessed ocular lens reads cleanly)
  efcAkFacetPart(grp, efcAkHollowTube(0.0226, 0.0172, 0.019, 10), matTube, cx, yA, z0 + 0.031);
  // Taper collar joining center tube to rear bell
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.016, 0.022, 0.011, 10, 1, true), matTube, cx, yA, z0 + 0.019, Math.PI / 2, 0, 0);
  // Flared front objective bell
  efcAkFacetPart(grp, efcAkHollowTube(0.0212, 0.0162, 0.018, 10), matTube, cx, yA, z0 - 0.031);
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0208, 0.016, 0.011, 10, 1, true), matTube, cx, yA, z0 - 0.019, Math.PI / 2, 0, 0);
  // Inner dark tube lining (BackSide, open-ended)
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0156, 0.0156, 0.048, 10, 1, true), matInner, cx, yA, z0, Math.PI / 2, 0, 0);

  // 4. Prominent top elevation / battery turret cap + side windage turret
  const turretZ = z0 - 0.004;
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0118, 0.0128, 0.014, 10), matMount, cx, yA + 0.0195, turretZ);
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0134, 0.013, 0.006, 10), matCap, cx, yA + 0.0275, turretZ);
  efcAkFacetPart(grp, new THREE.CylinderGeometry(0.0066, 0.0072, 0.0085, 8), matCap, cx + 0.018, yA, turretZ, 0, 0, Math.PI / 2);

  // 5. Recessed lenses and crisp red-dot reticle for ADS
  const zLensR = z0 + 0.024, zLensF = z0 - 0.024;
  const lensRear = new THREE.Mesh(new THREE.CircleGeometry(0.0156, 12), M.lens);
  lensRear.position.set(cx, yA, zLensR); lensRear.renderOrder = 5; grp.add(lensRear);
  const lensFront = new THREE.Mesh(new THREE.CircleGeometry(0.015, 12), M.lensR);
  lensFront.position.set(cx, yA, zLensF); lensFront.rotation.y = Math.PI; lensFront.renderOrder = 5; grp.add(lensFront);

  info.sightX = cx;
  optSight(c, yA, z0 + 0.042, 0.94);
  const zDot = zLensR + 0.0006;
  const dotMesh = optMarks(c, grp, [[new THREE.CircleGeometry(ironW(c, zDot, 0.0065) / 2, 16), 0, 0]], yA, zDot);
  dotMesh.position.x = cx;
  info.dot = dotMesh;
};

/* The furniture slot (paint, 18gb-efc-loya-paint.js; the StG 44's olive set, 18k), a slot of its own like Partisan's extra ones (18a-efc-partisan-parts.js) */
EFC_EXT_SLOT_LABELS.furniture = ATT_SLOT_NAMES.furniture = ATT_GROUP_NAMES.furniture = 'Furniture';
ATT_SLOTS.push('furniture'); ATT_GROUPS.push('furniture');
ATT_GROUP_SLOTS.furniture = ['furniture']; ATT_GROUP.furniture = 'furniture';

/* The parts in the game's attachment catalogue and as stash items (EFC_EXT_ITEM_PARTS, read by 19-efc-weaponmods.js) */
for (const [key, slot, name, , mods, w, value, size, extra = {}] of EFC_LOYA_AK_PARTS) {
  const models = extra.models || ['ak47'];
  ATT[key] = { id: key, slot, name, lvl: 1, fam: ['rifle'], models, mods, rounds: extra.rounds, loyaAk: true };
  EFC_EXT_ITEM_PARTS.push(['part_' + key, { id: 'part_' + key, name, kind: 'attachment', w, value, size, part: { key, bench: key, weapons: models } }]);
}
ATT.nostock = Object.assign({}, ATT.nostock, { name: 'Sawn-off stock' }); // v1's stock-none: the wood stock cut away
EFC_EXT_ITEM_PARTS.push(['part_nostock', { id: 'part_nostock', name: 'Sawn-off stock', kind: 'attachment', w: 0.1, value: 300, size: [1, 1], part: { key: 'nostock', bench: 'nostock', weapons: ['ak47'] } }]);
WEAPONS.ak47.slots = ['optic', 'rail', 'muzzle', 'handguard', 'under', 'side', 'grip', 'stock', 'mag', 'furniture'];
if (WEAPONS.ak74m && !WEAPONS.ak74m.slots.includes('rail')) WEAPONS.ak74m.slots.push('rail');
WEAPONS.ak47.noAtt = ['comp', 'brake', 'fmag', 'hstock', 'long', 'short', 'hp'];
ATT_MAX.primary = Math.max(ATT_MAX.primary, WEAPONS.ak47.slots.length); // one part per slot on the AK; no other primary is moddable
EFC_LOYA_AK.model = Object.assign({}, EFC_PARTISAN_MODELS.ak74m, { name: 'AKMS', refine: efcLoyaAkRefine }); EFC_LOYA_AK.model.mount = { ...EFC_LOYA_AK.model.mount, muzzle: [EFC_LOYA_AK.zen.x, EFC_LOYA_AK.zen.bore, EFC_LOYA_AK.model.mount.muzzle[2]] }; // its own sight fix entry, akms
defineGun('ak47engine', 'rifle', GUN_MODELS.ak47.build); // the engine AK, kept as the hold template (not a weapon)
delete WEAPON_ID_BY_NAME[WEAPONS.ak47.name];
WEAPONS.ak47.name = 'AKMS'; WEAPONS.ak47.mass = EFC_LOYA_AK.model.weight + 0.6; WEAPON_ID_BY_NAME.AKMS = 'ak47';
defineGun('ak47', 'rifle', efcLoyaAkBuild);
efcLoyaAkLoad();
