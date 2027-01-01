/* LoYa S50 part 3: no freeze when a gun is held for the first time. A gun the player had never held built its first-person model
   (vmGunModel, 5 to 20 ms), measured its support hand (lHandFrame, 10 to 80 ms) and compiled its materials in the frame it was picked up.
   All of it now happens on the loading screen, for every gun this raid can hand over: the Wardens' guns, the loot containers' and the
   sidearms given out by the special Wardens. The containers are rolled from a seed drawn here, which the raid then uses ('loot:seed',
   30-efc-world.js), so only the guns really lying on the map are built. What changes after loading (a second raid on the same map draws new
   guns) is caught up inside startMatch, while the picture still stands. Engine caches keep the results: VM.models, L_FRAMES.
   The operator beside the loot and bag panels is drawn once there too: building him and compiling his materials froze the first panel
   opened in a raid for 200 to 300 ms.
   Loading plan, steps 2 and 3: every soldier look a raid can hand out is painted there too (efcSoldierWarm: it was 0.4 to 0.7 s of
   startMatch), and so are the pictures of the kit's and the containers' items (efcThumbWarm: 25 to 70 ms each in the first panel; row for lists, slot and cell for
   what is worn or carried, big for the card beside the selected item). */
const EFC_GUNWARM = { seed: null, last: null, busy: false }; // busy: the menu's own gun pictures wait (09o-vitrine.js)

/* Engine weapon definitions this raid can put in the player's hands, each once. containers: efcWorldRollList(seed).list, or the live ones */
function efcGunWarmDefs(containers, lootOnly) {
  const out = new Map(), add = (d) => { if (d && d.key && !out.has(d.key)) out.set(d.key, d); };
  if (!lootOnly) {
    const later = efcDefWant(); // a town defence: its men are off until their wave comes (98d)
    for (const e of entities) if (!e.isPlayer && !e.isRemote && (later || !e.efcOff)) add(e.weapon);
    for (const k of ['revolver', 'scoped', 'heavyMosin']) add(efcArmDef(k)); // Shield Warden, Marksman: armed after loading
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
  gripShapes(m); if (EFC_GRIPS.on && m.gripR) efcGripRight(m);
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
/* Soldier looks a raid can hand out: what everybody wears now (allies included) and what the Warden, Runner, Shield Warden and Marksman
   rosters give inside startMatch (81, 43, 83, 82). Both sides: the player's team can change online. Engine caches keep them. */
function efcSoldierWarmSkins() {
  const out = new Set([skinOf(PL.ent), ...EFC_WARDEN_OUTFITS, 'runner', 'operator', 'gunner', 'launcher', 'riot', EFC.cfg.mkSkin]);
  for (const e of entities) if (!e.isPlayer && !e.efcOff) out.add(skinOf(e));
  return [...out].filter((s) => SKINS[s]);
}
async function efcSoldierWarm() {
  const t0 = performance.now(), skins = efcSoldierWarmSkins();
  for (const s of skins) {
    soldierGeometry(s, 'hi'); efcBodyShadowGeo(soldierGeometry(s, 'lo')); soldierMaterial(s, 1);
    const m = soldierMaterial(s, 0); for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) renderer.initTexture(t); // sent to the graphics card now, not in the first frame
    await new Promise((r) => setTimeout(r, 0));
  }
  return { skins, ms: Math.round(performance.now() - t0) };
}
/* Item pictures of the raid's panels, most likely first: the kit, then what lies in the containers, then the guns the Wardens drop. At most
   `cap` ms on the loading screen; the rest are drawn when a panel asks, as before */
function efcThumbWarmKeys(loot) {
  const keys = new Set();
  const want = (it, ...sizes) => { const id = efcThumbId(it); if (efcCall('item:def', it.id)) for (const v of sizes) keys.add(efcThumbKey(id, v)); };
  const st = efcStash(), kit = st && (st.freeKit === true || !efcHasWeapon(efcInvAll(st.loadout)) ? efcFreeKit() : efcInvSanitize(st.loadout));
  if (kit) for (const it of efcInvAll(kit)) want(it, 'cell', 'row', 'slot', 'big');
  for (const c of loot) for (const en of c.grid.entries) { const it = en.item || en; want(it, 'row', 'big'); if (['weapon', 'armor', 'pack'].includes(efcCall('item:def', it.id)?.kind)) want(it, 'cell', 'slot'); }
  for (const e of entities) if (!e.isPlayer && !e.efcOff && e.weapon) { const it = efcItemOfGun(e.weapon.key); if (it) want(it, 'row', 'big'); }
  return keys;
}
async function efcThumbWarm(loot, cap = 1500) {
  const t0 = performance.now(), keys = efcThumbWarmKeys(loot), jobs = []; let n = 0;
  for (const key of keys) {
    if (EFC_TH.url[key]) continue;
    if (performance.now() - t0 > cap) break;
    const [id, v] = key.split('|'); n++; jobs.push(new Promise((r) => efcThumbRender(id, v, r)));
    await new Promise((r) => setTimeout(r, 0));
  }
  await Promise.all(jobs);
  return { asked: keys.size, drawn: n, ms: Math.round(performance.now() - t0) };
}
/* The seed of this loading's containers, drawn once (before any waiting, so that it does not depend on how fast the machine is) */
function efcGunWarmSeed() { return (EFC_GUNWARM.seed ??= (typeof EFC.cfg.lootSeed === 'number' ? EFC.cfg.lootSeed : Math.random() * 4294967296) >>> 0); }
/* On the loading screen, once the map is ready (its containers need it) and the lazy gun pack has landed; gives the page a breath between two guns */
async function efcGunWarmLoad() {
  if (EFC_LAZY.started) await EFC_LAZY.promise;
  const t0 = performance.now();
  efcGunWarmSeed();
  const loot = efcWorldRollList(EFC_GUNWARM.seed).list, defs = [...new Set([...efcGunWarmDefs(loot), ...(EFC_SHADERWARM.guns || []).map((k) => WEAPONS[k])])]; // and what other files asked for (efcRaidWarm, 89f)
  let t = performance.now();
  for (const d of defs) {
    efcGunWarmOne(d);
    if (performance.now() - t > 60) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); }
  }
  await efcGunWarmCompile(defs);
  await new Promise((r) => setTimeout(r, 0));
  const mine = efcGunWarmDefs(loot, true);
  if (!COARSE && !GFX_SAFE) await gpuDryWarm(() => efcGunWarmOperator(mine)); // his programs compile in the background first (01a-gpu.js)
  efcGunWarmOperator(mine);
  efcMkRoofs(); // the Marksman's perches (82-efc-marksman.js), kept per map: 70 ms of startMatch
  const looks = await efcSoldierWarm(), pics = await efcThumbWarm(loot);
  EFC_GUNWARM.last = { keys: defs.map((d) => d.key), ms: Math.round(performance.now() - t0), late: 0, lateMs: 0, looks, pics };
}

const efcGunWarmMapBuild = mapBuild;
// eslint-disable-next-line no-global-assign
mapBuild = async function (id) {
  EFC_GUNWARM.seed = null; // the containers of a map loaded before and never played
  if (id !== 'range' && efcCall('map:raidable', id)) efcGunWarmSeed();
  await efcGunWarmMapBuild(id);
  if (id === 'range' || !efcCall('map:raidable', id)) return;
  EFC_GUNWARM.busy = true;
  try { await efcGunWarmLoad(); } catch (e) { if (e && e.gpuLost) throw e; console.warn('efcGunWarm', e); } finally { EFC_GUNWARM.busy = false; }
};
/* The raid takes the seed once: the next raid on the same map rolls its own loot */
efcProvide('loot:seed', () => { const s = EFC_GUNWARM.seed; EFC_GUNWARM.seed = null; return s; });

/* A later raid on the same map draws new guns for the soldiers (07-bots.js, 0.2 to 0.3 s): on the deploy screen rather than after the click */
efcOn('ui:screen', (name) => {
  if (name !== 'deploy' || !UI.flow || !UI.flow.raid || UI.flow.online || MATCH.state !== 'menu' || MAPL.state !== 'ready' || BOT_ARM.map === MAPL.id) return;
  try { botArmForMap(); botArmPrebuild(); BOT_ARM.map = MAPL.id; } catch (e) { console.warn('efcGunWarm', e); }
});

efcOn('raid:begin', () => {
  try {
    const t0 = performance.now(); let n = 0;
    for (const d of efcGunWarmDefs([...EFC_W.map.values()])) if (efcGunWarmOne(d)) n++;
    if (EFC_GUNWARM.last) Object.assign(EFC_GUNWARM.last, { late: n, lateMs: Math.round(performance.now() - t0) });
  } catch (e) { console.warn('efcGunWarm', e); }
});
