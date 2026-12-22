/* Mines you lay yourself (GREATEST.md W9). Partisan's rule (island/convoy: abilities.js "Lay mines", sim-motion.js tripMines, weapons.js
   "mine"), in first person: a mine bursts under an enemy on foot or a vehicle that drives over it, never under your own side. Same
   figures: 1.3 m for a soldier, 0.4 m round a hull, blast 3.5 m and 140, 320 to the vehicle on top of it.
   The mine is an item (mine_at, 20-efc-items.js): found in crates, carried in the bag, brought home. Hold X (Settings, Controls) to lay
   one an arm's length ahead; letting go, walking off or shooting stops it and the mine stays in the bag. It arms after EFC_MINE.arm s.
   Like a grenade's, its blast hurts whoever laid it and spares their allies (explode, 07-bots.js).
   It does not say where its owner is, as a grenade does: whoever it hurts, and the mates he calls, look for them round the mine (W119).
   Other files: 'mines:lay'({ x, z, y?, yaw?, owner?, road? }) puts an armed one down (null where there is no room), 'mines:list', 'mines:state'
   (the hold), event 'mine:blown'(mine, victim or vehicle). LoYa is solo: nothing is sent over the network. */
const EFC_MINE = {
  item: 'mine_at', key: 'KeyX', trip: 1.3, pad: 0.4, r: 3.5, dmg: 140, vehicle: 320, under: 45,
  time: 2.2, set: 0.6, arm: 1, sink: 0.045, ahead: 0.85, gap: 0.8, slack: 0.5, // s to lay, share of it at which the mine is on the ground, s to arm; m sunk into the ground, ahead, between two, you may move
  tell: 8, fresh: 5, // s a call about it may come late (the bark first); s for which a soldier who saw its owner still trusts his own eyes
  burst: null, list: [], cur: null, rig: null, geo: null, warm: null, told: false, next: 1,
};
BIND_DEFS.push(['mine', EFC_MINE.key, 'Lay a mine (hold)']); bindRebuild();
EFC_UI_KINDS.splice(EFC_UI_KINDS.findIndex((k) => k[0] === 'med') + 1, 0, ['gear', 'Equipment']);
EFC_PV_KIND.gear = 'Equipment'; EFC_PV_DESC.gear = 'Lay it on a road or in a doorway. It goes off under the enemy, not under your own side.';

/* ---------- The model: a flat pressed-steel drum with a pressure plate, a fuse cap and a carrying handle ---------- */
function efcMineGeo() {
  if (EFC_MINE.geo) return EFC_MINE.geo;
  const olive = 0x343a22, dark = 0x20241a, steel = 0x44463c; // (darker than the thumbnail: the sun lifts them)
  return (EFC_MINE.geo = efcWmMerge([[new THREE.CylinderGeometry(0.15, 0.165, 0.075, 14), olive, efcWmM(0, 0.0375, 0)], [efcWmCyl(0.105, 0.022, 14), dark, efcWmM(0, 0.084, 0)],
    [efcWmCyl(0.04, 0.02, 8), steel, efcWmM(0, 0.1, 0)], [efcWmBox(0.09, 0.012, 0.016), steel, efcWmM(0, 0.05, 0.176)]]));
}
function efcMineMesh() { const m = new THREE.Mesh(efcMineGeo(), efcLmMaterial()); m.castShadow = true; m.receiveShadow = true; m.name = 'mine'; return m; }
const efcMineThumbBase = efcThumbProp;
// eslint-disable-next-line no-func-assign
efcThumbProp = function (def) {
  if (!def || def.id !== EFC_MINE.item) return efcMineThumbBase(def);
  const g = new THREE.Group(), olive = efcTpMat(0x4d5434, 0.75), dark = efcTpMat(0x33382a, 0.8), steel = efcTpMat(0x6a6c60, 0.5, 0.4);
  efcTpCyl(g, 0.46, 0.5, 0.22, 14, olive, 0, 0.11, 0); efcTpCyl(g, 0.32, 0.32, 0.07, 14, dark, 0, 0.255, 0); efcTpCyl(g, 0.12, 0.12, 0.06, 8, steel, 0, 0.32, 0); efcTpBox(g, 0.28, 0.04, 0.05, steel, 0, 0.15, 0.53);
  return g;
};
const efcMineStatsBase = efcPvStats;
// eslint-disable-next-line no-func-assign
efcPvStats = function (it, d) {
  const out = efcMineStatsBase(it, d); if (d.id === EFC_MINE.item) out.push(['Lay it', 'Hold ' + keyLabel(bindOf('mine'))]); return out;
};

/* ---------- On the ground ---------- */
/* The place for a mine at x, z for somebody whose feet are at y: dry, level with them, not on top of another; null when there is none */
function efcMineSpot(x, z, y) {
  const g = groundHeight(x, z, y + 0.4, 0.1), ws = waterSurfaceAt(x, z);
  if (Math.abs(g - y) > 0.6 || (ws !== null && ws > g + 0.05)) return null;
  if (EFC_MINE.list.some((m) => Math.abs(m.p.y - g) < 1 && hyp(m.p.x - x, m.p.z - z) < EFC_MINE.gap)) return null;
  const p = new V3(x, g, z); return efcVehAt(new V3(x, g + 0.3, z)) ? null : p;
}
function efcMineAdd(p, yaw, owner, arm) {
  const mesh = efcMineMesh(), e = 0.15, nx = groundHeight(p.x - e, p.z, p.y + 0.3, 0.02) - groundHeight(p.x + e, p.z, p.y + 0.3, 0.02), nz = groundHeight(p.x, p.z - e, p.y + 0.3, 0.02) - groundHeight(p.x, p.z + e, p.y + 0.3, 0.02);
  const n = new V3(clamp(nx, -0.15, 0.15), 2 * e, clamp(nz, -0.15, 0.15)).normalize();
  mesh.position.copy(p); mesh.position.y -= EFC_MINE.sink; mesh.quaternion.setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw || 0)); scene.add(mesh);
  const m = { id: EFC_MINE.next++, p: p.clone(), owner, life: owner.spawnAt, at: MATCH.time + arm, armed: arm <= 0, mesh };
  EFC_MINE.list.push(m); return m;
}
function efcMineDrop(m) { if (m.foe) efcMfGone(m); const i = EFC_MINE.list.indexOf(m); if (i >= 0) EFC_MINE.list.splice(i, 1); scene.remove(m.mesh); }
const _mineA = new V3(), _mineB = new V3();
/* What sets it off now: a hostile soldier within reach and not behind a wall, or a vehicle rolling over it */
function efcMineOn(m) {
  const K = EFC_MINE;
  if (m.foe) return efcMfOn(m); // one of the Occupier's (97n)
  if (!m.road) for (const e of entities) { // (road: a charge that waits for a vehicle, 98o)
    if (!e.alive || e.off || e.out || efcDowned(e) || Math.abs(e.pos.y - m.p.y) > 0.9 || hyp(e.pos.x - m.p.x, e.pos.z - m.p.z) >= K.trip || allied(e, m.owner)) continue;
    if (lineClear(_mineA.set(m.p.x, m.p.y + 0.25, m.p.z), _mineB.set(e.pos.x, e.pos.y + 0.5, e.pos.z))) return { e };
  }
  const V = EFC_VEH.list.find((v) => v.alive && v.root.visible && v.v > 0.2 && Math.abs(m.p.y - v.y) < 1.5 && efcVehGap(v, m.p) < K.pad);
  return V ? { V } : null;
}
function efcMineBlow(m, on) {
  efcMineDrop(m); if (m.foe) { efcMfBlow(m, on); return; }
  const p = new V3(m.p.x, m.p.y + 0.15, m.p.z), skip = EFC_VEH_BLAST.skip;
  EFC_VEH_BLAST.skip = !!on.V; // the vehicle on top takes the mine itself, not the grenade's share as well
  EFC_MINE.burst = { p, who: m.owner, t: MATCH.time }; if (on.e) on.e.efcMined = EFC_MINE.burst;
  try {
    explode(p, m.owner, 'Mine', EFC_MINE.r, EFC_MINE.dmg, m.life);
    // whoever stood on it takes the full figure: explode() measures to his chest, which a mine at his feet never reaches
    if (on.e && on.e.alive) applyDamage(on.e, EFC_MINE.under, m.owner, 'Mine', false, new V3(0, 1, 0), p, m.life);
  } finally { EFC_VEH_BLAST.skip = skip; EFC_MINE.burst = null; }
  if (on.V) {
    const V = on.V, had = V.tgt, seen = V.seen; efcVehHit(V, EFC_MINE.vehicle, m.owner, 'mine');
    if (V.alive && had === null && V.tgt === m.owner) { V.tgt = null; V.seen = seen; } // its gunner has nobody to aim at yet
  }
  if (m.owner === PL.ent) efcAllyHeat('mine'); // your trap has sprung: your people may shoot
  efcEmit('mine:blown', m, on.V || on.e);
}
/* W119: what a soldier makes of a mine. The engine tells whoever is hurt, the mates he calls (40) and those who see him fall where the attacker
   stands, or nearly. For a mine that place is the mine's: they go and search there, and find its owner with their own eyes and ears.
   f runs with foe standing at the mine; soldiers who saw him a moment ago keep what they know */
function efcMineAsIf(foe, at, f) {
  const pos = foe.pos, now = MATCH.time, know = entities.filter((o) => o.alive && !o.isPlayer && o.chaseE === foe && o.lastKnown && now - o.lastSeenT < EFC_MINE.fresh).map((o) => [o, o.lastKnown.clone(), o.lastSeenT]);
  foe.pos = at;
  try { return f(); } finally { foe.pos = pos; for (const [o, p, t] of know) { o.lastKnown.copy(p); o.lastSeenT = t; } }
}
const efcMineHurtBase = botHurt, efcMineAlertBase = efcWardenAlert, efcMineNoteBase = botDeathNote;
// eslint-disable-next-line no-func-assign
botHurt = function (b, foe, ...a) {
  const B = EFC_MINE.burst; if (!B || B.who !== foe) { b.efcMined = null; return efcMineHurtBase(b, foe, ...a); }
  const aw = b.aw.get(foe) || 0; b.efcMined = B; efcMineAsIf(foe, B.p, () => efcMineHurtBase(b, foe, ...a)); b.aw.set(foe, aw);
  if (!b.visible && !allied(foe, b)) { b.chaseE = foe; b.contactT = MATCH.time; b.contactD = 5; } // he searches as long as the mates he calls (40), though he stands at the spot already
};
// eslint-disable-next-line no-func-assign
efcWardenAlert = function (b, foe, now, ready) { // his call may come seconds later, after his bark; by then he may have seen him
  const M = b.efcMined; if (!M || M.who !== foe || now - M.t > EFC_MINE.tell || (b.alive && (b.aw.get(foe) || 0) >= 1)) return efcMineAlertBase(b, foe, now, ready);
  return efcMineAsIf(foe, M.p, () => efcMineAlertBase(b, foe, now, ready));
};
// eslint-disable-next-line no-func-assign
botDeathNote = function (v, a) { const B = EFC_MINE.burst; return B && a === B.who ? efcMineAsIf(a, B.p, () => efcMineNoteBase(v, a)) : efcMineNoteBase(v, a); };
function efcMineTick(dt) {
  efcMineLayTick(dt);
  if (MATCH.state !== 'playing') return;
  for (const m of EFC_MINE.list.slice()) {
    if (MATCH.time < m.at || !EFC_MINE.list.includes(m)) continue;
    if (!m.armed) { m.armed = true; sfxClick(m.p, 700, 0.3); }
    const on = efcMineOn(m); if (on) efcMineBlow(m, on);
  }
}

/* ---------- Laying one: hold the key ---------- */
function efcMineBag() { return EFC.inv && Array.isArray(EFC.inv.bag) ? EFC.inv.bag.findIndex((it) => it.id === EFC_MINE.item) : -1; }
function efcMineCount() { return EFC.inv && Array.isArray(EFC.inv.bag) ? EFC.inv.bag.reduce((n, it) => n + (it.id === EFC_MINE.item ? it.n : 0), 0) : 0; }
function efcMineStart() {
  const me = PL.ent; if (EFC_MINE.cur || efcMedCur || !me.alive || efcDowned(me) || !efcMedHoldAllowed()) return false;
  const L = PL.onGround && efcMfReach(me); // one of the Occupier's in front of you: it comes out of the ground (97n)
  if (L) {
    PL.adsWant = false; efcWeaponCheckCancel(); EFC_MINE.cur = { t: 0, lift: L, p: L.p, yaw: PL.yaw, from: me.pos.clone(), mesh: null, stood: !PL.crouchToggle, time: EFC_MF.lift };
    if (EFC_MINE.cur.stood) PL.crouchToggle = true;
    sfxMech('ads'); return true;
  }
  if (!EFC_SCT.on && efcMfAt(me.pos)) { hudMsg('Move up to a mine and face it', 'none', 1.6); return false; } // at the tape, or inside it
  if (efcMineBag() < 0) { hudMsg('No mines in your pack', 'none', 1.6); return false; }
  const x = me.pos.x - Math.sin(PL.yaw) * EFC_MINE.ahead, z = me.pos.z - Math.cos(PL.yaw) * EFC_MINE.ahead, p = PL.onGround ? efcMineSpot(x, z, me.pos.y) : null;
  if (!p || !lineClear(_mineA.set(me.pos.x, me.pos.y + 0.6, me.pos.z), _mineB.set(x, p.y + 0.25, z))) { hudMsg('No room for a mine here', 'none', 1.6); return false; }
  PL.adsWant = false; efcWeaponCheckCancel();
  EFC_MINE.cur = { t: 0, p, yaw: PL.yaw, from: me.pos.clone(), mesh: null, stood: !PL.crouchToggle };
  if (EFC_MINE.cur.stood) PL.crouchToggle = true; // down on one knee for it
  sfxMech('ads'); return true;
}
function efcMineStop() {
  const C = EFC_MINE.cur; if (!C) return; EFC_MINE.cur = null;
  if (C.lift) C.lift.mesh.visible = true;
  if (C.mesh) scene.remove(C.mesh); if (C.stood) PL.crouchToggle = false; if (EFC_MINE.rig) EFC_MINE.rig.group.visible = false;
}
function efcMineDig(k) {
  if (!AU.ready) return; const o = uiOut(0.8), t = AU.ctx.currentTime;
  if (k === 'down') { tn(o, t, 0.12, 120, 60, 'sine', 0.5); nz(o, t, 0.08, 'lowpass', 1400, 400, 0.8, 0.5); } else nz(o, t, 0.24, 'bandpass', rand(1500, 2100), 800, 1.4, 0.28, 0.05);
}
function efcMineLayTick(dt) {
  const C = EFC_MINE.cur, me = PL.ent; if (!C) return;
  const i = C.lift ? 0 : efcMineBag();
  if (i < 0 || !me.alive || efcDowned(me) || !efcMedHoldAllowed() || hyp(me.pos.x - C.from.x, me.pos.z - C.from.z) > EFC_MINE.slack) { efcMineStop(); return; }
  if (C.lift) { efcMfLiftTick(C, dt); return; }
  const was = C.t / EFC_MINE.time; C.t += dt > 0 ? dt : 0; const p = C.t / EFC_MINE.time;
  if (was < EFC_MINE.set && p >= EFC_MINE.set) { C.mesh = efcMineMesh(); C.mesh.position.copy(C.p); C.mesh.rotation.y = C.yaw; scene.add(C.mesh); efcMineDig('down'); }
  if (C.mesh) C.mesh.position.y = C.p.y - EFC_MINE.sink * smoothstep(EFC_MINE.set, 0.85, p); // worked into the ground
  for (const k of [0.68, 0.8]) if (was < k && p >= k) efcMineDig('earth');
  if (p < 1) return;
  if (!efcInvRemove(EFC.inv, i, 1)) { efcMineStop(); return; }
  efcMineStop(); efcMineAdd(C.p, C.yaw, me, EFC_MINE.arm); efcEmit('inv:changed');
  const n = efcMineCount(); hudMsg(n ? `Mine laid, ${n} left` : 'Mine laid, none left', 'ally', 1.8);
}
/* The key goes in front of the medicine key, the hold counts as treatment for the controller (no sprint, aim or laser: 08-player.js) */
const efcMineKeyBase = efcMedKey;
// eslint-disable-next-line no-func-assign
efcMedKey = function (e, down) {
  if (!efcRaidMode() || keyCanon(e.code) !== EFC_MINE.key) return EFC_MINE.cur && down ? keyCanon(e.code) === 'KeyH' || efcMineKeyBase(e, down) : efcMineKeyBase(e, down);
  if (CHAT.open && down) return false;
  if (!down) efcMineStop(); else if (!e.repeat && MATCH.state === 'playing') efcMineStart();
  return true;
};
const efcMineHoldingBase = efcMedHolding;
// eslint-disable-next-line no-func-assign
efcMedHolding = function () { return !!EFC_MINE.cur || efcMineHoldingBase(); };
const efcMineCancelBase = efcMedCancelHold;
// eslint-disable-next-line no-func-assign
efcMedCancelHold = function () { if (EFC_MINE.cur) efcMineStop(); else efcMineCancelBase(); }; // the window lost focus
const efcMineHealBase = efcUirHeal;
// eslint-disable-next-line no-func-assign
efcUirHeal = function () {
  efcMineHealBase(); const C = EFC_MINE.cur; if (!C || !EFC_UIR.on) return;
  $('efcHeal').classList.add('show'); $('efcHealT').textContent = C.lift ? 'Lifting a mine' : 'Laying a mine'; $('efcHealBar').style.transform = `scaleX(${clamp(C.t / (C.time || EFC_MINE.time), 0, 1)})`;
};

/* ---------- Both hands: the mine comes up, goes down to the ground, and the hands push earth over it ---------- */
function efcMineRig() {
  const group = new THREE.Group(), M = gunMaterials(), mine = efcMineMesh(); VM.root.add(group); group.add(mine); mine.castShadow = mine.receiveShadow = false; mine.scale.setScalar(0.82);
  return { group, mine, left: makeArm(M, group, 1), right: makeArm(M, group, -1), S: [new V3(-0.2, -0.24, 0.2), new V3(0.2, -0.24, 0.2)], P: [new V3(-0.52, -0.46, -0.2), new V3(0.52, -0.46, -0.2)], T: [new V3(), new V3()] };
}
const efcMineBandageBase = efcBandageUpdate;
// eslint-disable-next-line no-func-assign
efcBandageUpdate = function () {
  const C = EFC_MINE.cur; if (!C) { efcMineBandageBase(); return; }
  const R = EFC_MINE.rig || (EFC_MINE.rig = efcMineRig()), p = C.lift ? 1 - clamp(C.t / C.time, 0, 1) : clamp(C.t / EFC_MINE.time, 0, 1), up = smoothstep(0, 0.2, p), down = smoothstep(0.26, EFC_MINE.set, p), earth = smoothstep(EFC_MINE.set, 0.7, p), out = smoothstep(0.88, 1, p);
  R.group.visible = true; VM.holder.visible = false; VM.knifeRig.visible = false;
  const y = -0.2 - 0.3 * (1 - up) - 0.16 * down - 0.25 * out, z = -0.52 - 0.08 * down, sweep = earth * Math.sin((p - EFC_MINE.set) * 26) * 0.05;
  R.mine.visible = p < EFC_MINE.set; R.mine.position.set(0, y, z); R.mine.rotation.x = 0.55 * (1 - down);
  R.T[0].set(-0.16 + sweep, y + 0.03, z + 0.03); R.T[1].set(0.16 - sweep, y + 0.03, z + 0.03);
  placeArm(R.left, R.S[0], R.T[0], 0.34, 0.33, R.P[0], 0.05, 0.043, -0.9, 0.15); R.left.hand.userData.set('relaxed');
  placeArm(R.right, R.S[1], R.T[1], 0.34, 0.33, R.P[1], 0.05, 0.043, 0.9, 0.15); R.right.hand.userData.set('relaxed');
};

/* ---------- The raid ---------- */
function efcMineClear() { efcMineStop(); for (const m of EFC_MINE.list.slice()) efcMineDrop(m); EFC_MINE.told = false; }
/* Its shader is compiled at deploy, lit and unlit by the flash lights (89b), not at the first mine or the first shot */
function efcMineWarm() {
  if (EFC_MINE.warm && EFC_MINE.warm.parent === scene) return;
  const m = EFC_MINE.warm = efcMineMesh(); m.name = 'mine warm'; m.position.set(0, -100, 0); m.scale.setScalar(0.001); m.frustumCulled = false; scene.add(m);
}
function efcMineTell() {
  if (EFC_MINE.told || !efcRaidMode() || MATCH.state !== 'playing' || efcMineBag() < 0) return;
  EFC_MINE.told = true; hudMsg(`Hold ${keyLabel(bindOf('mine'))} to lay a mine`, 'ally', 3);
}
/* Convoy ambush: a crate of mines a few steps from the rocket launcher's, on the player's side of the road */
function efcMineConvoy() {
  const C = EFC_AMB.on && EFC_AMB.crates[0]; if (!C) return;
  for (let k = 0; k < 24; k++) { // out of reach of each other: F must never search one while you stand at the other
    const a = k / 12 * TAU, r = k < 12 ? 5.2 : 6.2, id = navNode(C.x + Math.sin(a) * r, C.y, C.z + Math.cos(a) * r); if (id < 0 || NAV.comp[id] !== NAV.mainComp) continue;
    const x = NAV.nx[id], z = NAV.nz[id], d = hyp(x - C.x, z - C.z); if (d < 4.7 || d > 7.5 || Math.abs(NAV.ny[id] - C.y) > 1.5) continue;
    efcCall('world:spawn', 'crate', { x, y: NAV.ny[id], z, yaw: C.yaw || 0 }, [1, 2, 3].map(() => ({ id: EFC_MINE.item, n: 1 })), 'Mine crate'); return;
  }
}
const efcMineLateBase = efcLateWarmTargets;
// eslint-disable-next-line no-func-assign
efcLateWarmTargets = function () { efcMineWarm(); return efcMineLateBase().concat(EFC_MINE.warm); };
efcOn('raid:begin', () => { efcMineClear(); efcMineConvoy(); efcMineTell(); });
efcOn('inv:changed', efcMineTell);
for (const ev of ['raid:over', 'match:left']) efcOn(ev, efcMineClear);
efcOn('died', (v) => { if (v === PL.ent) efcMineStop(); });
efcOn('tick', efcMineTick);
efcProvide('mines:lay', (o) => {
  const owner = o.owner || PL.ent, p = efcMineSpot(o.x, o.z, o.y === undefined ? gy0(o.x, o.z) : o.y); if (!p) return null;
  const m = efcMineAdd(p, o.yaw || 0, owner, 0); m.road = !!o.road; return m.id;
});
efcProvide('mines:list', () => EFC_MINE.list.map((m) => ({ id: m.id, x: m.p.x, y: m.p.y, z: m.p.z, armed: m.armed, owner: m.owner, foe: !!m.foe })));
efcProvide('mines:state', () => (EFC_MINE.cur ? { t: EFC_MINE.cur.t, time: EFC_MINE.cur.time || EFC_MINE.time, lift: !!EFC_MINE.cur.lift } : null));
/* And on the loading screen, in the background, before that (efcRaidWarm, 89f): a mine can be laid in any raid */
efcRaidWarm((W) => W.object(efcMineMesh()));
