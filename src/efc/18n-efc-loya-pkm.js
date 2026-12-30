/* The PKM (Vincent, 23 Dec 2026: "The whole list" of missing models, "ship them"): the belt-fed machine gun in 7.62x54R that the band's gunner,
   the island's stash and the armoured column always spoke of and the game never had. Built from our own drawing, no outside mesh
   (tools/dev/loya/build-pkm.py): assets/guns/pkm.glb, in gun metres (muzzle -z), one node per moving piece, one material per role.
   It stays scarce, as on the island: only the armoured column carries it (97j) and an ally of a PKM class fires it (98); no crate, no
   Warden and no trader has one. A box of a hundred rounds, automatic fire only, on its bipod when you crouch and stand still (45).
   The feed cover, the belt and the reload are in 76l. Until the file has loaded the engine's AK stands in. */
const EFC_PKM = {
  file: 'pkm', state: 'none', parts: null, pivots: {}, mats: null, world: false,
  bore: 0.058, tip: -0.7903, pitch: 0.0116, // bore height, end of the flash hider, distance between two rounds of the belt (m)
  mag: [0.008, -0.004, -0.157], // where the belt box hangs
  sight: { rear: [0, 115.6, -54], post: [0, 115.6, -716], eye: 195 }, // mm, as EFC_SIGHT_READ (18f): notch shoulders, front post tip
};
/* Colour, roughness, metalness and wear of each role, before the light of this game doubles them (vertex colours: 18k) */
const EFC_PKM_ROLES = {
  body: [[0.021, 0.0235, 0.027], 0.5, 0.5, 'steel'], steel: [[0.03, 0.033, 0.037], 0.42, 0.6, 'steel'], bright: [[0.13, 0.135, 0.14], 0.32, 0.8, 'smooth'],
  black: [[0.008, 0.008, 0.009], 0.72, 0.1, 'poly'], wood: [[0.074, 0.024, 0.0075], 0.55, 0.02, 'paint'], box: [[0.052, 0.052, 0.021], 0.66, 0.08, 'paint'],
  boxdark: [[0.032, 0.031, 0.013], 0.7, 0.08, 'paint'], brass: [[0.4, 0.27, 0.1], 0.32, 0.85, 'smooth'], copper: [[0.38, 0.17, 0.09], 0.36, 0.85, 'smooth'],
};
EFC_SIGHT_READ.pkm = EFC_PKM.sight;

/* ---------- The weapon: a rifle round's punch and reach, a hundred of them, and all the weight that comes with it ---------- */
(() => {
  const rpk = WEAPONS.rpk;
  const def = { ...rpk, id: 'pkm', key: 'pkm', model: 'pkm', name: 'PKM', type: 'Machine gun', unlock: undefined, sound: 'battle', mass: 7.5, lootW: 0, rpm: 650, mag: 100, reserve: 200,
    dmg: [47, 38], range: [28, 72], reload: 5.2, reloadEmpty: 6.2, spread: [0.05, 0.0013], moveSpread: 0.05, recoil: { v: 0.0138, h: 0.0072, kick: 0.036, rot: 0.05 },
    adsTime: 0.36, adsFov: 0.72, move: 0.84, bipod: true, ai: { ideal: 28, aggr: 0.35 }, stats: { dmg: 0.9, acc: 0.6, rng: 0.85, rof: 0.65, mob: 0.35 },
    feel: { ...rpk.feel, kick: 1.6, rot: 1.25, flash: 1.5, smoke: 0.35 }, att: [], camo: null, slots: [],
    desc: 'Belt-fed machine gun in 7.62×54 mmR with a box of 100 rounds. Heavy, slow to raise and slow to load. Crouch and stand still, and its bipod steadies it.' };
  def.base = def;
  WEAPONS.pkm = def; WEAPON_ID_BY_NAME[def.name] = 'pkm';
})();

/* ---------- The gun ---------- */
function efcPkmMats() {
  if (EFC_PKM.mats) return EFC_PKM.mats;
  const out = {};
  for (const [role, [c, roughness, metalness, wear]] of Object.entries(EFC_PKM_ROLES)) {
    const m = new THREE.MeshStandardMaterial({ roughness, metalness, envMapIntensity: 1, vertexColors: true });
    m.color.setRGB(...c); gunWear(m, wear); m.color.multiplyScalar(2);
    out[role] = m;
  }
  return (EFC_PKM.mats = out);
}
function efcPkmBuild(c) {
  const S = EFC_PKM;
  if (!S.parts) return GUN_MODELS.ak47engine.build(c);
  const { g, info } = c, world = S.world, mats = efcPkmMats();
  const plain = { wood: GM.wood, box: GM.drab, boxdark: GM.drab, brass: GM.brass, copper: GM.brass };
  const add = (parent, name, at) => S.parts[name].map((p) => {
    const m = new THREE.Mesh(p.geo, world ? plain[p.role] || GM.dark : mats[p.role]); if (at) m.position.set(-at[0], -at[1], -at[2]);
    parent.add(m); return m;
  });
  for (const name of ['receiver', 'barrel', 'handle', 'bipod', 'stock', 'grip']) add(g, name);
  const move = (info.efcPkm = {});
  for (const name of ['cover', 'trigger']) { const p = S.pivots[name], o = (move[name] = new THREE.Group()); add(o, name, p); o.position.set(...p); g.add(o); }
  const bolt = (info.efcCharge = new THREE.Group()); add(bolt, 'bolt'); g.add(bolt);
  // the belt hangs from the box: a group of its own, so that it can run up with every shot (76l)
  const belt = (move.belt = new THREE.Group()); add(belt, 'belt', S.mag); belt.position.set(...S.mag); g.add(belt);
  info.magHome.set(...S.mag); info.magGrip = new V3(-0.022, -0.088, 0.012);
  info.buildMag = (parent) => { add(parent, 'mag', S.mag); };

  // hands: the right on the wooden grip, the left under the folded bipod legs
  info.gripR.set(0, -0.05, 0.068); info.gripL.set(0, -0.012, -0.315);
  info.gripDef = {
    R: [{ c: [0, -0.052, 0.06], h: [0.0155, 0.05, 0.024], r: 0.009, rx: -0.3 }, { c: [0, 0.024, 0.02], h: [0.023, 0.024, 0.075], r: 0.003 }],
    L: [{ c: [0, -0.0085, -0.32], h: [0.026, 0.0095, 0.09], r: 0.006 }],
  };
  info.trigDef = { at: [0.004, -0.0215, -0.0085], xTip: -0.004, guard: [{ c: [0, -0.0425, -0.0195], h: [0.0065, 0.003, 0.034], r: 0.002 }] };
  info.muzzle.position.set(0, S.bore, S.tip - 0.004);
  info.eject.position.set(-0.026, 0.03, -0.09); info.efcCase = [-1.8, 0.9, 0.4]; // to the left: the PKM is fed from the right
  info.butt = [0, 0.0, 0.401];
  const eye = efcSightSolve(S.sight);
  info.sightX = 0; info.sightY = eye.y; info.adsZ = eye.z; info.efcIron = { native: true, own: true, y: S.sight.rear[1] / 1000 };
  efcPartisanViewGrip(info, 'ak47');
}
function efcPkmLoad() {
  const S = EFC_PKM, url = efcGlbGunUrls()[S.file];
  if (S.state !== 'none' || !url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (g) => {
    try {
      S.parts = efcGunFileBake(g, S.pivots); S.state = 'ready';
      EFC_SIGHT_CAL.pkm = efcSightSolve(S.sight);
      efcGlbGunReady('pkm');
    } catch (e) { S.state = 'failed'; S.parts = null; console.error('[efc] pkm: could not bake the gun', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] pkm: ' + (e && e.message)); });
}
/* World models (soldiers, pickups, thumbnails) take the engine's plain colours */
const efcPkmWorldGeoBase = worldGunGeometry;
worldGunGeometry = function (key) { // eslint-disable-line no-func-assign
  if (WORLD_GUN_GEO[key] || gunSpec(key).model !== 'pkm') return efcPkmWorldGeoBase(key);
  EFC_PKM.world = true;
  try { return efcPkmWorldGeoBase(key); } finally { EFC_PKM.world = false; }
};
defineGun('pkm', 'rifle', efcPkmBuild);
efcPkmLoad();
