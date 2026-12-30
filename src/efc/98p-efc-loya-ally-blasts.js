/* LoYa W57: allied grenadiers, breachers, demolitionists, saboteurs, drone pilots and jammers (22 Dec 2026). The last of Partisan's class abilities
   (island/convoy/abilities.js) on the tables of 98e; tools/dev/efc/test-loya-ally-blasts.mjs checks the numbers. A blast stands to the raid's own
   rocket (97b) as Partisan's stands to its RPG round, as in 98g.
   - 'Lob': a launcher under the barrel. In a fight, over cover, at a hostile the group knows of whom he cannot see himself, or at two together.
   - 'Breach': a hostile is just behind a wall: a charge on it, 3 s; the blast goes off on his side and stuns whoever is there for 2 s.
   - 'Shaped charge' (3 s, loud) and 'Sabotage' (6 s, unheard until it goes off): on a vehicle that stands still or on the enemy radio set. They go by
     themselves when one is close and its gunner is busy elsewhere, and never at a truck, for its cargo; sent there with Move they do
     either. It goes off once your side is clear of it.
   - 'FPV strike' and 'Swarm': the engine's own drone (08e-fpv.js) flown by the pilot, who kneels meanwhile: at vehicles with a gun first, else at a hostile
     out of his own sight. He falls, it falls. With nothing left to hit it comes back.
   - 'Jam': the moment HQ would hear of a post going quiet, or an enemy drone comes near, the enemy's radio and drones within 80 m are dead for 30 s.
     What HQ should have heard arrives when it is over (EFC_AB.held), so a jammer buys time; only the radio set ends it (96d). */
const EFC_AB = {
  // Partisan's rounds (island/convoy/weapons.js) in proportion to its RPG round: radius, damage, damage to a vehicle
  load: { gp: { name: 'Grenade launcher', r: 3 / 3.6, dmg: 90 / 120, veh: 30 / 230 }, gpw: { name: 'Grenade launcher', r: 3 / 3.6, dmg: 78 / 150, veh: 30 / 230 }, // (gpw: the occupier's, 96f: Partisan's own 90 at the centre, the engine adds 12)
    fpv: { name: 'FPV drone', r: 3.2 / 3.6, dmg: 110 / 120, veh: 260 / 230 }, charge: { name: 'Charge', r: 3 / 3.6, dmg: 60 / 120, veh: 1 / 230 } },
  min: 10, raise: 0.7, g: 9.8, speeds: [38, 30, 24, 19], flush: 4, // m, s to aim, m/s2, muzzle speeds to try (the slower, the higher the arc), m within which a blast drives them out
  fresh: 6, wall: 1.3, seek: 18, lead: 30, clear: 7, fuse: 1.5, wait: 5, stun: 2, // s a sighting counts, m of wall a breach goes through, m he goes for a target, from you, room round a charge, s, s a breach waits at most for that
  hold: 2.2, up: 7, dive: 13, gap: 0.6, // s before the first drone is up, m it flies above its target, m from which it dives, s between drones
  jamR: 80, jamUntil: -99, jamAt: null, held: [],
  shells: [], charges: [], mesh: null, tube: null, next: 0,
};
const _abA = new V3(), _abB = new V3(), _abC = new V3();
function efcAbLoad(k) { const L = EFC_AB.load[k]; return { name: L.name, blast: EFC_RPG.blast * L.r, dmg: EFC_RPG.dmg * L.dmg, veh: L.veh }; }
/* A blast of an ally's; V: the vehicle it touches */
function efcAbBurst(who, p, k, V, dir) {
  const W = efcAbLoad(k); EFC_VEH_BLAST.skip = true; try { explode(p, who, W.name, W.blast, W.dmg); } finally { EFC_VEH_BLAST.skip = false; }
  if (V && V.alive) efcVehRocket(V, dir, who, W.veh);
  if (who.efcAlly && efcAcOf(who).has.has('Flush out')) for (const e of entities) if (efcArFoe(e) && hyp(e.pos.x - p.x, e.pos.z - p.z) < EFC_AB.flush) { releaseCover(e); e.decideT = 0; e.atCover = false; }
}
/* Where the group last knew this hostile to be, or null */
function efcAbKnown(e, now) {
  if (efcArMarked(e, now) || efcArSeen(e)) return e.pos;
  for (const o of EFC_ALLY.on) if (o.alive && o.target === e && now - o.lastSeenT < EFC_AB.fresh) return o.lastKnown;
  return null;
}
function efcAbFree(b, K, now) { return !K.task && !K.burst && !K.tube && !K.lob && !K.pilot && b.health > 30 && b.onGround && !b.arms.reload && b.throwT <= 0 && !PL.ent.efcDowned && EFC_ALLY.rescuer !== b && now - b.lastHitT > 0.6; }

/* ---------- The grenade launcher ---------- */
function efcAbShellMesh() {
  if (!EFC_AB.mesh) EFC_AB.mesh = efcWmMerge([[efcWmCyl(0.02, 0.06, 8), 0x8a7a3c, efcWmM(0, 0, -0.02, Math.PI / 2)], [new THREE.CylinderGeometry(0.006, 0.02, 0.035, 8), 0x3a3c36, efcWmM(0, 0, 0.027, Math.PI / 2)]]);
  const m = new THREE.Mesh(EFC_AB.mesh, efcLmMaterial()); m.name = 'lob'; m.castShadow = true; return m;
}
/* The tube under the barrel of a grenadier's rifle, in the gun's own space (barrel along -z) */
function efcAbTube(b) {
  const g = b.model && b.model.gun; if (!g || g.userData.efcGp || b.model.gunKey === 'rpg' || (b.efcAlly && b.efcAlly.kind === 'shotgun')) return; g.userData.efcGp = true;
  if (!EFC_AB.tube) EFC_AB.tube = efcWmMerge([[efcWmCyl(0.021, 0.15, 10), 0x23241f, efcWmM(0, 0, 0, Math.PI / 2)], [efcWmCyl(0.025, 0.03, 10), 0x2e2f29, efcWmM(0, 0, 0.07, Math.PI / 2)], [efcWmBox(0.014, 0.04, 0.02), 0x23241f, efcWmM(0, -0.03, 0.09)], [efcWmBox(0.012, 0.03, 0.09), 0x2e2f29, efcWmM(0, 0.025, 0.01)]]);
  const m = new THREE.Mesh(EFC_AB.tube, efcLmMaterial()), q = b.model.muzzleLocal; m.position.set(q.x, q.y - 0.048, q.z + 0.24); m.castShadow = true; g.add(m);
}
/* The arc from him to p: { v, t } for the flattest shot that nothing is in the way of, or null */
function efcAbArc(b, p) {
  const o = entEye(b, new V3()), dx = p.x - o.x, dz = p.z - o.z, L = hyp(dx, dz), A = EFC_AB; if (L < 1) return null;
  for (const s of A.speeds) for (const high of [0, 1]) {
    const a = A.g * L * L / (2 * s * s), h = p.y + 0.15 - o.y, D = L * L - 4 * a * (a + h); if (D < 0) continue;
    const tan = (L + (high ? 1 : -1) * Math.sqrt(D)) / (2 * a), cos = 1 / Math.sqrt(1 + tan * tan); if (tan > 3.2) continue; // steeper than 73 degrees: no
    const vh = s * cos, v = new V3(dx / L * vh, s * cos * tan, dz / L * vh), t = L / vh, n = Math.max(6, Math.ceil(L / 3)); let ok = true;
    _abA.copy(o).addScaledVector(_abC.copy(v).normalize(), 0.5);
    for (let i = 1; i <= n && ok; i++) {
      const q = i / n * t * 0.985; _abB.set(o.x + v.x * q, o.y + v.y * q - A.g * q * q / 2, o.z + v.z * q); if (i === 1 && _abB.distanceTo(o) < 0.6) continue;
      const d = _abC.copy(_abB).sub(_abA), l = d.length(); d.divideScalar(l || 1);
      if (rayWorld(_abA.x, _abA.y, _abA.z, d.x, d.y, d.z, l, 1) || (i < 4 && efcAcFriend(b, _abA, d, l))) ok = false; _abA.copy(_abB);
    }
    if (ok) return { v, t, o };
  }
  return null;
}
function efcAbLobPick(b, now) {
  const S = EFC_AC.act.Lob, W = efcAbLoad('gp'), F = entities.filter(efcArFoe), L = [];
  for (const e of F) { const p = efcAbKnown(e, now); if (p) L.push({ e, p }); }
  let best = null, n = 0;
  for (const { e, p } of L) {
    const d = hyp(p.x - b.pos.x, p.z - b.pos.z); if (d < EFC_AB.min || d > S.range || !efcAllyInSector(b, { pos: p })) continue;
    const k = L.filter((o) => o.p.distanceTo(p) < W.blast * 0.7).length, own = b.visible && b.target === e; if (k <= n || (own && k < 2)) continue; // one he sees is for the rifle
    const a = efcAbArc(b, p); if (!a || !efcArClearOf(b, p, W.blast, a.t)) continue;
    best = { p: p.clone() }; n = k;
  }
  return best;
}
function efcAbThump(p) { if (!AU.ready) return; const o = auOut(p, 0.3, 1), t = AU.ctx.currentTime; tn(o, t, 0.16, 190, 70, 'sine', 0.8); nz(o, t, 0.12, 'bandpass', 700, 300, 1, 0.7); } // a launcher's hollow thump
/* The round leaves the tube along the arc a (efcAbArc); load: a row of EFC_AB.load. Also the occupier's grenadier (96f) */
function efcAbFire(b, a, load) {
  const now = MATCH.time, mesh = efcAbShellMesh(), p = a.o.addScaledVector(a.v.clone().normalize(), 0.5); scene.add(mesh); mesh.position.copy(p);
  EFC_AB.shells.push({ who: b, load, p, v: a.v, t: 0, mesh }); b.lastShotT = now; soundEvents.push({ pos: p.clone(), team: b.team, squad: b.squad, who: b, t: now, loud: true });
  efcAbThump(p);
  for (let i = 0; i < 4; i++) FX.smoke.spawn(p.x, p.y, p.z, a.v.x * 0.05 + rand(-0.3, 0.3), rand(0.1, 0.5), a.v.z * 0.05 + rand(-0.3, 0.3), rand(0.5, 1), 0.1, rand(0.4, 0.7), 0.75, 0.74, 0.7, 0.35, 0, -0.05, 1.2, rand(-1, 1));
}
function efcAbLobTick(b, K, now) {
  efcAbTube(b);
  const Q = K.lob;
  if (!Q) {
    if (now < (K.lookL || 0) || !efcAcReady(b, 'Lob') || !efcAllyFree(b) || !efcAbFree(b, K, now)) return;
    K.lookL = now + 0.6; const P = efcAbLobPick(b, now); if (P) { K.lob = Object.assign(P, { t: now }); b.forceDecide = true; } return;
  }
  if (now - Q.t > 2.5 || !efcAllyFree(b)) { K.lob = null; b.forceDecide = true; return; }
  if (Q.fired) { if (now - Q.fired > 0.4) { K.lob = null; b.forceDecide = true; } return; }
  if (now - Q.t < EFC_AB.raise || Math.abs(angDiff(b.yaw, Math.atan2(-(Q.p.x - b.pos.x), -(Q.p.z - b.pos.z)))) > 0.15) return;
  const a = efcAbArc(b, Q.p); if (!a || !efcArClearOf(b, Q.p, efcAbLoad('gp').blast, a.t)) return; // looked at again: he waits, then gives up
  Q.fired = now; efcAcUse(b, 'Lob'); efcAbFire(b, a, 'gp');
  efcAllyLog('blast', { who: b.name, name: 'Lob', p: Q.p.toArray() });
}
function efcAbShellsTick(dt) {
  const L = EFC_AB.shells;
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i]; s.t += dt; s.v.y -= EFC_AB.g * dt / 2; const d = s.v.clone(), l = d.length() * dt; d.normalize(); s.v.y -= EFC_AB.g * dt / 2;
    const h = efcVehRay(null, s.p, d, l, s.who); s.p.copy(h.p); s.mesh.position.copy(s.p); s.mesh.lookAt(_abA.copy(s.p).add(d));
    if (!h.e && !h.w && s.t < 8 && s.p.y > -20) continue;
    scene.remove(s.mesh); L.splice(i, 1); efcAbBurst(s.who, s.p.clone().addScaledVector(d, -0.15), s.load, h.w ? efcVehAt(h.p) : null, d);
  }
}

/* ---------- Charges: on a wall, a vehicle, the radio set ---------- */
function efcAbSolid(x, y, z) { return queryBoxes(x - 0.05, z - 0.05, x + 0.05, z + 0.05).some((c) => c.y0 < y && c.y1 > y && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1); }
/* A hostile behind a wall from him: { at: the wall, out: just behind it, stand } or null */
function efcAbWall(b, now) {
  const S = EFC_AC.act.Breach;
  for (const e of entities) {
    if (!efcArFoe(e) || Math.abs(e.pos.y - b.pos.y) > 1.2) continue; const p = efcAbKnown(e, now); if (!p) continue;
    const L = hyp(p.x - b.pos.x, p.z - b.pos.z); if (L > S.range || L < 1.5 || (b.visible && b.target === e)) continue;
    const d = new V3((p.x - b.pos.x) / L, 0, (p.z - b.pos.z) / L), y = b.pos.y + 1.1, w = rayWorld(b.pos.x, y, b.pos.z, d.x, 0, d.z, L, 1); if (!w || w.prop || w.t > L - 0.3) continue;
    if (![0.5, -0.5].every((s) => { const v = rayWorld(b.pos.x - d.z * s, y, b.pos.z + d.x * s, d.x, 0, d.z, L, 1); return v && Math.abs(v.t - w.t) < 0.8; })) continue; // a trunk or a post is no wall
    const at = new V3(b.pos.x + d.x * w.t, y, b.pos.z + d.z * w.t); let out = null;
    if (efcVehAt(at) || hyp(p.x - at.x, p.z - at.z) > S.r) continue;
    for (let s = 0.15; s <= EFC_AB.wall && !out; s += 0.1) { const x = at.x + d.x * s, z = at.z + d.z * s, x2 = x + d.x * 0.15, z2 = z + d.z * 0.15; if (!efcAbSolid(x, y, z) && !efcAbSolid(x2, y - 0.2, z2) && !efcAbSolid(x2, y + 0.15, z2)) out = new V3(x2, y - 0.2, z2); }
    if (!out) continue; _abA.set(out.x, out.y + 0.35, out.z); // where the engine's blast looks from (explode), at his chest or his head
    if (!lineClear(_abA, _abB.set(p.x, p.y + 1.1, p.z)) || !lineClear(_abA, _abB.set(p.x, p.y + 0.8, p.z))) continue; // (something behind it would take the blast, also when he crouches)
    const stand = new V3(at.x - d.x * 0.75, b.pos.y, at.z - d.z * 0.75); stand.y = groundHeight(stand.x, stand.z, b.pos.y + 0.6, 0.1);
    if (Math.abs(stand.y - b.pos.y) < 0.6 && botSpotFree(stand.x, stand.z, stand.y, false)) return { at, out, stand };
  }
  return null;
}
/* Where he kneels for a vehicle: beside or behind it, whichever is nearest and free */
function efcAbBeside(V, b) {
  const [a, w] = V.K.half, S = [[0, 1], [0, -1], [-1, 0], [0.5, 1], [0.5, -1], [-0.5, 1], [-0.5, -1]].map(([f, s]) => new V3(V.x + V.ux * f * (Math.abs(s) ? a : a + 0.8) - V.uz * s * (w + 0.7), 0, V.z + V.uz * f * (Math.abs(s) ? a : a + 0.8) + V.ux * s * (w + 0.7)));
  for (const p of S) p.y = groundHeight(p.x, p.z, V.y + 0.8, 0.1);
  return S.filter((p) => Math.abs(p.y - V.y) < 0.8 && botSpotFree(p.x, p.z, p.y, false)).sort((p, q) => p.distanceTo(b.pos) - q.distanceTo(b.pos))[0] || null;
}
function efcAbMined(o) { return EFC_AB.charges.some((c) => c.on === o) || EFC_ALLY.on.some((a) => { const K = a.efcAlly.ac; return K && K.task && K.task.on === o; }); }
/* The task: a charge of name on o (a vehicle, or the radio set) */
function efcAbCharge(b, name, o) {
  const set = !o.K, S = EFC_AC.act[name], stand = set ? new V3(o.x + Math.sin(o.yaw) * 1.05, o.y, o.z + Math.cos(o.yaw) * 1.05) : efcAbBeside(o, b); if (!stand) return null;
  const at = set ? o.at.clone() : new V3(clamp(stand.x, o.box.x0, o.box.x1), o.y + 0.75, clamp(stand.z, o.box.z0, o.box.z1));
  return { name, on: o, jobs: [{ at, stand, dur: S.works, set: (who) => efcAbArm({ on: o, at, who, name }) }] };
}
function efcAbArm(c) {
  const m = new THREE.Mesh(efcMineGeo(), efcLmMaterial()); m.scale.setScalar(0.7); m.position.copy(c.at); m.name = 'charge'; m.castShadow = true;
  const o = c.on, n = c.dir || (o.K ? _abA.set(c.at.x - o.x, 0, c.at.z - o.z) : _abA.set(Math.sin(o.yaw), 0, Math.cos(o.yaw))); if (o && o.K) { if (Math.abs(n.x * o.uz - n.z * o.ux) > o.K.half[1] - 0.2) n.set(o.uz, 0, -o.ux).multiplyScalar(Math.sign(n.x * o.uz - n.z * o.ux) || 1); else n.set(-o.ux, 0, -o.uz); }
  m.quaternion.setFromUnitVectors(UP, _abB.copy(n).normalize()); scene.add(m);
  EFC_AB.charges.push(Object.assign(c, { mesh: m, blowAt: MATCH.time + EFC_AB.fuse, told: false, off: o && o.K ? [c.at.x - o.x, c.at.z - o.z] : null }));
  if (o && c.who.efcAlly) c.who.efcAlly.order = { type: 'follow' }; // away from it
}
function efcAbChargesTick(now) {
  for (const c of EFC_AB.charges.slice()) {
    const V = c.on && c.on.K ? c.on : null; if (V && c.off) { c.at.x = V.x + c.off[0]; c.at.z = V.z + c.off[1]; c.mesh.position.copy(c.at); }
    if (V && !V.alive) { efcAbDrop(c); continue; }
    if (now < c.blowAt) continue;
    if (!c.on && now < c.blowAt + EFC_AB.wait && efcAbInBlast(c)) continue; // a breach: whoever the blast would reach gets out of the way first
    if (c.on) { // your side out of the way first
      const near = (e) => e.alive && !e.off && allied(e, c.who) && Math.abs(e.pos.y - c.at.y) < 4 && (V ? efcVehGap(V, e.pos) : hyp(e.pos.x - c.at.x, e.pos.z - c.at.z)) < EFC_AB.clear;
      if (near(PL.ent) && !c.told) { c.told = true; hudMsg(`Charge set on ${V ? 'the ' + V.K.name.replace(/^[A-Z][a-z]/, (s) => s.toLowerCase()) : 'their radio'}. Get clear`, 'ally', 3); }
      if (entities.some(near)) continue;
    }
    efcAbDrop(c); const S = EFC_AC.act[c.name], who = c.who; efcAllyLog('blast', { who: who.name, name: c.name, p: c.at.toArray() });
    if (c.name === 'Breach') {
      efcAbBurst(who, c.out, 'charge'); efcAcPin(c.out, S.r, S.amount, now + EFC_AB.stun);
      for (const e of entities) if (efcArFoe(e) && hyp(e.pos.x - c.out.x, e.pos.z - c.out.z) < S.r && Math.abs(e.pos.y - who.pos.y) < 2) e.blindT = Math.max(e.blindT || 0, now + EFC_AB.stun);
      explosionFx(c.at, 0.5); continue;
    }
    EFC_VEH_BLAST.skip = true; try { explode(c.at.clone(), who, EFC_AB.load.charge.name, 2.5, 60); } finally { EFC_VEH_BLAST.skip = false; }
    if (V) efcVehHit(V, EFC_VEH_ROCKET.side * S.charge * EFC_AB.load.charge.veh, who, 'charge'); else if (EFC_CUT.set === c.on && !EFC_CUT.down) efcCutHurt(S.charge, who);
    efcAllyHeat('charge');
  }
}
/* Somebody of your side in reach of a breach's blast, on the open side of the hole */
function efcAbInBlast(c) {
  const r = efcAbLoad('charge').blast + 0.5;
  return entities.some((e) => e.alive && !e.off && allied(e, c.who) && e.pos.distanceTo(c.out) < r && lineClear(c.out, entChest(e, _abC)));
}
/* Where the breacher waits for his charge: back from the wall and to a side, or null */
function efcAbBack(w) {
  const x = w.stand.x - w.at.x, z = w.stand.z - w.at.z, a0 = Math.atan2(x, z);
  for (const L of [4, 3]) for (const a of [0.9, -0.9, 0.5, -0.5, 1.3, -1.3, 0]) {
    const p = new V3(w.stand.x + Math.sin(a0 + a) * L, 0, w.stand.z + Math.cos(a0 + a) * L); p.y = groundHeight(p.x, p.z, w.stand.y + 0.6, 0.1);
    if (Math.abs(p.y - w.stand.y) < 0.6 && botSpotFree(p.x, p.z, p.y, false) && navWalkable(w.stand, p)) return p;
  }
  return null;
}
function efcAbBreach(w) {
  const jobs = [{ at: w.at, stand: w.stand, dur: EFC_AC.act.Breach.works, set: (who) => efcAbArm({ on: null, at: w.at, out: w.out, dir: new V3(w.stand.x - w.at.x, 0, w.stand.z - w.at.z), who, name: 'Breach' }) }], back = efcAbBack(w);
  if (back) jobs.push({ at: w.at, stand: back, dur: 0.1, back: true, set: () => {} });
  return { name: 'Breach', jobs };
}
function efcAbDrop(c) { const i = EFC_AB.charges.indexOf(c); if (i >= 0) EFC_AB.charges.splice(i, 1); scene.remove(c.mesh); }
/* What a breacher or a saboteur could do now */
function efcAbPlan(b, K, now) {
  const A = EFC_AB, O = b.efcAlly.order, me = PL.ent, name = ['Shaped charge', 'Sabotage'].find((n) => K.has.has(n));
  if (O.blow) { if (O.blow.K ? O.blow.alive : !EFC_CUT.down) return name && efcAcReady(b, name) && !efcAbMined(O.blow) ? efcAbCharge(b, name, O.blow) : null; O.blow = null; }
  if (K.has.has('Breach') && efcAcReady(b, 'Breach') && efcAllyFree(b) && O.type !== 'attack') { const w = efcAbWall(b, now); if (w && hyp(w.stand.x - b.pos.x, w.stand.z - b.pos.z) < 7) return efcAbBreach(w); }
  if (!name || !efcAcReady(b, name) || O.type !== 'follow' || b.pos.distanceTo(me.pos) > A.lead) return null;
  const near = (o) => hyp(o.x - b.pos.x, o.z - b.pos.z) < A.seek && Math.abs(o.y - b.pos.y) < 3 && !efcAbMined(o), R = EFC_CUT.set;
  if (R && !EFC_CUT.down && near(R)) { _abA.set(b.pos.x, b.pos.y + 1.5, b.pos.z); if (lineClear(_abA, _abB.set(R.x + Math.sin(R.yaw) * 0.6, R.y + 1.2, R.z + Math.cos(R.yaw) * 0.6)) || hyp(R.x - me.pos.x, R.z - me.pos.z) < 8) return efcAbCharge(b, name, R); }
  if (efcConvoyMap() && !EFC_ALLY.sprung) return null; // the column first drives into the ambush
  const V = efcArVehicles().find((v) => v.v < 0.1 && !v.want && near(v) && !(v.tgt && v.seen > 0 && (v.tgt === b || efcVehGap(v, v.tgt.pos) < 6))); return V ? efcAbCharge(b, name, V) : null;
}
function efcAbChargeTick(b, K, dt, now) {
  if (K.task) {
    const j = K.task.jobs && K.task.jobs[0]; if (!j) return;
    if (j.back && now - K.task.t > 4) { efcAwStop(b); return; } // (the way back is shut: he stays where he got to)
    if (j.set && K.task.work > 0) { // the paths end a step short of a hull: he shuffles up until his hands reach it
      const x = j.stand.x - b.pos.x, z = j.stand.z - b.pos.z, d = hyp(x, z), k = Math.min(1, dt / Math.max(d, 0.01)); if (d > 0.1 && d < 1.8 && botSpotFree(b.pos.x + x * k, b.pos.z + z * k, b.pos.y, false)) { b.pos.x += x * k; b.pos.z += z * k; }
    }
    efcAwWork(b, K, dt, now); return;
  }
  if (now < (K.lookW || 0) || !efcAbFree(b, K, now) || (b.visible && b.target && b.target.alive)) return;
  K.lookW = now + 0.7; const Q = efcAbPlan(b, K, now); if (!Q) return;
  delete b.efcAlly.order.settled; K.task = Object.assign(Q, { e: { pos: Q.jobs[0].at }, work: 0, t: now }); efcAwGo(b, Q.jobs[0].stand, 0.45);
}
/* Move onto a vehicle or the radio set is an order to blow it up */
function efcAbTargetAt(p) {
  if (!p) return null; const R = EFC_CUT.set; if (R && !EFC_CUT.down && hyp(p.x - R.x, p.z - R.z) < 1.4 && Math.abs(p.y - R.y) < 2) return R;
  return EFC_VEH.list.find((V) => V.alive && V.root.visible && efcVehGap(V, p) < 0.8 && Math.abs(p.y - V.y) < 4) || null;
}
function efcAbCan(b) { const h = b.efcAlly && b.efcAlly.id && b.alive && !b.off ? efcAcOf(b).has : null; return !!h && (h.has('Shaped charge') || h.has('Sabotage')); }
const efcAbOrder0 = efcAllyOrder;
efcAllyOrder = function (o, list) {
  const n = efcAbOrder0(o, list), t = o.type === 'move' && efcAbTargetAt(o.at);
  for (const b of list || EFC_ALLY.on) { const K = b.efcAlly && b.efcAlly.ac; if (K) K.lob = null; if (t && efcAbCan(b)) b.efcAlly.order.blow = t; }
  return n;
};
const efcAbPick0 = efcOrdPick;
efcOrdPick = function (i) {
  const O = EFC_ORD, was = O.pick; efcAbPick0(i); if (i === was || i < 0 || !O.ctx || EFC_ORD_LIST[i][0] !== 'move' || !efcAbTargetAt(O.ctx.at)) return;
  const L = (O.ctx.one ? [O.ctx.one] : efcOrdAllies()).filter(efcAbCan); if (L.length) $('efcOrdersTo').innerHTML += '<br>' + (O.ctx.one || efcOrdAllies().length === 1 ? 'Sets a charge' : `${esc(L[0].efcAlly.name)} sets a charge`);
};

/* ---------- Strike drones ---------- */
/* What a pilot flies at: a vehicle with a gun, else a known hostile he does not see himself; not one another drone is on */
function efcAbStrikeAt(b, now, range, own) {
  const taken = (o) => DRONES.some((d) => d.efcAt === o && d !== own), from = own ? own.pos : b.pos;
  const V = efcArVehicles().filter((v) => hyp(v.x - b.pos.x, v.z - b.pos.z) < range && !taken(v) && !efcAbMined(v)).sort((x, y) => hyp(x.x - from.x, x.z - from.z) - hyp(y.x - from.x, y.z - from.z))[0]; if (V) return V;
  return entities.filter((e) => efcArFoe(e) && !taken(e) && !(b.visible && b.target === e) && efcAbKnown(e, now) && e.pos.distanceTo(b.pos) < range && e.pos.distanceTo(b.pos) > EFC_AB.min).sort((x, y) => x.pos.distanceTo(from) - y.pos.distanceTo(from))[0] || null;
}
function efcAbPilotTick(b, K, now) {
  const Q = K.pilot, A = EFC_AB;
  if (!Q) {
    if (now < (K.lookD || 0) || !efcAllyFree(b) || !efcAbFree(b, K, now) || (b.visible && b.target && b.target.alive && b.pos.distanceTo(b.target.pos) < 25)) return;
    K.lookD = now + 0.8; if (roofAbove(b.pos.x, b.pos.y + 2.2, b.pos.z, 12)) return; // under a roof it has nowhere to go
    for (const name of ['Swarm', 'FPV strike']) {
      if (!efcAcReady(b, name)) continue; const t = efcAbStrikeAt(b, now, EFC_AC.act[name].range); if (!t) continue;
      K.pilot = { name, t: now, n: 0, of: EFC_AC.act[name].drones, up: [], at: t }; b.forceDecide = true; efcAllyRoam(b); b.goal = b.path = null; return;
    }
    return;
  }
  Q.up = Q.up.filter((d) => !d.dead);
  if (!Q.n && (now - b.lastHitT < 0.5 || !efcAllyFree(b))) { K.pilot = null; K.lookD = now + 3; b.forceDecide = true; return; }
  if (Q.n < Q.of && now - Q.t > A.hold + Q.n * A.gap) {
    if (!Q.n) efcAcUse(b, Q.name); const t = efcAbStrikeAt(b, now, EFC_AC.act[Q.name].range) || (Q.n ? null : Q.at); Q.n++;
    if (t) { const d = fpvSpawn(b, new V3(b.pos.x, b.pos.y + 2, b.pos.z), b.yaw, 0.3, true); Object.assign(d, { ai: true, efcAt: t, efcAb: true }); d.vel.set(0, 4, 0); Q.up.push(d); efcAllyLog('blast', { who: b.name, name: Q.name, veh: t.K ? t.kind : null }); }
  }
  if ((Q.n >= Q.of && !Q.up.length) || EFC_ALLY.rescuer === b) { K.pilot = null; b.forceDecide = true; }
}
/* The engine's bot flight (fpvAi) towards what the pilot chose; a vehicle is no soldier to the engine */
const efcAbAi0 = fpvAi;
fpvAi = function (d, dt) {
  if (!d.efcAb) { efcAbAi0(d, dt); return; }
  const A = EFC_AB, b = d.owner, now = MATCH.time, want = _abC; let t = d.efcAt;
  if (!b.alive) { d.ai = false; return; } // it falls with its pilot (fpvStep)
  if (!t || !t.alive || t.off || (d.tgtT -= dt) <= 0) { d.tgtT = 0.7; if (!t || !t.alive || t.off) t = d.efcAt = efcAbStrikeAt(b, now, 150, d); }
  if (t && t.K && efcVehGap(t, d.pos) < 0.6 && d.pos.y < t.y + t.K.h + 0.7) { d.boom = true; return; } // a contact fuse: the engine only counts a fast knock
  if (d.t < 0.7) want.set(0, 1, 0);
  else {
    const c = _abA; if (!t) c.set(b.pos.x, b.pos.y + 1.6, b.pos.z); else if (t.K) c.set(t.x, t.y + t.K.h * 0.6, t.z); else entChest(t, c);
    const hd = hyp(c.x - d.pos.x, c.z - d.pos.z);
    if (!t && hd < 2 && Math.abs(d.pos.y - c.y) < 1.5) { d.efcHome = true; want.set(0, 0, 0); }
    else {
      const sees = t && t.K ? efcVehThrough(t, () => lineClear(d.pos, c)) : lineClear(d.pos, c), ok = !t || !t.K || efcArClearOf(b, new V3(t.x, t.y, t.z), t.K.half[1] + EFC_AR.wreck, 0.5);
      d.stuckT = d.vel.length() < 1.5 && d.t > 1.5 && ok ? (d.stuckT || 0) + dt : 0; if (d.stuckT > 1.2) { d.stuckT = 0; d.side = (d.side || 0) + Math.PI / 2; }
      if (hd < A.dive && sees && ok) want.subVectors(c, d.pos).normalize();
      else if (hd < A.dive && ok) { const a = Math.atan2(d.pos.x - c.x, d.pos.z - c.z) + (d.side || 0), r = t && t.K ? 7 : 5; want.set(c.x + Math.sin(a) * r - d.pos.x, c.y + 0.6 - d.pos.y, c.z + Math.cos(a) * r - d.pos.z).normalize(); }
      else { want.set(ok || hd > 6 ? c.x - d.pos.x : 0, c.y + A.up - d.pos.y, ok || hd > 6 ? c.z - d.pos.z : 0); if (want.length() > 1) want.normalize(); if (rayWorld(d.pos.x, d.pos.y, d.pos.z, want.x, want.y, want.z, 7, 1)) want.set(want.x * 0.15, 1, want.z * 0.15).normalize(); }
    }
  }
  const l = want.length(); if (l > 0.05) { d.yaw = Math.atan2(-want.x, -want.z); d.pitch = Math.asin(clamp(want.y / l, -1, 1)); }
  d.in.fw = Math.min(1, l); d.in.st = 0; d.in.up = 0; d.in.boost = false;
};
const efcAbEnd0 = fpvEnd;
fpvEnd = function (d, boom, send) {
  if (!d.efcAb || !boom || d.dead) { efcAbEnd0(d, boom, send); return; }
  const near = EFC_VEH.list.find((V) => V.alive && efcVehGap(V, d.pos) < 0.9 && d.pos.y < V.y + V.K.h + 1), p = d.pos.clone(), v = d.vel.clone().normalize(), who = d.owner; fpvRemove(d);
  if (d.t < FPV.life) efcAbBurst(who, p, 'fpv', near, v); else { explosionFx(p, 0.35); sfxExplosion(p, 0.35); } // an empty battery: it only drops
};

/* ---------- The jammer ---------- */
function efcAbJammed() { return MATCH.time < EFC_AB.jamUntil; }
/* Somebody who can jam within reach of p, or null */
function efcAbJammer(p) { return EFC_ALLY.on.find((b) => b.alive && !b.off && !PL.ent.efcDowned && efcAcReady(b, 'Jam') && (!p || hyp(b.pos.x - p.x, b.pos.z - p.z) < EFC_AB.jamR)) || null; }
function efcAbWhine() { if (!AU.ready) return; const o = uiOut(0.5), t = AU.ctx.currentTime; nz(o, t, 0.7, 'bandpass', 2200, 1400, 3, 0.4, 0.05); tn(o, t, 0.6, 900, 1500, 'sawtooth', 0.05); } // the jammer comes on
function efcAbJam(b) {
  const A = EFC_AB, now = MATCH.time; efcAcUse(b, 'Jam'); A.jamUntil = now + EFC_AC.act.Jam.jam; A.jamAt = b.pos.clone(); hudMsg('Their radio is jammed for 30 seconds', 'ally', 3);
  efcAbWhine();
  efcAllyLog('jam', { who: b.name });
}
/* HQ is about to hear of post: is the air dead, or does somebody jam it now? The radio operator (96e) asks when his call ends */
function efcAbJamFor(post) { if (efcAbJammed()) return true; const b = efcAbJammer(post && post.x !== undefined ? post : null); if (b) efcAbJam(b); return !!b; }
efcProvide('radio:jam', efcAbJamFor); efcProvide('radio:jammed', efcAbJammed);
const efcAbHeat0 = efcEscHeat, efcAbMortar0 = efcEscMortarCall, efcAbDrone0 = efcEscDroneCall, efcAbLost0 = efcLostCall;
efcEscHeat = function (n, why, post) {
  const A = EFC_AB; if (EFC_CUT.down || !EFC_ALLY.on.length) { efcAbHeat0(n, why, post); return; }
  if (n > 0) efcAbJamFor(post);
  if (efcAbJammed()) A.held.push([n, why, post]); else efcAbHeat0(n, why, post);
};
efcEscMortarCall = function () { return efcAbJammed() ? false : efcAbMortar0(); };
efcEscDroneCall = function () { return efcAbJammed() ? false : efcAbDrone0(); };
efcLostCall = function (p, now) { if (!efcAbJammed()) efcAbLost0(p, now); }; // (Partisan: a message on its way is lost)
function efcAbJamTick() {
  const A = EFC_AB; if (!efcAbJammed()) { if (A.held.length) for (const h of A.held.splice(0)) efcAbHeat0(...h); }
  for (const d of DRONES.slice()) {
    if (d.dead || allied(d.owner, PL.ent)) continue;
    if (!efcAbJammed() && d.t > 1) { const b = efcAbJammer(d.pos); if (b && EFC_ALLY.on.concat(PL.ent).some((e) => e.alive && e.pos.distanceTo(d.pos) < 60)) efcAbJam(b); }
    if (efcAbJammed() && hyp(d.pos.x - A.jamAt.x, d.pos.z - A.jamAt.z) < A.jamR) fpvEnd(d, false);
  }
}

/* ---------- Standing still for it ---------- */
const efcAbDecide0 = decideTactic;
decideTactic = function (b, now) { const K = b.efcAlly && b.efcAlly.ac; if (!(K && (K.lob || K.pilot))) efcAbDecide0(b, now); };
const efcAbTurn0 = efcWardenTurn;
efcWardenTurn = function (b, faceYaw, now, dt) {
  const K = b.efcAlly && b.efcAlly.ac, p = K && (K.lob ? K.lob.p : K.pilot && K.pilot.at && K.pilot.at.alive ? efcArAt(K.pilot.at) : null); if (p) faceYaw = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z));
  return efcAbTurn0(b, faceYaw, now, dt);
};
const efcAbDrive0 = efcStaggerDrive;
efcStaggerDrive = function (b, I, now) {
  const K = b.efcAlly && b.efcAlly.ac;
  if (K && (K.lob || K.pilot)) { I.mx = I.mz = 0; I.sprint = I.jump = I.fire = I.firePressed = I.reload = false; I.crouch = !!K.pilot; I.ads = !!K.lob; b.pitch = K.lob ? 0.5 : -0.35; }
  if (K && K.task && K.task.work > 0 && K.task.jobs && K.task.jobs[0].set) { I.mx = I.mz = 0; I.sprint = I.jump = false; I.crouch = true; }
  efcAbDrive0(b, I, now);
};

/* ---------- Every logic step ---------- */
function efcAbTick(dt) {
  const S = EFC_ALLY, now = MATCH.time; efcAbShellsTick(dt || 0); if (!S.on.length || !efcRaidLive()) return;
  efcAbChargesTick(now); efcAbJamTick();
  for (const b of S.on) {
    if (!b.alive || b.off) continue; const K = efcAcOf(b), h = K.has;
    if (h.has('Breach') || h.has('Sabotage')) efcAbChargeTick(b, K, dt, now);
    if (h.has('Lob')) efcAbLobTick(b, K, now);
    if (h.has('FPV strike')) { efcAbPilotTick(b, K, now); for (const d of DRONES) if (d.owner === b && d.efcHome) fpvRemove(d); }
  }
}
efcOn('tick', efcAbTick);
efcOn('died', (v) => { const K = v.efcAlly && v.efcAlly.ac; if (K) K.lob = K.pilot = null; });
function efcAbClear() {
  const A = EFC_AB; for (const s of A.shells) scene.remove(s.mesh); A.shells.length = 0; for (const c of A.charges.slice()) efcAbDrop(c);
  for (const d of DRONES.slice()) if (d.efcAb) fpvRemove(d); A.held.length = 0; A.jamUntil = -99;
}
for (const ev of ['raid:placed', 'match:left', 'raid:over']) efcOn(ev, efcAbClear);
efcOn('raid:begin', () => { if (EFC_ALLY.on.some((b) => efcAcOf(b).has.has('FPV strike')) && AU.ctx && SFX_PACKS.series) sfxLoad('series'); });
/* On the loading screen (89f): the round, the tube and the drone, when somebody brings them */
efcRaidWarm((W) => {
  const has = (n) => efcAllyPlan().some((a) => efcAcKit(a.class).has.has(n));
  if (has('Lob')) W.object(efcAbShellMesh());
  if (has('FPV strike')) W.object(fpvMesh());
});
