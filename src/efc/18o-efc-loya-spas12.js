/* The SPAS-12's own model (Vincent, 23 Dec 2026: "The whole list" of missing models): it wore the Remington 870's until now. Built in code
   (tools/dev/loya/build-spas12.py) with proportions read off photographs of the real gun: assets/guns/spas12.glb, in gun metres (muzzle -z),
   one node per moving piece, one material per role. The stock is folded out, as it is on the shoulder. The weapon itself, its numbers and
   its slots stay in 18b; its reload is the engine's for tube-fed shotguns. The bolt follows the forend back. A sight on the rail takes
   the rear sight's place. Until the file has loaded the Remington stands in. */
const EFC_SPAS = {
  file: 'spas12', state: 'none', parts: null, pivots: {}, mats: null, camo: {}, world: false,
  bore: 0.041, tip: -0.7024, tube: 0.0112, // bore height, muzzle, height of the magazine tube (m)
  sight: { rear: [0, 71.6, -208], post: [0, 71.6, -644], eye: 310 }, // mm, as EFC_SIGHT_READ (18f): the middle of the notch, the front blade's tip
};
/* Colour, roughness, metalness and wear of each role, before the light of this game doubles them (vertex colours: 18k) */
const EFC_SPAS_ROLES = {
  body: [[0.0195, 0.0205, 0.0235], 0.42, 0.5, 'steel'], shield: [[0.05, 0.0455, 0.038], 0.6, 0.35, 'steel'], poly: [[0.0165, 0.017, 0.0185], 0.68, 0.05, 'poly'],
  steel: [[0.031, 0.032, 0.034], 0.42, 0.6, 'steel'], bright: [[0.16, 0.163, 0.17], 0.3, 0.8, 'smooth'], black: [[0.007, 0.007, 0.008], 0.75, 0.1, 'poly'],
};
const EFC_SPAS_CAMO = ['body', 'shield', 'poly'];
EFC_SIGHT_READ.spas12 = EFC_SPAS.sight;

function efcSpasMat(role, camo) {
  const S = EFC_SPAS, worldMat = { shield: GM.taupe, bright: GM.steel }[role] || GM.dark;
  if (camo && EFC_SPAS_CAMO.includes(role)) {
    if (S.world) return camoMaterials(camo).metal;
    return (S.camo[camo] = S.camo[camo] || efcStg44Camo(camo));
  }
  if (S.world) return worldMat;
  if (!S.mats) {
    S.mats = {};
    for (const [name, [c, roughness, metalness, wear]] of Object.entries(EFC_SPAS_ROLES)) {
      const m = new THREE.MeshStandardMaterial({ roughness, metalness, envMapIntensity: 1, vertexColors: true });
      m.color.setRGB(...c); gunWear(m, wear); m.color.multiplyScalar(2); S.mats[name] = m;
    }
  }
  return S.mats[role];
}
function efcSpasBuild(c) {
  const S = EFC_SPAS;
  if (!S.parts) return GUN_MODELS.rem870.build(c);
  const { g, M, info, A, spec } = c;
  const add = (parent, name, at) => { for (const p of S.parts[name]) { const m = new THREE.Mesh(p.geo, efcSpasMat(p.role, spec.camo)); if (at) m.position.set(-at[0], -at[1], -at[2]); parent.add(m); } };
  for (const name of ['receiver', 'shield', 'barrel', 'stock']) add(g, name);
  if (!c.optic) { add(g, 'irons'); add(g, 'post'); } else rail(g, M, 0, 0.0602, -0.09, 0.13);
  const pump = new THREE.Group(); add(pump, 'pump'); g.add(pump); info.pump = pump;
  const bolt = new THREE.Group(); add(bolt, 'bolt'); g.add(bolt);
  const trigger = new THREE.Group(), p = S.pivots.trigger; add(trigger, 'trigger', p); trigger.position.set(...p); g.add(trigger);
  info.efcSpas = { bolt, trigger };
  if (A.mag === 'xmag') cz(g, M.metal, 0, S.tube, S.tip - 0.018, 0.0119, 0.05); // the longer tube

  // the shell that the left hand brings to the port under the receiver
  info.magHome.set(0, -0.004, -0.129);
  info.buildMag = (parent) => { part(parent, G_CYL, SHELL_RED, 0, -0.012, 0, 0.011, 0.05, 0.011); part(parent, G_CYL, M.brass, 0, -0.045, 0, 0.0115, 0.02, 0.0115); };
  info.magGrip = new V3(0, -0.03, 0);
  info.tubeFed = true; info.mag.visible = false;

  info.gripR.set(0, -0.05, 0.062); info.gripL.set(0, 0.009, -0.33);
  info.gripDef = {
    R: [{ c: [0, -0.062, 0.055], h: [0.0158, 0.046, 0.025], r: 0.009, rx: -0.32 }, { c: [0, 0.02, -0.02], h: [0.0175, 0.022, 0.07], r: 0.004 }],
    L: [{ c: [0, 0.012, -0.355], h: [0.027, 0.03, 0.08], r: 0.01 }],
  };
  info.trigDef = { at: [0.004, -0.0215, -0.0125], xTip: -0.004, guard: [{ c: [0, -0.0395, -0.027], h: [0.0075, 0.002, 0.022], r: 0.002 }] };
  info.mount.optic = { y: 0.0642, z: -0.09, len: 0.13, D: 0.2 };
  info.mount.muzzle = { x: 0, y: S.bore, z: S.tip, r: 0.0109 };
  info.mount.side = { x: -0.0136, y: S.tube, z: -0.62 };
  info.muzzle.position.set(0, S.bore, S.tip - 0.006); info.eject.position.set(0.022, 0.043, -0.123);
  info.butt = [0, -0.045, 0.339];
  const eye = efcSightSolve(S.sight);
  info.sightX = 0; info.sightY = eye.y; info.adsZ = c.optic ? 0.125 : eye.z; if (!c.optic) info.efcIron = { native: true, own: true, y: S.sight.rear[1] / 1000 };
  efcPartisanViewGrip(info, 'ak47');
}
function efcSpasLoad() {
  const S = EFC_SPAS, url = efcGlbGunUrls()[S.file];
  if (S.state !== 'none' || !url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    try {
      S.parts = efcGunFileBake(g, S.pivots); S.state = 'ready';
      EFC_SIGHT_CAL.spas12 = efcSightSolve(S.sight);
      efcGlbGunReady('spas12');
    } catch (e) { S.state = 'failed'; S.parts = null; console.error('[efc] spas12: could not bake the gun', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] spas12: ' + (e && e.message)); });
}
/* World models (soldiers, pickups, thumbnails) take the engine's plain colours */
const efcSpasWorldGeoBase = worldGunGeometry;
worldGunGeometry = function (key) { // eslint-disable-line no-func-assign
  if (WORLD_GUN_GEO[key] || gunSpec(key).model !== 'spas12') return efcSpasWorldGeoBase(key);
  EFC_SPAS.world = true;
  try { return efcSpasWorldGeoBase(key); } finally { EFC_SPAS.world = false; }
};
/* The bolt goes back with the forend, the trigger with the finger */
const efcSpasUpdateBase = updateViewmodel;
updateViewmodel = function (dt, S) { // eslint-disable-line no-func-assign
  const out = efcSpasUpdateBase(dt, S), m = VM.cur, P = m && m.efcSpas; if (!P) return out;
  P.bolt.position.z = m.pump.position.z; P.trigger.rotation.x = -0.28 * clamp(VM.trig, 0, 1);
  return out;
};
defineGun('spas12', 'shotgun', efcSpasBuild);
efcSpasLoad();
