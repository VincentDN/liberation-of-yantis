/* The rebels' rocket launcher (Vincent, 22 Dec 2026: vehicles "that you can take out with an RPG"). Mission equipment: it is found in a
   crate (efcRpgCrate), sits in a third weapon slot (key 3) beside the player's own two guns, and stays behind when the raid ends: it is
   no item, so it is never in loot, in the stash or on the operator screen. One rocket in the tube, a few to carry, a slow reload.
   Shooting goes through the engine's own trigger, recoil and ammunition (ctlShoot); only the bullet is replaced by a rocket (fireRay). */
const EFC_RPG = {
  slot: null, rockets: [], crates: [], near: null, el: null, log: null,
  carry: 3, // rockets a crate gives on top of the one in the tube
  speed: [55, 150], accel: 230, drop: 2.2, life: 3.2, // m/s at the muzzle and at most, m/s2, fall in m/s2, seconds
  blast: 5, dmg: 150,
  tube: { y: 0.075, r: 0.021, front: -0.32, back: 0.44 }, // gun metres, barrel to -z
};

/* ---------- The gun ---------- */
function efcRpgRocketBuild(parent, M) {
  const add = (g, mat, z, rx = -Math.PI / 2) => { const m = new THREE.Mesh(g, mat); m.position.z = z; m.rotation.x = rx; parent.add(m); };
  add(new THREE.CylinderGeometry(0.041, 0.041, 0.07, 10), M.olive, -0.175); // the head: a drum, a long cone, the fuse
  add(new THREE.CylinderGeometry(0.012, 0.041, 0.17, 10), M.olive, -0.295); add(new THREE.CylinderGeometry(0.007, 0.012, 0.045, 8), M.metal, -0.402);
  add(new THREE.CylinderGeometry(0.041, 0.018, 0.08, 10), M.olive, -0.1); add(new THREE.CylinderGeometry(0.0422, 0.0422, 0.012, 10), M.dark, -0.18);
  add(new THREE.CylinderGeometry(0.0175, 0.0175, 0.3, 8), M.dark, 0.08); // motor, inside the tube once loaded
}
function efcRpgBuild(c) {
  const { g, M, info } = c, T = EFC_RPG.tube, y = T.y, len = T.back - T.front;
  const cyl = (r0, r1, l, mat, z, n = 12) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, n, 1, false), mat); m.position.set(0, y, z); m.rotation.x = -Math.PI / 2; g.add(m); };
  cyl(T.r, T.r, len, M.dark, (T.front + T.back) / 2);
  cyl(T.r + 0.004, T.r + 0.004, 0.025, M.metal, T.front + 0.012); cyl(0.0185, 0.0185, 0.004, M.rubber, T.front - 0.001); // mouth
  cyl(T.r + 0.011, T.r + 0.011, 0.2, M.wood, 0.24); cyl(T.r + 0.013, T.r + 0.013, 0.012, M.metal, 0.135); cyl(T.r + 0.013, T.r + 0.013, 0.012, M.metal, 0.345); // heat shield
  cyl(T.r, 0.043, 0.09, M.dark, T.back + 0.045); // the flared back end
  rb(g, M.dark, 0, 0.042, 0.05, 0.026, 0.03, 0.12, 0.004); // trigger housing
  rb(g, M.wood, 0, -0.012, 0.066, 0.026, 0.085, 0.036, 0.008, 0.25); // pistol grip
  rb(g, M.metal, 0, 0.004, 0.012, 0.006, 0.004, 0.05, 0.001); rb(g, M.metal, 0, 0.016, -0.012, 0.006, 0.026, 0.004, 0.001); rb(g, M.metal, 0, 0.016, 0.024, 0.005, 0.022, 0.005, 0.001, 0.2); // guard, trigger
  cyl(0.029, 0.03, 0.13, M.wood, -0.205); cyl(0.032, 0.032, 0.01, M.metal, -0.275); cyl(0.032, 0.032, 0.01, M.metal, -0.135); // the front hand's sleeve
  // iron sights on the left of the tube, so the eye passes beside it
  const sx = -0.056, sy = y + 0.05;
  for (const z of [-0.29, -0.02]) rb(g, M.dark, sx / 2 - 0.006, y + 0.012, z, 0.05, 0.012, 0.016, 0.002);
  rb(g, M.dark, sx, y + 0.02, -0.29, 0.007, 0.03, 0.008, 0.001); rb(g, M.dark, sx, y + 0.04, -0.29, 0.0022, 0.02, 0.003, 0.0005);
  for (const q of [-1, 1]) rb(g, M.dark, sx + q * 0.009, y + 0.044, -0.29, 0.0022, 0.03, 0.006, 0.0005); rb(g, M.dark, sx, y + 0.029, -0.29, 0.02, 0.003, 0.006, 0.0005);
  rb(g, M.dark, sx, y + 0.024, -0.02, 0.006, 0.026, 0.003, 0.0006); rb(g, M.dark, sx, y + 0.038, -0.02, 0.017, 0.008, 0.003, 0.0006); for (const q of [-1, 1]) rb(g, M.dark, sx + q * 0.006, y + 0.045, -0.02, 0.005, 0.01, 0.003, 0.0006); // the notch
  info.magHome.set(0, y, T.front + 0.06); info.magGrip = new V3(0, -0.02, 0.03);
  info.buildMag = (parent) => { parent.position.copy(info.magHome); efcRpgRocketBuild(parent, M); }; // in place before the hands are measured against the gun
  info.gripR.set(0, -0.024, 0.066); info.gripL.set(0, y, -0.2);
  info.muzzle.position.set(0, y, T.front - 0.02); info.eject.position.set(0, y, T.back); info.efcCase = null; // no brass
  info.butt = [0, y, T.back];
  info.sightX = sx; info.sightY = sy; info.adsZ = 0.17; info.efcIron = { own: true, y: sy }; info.efcHip = { x: 0.03, y: -0.005, z: -0.06 };
  info.mount.muzzle = { x: 0, y, z: T.front, r: T.r };
  info.gripDef = { R: [{ c: [0, -0.012, 0.066], h: [0.013, 0.043, 0.018], r: 0.008, rx: 0.25 }], L: [{ c: [0, y, -0.205], h: [0.03, 0.03, 0.065], r: 0.028 }] };
  info.trigDef = { at: [0.004, 0.014, 0.02], xTip: -0.004, guard: [{ c: [0, 0.004, 0.012], h: [0.004, 0.002, 0.025], r: 0.001 }] };
  lHandFrame(info); // measured now, against the tube alone: later the hidden spare rocket would count as something under the palm
}
WEAPONS.rpg = {
  id: 'rpg', key: 'rpg', name: 'RPG-7', type: 'Rocket launcher', cat: 'launcher', fam: 'launcher', rig: 'rifle', model: 'rpg', sound: 'sniper50', auto: false, pump: true, rpm: 40,
  dmg: [150, 150], range: [200, 300], head: 1, legs: 1, mag: 1, reserve: 5, reload: 4.2, reloadEmpty: 4.2, mass: 7.0,
  spread: [0.03, 0.0015], moveSpread: 0.05, recoil: { v: 0.03, h: 0.01, kick: 0.1, rot: 0.1 }, adsTime: 0.42, adsFov: 0.72, move: 0.86, pattern: 'rand', loud: true,
  ai: { ideal: 40, aggr: 0.2 }, stats: { dmg: 1, acc: 0.5, rng: 0.8, rof: 0.05, mob: 0.35 },
  feel: { kick: 2.4, rot: 1.8, ironKick: 0.4, roll: 1, shake: 1.1, fov: 5, flash: 2.6, spring: [90, 9], smoke: 1.6, punch: 1.6, spark: 9 },
  desc: 'One rocket for one vehicle. Hit it in the side or from behind.',
};
Object.assign(WEAPONS.rpg, { base: WEAPONS.rpg, att: [], camo: null, slots: [] });
defineGun('rpg', 'rifle', efcRpgBuild);
EFC_GUNWORK.rpg = { fam: 'stripper', ready: 'none' }; // no bolt, no magazine: its one reload is below

/* ---------- The reload (76j's tables): the tube tips up, the rocket is brought round in front of it, lined up, dragged home with metal
   on metal as if it weighed a ton, and knocked in with the flat of the hand ---------- */
const EFC_RPG_RELOAD = (() => {
  const P = [-0.05, -0.035, 0.05, 0.2, 0.24, -0.14], g = (t, d) => [t, ...P.map((v, i) => v + (d ? d[i] : 0))];
  return {
    efc: true, dur: 4.2, tilt: [[0, 0]],
    gun: [[0, 0, 0, 0, 0, 0, 0], [0.35, -0.02, -0.03, 0.03, 0.06, 0.08, -0.06], g(0.75), g(1.5, [0.004, -0.004, 0, 0.02, 0.01, -0.02]), g(1.95, [0, 0.004, -0.004, -0.02, 0, 0.02]),
      g(2.1, [0, -0.003, 0.012, 0.015, 0, 0]), g(2.35, [0.002, 0, 0.006, -0.01, 0.01, 0.01]), g(2.6, [0, -0.004, 0.016, 0.02, 0, 0]), g(2.95, [0, 0, 0.03, 0.03, 0, 0]), g(3.12, [0, 0.002, 0, 0, 0, 0]),
      g(3.3, [0.006, -0.012, 0.03, -0.06, 0.02, 0.06]), g(3.45), [3.8, 0.008, -0.012, 0.004, -0.05, -0.01, 0.05], [4.0, -0.001, 0.002, 0, 0.01, 0, -0.01], [4.2, 0, 0, 0, 0, 0, 0]],
    lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.3, 0, 0, 0, 3, 0, 0, 0], [0.42, -0.01, -0.03, 0.01, 3, 0.4, 3, 0], [0.85, -0.19, -0.38, -0.17, 2, 0.85, 3, 0], [0.95, -0.2, -0.4, -0.15, 2, 1, 2, 2],
      [1.3, -0.16, -0.24, -0.34, 2, 1, 2, 2], [1.7, -0.03, -0.05, -0.36, 1, 1, 2, 2], [1.95, 0, 0.004, -0.29, 1, 1, 2, 2], [2.08, 0, -0.003, -0.275, 1, 1, 2, 2], // at the mouth, feeling for the hole
      [2.35, 0, 0, -0.2, 1, 1, 2, 2], [2.45, 0, 0, -0.19, 1, 1, 2, 2], [2.75, 0, 0, -0.09, 1, 1, 2, 2], [2.95, 0, 0, 0, 1, 1, 2, 2], [2.965, 0, 0, 0, 1, 1, 2, 0],
      [3.12, -0.03, -0.01, -0.09, 1, 1, 4, 0], [3.26, -0.004, 0, -0.03, 1, 1, 4, 0], [3.34, -0.02, -0.02, -0.05, 1, 0.8, 3, 0], [3.6, 0, 0, 0.004, 3, 0, 0, 0], [4.2, 0, 0, 0, 3, 0, 0, 0]],
    ev: [[0.02, 'rpg:empty'], [0.28, 'leve'], [0.92, 'spare'], [1.95, 'rpg:touch'], [2.12, 'rpg:scrape'], [2.5, 'rpg:scrape'], [2.955, 'rpg:home'], [3.26, 'rpg:slap'], [3.75, 'pret']],
  };
})();
const efcRpgTableBase = efcReloadTable;
// eslint-disable-next-line no-global-assign
efcReloadTable = function (name, D, def, m) {
  if (def && def.id === 'rpg') { if (name !== 'reload') return name === 'inspect' ? efcRpgTableBase(name, D, def, m) : null; EFC_RPG_RELOAD.hook = EFC_RPG_RELOAD.hook || []; return EFC_RPG_RELOAD; }
  return efcRpgTableBase(name, D, def, m);
};
/* Bank first when it is there, a plain synthesised scrape or thud under it */
function efcRpgSound(k) {
  if (!AU.ready) return;
  const t = AU.ctx.currentTime, o = uiOut(0.9), play = (id, gain, rate) => sfxHas(id) && sfxPlay(id, o, t, { gain, rate });
  if (k === 'touch') { play('i_metal', 0.35, 0.8); tn(o, t, 0.12, 420, 300, 'triangle', 0.16); }
  else if (k === 'scrape') { play('hf_slide', 0.9, 0.62); nz(o, t, 0.42, 'bandpass', 900, 620, 5, 0.5, 0.05); nz(o, t, 0.38, 'bandpass', 2300, 1500, 9, 0.22, 0.04); tn(o, t, 0.4, 96, 74, 'sawtooth', 0.06, 0.05); }
  else if (k === 'home') { play('m_clank', 0.35, 1.5); tn(o, t, 0.2, 170, 80, 'sine', 0.6); nz(o, t, 0.06, 'bandpass', 1700, 900, 3, 0.7); }
  else if (k === 'slap') { play('c21_m6', 1.25, 0.86); tn(o, t, 0.16, 130, 60, 'sine', 0.7); nz(o, t, 0.05, 'lowpass', 2600, 600, 0.8, 0.8); }
}
const efcRpgVmFireBase = vmFire;
// eslint-disable-next-line no-global-assign
vmFire = function (ev, m, D, def) {
  if (!String(ev).startsWith('rpg:')) return efcRpgVmFireBase(ev, m, D, def);
  const k = ev.slice(4);
  if (k === 'empty') { D.old = 2; return undefined; }
  if (k === 'home') { D.spare = 0; D.old = 0; D.seated = true; }
  efcRpgSound(k);
  const kick = { touch: 0.25, scrape: 0.35, home: 0.9, slap: 1.6 }[k] || 0;
  PL.shake = Math.max(PL.shake, kick * 0.12); vmCamKick([kick * 0.35, (Math.random() - 0.5) * kick * 0.2, (Math.random() - 0.5) * kick * 0.3], 0, 1);
  return undefined;
};
/* The rocket shows in the mouth of the tube only while one is loaded */
const efcRpgAttachBase = vmAttachMags;
// eslint-disable-next-line no-global-assign
vmAttachMags = function (m, carry) {
  efcRpgAttachBase(m, carry); if (m.model !== 'rpg') return;
  const s = PL.ent.arms && armsW(PL.ent), D = VM.rlD; m.mag.visible = !!(D && D.seated) || (!!s && s.def.id === 'rpg' && s.mag > 0 && !(D && D.old === 2 && !D.seated));
};
const efcRpgCheckBase = efcRaidMagCheckBegin;
// eslint-disable-next-line no-global-assign
efcRaidMagCheckBegin = function (check) { if (check.weapon.def.id !== 'rpg') efcRpgCheckBase(check); }; // there is no magazine to look at

/* ---------- Carrying it ---------- */
function efcRpgIndex() { return PL.ent.arms ? PL.ent.arms.slots.findIndex((s) => s.def.id === 'rpg') : -1; }
/* Gives the launcher with n rockets to carry (or fills it up again) and takes it in hand. empty: nothing in the tube yet */
function efcRpgGive(n = EFC_RPG.carry, empty = false) {
  const def = WEAPONS.rpg;
  if (!EFC_RPG.slot) EFC_RPG.slot = { def, mag: empty ? 0 : 1, reserve: 0 };
  const S = EFC_RPG.slot; S.reserve = Math.min(def.reserve, Math.max(S.reserve, n)); if (!empty && !S.mag && efcRpgIndex() < 0) S.mag = 1;
  if (efcRpgIndex() < 0) PL.ent.arms.slots.push(S);
  switchWeapon(efcRpgIndex());
  efcEmit('rpg:taken', S);
}
function efcRpgTake() {
  const S = EFC_RPG.slot, i = efcRpgIndex(); EFC_RPG.slot = null; if (!S || i < 0) return;
  const A = PL.ent.arms; if (A.cur === i) { A.cur = 0; A.switching = 0; A.reload = null; vmEquip(A.slots[0].def); } A.slots.splice(i, 1);
}
efcOn('loadout', () => { if (EFC_RPG.slot && efcRpgIndex() < 0) PL.ent.arms.slots.push(EFC_RPG.slot); }); // the guns were built again from the bag
const efcRpgSwapBase = quickSwap;
// eslint-disable-next-line no-global-assign
quickSwap = function () { const i = efcRpgIndex(); if (i >= 0 && PL.ent.arms.cur === i && !PL.knifeOut) switchWeapon(0); else if (i === 1) switchWeapon(1); else efcRpgSwapBase(); };
function efcRpgReset() { EFC_RPG.slot = null; EFC_RPG.near = null; for (const r of EFC_RPG.rockets) scene.remove(r.mesh); EFC_RPG.rockets.length = 0; efcRpgCratesClear(); efcRpgPrompt(''); }
efcOn('raid:placed', efcRpgReset); efcOn('match:left', efcRpgReset);

/* ---------- The rocket ---------- */
let efcRpgMesh = null;
function efcRpgRocketMesh() {
  if (!efcRpgMesh) { const C = 0x4a5236, d = 0x1d1f1b, z = Math.PI / 2; efcRpgMesh = efcWmMerge([[new THREE.CylinderGeometry(0.02, 0.055, 0.24, 8), C, efcWmM(0, 0, 0.3, z)], [efcWmCyl(0.055, 0.1), C, efcWmM(0, 0, 0.13, z)], [efcWmCyl(0.024, 0.5), d, efcWmM(0, 0, -0.16, z)],
    [efcWmBox(0.24, 0.006, 0.09), d, efcWmM(0, 0, -0.36)], [efcWmBox(0.006, 0.24, 0.09), d, efcWmM(0, 0, -0.36)]]); }
  const m = new THREE.Mesh(efcRpgMesh, efcLmMaterial()); m.name = 'rocket'; m.castShadow = true; return m;
}
function efcRpgBang(at) { if (AU.ready) { const o = auOut(at, 0.4, 1.1), t = AU.ctx.currentTime; nz(o, t, 0.9, 'bandpass', 1500, 380, 0.7, 0.9, 0.01); tn(o, t, 0.4, 84, 30, 'sine', 0.8); } }
/* load: another warhead than the plain rocket { name, blast, dmg, veh: the last two against the RPG's own } (an ally's, 98g) */
function efcRpgLaunch(shooter, origin, dir, muzzle, load = null) {
  const p = origin.clone().addScaledVector(dir, 0.6), mesh = efcRpgRocketMesh(); scene.add(mesh);
  EFC_RPG.rockets.push({ who: shooter, p, d: dir.clone(), v: EFC_RPG.speed[0], fall: 0, t: 0, off: (muzzle || p).clone().sub(p), mesh, puff: 0, load });
  // the back blast
  const back = dir.clone().negate(), b = (muzzle || p).clone().addScaledVector(back, 1.3);
  for (let i = 0; i < 16; i++) { const s = rand(3, 13); FX.smoke.spawn(b.x, b.y, b.z, back.x * s + rand(-1.4, 1.4), back.y * s + rand(-0.4, 1.4), back.z * s + rand(-1.4, 1.4), rand(0.9, 2), 0.3, rand(1.4, 2.6), 0.7, 0.68, 0.63, 0.5, 0, -0.1, 2.4, rand(-1, 1)); }
  efcRpgBang(shooter.isPlayer ? null : b);
  if (EFC_RPG.log) EFC_RPG.log.push({ k: 'fire', t: +MATCH.time.toFixed(2) });
}
const _rpgV = new V3();
function efcRpgRocketsTick(dt) {
  const L = EFC_RPG.rockets;
  for (let i = L.length - 1; i >= 0; i--) {
    const r = L[i]; r.t += dt; r.v = Math.min(EFC_RPG.speed[1], r.v + EFC_RPG.accel * dt); r.fall += EFC_RPG.drop * dt;
    _rpgV.copy(r.d).multiplyScalar(r.v); _rpgV.y -= r.fall; const step = _rpgV.length() * dt; _rpgV.normalize();
    const h = efcVehRay(null, r.p, _rpgV, step, r.who), dir = _rpgV.clone(), from = r.p.clone();
    r.p.copy(h.p); r.off.multiplyScalar(Math.exp(-9 * dt)); r.mesh.position.copy(r.p).add(r.off); r.mesh.lookAt(r.mesh.position.clone().add(dir));
    for (let s = 0; s < 4; s++) { const q = s / 4; FX.smoke.spawn(lerp(from.x, r.p.x, q) + r.off.x, lerp(from.y, r.p.y, q) + r.off.y, lerp(from.z, r.p.z, q) + r.off.z, rand(-0.2, 0.2), rand(0, 0.4), rand(-0.2, 0.2), rand(0.9, 1.8), 0.12, rand(0.6, 1.1), 0.8, 0.79, 0.76, 0.5, 0, -0.05, 0.9, rand(-1, 1)); }
    FX.add.spawn(r.mesh.position.x - dir.x * 0.5, r.mesh.position.y - dir.y * 0.5, r.mesh.position.z - dir.z * 0.5, 0, 0, 0, 0.06, 0.4, 0.15, 5, 2.4, 0.8, 1, 0);
    if (!h.e && !h.w && r.t < EFC_RPG.life) continue;
    scene.remove(r.mesh); L.splice(i, 1); efcRpgBurst(r, h, dir);
  }
}
function efcRpgBurst(r, h, dir) {
  const V = h.w ? efcVehAt(h.p) : null, at = h.p.clone().addScaledVector(dir, -0.18), W = r.load || { name: WEAPONS.rpg.name, blast: EFC_RPG.blast, dmg: 1, veh: 1 };
  EFC_VEH_BLAST.skip = true; try { explode(at, r.who, W.name, W.blast, EFC_RPG.dmg * W.dmg); } finally { EFC_VEH_BLAST.skip = false; }
  const res = V ? efcVehRocket(V, dir, r.who, W.veh) : null;
  if (EFC_RPG.log) EFC_RPG.log.push({ k: 'hit', p: h.p.toArray().map((v) => +v.toFixed(2)), veh: V ? V.kind : null, side: res && res.side, killed: !!(res && res.killed), t: +MATCH.time.toFixed(2) });
  efcEmit('rpg:burst', h.p, V, res);
}
const efcRpgFireBase = fireRay;
// eslint-disable-next-line no-global-assign
fireRay = function (shooter, origin, dir, def, muzzle, ...rest) {
  if (def && def.id === 'rpg') { efcRpgLaunch(shooter, origin, dir, muzzle); return null; }
  return efcRpgFireBase(shooter, origin, dir, def, muzzle, ...rest);
};

/* ---------- The crate it comes in: a long wooden box; F kicks the lid off, F again takes what is inside ---------- */
let efcRpgCrateGeo = null;
function efcRpgCrateGeos() {
  if (efcRpgCrateGeo) return efcRpgCrateGeo;
  const w = 0x6d5a37, s = 0x463820, d = 0x1b1d1a, o = 0x4a5236, z = Math.PI / 2, B = (a, b, c, hex, x, y, q, rx, ry, rz) => [efcWmBox(a, b, c), hex, efcWmM(x, y, q, rx, ry, rz)];
  const box = [B(1.7, 0.05, 0.62, s, 0, 0.05, 0), B(1.7, 0.36, 0.04, w, 0, 0.22, 0.29), B(1.7, 0.36, 0.04, w, 0, 0.22, -0.29), B(0.04, 0.36, 0.6, w, 0.83, 0.22, 0), B(0.04, 0.36, 0.6, w, -0.83, 0.22, 0)];
  for (const x of [-0.55, 0.55]) for (const q of [-0.32, 0.32]) box.push(B(0.09, 0.38, 0.03, s, x, 0.22, q));
  const lid = [B(1.76, 0.05, 0.66, w, 0, 0, 0)]; for (const x of [-0.55, 0.55]) lid.push(B(0.09, 0.03, 0.68, s, x, 0.035, 0));
  const gun = [[efcWmCyl(0.025, 0.95), d, efcWmM(-0.1, 0.27, -0.1, 0, 0, z)], [efcWmCyl(0.036, 0.26), 0x6b4a2a, efcWmM(-0.2, 0.27, -0.1, 0, 0, z)], B(0.04, 0.05, 0.13, 0x6b4a2a, 0.08, 0.26, -0.03), [new THREE.CylinderGeometry(0.026, 0.05, 0.1, 8), d, efcWmM(-0.62, 0.27, -0.1, 0, 0, -z)]];
  const rocket = [[new THREE.CylinderGeometry(0.014, 0.05, 0.24, 8), o, efcWmM(0.34, 0, 0, 0, 0, -z)], [efcWmCyl(0.05, 0.09), o, efcWmM(0.175, 0, 0, 0, 0, z)], [efcWmCyl(0.02, 0.5), d, efcWmM(-0.1, 0, 0, 0, 0, z)]];
  return (efcRpgCrateGeo = { box: efcWmMerge(box), lid: efcWmMerge(lid), gun: efcWmMerge(gun), rocket: efcWmMerge(rocket) });
}
/* o: { x, z, yaw, n (rockets to carry), empty (give the tube unloaded), onOpen, onTake, locked } */
function efcRpgCrate(o) {
  const G = efcRpgCrateGeos(), root = new THREE.Group(), mk = (g, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, efcLmMaterial()); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; root.add(m); return m; };
  const y = gy0(o.x, o.z), C = Object.assign({ open: false, used: false, t: 0 }, o, { y, root, box: mk(G.box), lid: mk(G.lid, 0, 0.425, 0), gun: mk(G.gun), rockets: [0.05, 0.16].map((z) => mk(G.rocket, 0.1, 0.14, z)), id: 'rpg-crate:' + EFC_RPG.crates.length });
  root.name = 'rocket crate'; root.position.set(o.x, y, o.z); root.rotation.y = o.yaw || 0; scene.add(root);
  const c = Math.abs(Math.cos(o.yaw || 0)), s = Math.abs(Math.sin(o.yaw || 0)), hx = 0.86 * c + 0.33 * s, hz = 0.86 * s + 0.33 * c;
  efcRuntimeBoxAdd(C.id, { x0: o.x - hx, x1: o.x + hx, y0: y - 0.1, y1: y + 0.45, z0: o.z - hz, z1: o.z + hz, m: 'wood' });
  EFC_RPG.crates.push(C); return C;
}
function efcRpgCratesClear() { for (const C of EFC_RPG.crates) { scene.remove(C.root); efcRuntimeBoxRemove(C.id); } EFC_RPG.crates.length = 0; }
function efcRpgCrateUse(C) {
  if (!C.open) { // kicked open
    C.open = true; C.t = 0; C.fly = { v: new V3(0, 3.1, -2.4), w: -7 }; PL.shake = Math.max(PL.shake, 0.35); PL.vpP -= 1.4; PL.fovK = (PL.fovK || 0) - 3;
    const p = new V3(C.x, C.y + 0.4, C.z); impactFx(p, new V3(0, 1, 0), 'wood', false, true);
    if (AU.ready) { const o = auOut(null, 0.15, 1), t = AU.ctx.currentTime; if (sfxHas('i_wood')) sfxPlay('i_wood', o, t, { gain: 1, rate: 0.7 }); tn(o, t, 0.2, 140, 55, 'sine', 0.8); nz(o, t, 0.12, 'lowpass', 1500, 300, 0.8, 0.9); }
    if (C.onOpen) C.onOpen(C); return;
  }
  if (C.used || C.t < 0.45) return;
  C.used = true; C.gun.visible = false; for (const r of C.rockets) r.visible = false;
  sfxMech('draw'); efcRpgGive(C.n === undefined ? EFC_RPG.carry : C.n, !!C.empty); if (C.onTake) C.onTake(C);
}
function efcRpgCratesTick(dt) {
  const me = PL.ent; let near = null, bd = 2.3;
  for (const C of EFC_RPG.crates) {
    if (C.open) { C.t += dt; if (C.fly) { const L = C.lid; C.fly.v.y -= 9.8 * dt; L.position.addScaledVector(C.fly.v, dt); L.rotation.x += C.fly.w * dt; if (L.position.y < 0.05 && C.fly.v.y < 0) { L.position.y = 0.05; L.rotation.x = Math.PI + 0.06; C.fly = null; } } }
    const d = hyp(me.pos.x - C.x, me.pos.z - C.z); if (!C.used && !C.locked && me.alive && d < bd && Math.abs(me.pos.y - C.y) < 1.5) { bd = d; near = C; }
  }
  EFC_RPG.near = near && !(typeof EFC_UIR !== 'undefined' && EFC_UIR.panel) ? near : null;
  efcRpgPrompt(!EFC_RPG.near || !efcUseShow('rocket') ? '' : !near.open ? 'Kick the crate open' : efcRpgIndex() >= 0 ? 'Take the rockets' : 'Take the RPG');
}
function efcRpgPrompt(text) {
  let el = EFC_RPG.el;
  if (!el) {
    if (!text) return; const hud = document.getElementById('efcPrompt'); if (!hud || !hud.parentNode) return;
    el = EFC_RPG.el = document.createElement('div'); el.id = 'efcRpgPrompt'; el.className = 'efc-prompt'; el.setAttribute('aria-live', 'polite'); el.style.top = '66%'; hud.parentNode.insertBefore(el, hud.nextSibling);
    const css = document.createElement('style'); css.textContent = 'body #hud.efc-raid.efc-hud-bodycam > #efcRpgPrompt { visibility: visible; }'; document.head.appendChild(css);
  }
  if (el.dataset.t !== text) { el.dataset.t = text; if (text) el.innerHTML = `<span><b>${esc(keyLabel(bindOf('knife')))}</b>${esc(text)}</span>`; }
  el.classList.toggle('show', !!text);
}
function efcRpgKey(e) {
  if ((typeof CHAT !== 'undefined' && CHAT.open) || MATCH.state !== 'playing' || !pointerActive() || !PL.ent.alive || PL.ent.efcDowned) return;
  const c = keyCanon(e.code), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (c === 'Digit3') { const i = efcRpgIndex(); if (i >= 0 && !EFC_ORD.open) { stop(); if (!e.repeat) switchWeapon(i); } return; }
  if (c === 'KeyF' && EFC_RPG.near && efcUseIs('rocket')) { stop(); if (!e.repeat) efcRpgCrateUse(EFC_RPG.near); }
}
BIND_DEFS.push(['w3', 'Digit3', 'Rocket launcher, when you carry one']); bindRebuild(); // (with the order menu open, 3 is the third order)
efcUseAdd('rocket', 60, () => !!EFC_RPG.near);
addEventListener('keydown', efcRpgKey, true);
efcOn('tick', (dt) => { if (EFC_RPG.rockets.length) efcRpgRocketsTick(dt); if (EFC_RPG.crates.length) efcRpgCratesTick(dt); });
/* On the loading screen (89f): the launcher in the hands, the crate, the rocket in flight */
if (typeof efcRaidWarm === 'function') efcRaidWarm((W) => {
  if (!W.vehicles) return;
  W.gun('rpg'); for (const g of Object.values(efcRpgCrateGeos())) W.mesh(g, efcLmMaterial()); const m = efcRpgRocketMesh(); W.mesh(m.geometry, m.material);
});
