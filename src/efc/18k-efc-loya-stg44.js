/* The modern StG 44 (Vincent, 22 Dec 2026: "build the modern STG44 from the concept art again but at an exceptional indie low poly quality
   level, with proper animations"). It takes the place of the box-built one of 5 Dec (72-efc-stg44-native.js, removed).
   Model: assets/guns/stg44.glb, drawn in code from Vincent's own concept sheets by tools/dev/loya/build-stg44.py (no outside mesh). One node
   per piece, already in gun metres (muzzle -z), one flat material per role, light worn edges and shadowed corners in the vertex colours.
   Black sheet: the factory gun. Green sheet: the skeleton stock, the finger-groove grip, the taped polymer magazine and the olive
   furniture, all workbench parts here. Bolt, trigger, selector and magazine catch are pieces of their own, moved by 76k.
   Until the file has loaded the engine's AK stands in. */
const EFC_STG44 = {
  file: 'stg44', state: 'none', parts: null, pivots: {}, mats: null, camo: {}, world: false,
  short: 0.0885, // how far the short barrel brings the front sight and the muzzle back (m)
  bore: 0.047, muzzle: -0.59, butt: { factory: 0.349, skeleton: 0.37 },
  mag: [0, -0.0006, -0.0995], // where the magazine nodes have their origin
  sight: { rear: [0, 112.5, -92], post: [0, 112.25, -564], eye: 195 }, // mm, as EFC_SIGHT_READ (18f): notch shoulders, front post tip
  round: { at: [0.0064, 0.0586, -0.131], r: 0.0052 }, // the next round, inside the bolt until it opens
};
/* Colour, roughness, metalness and wear of each role. The colours are those of the flats: the file's vertex colours are 0.5 there and up
   to 1 on the chamfers, so the materials carry twice the value */
const EFC_STG44_ROLES = {
  body: [[0.0235, 0.0245, 0.027], 0.48, 0.4, 'steel'], shell: [[0.028, 0.0292, 0.032], 0.55, 0.32, 'steel'], poly: [[0.0205, 0.0212, 0.023], 0.62, 0.05, 'poly'],
  steel: [[0.043, 0.0445, 0.048], 0.4, 0.6, 'steel'], bright: [[0.33, 0.33, 0.335], 0.32, 0.8, 'smooth'], mag: [[0.0255, 0.0275, 0.034], 0.48, 0.42, 'steel'],
  black: [[0.011, 0.011, 0.012], 0.72, 0.08, 'poly'], brass: [[0.62, 0.43, 0.17], 0.3, 0.9, 'smooth'], copper: [[0.55, 0.27, 0.15], 0.34, 0.9, 'smooth'], red: [[0.22, 0.012, 0.01], 0.62, 0, 'paint'],
  olive: [[0.041, 0.054, 0.029], 0.64, 0.05, 'paint'], // the green sheet's housing, handguard, grip and stock
};
const EFC_STG44_CAMO = ['body', 'shell', 'poly', 'mag'], EFC_STG44_OLIVE = ['shell', 'poly'];

efcGunsParts([
  ['stg_short', 'handguard', 'StG 44 short barrel', ['stg44'], EFC_GUNS_SHORT, 0.7, 1900, [2, 1]],
  ['stg_groove', 'grip', 'StG 44 finger-groove grip', ['stg44'], { hip: 0.9, ads: 0.96 }, 0.1, 800, [1, 1]],
  ['stg_skel', 'stock', 'StG 44 skeleton stock', ['stg44'], { vrec: 0.88, hrec: 0.9, ads: 0.95 }, 0.45, 2300, [2, 1]],
  ['stg_poly', 'mag', 'StG 44 polymer 30-round magazine', ['stg44'], { reload: 0.94 }, 0.24, 900, [1, 2], { rounds: 30 }],
  ['stg_olive', 'furniture', 'StG 44 olive furniture', ['stg44'], {}, 0.05, 300, [1, 1]],
]);
for (const id of ['gun_comp', 'gun_brake', 'gun_prong']) if (!ATT[id].models.includes('stg44')) ATT[id].models.push('stg44'); // the stash item shares this list
EFC_LOYA_MOD_GUNS.push('stg44');
WEAPONS.stg44.slots = [...WEAPONS.m4.slots, 'furniture'];
/* Rail sliders (18h), [back, forward] in mm: the top rail runs from the rear sight's seat to the gas block, the lower one is 65 mm long */
EFC_RAILS.stg44 = { optic: (part) => (part === 'acog' ? [-10, 90] : [-10, 120]), under: () => [-20, 20], side: () => [-20, 20] };

/* ---------- Materials ---------- */
function efcStg44Mats() {
  if (EFC_STG44.mats) return EFC_STG44.mats;
  const out = {};
  for (const [role, [c, roughness, metalness, wear]] of Object.entries(EFC_STG44_ROLES)) {
    const m = new THREE.MeshStandardMaterial({ roughness, metalness, envMapIntensity: 1, vertexColors: true });
    m.color.setRGB(...c); gunWear(m, wear); m.color.multiplyScalar(2);
    out[role] = m;
  }
  return (EFC_STG44.mats = out);
}
/* Camouflage keeps the light edges and the shadowed corners */
function efcStg44Camo(id) {
  if (!EFC_STG44.camo[id]) {
    const C = CAMOS[id], m = new THREE.MeshStandardMaterial({ roughness: C.rough ?? 0.6, metalness: C.metal ?? 0.15, vertexColors: true });
    m.userData.camo = camoMaterials(id).metal.userData.camo || id; m.color.setRGB(1.9, 1.9, 1.9);
    EFC_STG44.camo[id] = camoPatch(gunWear(m, 'camo'), id);
  }
  return EFC_STG44.camo[id];
}
/* A world model is sorted into the engine's flat colour families by material (06-weapons.js) */
function efcStg44WorldMat(role) { return role === 'olive' ? GM.drab : role === 'bright' ? GM.steel : role === 'red' ? GM.woodR : GM.dark; }

/* ---------- The file ---------- */
/* Per node: [{ role, geo }], in gun metres. The file stores whole numbers (16-bit places, 8-bit normals and colours): read out here */
function efcStg44Bake(gltf) {
  const parts = {}, root = gltf.scene, v = new V3(), nm = new THREE.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    let node = o; while (node.parent && node.parent !== root) node = node.parent;
    const src = o.geometry, P = src.attributes.position, N = src.attributes.normal, C = src.attributes.color, n = P.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    nm.getNormalMatrix(o.matrixWorld);
    const k = C.array instanceof Uint8Array ? 1 / 255 : 1, raw = C.array, step = raw.length / n;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(pos, i * 3);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, i * 3);
      for (let j = 0; j < 3; j++) col[i * 3 + j] = raw[i * step + j] * k;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(src.index ? new THREE.BufferAttribute(src.index.array, 1) : [...Array(n).keys()]);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    geo.userData.efcExtLow = efcPartisanLowGeometry; // the far level of a world gun
    (parts[node.name] = parts[node.name] || []).push({ role: o.material.name, geo });
    if (node.userData.pivot) EFC_STG44.pivots[node.name] = node.userData.pivot;
  });
  return parts;
}

/* ---------- The gun ---------- */
function efcStg44Build(c) {
  if (!EFC_STG44.parts) return GUN_MODELS.ak47engine.build(c);
  const { g, info, A, spec } = c, S = EFC_STG44, mats = efcStg44Mats(), olive = A.furniture === 'stg_olive', world = S.world;
  const mat = (role) => {
    if (spec.camo && EFC_STG44_CAMO.includes(role)) return world ? camoMaterials(spec.camo).metal : efcStg44Camo(spec.camo);
    const r = olive && EFC_STG44_OLIVE.includes(role) ? 'olive' : role;
    return world ? efcStg44WorldMat(r) : mats[r];
  };
  const add = (parent, ...names) => {
    const out = [];
    for (const name of names) for (const p of S.parts[name]) {
      if (world && (p.role === 'brass' || p.role === 'copper')) continue;
      const m = new THREE.Mesh(p.geo, mat(p.role)); parent.add(m); out.push(m);
    }
    return out;
  };
  const short = A.handguard === 'stg_short', dz = short ? S.short : 0, tail = short ? '-short' : '';
  const made = {
    handguard: add(g, 'handguard' + tail, 'barrel' + tail, 'frontsight' + tail),
    grip: add(g, A.grip === 'stg_groove' ? 'grip-groove' : 'grip'),
    stock: add(g, A.stock === 'stg_skel' ? 'stock-skel' : 'stock'),
  };
  info.efcOwnParts = made; // the bench camera finds the pieces of a slot here (18h)
  add(g, 'receiver', 'gas');
  if (!A.optic) add(g, 'rearsight');
  // moving pieces, each a group of its own turning about its pin
  const move = {};
  for (const name of ['charge', 'trigger', 'selector', 'catch']) {
    const o = (move[name] = new THREE.Group()), p = S.pivots[name] || [0, 0, 0];
    for (const m of add(o, name)) m.position.set(-p[0], -p[1], -p[2]);
    o.position.set(...p); g.add(o);
  }
  info.efcCharge = move.charge; info.efcStg = move;
  if (!world) { // the round waiting behind the bolt, seen when the bolt comes back
    const R = S.round, M = mats, o = (move.round = new THREE.Group()), cyl = (r0, r1, l, z, m) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, 10), m); q.rotation.x = -Math.PI / 2; q.position.z = z; q.userData.dyn = true; o.add(q); };
    const gold = efcGlbGunMats().brass;
    cyl(R.r, R.r, 0.028, 0.006, gold); cyl(0.0042, R.r, 0.005, -0.0105, gold); cyl(0.0014, 0.004, 0.012, -0.019, M.copper.userData.plain || (M.copper.userData.plain = new THREE.MeshStandardMaterial({ color: 0x9c5636, roughness: 0.35, metalness: 0.9 })));
    o.position.set(...R.at); o.visible = false; g.add(o);
  }

  // magazine: the factory 25, the polymer 30, or the long steel 40
  info.magHome.set(...S.mag);
  info.buildMag = (parent) => { for (const m of add(parent, A.mag === 'stg_poly' ? 'mag-poly' : A.mag === 'stg40' ? 'mag-40' : 'mag')) m.position.set(-S.mag[0], -S.mag[1], -S.mag[2]); };
  info.magGrip = new V3(0, -0.082, -0.01);

  info.gripR.set(0, -0.043, 0.055); info.gripL.set(0, 0.0195, -0.318 + dz * 0.35);
  info.muzzle.position.set(0, S.bore, S.muzzle + dz - 0.006);
  info.eject.position.set(0.02, 0.0586, -0.105);
  info.butt = [0, 0.0, A.stock === 'stg_skel' ? S.butt.skeleton : S.butt.factory];
  info.mount.optic = { y: 0.0995, z: -0.098, len: 0.16, D: 0.24 };
  info.mount.under = { y: 0.0155, z: -0.2415, len: 0.066 };
  info.mount.side = { x: -0.0258, y: 0.041, z: -0.241 };
  info.mount.muzzle = { x: 0, y: S.bore, z: S.muzzle + dz + 0.002, r: 0.0085 };
  const eye = efcSightSolveStg44();
  info.sightX = 0; info.sightY = eye.y; info.adsZ = eye.z; info.efcIron = { native: true, own: true, y: S.sight.rear[1] / 1000 };
  // what the fingers close on: the raked grip under the housing; the flat-sided octagon of the handguard
  info.gripDef = {
    R: [{ c: [0, -0.056, 0.0605], h: [A.grip ? 0.015 : 0.0144, 0.046, 0.0185], r: 0.009, rx: -0.44 }, { c: [0, 0.022, 0.02], h: [0.0152, 0.022, 0.07], r: 0.003 }],
    L: [{ c: [0, 0.0415, -0.33 + dz * 0.5], h: [0.0216, 0.0222, 0.1 - dz * 0.5], r: 0.011 }],
  };
  info.trigDef = { at: [0.004, -0.0215, -0.0185], xTip: -0.004, guard: [{ c: [0, -0.0445, -0.012], h: [0.008, 0.0035, 0.034], r: 0.002 }, { c: [0, -0.012, -0.056], h: [0.0112, 0.02, 0.013], r: 0.003 }] };
  efcPartisanViewGrip(info, 'ak47');
}
function efcSightSolveStg44() { const S = EFC_STG44.sight; return { y: S.rear[1] / 1000, z: (S.rear[2] + S.eye) / 1000 }; }
function efcStg44Load() {
  const S = EFC_STG44, url = efcGlbGunUrls()[S.file];
  if (S.state !== 'none' || !url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    try {
      S.parts = efcStg44Bake(g); S.state = 'ready';
      EFC_SIGHT_CAL.stg44 = efcSightSolve(S.sight); // the measured sight line (18f), from the drawing itself
      efcGlbGunReady('stg44');
    } catch (e) { S.state = 'failed'; S.parts = null; console.error('[efc] stg44: could not bake the gun', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] stg44: ' + (e && e.message)); });
}
/* World models (soldiers, pickups, thumbnails) take the engine's plain colours */
const efcStg44WorldGeoBase = worldGunGeometry;
worldGunGeometry = function (key) { // eslint-disable-line no-func-assign
  if (WORLD_GUN_GEO[key] || gunSpec(key).model !== 'stg44') return efcStg44WorldGeoBase(key);
  EFC_STG44.world = true;
  try { return efcStg44WorldGeoBase(key); } finally { EFC_STG44.world = false; }
};
/* The front sight stands back with the short barrel */
const efcStg44PostShiftBase = efcGunsPostShift;
efcGunsPostShift = function (s) { return s.A.handguard === 'stg_short' ? EFC_STG44.short : efcStg44PostShiftBase(s); }; // eslint-disable-line no-func-assign

defineGun('stg44', 'rifle', efcStg44Build);
efcStg44Load();
// the hideout workbench's iframe bench page, for guns the 3D bench does not know (50-efc-ui-workbench.js)
EFC_EXT.benchPreview = 'showcase/workbench/stg44/raid-preview.html';
