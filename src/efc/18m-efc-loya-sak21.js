/* The SAK-21 (Vincent, 23 Dec 2026: "ship this SAK21 model, remove the attachments on it and make it moddable"): a modern AK in 7.62x39 mm.
   Model: "Low-Poly SAK-21" by TastyTony, CC BY 4.0 (assets/models-credits.json), cut into one node per piece by
   tools/dev/loya/build-sak21.py: assets/guns/sak21.glb, already in gun metres (muzzle -z), one material per role. Its reflex sight and
   vertical grip are left out; every optic, grip, light and muzzle device of the workbench goes on its rails instead. The file has no iron
   sights, so a folding pair is built here, which goes away under an optic. Bolt and handle are one piece that runs back (76i).
   Until the file has loaded the engine's AK stands in. */
const EFC_SAK = {
  file: 'sak21', state: 'none', parts: null, mats: null, world: false,
  bore: 0.0465, tip: -0.5231, bare: -0.479, // bore height, end of the factory muzzle device, where another one goes on (m)
  barrel: { sak_short: 0.045, sak_long: -0.09 }, thin: [-0.4578, -0.3984], // how far the muzzle moves; the thin stretch of barrel that gives or takes it
  mag: [0, 0.018, -0.1], // where the magazine turns
  sight: { rear: [0, 129, 88], post: [0, 129, -345], eye: 190 }, // mm, as EFC_SIGHT_READ (18f): the line clears the cover's hinge
  rail: 0.1001, cuts: {},
};
/* Colour, roughness, metalness and wear of each role: the author's shades of tan, lifted to the light of this game */
const EFC_SAK_ROLES = {
  black: [[0.0135, 0.0138, 0.0145], 0.55, 0.3, 'steel'], mag: [[0.0125, 0.0127, 0.013], 0.66, 0.05, 'poly'],
  cover: [[0.078, 0.053, 0.03], 0.6, 0.12, 'paint'], metal: [[0.075, 0.044, 0.025], 0.52, 0.25, 'paint'],
  lower: [[0.107, 0.073, 0.035], 0.62, 0.08, 'paint'], grip: [[0.115, 0.074, 0.039], 0.72, 0.03, 'paint'],
  brass: [[0.62, 0.43, 0.17], 0.3, 0.9, 'smooth'], copper: [[0.55, 0.27, 0.15], 0.34, 0.9, 'smooth'],
};
const EFC_SAK_TAN = ['cover', 'metal', 'lower', 'grip']; // what a furniture paint covers
efcGunsParts([
  ['sak_short', 'handguard', 'SAK-21 short barrel', ['sak21'], EFC_GUNS_SHORT, 0.6, 2000, [2, 1]],
  ['sak_long', 'handguard', 'SAK-21 long barrel', ['sak21'], EFC_GUNS_LONG, 1, 2400, [3, 1]],
  ['sak_rubber', 'grip', 'SAK-21 rubber grip', ['sak21'], { hip: 0.9, ads: 0.96 }, 0.09, 700, [1, 1]],
  ['sak_cnc', 'grip', 'SAK-21 machined grip', ['sak21'], { hrec: 0.92, ads: 0.98 }, 0.12, 1000, [1, 1]],
  ['sak_prs', 'stock', 'SAK-21 marksman stock', ['sak21'], { vrec: 0.85, hrec: 0.88, adsAcc: 0.92, ads: 1.05, mob: 0.98 }, 0.8, 2800, [2, 1]],
  ['sak_none', 'stock', 'SAK-21 without a stock', ['sak21'], { ...ATT.nostock.mods }, 0.1, 300, [1, 1]],
  ['sak_20', 'mag', 'SAK-21 20-round magazine', ['sak21'], { reload: 0.88, ads: 0.95, mob: 1.01 }, 0.2, 450, [1, 1], { rounds: 20 }],
  ['sak_40', 'mag', 'SAK-21 40-round magazine', ['sak21'], { reload: 1.08, mob: 0.98 }, 0.36, 1500, [1, 2], { rounds: 40 }],
  ['sak_drum', 'mag', 'SAK-21 60-round drum', ['sak21'], { reload: 1.35, ads: 1.13, hip: 1.05, mob: 0.96 }, 1.2, 5600, [2, 2], { rounds: 60 }],
]);
for (const id of ['gun_comp', 'gun_brake', 'gun_prong']) if (!ATT[id].models.includes('sak21')) ATT[id].models.push('sak21'); // the stash item shares this list
EFC_LOYA_MOD_GUNS.push('sak21');
EFC_PAINT_GUNS.push('sak21'); // the tan takes the furniture paints (18gb)
EFC_PAINT_FACTORY.sak21 = 'Tan (factory)';
/* Rail sliders (18h), [back, forward] in mm */
EFC_RAILS.sak21 = { optic: (part) => (part === 'acog' ? [-30, 50] : [-50, 60]), under: () => [-20, 20], side: () => [-30, 20] };

/* ---------- The weapon: the AK's round and weight, a softer kick and a better aim, a little less at the far end ---------- */
(() => {
  const ak = WEAPONS.ak47;
  const def = { ...ak, id: 'sak21', key: 'sak21', model: 'sak21', name: 'SAK-21', unlock: undefined, mass: 3.4, rpm: 640, mag: 30, reserve: 120, dmg: [37, 26], range: [17, 46],
    spread: [ak.spread[0], ak.spread[1] * 0.92], recoil: { ...ak.recoil, v: ak.recoil.v * 0.92, h: ak.recoil.h * 0.92 }, adsTime: 0.24, att: [], camo: null,
    slots: [...WEAPONS.m4.slots, 'furniture'], noAtt: ['comp', 'brake', 'fmag', 'xmag', 'hstock', 'nostock', 'long', 'short', 'hp'],
    desc: 'Modern AK in 7.62×39 mm, tan from end to end, with rails on top and below and a skeleton stock. Every rail is free: fit it out on the workbench.' };
  def.base = def;
  WEAPONS.sak21 = def; WEAPON_ID_BY_NAME[def.name] = 'sak21';
})();

/* ---------- The gun ---------- */
function efcSakMats() {
  if (EFC_SAK.mats) return EFC_SAK.mats;
  const out = {};
  for (const [role, [c, roughness, metalness, wear]] of Object.entries(EFC_SAK_ROLES)) {
    const m = new THREE.MeshStandardMaterial({ roughness, metalness, envMapIntensity: 1 });
    m.color.setRGB(...c); out[role] = gunWear(m, wear);
  }
  return (EFC_SAK.mats = out);
}
/* The barrel at another length: its thin stretch gives or takes the difference */
function efcSakBarrel(geo, d) {
  const id = geo.uuid + d;
  return EFC_SAK.cuts[id] || (EFC_SAK.cuts[id] = efcGunsStretch(geo, EFC_SAK.thin[0], EFC_SAK.thin[1], d));
}
/* Folding irons on the two rails: an aperture behind, a post between two ears in front, both on low feet */
function efcSakIrons(c) {
  const { g, M, info } = c, S = EFC_SAK, y = S.sight.rear[1] / 1000, zr = S.sight.rear[2] / 1000, zf = S.sight.post[2] / 1000, r = S.rail;
  for (const z of [zr, zf]) { rb(g, M.dark, 0, r + 0.002, z, 0.027, 0.0075, 0.026, 0.0015); cy(g, M.metal, 0, r + 0.002, z + 0.006, 0.003, 0.031, 0, 0, Math.PI / 2); }
  const low = ironRing(c, zr, IRON.hole.rifle), w = ironW(c, zr, IRON.wing), ring = y - low;
  ironFoot(c, M.dark, zr, r + 0.004, low, 0.006);
  for (const s of [-1, 1]) prof(g, M.dark, [[zr - 0.008, r + 0.004, 0.001], [zr + 0.008, r + 0.004, 0.001], [zr + 0.005, y + ring * 0.4, 0.003], [zr - 0.005, y + ring * 0.4, 0.003]], w, s * (ring + 0.0035), 0.0004, 0.003);
  const post = ironW(c, zf, IRON.post), ear = ironW(c, zf, IRON.ear);
  rb(g, M.dark, 0, r + 0.0085, zf, 0.02, 0.007, 0.014, 0.0012);
  bx(g, M.sight, 0, (r + 0.01 + y) / 2, zf, post, y - r - 0.01, 0.003);
  for (const s of [-1, 1]) prof(g, M.dark, [[zf - 0.007, r + 0.004, 0.001], [zf + 0.007, r + 0.004, 0.001], [zf + 0.0045, y + 0.004, 0.002], [zf - 0.0045, y + 0.004, 0.002]], ear, s * 0.0092, 0.0004, 0.002);
}
function efcSakBuild(c) {
  const S = EFC_SAK;
  if (!S.parts) return GUN_MODELS.ak47engine.build(c);
  const { g, M, info, A, spec } = c, mats = efcSakMats(), paint = efcPaintOf(A), world = S.world, d = S.barrel[A.handguard] || 0;
  const mat = (role) => {
    const tan = EFC_SAK_TAN.includes(role);
    if (world) return tan ? (paint ? GM.woodB : spec.camo ? M.metal : GM.fde) : spec.camo && role === 'black' ? M.metal : GM.dark; // painted: efcPaintWorld (18gb)
    if (tan && paint) return efcPaintMat(paint, spec.camo ? M.metal : mats[role]);
    return spec.camo && (tan || role === 'black') ? M.metal : mats[role];
  };
  const add = (parent, name, at) => S.parts[name].filter((p) => !world || (p.role !== 'brass' && p.role !== 'copper')).map((p) => {
    const m = new THREE.Mesh(name === 'barrel' && d ? efcSakBarrel(p.geo, d) : p.geo, mat(p.role)); if (at) m.position.set(-at[0], -at[1], -at[2]);
    parent.add(m); return m;
  });
  const own = (info.efcOwnParts = {}), piece = (slot, build) => { const n = g.children.length; build(); own[slot] = g.children.slice(n); }; // the bench camera finds a slot's pieces here (18h)
  add(g, 'body'); add(g, 'trigger');
  const bolt = (info.efcCharge = new THREE.Group()); add(bolt, 'bolt'); g.add(bolt);
  piece('handguard', () => { add(g, 'handguard'); add(g, 'barrel'); });
  if (!A.muzzle) piece('muzzle', () => { for (const m of add(g, 'muzzle')) m.position.z = d; });
  piece('grip', () => { if (A.grip) efcGunsGrip(g, M, A.grip === 'sak_cnc' ? 'cnc' : 'rubber', 0.052, 0.006, 0.079, -0.104, 0.042); else add(g, 'grip'); });
  piece('stock', () => {
    if (!A.stock) add(g, 'stock');
    else if (A.stock === 'sak_none') rb(g, M.dark, 0, 0.0325, 0.1195, 0.026, 0.034, 0.006, 0.002); // the plate that closes the receiver
    else { cz(g, M.metal, 0, 0.0325, 0.17, 0.0145, 0.12); rb(g, M.dark, 0, 0.0325, 0.121, 0.032, 0.04, 0.01, 0.003); efcGunsPrsStock(g, M, M.poly, 0.15, 0.335, 0.0325, 0.122); }
  });

  info.magHome.set(...S.mag); info.magGrip = new V3(0, -0.075, -0.03);
  const n = { sak_20: [4, 0.118, 0.36], sak_40: [10, 0.225, 0.78] }[A.mag];
  info.buildMag = A.mag === 'sak_drum' ? (p) => efcGunsDrum(p, M, 0.056, 0.064, -0.074, [0.0265, 0.066]) : n ? (p) => curvedMag(p, M, n[0], n[1], 0.0265, 0.066, n[2], M.poly) : (p) => { add(p, 'mag', S.mag); };

  // hands, muzzle, mounts
  info.gripR.set(0, -0.045, 0.066); info.gripL.set(0, 0.014, -0.285);
  info.gripDef = {
    R: [{ c: [0, -0.055, 0.066], h: [0.0148, 0.052, 0.022], r: 0.009, rx: -0.2 }, { c: [0, 0.02, 0.02], h: [0.019, 0.02, 0.07], r: 0.003 }],
    L: [{ c: [0, 0.057, -0.275], h: [0.0193, 0.043, 0.088], r: 0.007 }],
  };
  info.muzzle.position.set(0, S.bore, (A.muzzle ? S.bare : S.tip) + d - 0.004);
  info.eject.position.set(0.021, 0.066, -0.09);
  info.butt = [0, 0.0, A.stock === 'sak_none' ? 0.125 : A.stock ? 0.343 : 0.357];
  info.mount.muzzle = { x: 0, y: S.bore, z: S.bare + d, r: 0.0098 };
  info.mount.optic = { y: 0.0985, z: -0.025, len: 0.13, D: 0.22 };
  info.mount.under = { y: 0.0145, z: -0.312, len: 0.09 };
  info.mount.side = { x: -0.0272, y: 0.0465, z: -0.315 };
  if (A.side) rail(g, M, -0.0205, 0.0465, efcGunsRailZ(c, 'side', -0.315), 0.06, true);
  const eye = efcSightSolve(S.sight);
  info.sightX = 0; info.sightY = eye.y; info.adsZ = eye.z;
  if (!A.optic) { info.efcIron = { native: true, own: true, y: eye.y }; efcSakIrons(c); }
  efcPartisanViewGrip(info, 'ak47');
}
function efcSakLoad() {
  const S = EFC_SAK, url = efcGlbGunUrls()[S.file];
  if (S.state !== 'none' || !url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    try {
      S.parts = efcGunFileBake(g); S.state = 'ready';
      EFC_SIGHT_CAL.sak21 = efcSightSolve(S.sight); // the sight line (18f): our own irons
      efcGlbGunReady('sak21');
    } catch (e) { S.state = 'failed'; S.parts = null; console.error('[efc] sak21: could not bake the gun', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] sak21: ' + (e && e.message)); });
}
/* World models (soldiers, pickups, thumbnails) take the engine's plain colours: the tan as tan */
const efcSakWorldGeoBase = worldGunGeometry;
worldGunGeometry = function (key) { // eslint-disable-line no-func-assign
  if (WORLD_GUN_GEO[key] || gunSpec(key).model !== 'sak21') return efcSakWorldGeoBase(key);
  EFC_SAK.world = true;
  try { return efcSakWorldGeoBase(key); } finally { EFC_SAK.world = false; }
};
defineGun('sak21', 'rifle', efcSakBuild);
efcSakLoad();
