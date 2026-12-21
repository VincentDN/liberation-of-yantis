/* LoYa S50 part 3: no freeze when a gun is held for the first time. A gun the player had never held built its first-person model
   (vmGunModel, 5 to 20 ms), measured its support hand (lHandFrame, 10 to 80 ms) and compiled its materials in the frame it was picked up.
   All of it now happens on the loading screen, for every gun this raid can hand over: the Wardens' guns, the loot containers' and the
   sidearms given out by the special Wardens. The containers are rolled from a seed drawn here, which the raid then uses ('loot:seed',
   30-efc-world.js), so only the guns really lying on the map are built. What changes after loading (a second raid on the same map draws new
   guns) is caught up inside startMatch, while the picture still stands. Engine caches keep the results: VM.models, L_FRAMES.
   The operator beside the loot and bag panels is drawn once there too: building him and compiling his materials froze the first panel
   opened in a raid for 200 to 300 ms. */
const EFC_GUNWARM = { seed: null, last: null };

/* Engine weapon definitions this raid can put in the player's hands, each once. containers: efcWorldRollList(seed).list, or the live ones */
function efcGunWarmDefs(containers, lootOnly) {
  const out = new Map(), add = (d) => { if (d && d.key && !out.has(d.key)) out.set(d.key, d); };
  if (!lootOnly) {
    for (const e of entities) if (!e.isPlayer && !e.isRemote) add(e.weapon);
    for (const k of ['m9', 'revolver', EFC.cfg.mkWeapon]) add(WEAPONS[k]); // Scavengers, Shield Warden, Marksman: armed after loading
  }
  for (const c of containers || []) for (const en of (c.grid && c.grid.entries) || []) {
    const it = en.item || en, d = it && efcCall('item:def', it.id); if (!d || d.kind !== 'weapon') continue;
    add((it.mods && efcCall('weaponmods:definition', it)) || WEAPONS[d.weapon.wkey]);
  }
  return [...out.values()];
}
/* One gun, ready to hold; false when it already was */
function efcGunWarmOne(def) {
  const had = VM.models[def.key];
  gunPrebuild(def); const m = VM.models[def.key];
  if (typeof efcSightCalApply === 'function') efcSightCalApply(m, def.key);
  if (m.kind !== 'pistol') lHandFrame(m);
  gripShapes(m);
  return !had;
}
/* Compiles the materials of these guns as they are drawn in the hand: hung in the first-person scene for the engine's own gpuCompileScene */
async function efcGunWarmCompile(defs) {
  const tmp = new THREE.Group(), home = [];
  for (const d of defs) { const g = VM.models[d.key].group; if (g.parent) continue; tmp.add(g); home.push(g); }
  vmScene.add(tmp);
  try { await gpuCompileScene(vmScene, vmCamera); } finally { for (const g of home) tmp.remove(g); vmScene.remove(tmp); }
}
/* Draws the panels' operator off screen with each of these guns (55-efc-operator.js draws him with the gun in hand, or the class gun) */
function efcGunWarmOperator(defs) {
  if (typeof efcLoyaOpDrawWaist !== 'function') return;
  const cv = document.createElement('canvas'); cv.width = 300; cv.height = 400;
  const skin = typeof efcLoyaActiveSkin === 'function' ? efcLoyaActiveSkin() : skinMine();
  const mine = (efcStartWarmArms() || []).map((w) => (typeof w === 'string' ? w : w.key));
  for (const key of new Set([skinPvGunKey(), ...mine, ...defs.map((d) => d.key)])) efcLoyaOpDrawWaist(cv.getContext('2d'), 300, 400, skin, 0.55, key, null, 0);
}
/* On the loading screen, once the map is ready (its containers need it) and the lazy gun pack has landed; gives the page a breath between two guns */
async function efcGunWarmLoad() {
  if (EFC_LAZY.started) await EFC_LAZY.promise;
  const t0 = performance.now();
  EFC_GUNWARM.seed = (typeof EFC.cfg.lootSeed === 'number' ? EFC.cfg.lootSeed : Math.random() * 4294967296) >>> 0;
  const loot = efcWorldRollList(EFC_GUNWARM.seed).list, defs = efcGunWarmDefs(loot);
  let t = performance.now();
  for (const d of defs) {
    efcGunWarmOne(d);
    if (performance.now() - t > 60) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); }
  }
  await efcGunWarmCompile(defs);
  await new Promise((r) => setTimeout(r, 0));
  efcGunWarmOperator(efcGunWarmDefs(loot, true));
  EFC_GUNWARM.last = { keys: defs.map((d) => d.key), ms: Math.round(performance.now() - t0), late: 0, lateMs: 0 };
}

const efcGunWarmMapBuild = mapBuild;
// eslint-disable-next-line no-global-assign
mapBuild = async function (id) {
  await efcGunWarmMapBuild(id);
  if (id === 'range' || !efcCall('map:raidable', id)) return;
  try { await efcGunWarmLoad(); } catch (e) { if (e && e.gpuLost) throw e; console.warn('efcGunWarm', e); }
};
/* The raid takes the seed once: the next raid on the same map rolls its own loot */
efcProvide('loot:seed', () => { const s = EFC_GUNWARM.seed; EFC_GUNWARM.seed = null; return s; });

efcOn('raid:begin', () => {
  try {
    const t0 = performance.now(); let n = 0;
    for (const d of efcGunWarmDefs([...EFC_W.map.values()])) if (efcGunWarmOne(d)) n++;
    if (EFC_GUNWARM.last) Object.assign(EFC_GUNWARM.last, { late: n, lateMs: Math.round(performance.now() - t0) });
  } catch (e) { console.warn('efcGunWarm', e); }
});
