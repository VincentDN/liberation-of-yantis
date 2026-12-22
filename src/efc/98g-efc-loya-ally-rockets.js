/* LoYa W35: allies scout and fire rockets (22 Dec 2026). The rest of Partisan's class abilities that fit a raid, on the tables of
   98e-efc-loya-ally-classes.js (names, cooldowns, ranges and classes are Partisan's; test-loya-ally-rockets.mjs checks them).
   - Rockets ('Rocket', 'Tandem round', 'Guided missile'): the raid's own rocket and vehicle rules (97b, 97). The ally takes the launcher off his
     back, turns, checks, fires. Vehicles with a gun first: while one is about, no rocket goes at soldiers. Otherwise a plain rocket at two or
     more hostiles standing together. Never at a truck: what it carries is worth having.
   - He does not fire when you or another ally could be in the blast by the time it lands (running), beside a vehicle that may blow up, or in
     the rocket's way; he looks again at the last moment. The engine spares friends from a blast; a vehicle going up does not.
   - Scouting ('Scout ahead', 'Mark route', 'Recon drone', 'Overwatch', 'Laser mark', 'Listen in'): hostiles round a point get a mark you see through
     walls, and every ally knows where they are. An ally does it only when there is somebody new to report, so a call always means contact.
   Marks follow the hostile as in Partisan. Scouting works before the fight too; rockets wait for it (efcAllyFree). */
const EFC_AR = {
  // against the plain rocket: Partisan's own rounds (island/convoy/weapons.js) in proportion to its RPG round
  load: { rpg: { name: 'RPG-7', r: 1, dmg: 1, veh: 1 }, tandem: { name: 'Tandem round', r: 1, dmg: 130 / 120, veh: 380 / 230 }, atgm: { name: 'Guided missile', r: 4 / 3.6, dmg: 150 / 120, veh: 600 / 230 } },
  aim: 1.1, late: 3, stow: 0.7, // seconds: launcher up and on target, gives up, launcher away
  min: 12,          // m: closest target
  wreck: 4.5,       // m beside a hull that its explosion reaches (efcVehKill)
  spare: 1.5, run: 6.5, // room round a friend: metres, and metres a second for as long as the rocket flies
  group: 2,         // hostiles in one blast that are worth a rocket
  marks: new Map(), // hostile or vehicle -> marked until
  els: [], shown: 0, next: 0, from: 4, // seconds into the raid before anyone reports
};

/* ---------- Scouting ---------- */
function efcArFoe(e) { return e.alive && !e.off && !e.isPlayer && !allied(e, PL.ent); }
function efcArFoes() { return entities.filter(efcArFoe).concat(EFC_VEH.list.filter((V) => V.alive && V.root.visible && V.K.gun)); }
function efcArAt(o) { return o.K ? new V3(o.x, o.y, o.z) : o.pos; }
function efcArMarked(o, now) { return (EFC_AR.marks.get(o) || -1) > now; }
function efcArSeen(o) { return EFC_ALLY.on.some((b) => b.alive && b.visible && b.target === o); }
/* Marks everybody within r of c; the allies know where they are (Partisan's addBelief) */
function efcArReveal(c, r, secs) {
  const now = MATCH.time, L = efcArFoes().filter((o) => { const p = efcArAt(o); return hyp(p.x - c.x, p.z - c.z) <= r; });
  for (const o of L) EFC_AR.marks.set(o, Math.max(EFC_AR.marks.get(o) || 0, now + secs));
  for (const b of EFC_ALLY.on) {
    if (!b.alive || b.visible) continue;
    const e = L.filter((o) => !o.K).sort((x, y) => x.pos.distanceTo(b.pos) - y.pos.distanceTo(b.pos))[0]; if (!e) continue;
    b.target = e; b.lastKnown.copy(e.pos); b.lastSeenT = now; b.chaseE = e; b.contactT = now; b.contactD = b.pos.distanceTo(e.pos);
  }
  return L.length;
}
/* Where a scout looks: round himself, or the best of the ground ahead of you and the last place a hostile was seen */
function efcArPoint(b, S, now) {
  const fresh = efcArFoes().filter((o) => !efcArMarked(o, now + 1) && !efcArSeen(o)), at = (c) => fresh.filter((o) => { const p = efcArAt(o); return hyp(p.x - c.x, p.z - c.z) <= S.spot; }).length;
  if (!fresh.length) return null;
  if (!S.range) return at(b.pos) ? b.pos : null;
  const me = PL.ent, C = [0.5, 0.9].map((k) => new V3(me.pos.x - Math.sin(me.yaw) * S.range * k, me.pos.y, me.pos.z - Math.cos(me.yaw) * S.range * k));
  for (const o of EFC_ALLY.on) if (o.alive && now - o.lastSeenT < 8) C.push(o.lastKnown.clone());
  let best = null, n = 0;
  for (const c of C) { const d = hyp(c.x - b.pos.x, c.z - b.pos.z); if (d > S.range) c.lerp(b.pos, 1 - S.range / d); const k = at(c); if (k > n) { n = k; best = c; } }
  return best;
}
function efcArScoutTick(b, K, now) {
  if (now < (K.lookM || 0) || now < EFC_AR.from || K.task || EFC_ALLY.rescuer === b) return;
  K.lookM = now + 0.6;
  const T = b.target, L = EFC_AC.act['Laser mark'];
  if (b.visible && T && T.alive && efcAllyFree(b) && !efcArMarked(T, now) && b.pos.distanceTo(T.pos) <= L.range && efcAcReady(b, 'Laser mark')) {
    efcAcUse(b, 'Laser mark'); efcArReveal(T.pos, L.spot, L.mark); efcAcPin(T.pos, L.r, L.amount, now + L.dur); return;
  }
  for (const name of ['Overwatch', 'Recon drone', 'Mark route', 'Scout ahead', 'Listen in']) {
    if (!efcAcReady(b, name)) continue;
    const S = EFC_AC.act[name], c = efcArPoint(b, S, now); if (!c) continue;
    efcAcUse(b, name); efcArReveal(c, S.spot, S.mark); if (S.unseen) K.unseen = now + S.unseen;
    return;
  }
}
/* 'Mark route' also hides the scout himself for a few seconds: hostiles lose him, as in the insertion grace */
const efcArGrace0 = efcWardenGrace;
efcWardenGrace = function (e) { return !!(e && e.efcAlly && e.efcAlly.ac && MATCH.time < (e.efcAlly.ac.unseen || 0)) || efcArGrace0(e); };

/* The mark: the allies' marker of the HUD (09m-marqueurs.js) as an open red diamond, in the same layer and with the same sizes and fades */
const _arP = new V3(), _arH = new V3();
function efcArEl(i) {
  const R = EFC_AR, root = $('allyMarks');
  while (R.els.length <= i) {
    const el = document.createElement('div'); el.className = 'am'; el.style.opacity = '0';
    el.innerHTML = '<svg viewBox="-2 -2 20 20" aria-hidden="true"><path d="M8 1.5L14.5 8 8 14.5 1.5 8z" style="fill:none;stroke:rgba(16,16,16,.8);stroke-width:5"/><path d="M8 1.5L14.5 8 8 14.5 1.5 8z" style="fill:none;stroke:var(--enemy,#EF5543);stroke-width:2.6"/></svg>';
    root.appendChild(el); R.els.push(el);
  }
  return R.els[i];
}
function efcArMarksDraw() {
  const R = EFC_AR, me = PL.ent, on = R.marks.size && me.alive && (MATCH.state === 'playing' || MATCH.state === 'paused') && !$('scope').classList.contains('on'); let i = 0;
  if (on) for (const o of R.marks.keys()) {
    if (o.K) _arH.set(o.x, o.y + o.K.h + 1.1, o.z); else { entHead(o, _arH); _arH.y += 0.35; }
    const d = _arH.distanceTo(camera.position); _arP.copy(_arH).project(camera);
    if (_arP.z >= 1 || Math.abs(_arP.x) > 1.04 || Math.abs(_arP.y) > 1.04) continue;
    const el = efcArEl(i++), s = lerp(1, 0.62, clamp((d - 14) / 70, 0, 1));
    hudStyle(el, 'transform', `translate3d(${Math.round((_arP.x * 0.5 + 0.5) * VIEW.w)}px,${Math.round((-_arP.y * 0.5 + 0.5) * VIEW.h)}px,0) translate(-50%,-100%) scale(${s.toFixed(2)})`);
    hudStyle(el, 'opacity', (0.9 * clamp((d - 3) / 3, 0, 1)).toFixed(2));
  }
  for (let k = i; k < R.shown; k++) hudStyle(R.els[k], 'opacity', '0');
  R.shown = i;
}
const efcArMarks0 = allyMarksUpdate;
allyMarksUpdate = function () { efcArMarks0(); if (EFC_AR.marks.size || EFC_AR.shown) efcArMarksDraw(); };
function efcArMarksTick(now) { for (const [o, until] of EFC_AR.marks) if (now >= until || !o.alive || o.off || (o.K && !o.root.visible)) EFC_AR.marks.delete(o); }
function efcArClear() {
  EFC_AR.marks.clear(); EFC_AR.next = 0; if (EFC_AR.shown) efcArMarksDraw();
  for (const b of entities) if (b.efcAlly && b.efcAlly.ac && b.efcAlly.ac.tube) efcArStow(b);
}
for (const ev of ['raid:placed', 'match:left', 'raid:over']) efcOn(ev, efcArClear);

/* ---------- Rockets: the shot worked out before it is fired ---------- */
/* Seconds the rocket needs for L metres (97b: it speeds up to a limit) */
function efcArFlight(L) {
  const [v0, v1] = EFC_RPG.speed, a = EFC_RPG.accel, t1 = (v1 - v0) / a, s1 = (v0 + v1) / 2 * t1;
  return L < s1 ? (Math.sqrt(v0 * v0 + 2 * a * L) - v0) / a : t1 + (L - s1) / v1;
}
/* From b at p, which moves at vel: { dir, t, p: where it bursts, end, tEnd: where it goes if that has moved } or null when something, or somebody, is in the way */
function efcArShot(b, p, vel, V = null) {
  const o = entEye(b, new V3()), at = p.clone(); let t = efcArFlight(o.distanceTo(at));
  for (let i = 0; i < 2; i++) { at.copy(p).addScaledVector(vel, t); t = efcArFlight(o.distanceTo(at)); }
  const L = o.distanceTo(at), aim = at.clone(); aim.y += EFC_RPG.drop * t * t / 2;
  const dir = aim.sub(o).normalize(), q = o.clone().addScaledVector(dir, 0.6), d = new V3(), dt = 1 / 30, moves = vel.lengthSq() > 0.04, size = V ? V.K.half[0] + 0.5 : 1.8;
  let sp = EFC_RPG.speed[0], fall = 0, met = null;
  for (let s = dt; s < EFC_RPG.life; s += dt) { // the rocket's own steps (efcRpgRocketsTick)
    sp = Math.min(EFC_RPG.speed[1], sp + EFC_RPG.accel * dt); fall += EFC_RPG.drop * dt; d.copy(dir).multiplyScalar(sp); d.y -= fall;
    const step = d.length() * dt; d.normalize();
    if (efcAcFriend(b, q, d, step)) return null; // (somebody a step beside the way counts)
    const h = efcVehRay(null, q, d, step, b); q.copy(h.p);
    if (h.e && allied(h.e, b)) return null;
    if (!met && (h.e || h.w)) return (V && h.w && efcVehAt(h.p) === V) || q.distanceTo(at) < size ? { dir, t, p: q, end: q, tEnd: s } : null;
    if (h.e || h.w) return Object.assign(met, { end: q.clone(), tEnd: s });
    if (!met && o.distanceTo(q) > L) { if (!moves) return null; met = { dir, t, p: at, end: at, tEnd: t }; } // nothing there yet: it is on its way
  }
  return met;
}
/* Nobody of ours within r of the burst, however fast they run while it flies */
function efcArClearOf(b, c, r, t) {
  const R = r + EFC_AR.spare + EFC_AR.run * t;
  return !entities.some((e) => e.alive && !e.off && allied(e, b) && Math.hypot(e.pos.x - c.x, e.pos.y - c.y, e.pos.z - c.z) < (e === b ? r + EFC_AR.spare : R));
}
function efcArLoad(name) { const L = EFC_AR.load[EFC_AC.act[name].load]; return { name: L.name, blast: EFC_RPG.blast * L.r, dmg: L.dmg, veh: L.veh }; }
/* The shot at a vehicle V or at a hostile e, if it can be fired now */
function efcArTry(b, name, V, e) {
  const S = EFC_AC.act[name], W = efcArLoad(name), c = efcArAim({ V, e }), L = b.pos.distanceTo(c);
  if (L < EFC_AR.min || L > S.range || !efcAllyInSector(b, { pos: c })) return null;
  const vel = V ? new V3(V.v * V.gear * V.ux, 0, V.v * V.gear * V.uz) : new V3(e.vel.x, 0, e.vel.z);
  for (const f of V ? [0, 0.6, -0.6] : [0]) { // the middle of the hull, else what shows of either end
    const s = efcArShot(b, V ? new V3(c.x + V.ux * V.K.half[0] * f, c.y, c.z + V.uz * V.K.half[0] * f) : c, vel, V); if (!s || !efcArClearOf(b, s.p, W.blast, s.t) || !efcArClearOf(b, s.end, W.blast, s.tEnd)) continue;
    if (V && !efcArClearOf(b, new V3(V.x + vel.x * s.t, V.y, V.z + vel.z * s.t), V.K.half[1] + EFC_AR.wreck, s.t)) continue;
    return Object.assign(s, { W });
  }
  return null;
}
function efcArVehicles() { return EFC_VEH.list.filter((V) => V.alive && V.root.visible && V.K.gun); }
/* What to fire, and at what: { name, V } or { name, e } */
function efcArPick(b) {
  const Vs = efcArVehicles().sort((x, y) => hyp(x.x - b.pos.x, x.z - b.pos.z) - hyp(y.x - b.pos.x, y.z - b.pos.z)), now = MATCH.time;
  const busy = (V) => EFC_ALLY.on.some((o) => o !== b && o.efcAlly.ac && o.efcAlly.ac.tube && o.efcAlly.ac.tube.V === V) || EFC_RPG.rockets.some((r) => r.who.efcAlly && r.at === V); // one at a time: the first may do it
  for (const V of Vs) if (!busy(V)) for (const name of ['Guided missile', 'Tandem round', 'Rocket']) if (efcAcReady(b, name) && efcArTry(b, name, V)) return { name, V };
  if (Vs.some((V) => hyp(V.x - b.pos.x, V.z - b.pos.z) < 130) || !efcAcReady(b, 'Rocket')) return null; // kept for the vehicle
  const F = entities.filter(efcArFoe), r = EFC_RPG.blast * 0.7;
  let best = null, n = EFC_AR.group - 1;
  for (const e of F) {
    if (!efcArSeen(e) && !efcArMarked(e, now)) continue; // only those the group knows of
    const k = F.filter((o) => o.pos.distanceTo(e.pos) < r).length; if (k <= n) continue;
    if (efcArTry(b, 'Rocket', null, e)) { best = { name: 'Rocket', e }; n = k; }
  }
  return best;
}

/* ---------- Rockets: launcher up, look, fire, launcher away ---------- */
function efcArRaise(b, K, Q) { K.tube = Object.assign({ t: MATCH.time, fired: 0 }, Q); K.burst = K.steady = null; b.forceDecide = true; setSoldierGun(b.model, 'rpg'); }
function efcArStow(b) { const K = b.efcAlly.ac; K.tube = null; K.lookR = MATCH.time + 1.5; b.forceDecide = true; if (b.model && b.model.gunKey !== b.weapon.key) setSoldierGun(b.model, b.weapon.key); }
function efcArAim(Q) { return Q.V ? new V3(Q.V.x, Q.V.y + Q.V.K.h * 0.55, Q.V.z) : new V3(Q.e.pos.x, Q.e.pos.y + 0.7, Q.e.pos.z); } // (low: a miss bursts at his feet)
function efcArRocketTick(b, K, now) {
  const Q = K.tube;
  if (!Q) {
    if (now < (K.lookR || 0) || K.task || K.burst || b.arms.reload || b.throwT > 0 || !b.onGround || b.health < 30 || !efcAllyFree(b) || PL.ent.efcDowned || now - b.lastHitT < 0.6) return;
    K.lookR = now + 0.5; const P = efcArPick(b); if (P) efcArRaise(b, K, P);
    return;
  }
  if (Q.fired) { for (const m of b.model.magParts || []) m.visible = false; if (now - Q.fired > EFC_AR.stow) efcArStow(b); return; } // an empty tube
  if (now - Q.t > EFC_AR.late || !(Q.V || Q.e).alive || !efcAllyFree(b)) { efcArStow(b); return; }
  const c = efcArAim(Q); if (now - Q.t < EFC_AR.aim || Math.abs(angDiff(b.yaw, Math.atan2(-(c.x - b.pos.x), -(c.z - b.pos.z)))) > 0.12) return;
  const s = efcArTry(b, Q.name, Q.V, Q.e); if (!s) return; // somebody walked in: he waits, and gives up after EFC_AR.late
  Q.fired = now; efcAcUse(b, Q.name);
  const m = b.model.gun.localToWorld(b.model.muzzleLocal.clone()); efcRpgLaunch(b, entEye(b, new V3()), s.dir, m, s.W); EFC_RPG.rockets[EFC_RPG.rockets.length - 1].at = Q.V || null;
  b.lastShotT = now; soundEvents.push({ pos: m, team: b.team, squad: b.squad, who: b, t: now, loud: true });
  efcAllyLog('rocket', { who: b.name, name: Q.name, veh: Q.V ? Q.V.kind : null, p: s.p.toArray() });
}
efcOn('died', (v) => { if (v.efcAlly && v.efcAlly.ac && v.efcAlly.ac.tube) efcArStow(v); });
/* He stands still, turned to the target, and does not fire his rifle meanwhile */
const efcArTurn0 = efcWardenTurn;
efcWardenTurn = function (b, faceYaw, now, dt) {
  const Q = b.efcAlly && b.efcAlly.ac && b.efcAlly.ac.tube; if (Q) { const c = efcArAim(Q); faceYaw = Math.atan2(-(c.x - b.pos.x), -(c.z - b.pos.z)); }
  return efcArTurn0(b, faceYaw, now, dt);
};
const efcArDrive0 = efcStaggerDrive;
efcStaggerDrive = function (b, I, now) {
  const Q = b.efcAlly && b.efcAlly.ac && b.efcAlly.ac.tube;
  if (Q) {
    I.mx = I.mz = 0; I.sprint = I.jump = I.fire = I.firePressed = I.reload = I.crouch = false; I.ads = true;
    const o = entEye(b, new V3()), c = efcArAim(Q); b.pitch = Math.asin(clamp((c.y - o.y) / (o.distanceTo(c) || 1), -1, 1));
  }
  efcArDrive0(b, I, now);
};
const efcArDecide0 = decideTactic;
decideTactic = function (b, now) { if (!(b.efcAlly && b.efcAlly.ac && b.efcAlly.ac.tube)) efcArDecide0(b, now); };
/* What an ally does to a vehicle, with his class: 'Weak spots' counts from the side and the rear */
const efcArHit0 = efcVehHit;
efcVehHit = function (V, dmg, who, side) {
  let k = 1; if (who && who.efcAlly && who.efcAlly.id) for (const n of efcAcOf(who).has) { const P = EFC_AC.pass[n]; if (P && P.veh && !(n === 'Weak spots' && side === 'front')) k *= P.veh; }
  return efcArHit0(V, dmg * k, who, side);
};

/* ---------- Every logic step ---------- */
function efcArTick() {
  const S = EFC_ALLY, now = MATCH.time; if (!S.on.length || !efcRaidLive()) return;
  if (now >= EFC_AR.next) { // a vehicle that has you or an ally in its sights is a fight
    EFC_AR.next = now + 0.25; if (efcArVehicles().some((V) => V.tgt && allied(V.tgt, PL.ent) && V.seen > 0)) efcAllyHeat('vehicle');
  }
  for (const b of S.on) {
    if (!b.alive || b.off) continue;
    const K = efcAcOf(b); if (K.has.has('Rocket')) efcArRocketTick(b, K, now);
    if (!K.tube) efcArScoutTick(b, K, now);
  }
  efcArMarksTick(now);
}
efcOn('tick', efcArTick);
/* On the loading screen (89f): the launcher in an ally's hands and the rocket, when somebody brings one */
efcRaidWarm((W) => {
  if (!efcAllyPlan().some((a) => efcAcKit(a.class).has.has('Rocket'))) return;
  W.object(buildWorldGun('rpg').group); const m = efcRpgRocketMesh(); W.mesh(m.geometry, m.material);
});
